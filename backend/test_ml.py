import asyncio
import os
from database import AsyncSessionLocal
from models.user import User

async def run_test():
    # Simulate a retraining run manually for immediate feedback
    from services.ml_service import _train_and_predict_sync
    import time
    
    print("Testing ML Retraining pipeline...")
    start = time.time()
    try:
        # Run the sync function directly
        _train_and_predict_sync("vtest_1.0")
        print(f"✅ Success! Completed in {time.time() - start:.2f}s")
        
        # Verify data in DB
        import sqlite3
        conn = sqlite3.connect("semarket_dev.db")
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM price_predictions")
        count = cursor.fetchone()[0]
        print(f"📊 Rows in price_predictions: {count}")
        
        cursor.execute("SELECT commodity_id, province_id, predicted_date, predicted_price FROM price_predictions LIMIT 5")
        rows = cursor.fetchall()
        print("Sample rows:")
        for r in rows:
            print(f"  {r}")
        conn.close()
    except Exception as e:
        print(f"❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(run_test())
