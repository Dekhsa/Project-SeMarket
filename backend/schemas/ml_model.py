"""
SeMarket — schemas/ml_model.py
Pydantic schemas for ML models & admin
"""

from pydantic import BaseModel
from datetime import datetime
from typing import Optional, List, Any


class MLModelResponse(BaseModel):
    id: int
    model_version: str
    model_type: str
    accuracy_score: Optional[float] = None
    last_retrained: Optional[datetime] = None
    is_active: bool

    class Config:
        from_attributes = True


class ScrapeLogResponse(BaseModel):
    id: int
    source: str
    status: str
    records_count: int
    error_message: Optional[str] = None
    duration_ms: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


class SystemHealthItem(BaseModel):
    name: str
    status: str  # 'up', 'down', 'degraded'
    latency_ms: Optional[int] = None
    uptime_percent: Optional[float] = None
    last_success: Optional[datetime] = None


class UsageStats(BaseModel):
    total_users: int
    users_by_role: dict
    top_keywords: List[dict]
    top_commodities: List[dict]
    scraping_success_rate: float
