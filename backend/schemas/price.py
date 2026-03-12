"""
SeMarket — schemas/price.py
Pydantic schemas for commodity prices
"""

from pydantic import BaseModel
from datetime import date, datetime
from typing import Optional, List


class PriceItem(BaseModel):
    id: int
    commodity_id: str
    commodity_name: str
    province_id: str
    province_name: Optional[str] = None
    price: int
    date_observed: date

    class Config:
        from_attributes = True


class PriceLatest(BaseModel):
    commodity_id: str
    commodity_name: str
    avg_price: float
    min_price: int
    max_price: int
    num_provinces: int
    date_observed: date


class PriceComparison(BaseModel):
    province_id: str
    province_name: str
    price: int
    date_observed: date


class PriceForecast(BaseModel):
    date: str
    predicted_price: int
    is_prediction: bool = True


class CommodityInfo(BaseModel):
    commodity_id: str
    commodity_name: str


class ProvinceInfo(BaseModel):
    province_id: str
    province_name: str
