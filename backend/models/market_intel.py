"""
SeMarket — models/market_intel.py
Tokopedia product data cache
"""

from datetime import datetime
from sqlalchemy import String, Integer, Float, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class MarketIntelCache(Base):
    __tablename__ = "market_intel_cache"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    keyword: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    product_id: Mapped[str] = mapped_column(String(50), nullable=True)
    product_name: Mapped[str] = mapped_column(Text, nullable=False)
    price: Mapped[int] = mapped_column(Integer, nullable=False)
    sold_count: Mapped[int] = mapped_column(Integer, default=0)
    rating: Mapped[float] = mapped_column(Float, nullable=True)
    shop_name: Mapped[str] = mapped_column(String(200), nullable=True)
    shop_tier: Mapped[str] = mapped_column(String(50), nullable=True)
    shop_city: Mapped[str] = mapped_column(String(100), nullable=True)
    scraped_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, index=True)

    def __repr__(self):
        return f"<MarketIntel({self.product_name[:30]}... @ {self.price})>"
