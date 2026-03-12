"""
SeMarket — routers/admin.py
Admin endpoints: system health, scrape logs, usage stats, user management
"""

from fastapi import APIRouter, Depends, Query, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc, distinct
from typing import List
from datetime import datetime, timedelta

from database import get_db
from models.user import User
from models.scrape_log import ScrapeLog
from scrapers.bi_pihps import scrape_bi_pihps
from scrapers.tokopedia import scrape_tokopedia
from models.commodity_price import CommodityPrice
from models.market_intel import MarketIntelCache
from schemas.user import UserResponse
from schemas.ml_model import ScrapeLogResponse, SystemHealthItem, UsageStats
from middleware.auth_middleware import require_role

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/system-health", response_model=List[SystemHealthItem])
async def get_system_health(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Check status of all external services."""
    services = []

    # Check BI PIHPS — based on most recent scrape log
    pihps_log = await db.execute(
        select(ScrapeLog)
        .where(ScrapeLog.source == "bi_pihps")
        .order_by(desc(ScrapeLog.created_at))
        .limit(1)
    )
    pihps = pihps_log.scalar_one_or_none()

    # Count success rate last 30 days
    last_30d = datetime.utcnow() - timedelta(days=30)
    pihps_stats_q = await db.execute(
        select(
            func.count().filter(ScrapeLog.status == "success").label("success"),
            func.count().label("total"),
        )
        .where(ScrapeLog.source == "bi_pihps", ScrapeLog.created_at >= last_30d)
    )
    pihps_stats = pihps_stats_q.one_or_none()
    pihps_uptime = (pihps_stats.success / max(pihps_stats.total, 1) * 100) if pihps_stats else 0

    services.append(SystemHealthItem(
        name="BI PIHPS API",
        status="up" if (pihps and pihps.status == "success") else ("degraded" if pihps else "down"),
        latency_ms=pihps.duration_ms if pihps else None,
        uptime_percent=round(pihps_uptime, 1),
        last_success=pihps.created_at if pihps and pihps.status == "success" else None,
    ))

    # Tokopedia scraper
    toko_log = await db.execute(
        select(ScrapeLog)
        .where(ScrapeLog.source == "tokopedia")
        .order_by(desc(ScrapeLog.created_at))
        .limit(1)
    )
    toko = toko_log.scalar_one_or_none()

    toko_stats_q = await db.execute(
        select(
            func.count().filter(ScrapeLog.status == "success").label("success"),
            func.count().label("total"),
        )
        .where(ScrapeLog.source == "tokopedia", ScrapeLog.created_at >= last_30d)
    )
    toko_stats = toko_stats_q.one_or_none()
    toko_uptime = (toko_stats.success / max(toko_stats.total, 1) * 100) if toko_stats else 0

    services.append(SystemHealthItem(
        name="Tokopedia Scraper",
        status="up" if (toko and toko.status == "success") else ("degraded" if toko else "down"),
        latency_ms=toko.duration_ms if toko else None,
        uptime_percent=round(toko_uptime, 1),
        last_success=toko.created_at if toko and toko.status == "success" else None,
    ))

    # Database — always up if we got this far
    services.append(SystemHealthItem(
        name="SQLite Database",
        status="up",
        latency_ms=1,
        uptime_percent=99.9,
        last_success=datetime.utcnow(),
    ))

    return services


@router.get("/scrape-logs", response_model=List[ScrapeLogResponse])
async def get_scrape_logs(
    limit: int = Query(50, ge=1, le=200),
    source: str = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Get recent scraping logs."""
    query = select(ScrapeLog).order_by(desc(ScrapeLog.created_at)).limit(limit)
    if source:
        query = query.where(ScrapeLog.source == source)

    result = await db.execute(query)
    return [ScrapeLogResponse.model_validate(row) for row in result.scalars().all()]


@router.post("/scraper/run")
async def trigger_scraper(
    source: str = Query(..., description="bi_pihps or tokopedia"),
    keyword: str = Query("beras", description="Keyword untuk Tokopedia"),
    background_tasks: BackgroundTasks = BackgroundTasks(),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Manually trigger a scraper run."""
    if source not in ("bi_pihps", "tokopedia"):
        return {"error": "Source harus 'bi_pihps' atau 'tokopedia'"}

    # Run actual scrapers
    if source == "bi_pihps":
        result = await scrape_bi_pihps(db)
    else:
        result = await scrape_tokopedia(keyword, db)

    return {"message": f"Scraper {source} berhasil dijalankan", "status": "success", "result": result}


@router.get("/usage-stats", response_model=UsageStats)
async def get_usage_stats(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Get platform usage statistics."""
    # Total users
    total_q = await db.execute(select(func.count()).select_from(User))
    total_users = total_q.scalar() or 0

    # Users by role
    role_q = await db.execute(
        select(User.role, func.count().label("count"))
        .group_by(User.role)
    )
    users_by_role = {row.role: row.count for row in role_q.all()}

    # Top keywords from market intel
    keyword_q = await db.execute(
        select(
            MarketIntelCache.keyword,
            func.count().label("count"),
        )
        .group_by(MarketIntelCache.keyword)
        .order_by(desc("count"))
        .limit(10)
    )
    top_keywords = [{"keyword": row.keyword, "count": row.count} for row in keyword_q.all()]

    # Top commodities
    commodity_q = await db.execute(
        select(
            CommodityPrice.commodity_name,
            func.count().label("count"),
        )
        .group_by(CommodityPrice.commodity_name)
        .order_by(desc("count"))
        .limit(10)
    )
    top_commodities = [{"name": row.commodity_name, "count": row.count} for row in commodity_q.all()]

    # Scraping success rate
    last_7d = datetime.utcnow() - timedelta(days=7)
    success_q = await db.execute(
        select(
            func.count().filter(ScrapeLog.status == "success").label("success"),
            func.count().label("total"),
        )
        .where(ScrapeLog.created_at >= last_7d)
    )
    s = success_q.one_or_none()
    success_rate = (s.success / max(s.total, 1) * 100) if s else 0

    return UsageStats(
        total_users=total_users,
        users_by_role=users_by_role,
        top_keywords=top_keywords,
        top_commodities=top_commodities,
        scraping_success_rate=round(success_rate, 1),
    )


@router.get("/users", response_model=List[UserResponse])
async def list_users(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """List all registered users."""
    result = await db.execute(select(User).order_by(desc(User.created_at)))
    return [UserResponse.model_validate(u) for u in result.scalars().all()]
