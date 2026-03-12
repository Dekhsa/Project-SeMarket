"""
SeMarket — scrapers/tokopedia.py
Tokopedia GraphQL scraper for market intelligence

Scrapes product search results via Tokopedia's public GraphQL endpoint.
"""

import httpx
import asyncio
import logging
import random
from datetime import datetime
from typing import List, Dict, Optional
from sqlalchemy.ext.asyncio import AsyncSession

from models.market_intel import MarketIntelCache
from models.scrape_log import ScrapeLog

logger = logging.getLogger(__name__)

GQL_URL = "https://gql.tokopedia.com/graphql/SearchProductV5Query"

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
    "Accept": "application/json",
    "Content-Type": "application/json",
    "Origin": "https://www.tokopedia.com",
    "Referer": "https://www.tokopedia.com/search",
    "X-Device": "desktop",
    "X-Source": "tokopedia-lite",
    "X-Tkpd-Lite-Service": "zeus",
}

# GraphQL query for product search
SEARCH_QUERY = """
query SearchProductV5Query($params: String!) {
  searchProductV5(params: $params) {
    header {
      totalData
      totalDataText
      responseCode
    }
    data {
      products {
        id
        name
        price {
          text
          number
        }
        shop {
          id
          name
          city
          shopTier
        }
        rating
        countSold
        url
      }
    }
  }
}
"""


async def scrape_tokopedia(
    keyword: str,
    db: AsyncSession,
    max_pages: int = 3,
) -> Dict:
    """
    Scrape Tokopedia search results for a keyword.
    Saves results to market_intel_cache.
    """
    start_time = datetime.utcnow()
    all_products = []
    errors = []

    try:
        async with httpx.AsyncClient(timeout=20) as client:
            for page in range(1, max_pages + 1):
                try:
                    params = f"device=desktop&navsource=home&ob=23&page={page}&q={keyword}&related=true&rows=30&source=search&st=product&start={((page - 1) * 30)}"

                    payload = [{
                        "operationName": "SearchProductV5Query",
                        "variables": {"params": params},
                        "query": SEARCH_QUERY,
                    }]

                    response = await client.post(
                        GQL_URL,
                        json=payload,
                        headers=HEADERS,
                    )

                    if response.status_code == 200:
                        data = response.json()
                        products = _parse_products(data, keyword)
                        all_products.extend(products)
                    elif response.status_code == 429:
                        logger.warning(f"Tokopedia rate limited on page {page}")
                        errors.append(f"Page {page}: 429 Rate Limited")
                        break
                    else:
                        logger.warning(f"Tokopedia returned {response.status_code}")
                        errors.append(f"Page {page}: HTTP {response.status_code}")

                except Exception as e:
                    logger.warning(f"Tokopedia page {page} error: {e}")
                    errors.append(f"Page {page}: {str(e)}")

                # Random delay to avoid detection
                await asyncio.sleep(random.uniform(2, 5))

    except Exception as e:
        logger.error(f"Tokopedia scraper failed: {e}")
        errors.append(str(e))

    # Store in database
    records_stored = 0
    if all_products:
        for product in all_products:
            record = MarketIntelCache(
                keyword=keyword.lower(),
                product_id=product.get("id"),
                product_name=product.get("name", "Unknown"),
                price=product.get("price", 0),
                sold_count=product.get("sold_count", 0),
                rating=product.get("rating"),
                shop_name=product.get("shop_name"),
                shop_tier=product.get("shop_tier"),
                shop_city=product.get("shop_city"),
            )
            db.add(record)
            records_stored += 1

        await db.commit()

    # Log the scrape
    duration_ms = int((datetime.utcnow() - start_time).total_seconds() * 1000)
    log = ScrapeLog(
        source="tokopedia",
        status="success" if records_stored > 0 else "error",
        records_count=records_stored,
        error_message="; ".join(errors) if errors else None,
        duration_ms=duration_ms,
    )
    db.add(log)
    await db.commit()

    return {
        "source": "tokopedia",
        "keyword": keyword,
        "status": log.status,
        "records": records_stored,
        "errors": errors,
    }


def _parse_products(data, keyword: str) -> List[Dict]:
    """Parse GraphQL response into flat product dicts."""
    products = []
    try:
        if isinstance(data, list) and len(data) > 0:
            data = data[0]

        search_data = data.get("data", {}).get("searchProductV5", {})
        product_list = search_data.get("data", {}).get("products", [])

        for p in product_list:
            name_lower = p.get("name", "").lower()
            
            # Anti-spam filter
            if any(spam in name_lower for spam in ["case", "sleeve", "tempered", "casing"]):
                continue

            # Parse sold count text like "100+ terjual" → 100
            sold_text = str(p.get("countSold", "0"))
            sold_count = 0
            try:
                sold_count = int("".join(filter(str.isdigit, sold_text)) or "0")
            except ValueError:
                pass

            # Parse price
            price = 0
            price_data = p.get("price", {})
            if isinstance(price_data, dict):
                price = price_data.get("number", 0)
            elif isinstance(price_data, (int, float)):
                price = int(price_data)

            # Basic validation
            if price < 1000:
                continue

            # Shop tier mapping
            shop = p.get("shop", {})
            tier_map = {1: "Official Store", 2: "Power Merchant", 3: "Power Merchant Pro"}
            shop_tier = tier_map.get(shop.get("shopTier"), "Regular")

            products.append({
                "id": str(p.get("id", "")),
                "name": p.get("name", "Unknown"),
                "price": int(price),
                "sold_count": sold_count,
                "rating": float(p.get("rating", 0)),
                "shop_name": shop.get("name"),
                "shop_tier": shop_tier,
                "shop_city": shop.get("city"),
            })
    except Exception as e:
        logger.error(f"Failed to parse Tokopedia products: {e}")

    return products
