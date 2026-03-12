"""
SeMarket — models/price_prediction.py
Cached ML price predictions
"""

from datetime import date, datetime
from sqlalchemy import String, Integer, Date, DateTime, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class PricePrediction(Base):
    __tablename__ = "price_predictions"

    id: Mapped[int] = mapped_column(primary_key=True)
    commodity_id: Mapped[str] = mapped_column(String(10), index=True)
    province_id: Mapped[str] = mapped_column(String(10), index=True, nullable=True)
    predicted_date: Mapped[date] = mapped_column(Date, index=True)
    predicted_price: Mapped[int] = mapped_column(Integer)
    model_version: Mapped[str] = mapped_column(String(20))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    __table_args__ = (
        UniqueConstraint(
            "commodity_id", "province_id", "predicted_date", "model_version",
            name="uq_prediction_com_prov_date_model"
        ),
    )
