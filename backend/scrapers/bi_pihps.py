"""
SeMarket — scrapers/bi_pihps.py
BI PIHPS (hargapangan.id) scraper

Scrapes commodity price data from Bank Indonesia's
Pusat Informasi Harga Pangan Strategis Nasional.
"""

import httpx
import asyncio
import logging
from datetime import datetime, timedelta, date
from typing import List, Dict, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy import select

from models.commodity_price import CommodityPrice
from models.scrape_log import ScrapeLog

logger = logging.getLogger(__name__)

# Commodity IDs from BI PIHPS
COMMODITIES = {
    "1": "Beras",
    "2": "Gula Pasir",
    "3": "Minyak Goreng",
    "4": "Tepung Terigu",
    "5": "Kedelai",
    "6": "Daging Sapi",
    "7": "Daging Ayam",
    "8": "Telur Ayam",
    "9": "Bawang Merah",
    "10": "Bawang Putih",
    "11": "Cabai Merah",
    "12": "Cabai Rawit",
}

PROVINCES = {
    "11": "Aceh",
    "12": "Sumatera Utara",
    "13": "Sumatera Barat",
    "14": "Riau",
    "15": "Jambi",
    "16": "Sumatera Selatan",
    "17": "Bengkulu",
    "18": "Lampung",
    "19": "Kep. Bangka Belitung",
    "21": "Kep. Riau",
    "31": "DKI Jakarta",
    "32": "Jawa Barat",
    "33": "Jawa Tengah",
    "34": "DI Yogyakarta",
    "35": "Jawa Timur",
    "36": "Banten",
    "51": "Bali",
    "52": "Nusa Tenggara Barat",
    "53": "Nusa Tenggara Timur",
    "61": "Kalimantan Barat",
    "62": "Kalimantan Tengah",
    "63": "Kalimantan Selatan",
    "64": "Kalimantan Timur",
    "71": "Sulawesi Utara",
    "72": "Sulawesi Tengah",
    "73": "Sulawesi Selatan",
    "74": "Sulawesi Tenggara",
    "75": "Gorontalo",
    "76": "Sulawesi Barat",
    "81": "Maluku",
    "82": "Maluku Utara",
    "91": "Papua",
    "92": "Papua Barat",
    "65": "Kalimantan Utara",
}
BASE_URL = "https://www.bi.go.id/hargapangan"


async def scrape_bi_pihps(db: AsyncSession) -> Dict:
    """
    Scrape commodity prices from BI PIHPS.
    Returns a summary dict with status and count.
    """
    start_time = datetime.utcnow()
    records_added = 0
    errors = []

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            # Try to hit the real API
            today = date.today()
            url = f"{BASE_URL}/Website/Home/GetDetailGridData2"
            
            # Map month to English for the date parameter
            months_en = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
            date_str = f"{today.day} {months_en[today.month - 1]} {today.year}"

            for com_id, com_name in list(COMMODITIES.items())[:5]:  # Limit for MVP
                try:
                    timestamp = int(datetime.utcnow().timestamp() * 1000)
                    params = {
                        "ProvId": "0",
                        "PriceTypeId": "1",
                        "ComId": com_id,
                        "date": date_str,
                        "isPasokan": "1",
                        "_": timestamp
                    }

                    response = await client.get(url, params=params, headers={
                        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0",
                        "Referer": BASE_URL,
                    })

                    if response.status_code == 200:
                        data = response.json()
                        count = await _parse_and_store(db, com_id, com_name, data, today)
                        records_added += count
                    else:
                        logger.warning(f"PIHPS returned {response.status_code} for {com_name}")
                        errors.append(f"{com_name}: HTTP {response.status_code}")

                except Exception as e:
                    logger.warning(f"Failed to scrape {com_name}: {e}")
                    errors.append(f"{com_name}: {str(e)}")

                await asyncio.sleep(1)  # Rate limit

    except Exception as e:
        logger.error(f"PIHPS scraper failed: {e}")
        errors.append(str(e))

    # Log the scrape
    duration_ms = int((datetime.utcnow() - start_time).total_seconds() * 1000)
    log = ScrapeLog(
        source="bi_pihps",
        status="success" if records_added > 0 else ("error" if errors else "success"),
        records_count=records_added,
        error_message="; ".join(errors) if errors else None,
        duration_ms=duration_ms,
    )
    db.add(log)
    await db.commit()

    return {
        "source": "bi_pihps",
        "status": log.status,
        "records": records_added,
        "errors": errors,
        "duration_ms": duration_ms,
    }


async def _parse_and_store(
    db: AsyncSession,
    com_id: str,
    com_name: str,
    data: dict,
    date_observed: date,
) -> int:
    """Parse PIHPS response and store into database."""
    count = 0
    try:
        rows = data if isinstance(data, list) else data.get("data", [])
        
        reverse_provs = {v.lower(): k for k, v in PROVINCES.items()}
        reverse_provs["d i yogyakarta"] = "34"
        reverse_provs["kepulauan bangka belitung"] = "19"

        for row in rows:
            # We only care about Level 1 (Province)
            level = row.get("level")
            if level != 1:
                continue

            prov_name_raw = row.get("name", "").strip()
            prov_id = reverse_provs.get(prov_name_raw.lower())
            
            # Fuzzy fallback
            if not prov_id:
                for k, v in PROVINCES.items():
                    if v.lower() in prov_name_raw.lower() or prov_name_raw.lower() in v.lower():
                        prov_id = k
                        break

            if not prov_id:
                logger.warning(f"Could not map province name: {prov_name_raw}")
                continue

            prov_name = PROVINCES[prov_id]

            # The keys are like "12/03/2026"
            date_key = date_observed.strftime("%d/%m/%Y")
            price = row.get(date_key)
            
            # Fallback to any recent day if current date missing
            if price is None or str(price).strip() == "" or str(price).strip() == "-":
                for k in sorted(row.keys(), reverse=True):
                    if k.count('/') == 2 and row[k]:
                        price = row[k]
                        break

            if not price:
                continue

            price_record = CommodityPrice(
                commodity_id=com_id,
                commodity_name=com_name,
                province_id=prov_id,
                province_name=prov_name,
                price=int(float(price)),
                date_observed=date_observed,
            )
            db.add(price_record)
            count += 1

        await db.commit()
    except Exception as e:
        logger.error(f"Failed to parse PIHPS data for {com_name}: {e}")
        await db.rollback()

    return count
