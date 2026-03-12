"""
SeMarket — services/ml_service.py
Prophet model training and prediction service
"""

import logging
import asyncio
from datetime import datetime, date, timedelta
from typing import List, Dict, Optional
import pandas as pd
from prophet import Prophet
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, distinct, delete
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from database import AsyncSessionLocal
from models.commodity_price import CommodityPrice
from models.price_prediction import PricePrediction
from models.ml_model import MLModel

logger = logging.getLogger(__name__)


async def run_model_retraining_task(model_version: str, username: str):
    """
    Background task to train Prophet models for all commodities and cache predictions.
    """
    logger.info(f"🚀 Starting ML Retraining Task for {model_version} by {username}")
    start_time = datetime.utcnow()
    
    # Run heavy processing in threadpool to not block asyncio
    try:
        await asyncio.to_thread(_train_and_predict_sync, model_version)
        
        # Update MLModel status
        async with AsyncSessionLocal() as db:
            result = await db.execute(select(MLModel).where(MLModel.model_version == model_version))
            model = result.scalar_one_or_none()
            if model:
                model.metadata_json = {
                    **(model.metadata_json or {}), 
                    "status": "completed", 
                    "completed_at": datetime.utcnow().isoformat()
                }
                await db.commit()
                
        logger.info(f"✅ ML Retraining Task {model_version} completed in {(datetime.utcnow() - start_time).total_seconds():.1f}s")
    except Exception as e:
        logger.error(f"❌ ML Retraining Task {model_version} failed: {e}")
        # Update MLModel status
        try:
            async with AsyncSessionLocal() as db:
                result = await db.execute(select(MLModel).where(MLModel.model_version == model_version))
                model = result.scalar_one_or_none()
                if model:
                    model.is_active = False
                    model.metadata_json = {
                        **(model.metadata_json or {}), 
                        "status": "failed", 
                        "error": str(e)
                    }
                    await db.commit()
        except Exception:
            pass


def _train_and_predict_sync(model_version: str):
    """
    Synchronous function for heavy pandas/Prophet processing.
    Connects to database synchronously for Pandas integration.
    """
    import sqlite3
    from config import get_settings
    
    settings = get_settings()
    db_path = settings.DATABASE_URL.replace("sqlite+aiosqlite:///", "")
    
    conn = sqlite3.connect(db_path)
    
    try:
        # Load all history
        df = pd.read_sql_query("SELECT commodity_id, province_id, date_observed, price FROM commodity_prices", conn)
        df['date_observed'] = pd.to_datetime(df['date_observed'])
        
        if df.empty:
            logger.warning("No data available for ML training.")
            return

        commodities = df['commodity_id'].unique()
        provinces = [''] + list(df['province_id'].unique()) # '' means national average
        
        predictions = []
        
        for com_id in commodities:
            com_df = df[df['commodity_id'] == com_id]
            
            for prov_id in provinces:
                if prov_id == '':
                    # National average
                    train_df = com_df.groupby('date_observed')['price'].mean().reset_index()
                else:
                    # Provincial
                    train_df = com_df[com_df['province_id'] == prov_id][['date_observed', 'price']]
                
                if len(train_df) < 10:
                    continue # Not enough data
                    
                # Prepare for Prophet: columns must be 'ds' and 'y'
                prophet_df = train_df.rename(columns={'date_observed': 'ds', 'price': 'y'})
                
                # Train Prophet
                # Suppress Prophet logging
                import logging as prophet_logger
                prophet_logger.getLogger('prophet').setLevel(prophet_logger.WARNING)
                
                m = Prophet(
                    daily_seasonality=False,
                    yearly_seasonality=False,
                    weekly_seasonality=True,
                    changepoint_prior_scale=0.05
                )
                m.fit(prophet_df)
                
                # Predict next 180 days
                future = m.make_future_dataframe(periods=180)
                forecast = m.predict(future)
                
                # Filter to only future dates + today (avoid caching past history)
                today = pd.to_datetime(date.today())
                future_forecast = forecast[forecast['ds'] >= today][['ds', 'yhat']]
                
                # Store results
                for _, row in future_forecast.iterrows():
                    pred_price = max(100, int(row['yhat'])) # No negative prices
                    predictions.append((
                        com_id,
                        prov_id or None,
                        row['ds'].strftime('%Y-%m-%d'),
                        pred_price,
                        model_version,
                        datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')
                    ))

        if predictions:
            # Batch insert into SQLite
            cursor = conn.cursor()
            
            # Clean up old predictions for this model if any exist
            cursor.execute("DELETE FROM price_predictions WHERE model_version = ?", (model_version,))
            
            # Insert new predictions
            insert_query = """
            INSERT INTO price_predictions 
            (commodity_id, province_id, predicted_date, predicted_price, model_version, created_at) 
            VALUES (?, ?, ?, ?, ?, ?)
            """
            cursor.executemany(insert_query, predictions)
            conn.commit()
            
            logger.info(f"Cached {len(predictions)} ML predictions for version {model_version}")

    finally:
        conn.close()
