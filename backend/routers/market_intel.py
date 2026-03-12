"""
SeMarket — routers/market_intel.py
Market intelligence endpoints for UMKM role
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, distinct
from typing import List, Optional
from datetime import timedelta, datetime

from database import get_db
from models.user import User
from models.market_intel import MarketIntelCache
from schemas.market_intel import (
    MarketIntelItem, MarketIntelSearchResult,
    CategorySummary, CompetitorInfo, PricingRecommendation,
)
from middleware.auth_middleware import require_role

router = APIRouter(prefix="/api/market-intel", tags=["Market Intelligence"])


@router.get("/search", response_model=MarketIntelSearchResult)
async def search_products(
    keyword: str = Query(..., min_length=2, description="Search keyword"),
    page: int = Query(1, ge=1),
    page_size: int = Query(30, ge=10, le=100),
    tier: Optional[str] = Query(None, description="Shop tier filter"),
    min_rating: Optional[float] = Query(None, ge=0, le=5),
    sort_by: str = Query("sold_count", description="Sort field"),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("umkm", "admin")),
):
    """Search cached market intel products by keyword."""
    # Base query — get the most recent scrape for this keyword
    query = select(MarketIntelCache).where(
        MarketIntelCache.keyword == keyword.lower()
    )

    if tier:
        query = query.where(MarketIntelCache.shop_tier == tier)
    if min_rating:
        query = query.where(MarketIntelCache.rating >= min_rating)

    # Sort
    sort_map = {
        "sold_count": desc(MarketIntelCache.sold_count),
        "price": MarketIntelCache.price,
        "rating": desc(MarketIntelCache.rating),
    }
    query = query.order_by(sort_map.get(sort_by, desc(MarketIntelCache.sold_count)))

    # Count
    count_q = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_q)
    total = total_result.scalar() or 0

    # Paginate
    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)

    result = await db.execute(query)
    products = [MarketIntelItem.model_validate(row) for row in result.scalars().all()]

    return MarketIntelSearchResult(
        keyword=keyword,
        total=total,
        products=products,
    )


@router.get("/top-categories", response_model=List[CategorySummary])
async def get_top_categories(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("umkm", "admin")),
):
    """Get top product categories by volume."""
    result = await db.execute(
        select(
            MarketIntelCache.keyword,
            func.count().label("total_products"),
            func.avg(MarketIntelCache.price).label("avg_price"),
            func.sum(MarketIntelCache.sold_count).label("total_sold"),
        )
        .group_by(MarketIntelCache.keyword)
        .order_by(desc("total_sold"))
        .limit(10)
    )

    return [
        CategorySummary(
            category=row.keyword,
            total_products=row.total_products,
            avg_price=round(row.avg_price or 0, 0),
            total_sold=row.total_sold or 0,
        )
        for row in result.all()
    ]


@router.get("/competitors", response_model=List[CompetitorInfo])
async def get_competitors(
    keyword: str = Query(..., min_length=2),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("umkm", "admin")),
):
    """Get competitor breakdown by city for a keyword."""
    result = await db.execute(
        select(
            MarketIntelCache.shop_name,
            MarketIntelCache.shop_city,
            func.avg(MarketIntelCache.price).label("avg_price"),
            func.count().label("total_products"),
            func.avg(MarketIntelCache.rating).label("avg_rating"),
        )
        .where(MarketIntelCache.keyword == keyword.lower())
        .group_by(MarketIntelCache.shop_name, MarketIntelCache.shop_city)
        .order_by(desc("total_products"))
        .limit(50)
    )

    return [
        CompetitorInfo(
            shop_name=row.shop_name or "Unknown",
            shop_city=row.shop_city or "Unknown",
            avg_price=round(row.avg_price or 0, 0),
            total_products=row.total_products,
            avg_rating=round(row.avg_rating or 0, 1),
        )
        for row in result.all()
    ]


@router.get("/pricing-recommendation", response_model=PricingRecommendation)
async def get_pricing_recommendation(
    category: str = Query(..., description="Product category / keyword"),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("umkm", "admin")),
):
    """Calculate pricing recommendation based on competitor data."""
    result = await db.execute(
        select(
            func.avg(MarketIntelCache.price).label("avg"),
            func.min(MarketIntelCache.price).label("min"),
            func.max(MarketIntelCache.price).label("max"),
        )
        .where(MarketIntelCache.keyword == category.lower())
    )
    row = result.one_or_none()

    if not row or row.avg is None:
        # Default values if no data
        return PricingRecommendation(
            category=category,
            avg_competitor_price=35000,
            min_price=15000,
            max_price=85000,
            recommended_price=38500,
            estimated_margin_percent=46.8,
        )

    avg_price = round(row.avg, 0)
    # Recommend slightly above average for quality positioning
    recommended = int(avg_price * 1.1)
    hpp_estimate = int(avg_price * 0.55)  # Rough HPP estimate
    margin = ((recommended - hpp_estimate) / recommended) * 100

    return PricingRecommendation(
        category=category,
        avg_competitor_price=avg_price,
        min_price=row.min,
        max_price=row.max,
        recommended_price=recommended,
        estimated_margin_percent=round(margin, 1),
    )
