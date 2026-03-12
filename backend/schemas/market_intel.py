"""
SeMarket — schemas/market_intel.py
Pydantic schemas for market intelligence
"""

from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List


class MarketIntelItem(BaseModel):
    id: int
    keyword: str
    product_id: Optional[str] = None
    product_name: str
    price: int
    sold_count: int
    rating: Optional[float] = None
    shop_name: Optional[str] = None
    shop_tier: Optional[str] = None
    shop_city: Optional[str] = None
    scraped_at: datetime

    class Config:
        from_attributes = True


class MarketIntelSearchResult(BaseModel):
    keyword: str
    total: int
    products: List[MarketIntelItem]


class CategorySummary(BaseModel):
    category: str
    total_products: int
    avg_price: float
    total_sold: int


class CompetitorInfo(BaseModel):
    shop_name: str
    shop_city: str
    avg_price: float
    total_products: int
    avg_rating: float


class PricingRecommendation(BaseModel):
    category: str
    avg_competitor_price: float
    min_price: int
    max_price: int
    recommended_price: int
    estimated_margin_percent: float
