"""
SeMarket — models/commodity_price.py
Commodity price data from BI PIHPS
"""

from datetime import datetime, date
from sqlalchemy import String, Integer, Date, DateTime, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class CommodityPrice(Base):
    __tablename__ = "commodity_prices"
    __table_args__ = (
        UniqueConstraint("commodity_id", "province_id", "date_observed", name="uq_commodity_prov_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    commodity_id: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    commodity_name: Mapped[str] = mapped_column(String(100), nullable=False)
    province_id: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    province_name: Mapped[str] = mapped_column(String(100), nullable=True)
    price: Mapped[int] = mapped_column(Integer, nullable=False)
    date_observed: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<CommodityPrice({self.commodity_name} @ {self.province_name}: {self.price} on {self.date_observed})>"
