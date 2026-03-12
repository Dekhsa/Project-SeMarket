"""
SeMarket — seed.py
Seed demo data for development & testing
"""

import asyncio
import random
import math
from datetime import datetime, timedelta, date
from sqlalchemy.ext.asyncio import AsyncSession

from database import AsyncSessionLocal, init_db
from models.user import User
from models.commodity_price import CommodityPrice
from models.market_intel import MarketIntelCache
from models.ml_model import MLModel
from models.scrape_log import ScrapeLog
from services.auth_service import hash_password


# ─── Reference Data ───────────────────────────────────────────────

COMMODITIES = [
    ("1", "Beras"),
    ("9", "Bawang Merah"),
    ("10", "Bawang Putih"),
    ("11", "Cabai Merah"),
    ("12", "Cabai Rawit"),
    ("7", "Daging Ayam"),
    ("8", "Telur Ayam"),
    ("3", "Minyak Goreng"),
    ("2", "Gula Pasir"),
    ("6", "Daging Sapi"),
]

PROVINCES = [
    ("31", "DKI Jakarta", -6.2088, 106.8456),
    ("32", "Jawa Barat", -6.9039, 107.6186),
    ("33", "Jawa Tengah", -7.1509, 110.1403),
    ("34", "DI Yogyakarta", -7.7956, 110.3695),
    ("35", "Jawa Timur", -7.5361, 112.2384),
    ("36", "Banten", -6.4058, 106.0640),
    ("51", "Bali", -8.4095, 115.1889),
    ("12", "Sumatera Utara", 2.1154, 99.5451),
    ("13", "Sumatera Barat", -0.7399, 100.8000),
    ("73", "Sulawesi Selatan", -3.6688, 119.9741),
]

BASE_PRICES = {
    "1": 13500,   # Beras
    "9": 34000,   # Bawang Merah
    "10": 42000,  # Bawang Putih
    "11": 55000,  # Cabai Merah
    "12": 65000,  # Cabai Rawit
    "7": 35000,   # Daging Ayam
    "8": 28000,   # Telur Ayam
    "3": 18000,   # Minyak Goreng
    "2": 16500,   # Gula Pasir
    "6": 130000,  # Daging Sapi
}

MARKET_INTEL_PRODUCTS = {
    "sambal": [
        ("Sambal Roa Premium Khas Manado 200ml", 45000, 2400, "Toko Sambal Nusantara", "Official Store", "Jakarta"),
        ("Sambal Matah Bali Fresh 150ml", 32000, 1800, "Rasa Bali Official", "Power Merchant", "Denpasar"),
        ("Sambal Ijo Padang Asli 250ml", 38000, 1500, "Dapur Minang Asli", "Power Merchant", "Padang"),
        ("Sambal Bu Rudy Surabaya Original", 42000, 5600, "Sambal Bu Rudy", "Official Store", "Surabaya"),
        ("Sambal Bawang Crispy Homemade", 28000, 980, "Pawon Jawa Store", "Regular", "Solo"),
        ("Sambal Terasi Pedas Nusantara", 25000, 1200, "Warung Digital Medan", "Regular", "Medan"),
        ("Sambal Cumi Asin Premium", 48000, 890, "Makassar Food Corner", "Power Merchant", "Makassar"),
        ("Sambal Bajak Jawa Timur 300ml", 30000, 2100, "Pawon Jawa Store", "Regular", "Surabaya"),
        ("Sambal Dabu-Dabu Manado Fresh", 35000, 760, "Toko Sambal Nusantara", "Official Store", "Jakarta"),
        ("Sambal Rawit Hijau Super Pedas", 22000, 3200, "Keripik Ibu Dapur", "Power Merchant", "Bandung"),
    ],
    "keripik": [
        ("Keripik Singkong Pedas Level 5", 18000, 4200, "Keripik Ibu Dapur", "Power Merchant", "Bandung"),
        ("Keripik Tempe Krispy Gurih 200g", 15000, 3800, "Pawon Jawa Store", "Regular", "Solo"),
        ("Keripik Pisang Aneka Rasa 250g", 20000, 2900, "Oleh-Oleh Khas Jogja", "Power Merchant", "Yogyakarta"),
        ("Keripik Kentang Balado 150g", 25000, 2100, "Bumbu Masak Sejati", "Regular", "Surabaya"),
        ("Keripik Bayam Crispy 100g", 22000, 1500, "Rempah Jaya Store", "Regular", "Semarang"),
        ("Keripik Pare Crispy Sehat", 16000, 980, "Warung Digital Medan", "Regular", "Medan"),
        ("Keripik Usus Ayam Krispy", 28000, 1800, "Makassar Food Corner", "Power Merchant", "Makassar"),
        ("Kripik Basreng Pedas Daun Jeruk", 12000, 5200, "Keripik Ibu Dapur", "Power Merchant", "Bandung"),
    ],
    "bumbu": [
        ("Bumbu Rendang Instan Original 100g", 22000, 3200, "Bumbu Masak Sejati", "Regular", "Surabaya"),
        ("Bumbu Nasi Goreng Spesial 50g", 8000, 4500, "Rempah Jaya Store", "Regular", "Semarang"),
        ("Bumbu Soto Betawi Premium 80g", 15000, 2100, "Rempah Jaya Store", "Regular", "Semarang"),
        ("Bumbu Gulai Padang Asli 100g", 18000, 1800, "Dapur Minang Asli", "Power Merchant", "Padang"),
        ("Bumbu Rawon Hitam Jawa Timur", 20000, 1500, "Pawon Jawa Store", "Regular", "Solo"),
        ("Bumbu Opor Ayam Instan 75g", 12000, 2800, "Bumbu Masak Sejati", "Regular", "Surabaya"),
    ],
    "kopi": [
        ("Kopi Bubuk Toraja Premium 200g", 65000, 1200, "Kalimantan Spice House", "Regular", "Banjarmasin"),
        ("Kopi Arabika Gayo Aceh 250g", 85000, 980, "Warung Digital Medan", "Regular", "Medan"),
        ("Kopi Robusta Lampung 500g", 45000, 2100, "Rempah Jaya Store", "Regular", "Semarang"),
        ("Kopi Luwak Bali Premium 100g", 120000, 450, "Rasa Bali Official", "Power Merchant", "Denpasar"),
        ("Kopi Tubruk Khas Jawa 300g", 35000, 3200, "Pawon Jawa Store", "Regular", "Solo"),
    ],
    "frozen food": [
        ("Nugget Ayam Kampung 500g", 35000, 2800, "Bumbu Masak Sejati", "Regular", "Surabaya"),
        ("Dimsum Mix Premium 300g", 42000, 1900, "Toko Sambal Nusantara", "Official Store", "Jakarta"),
        ("Bakso Ikan Tenggiri 400g", 38000, 1500, "Makassar Food Corner", "Power Merchant", "Makassar"),
        ("Lumpia Semarang Frozen 500g", 30000, 2400, "Rempah Jaya Store", "Regular", "Semarang"),
        ("Siomay Bandung Premium 350g", 32000, 2100, "Keripik Ibu Dapur", "Power Merchant", "Bandung"),
    ],
}


async def seed_data():
    """Seed all demo data into the database."""
    await init_db()

    async with AsyncSessionLocal() as db:
        print("🌱 Seeding SeMarket database...")

        # ─── 1. Users ────────────────────────
        print("  👤 Creating demo users...")
        users = [
            User(username="petani_demo", full_name="Ahmad Petani", password_hash=hash_password("password123"), role="petani"),
            User(username="petani_jawa", full_name="Budi Tani Jawa", password_hash=hash_password("password123"), role="petani"),
            User(username="petani_bali", full_name="Made Tani Bali", password_hash=hash_password("password123"), role="petani"),
            User(username="umkm_demo", full_name="Siti UMKM", password_hash=hash_password("password123"), role="umkm"),
            User(username="umkm_store1", full_name="Toko Sambal Ibu Ani", password_hash=hash_password("password123"), role="umkm"),
            User(username="umkm_food", full_name="CV Frozen Jaya", password_hash=hash_password("password123"), role="umkm"),
            User(username="admin_demo", full_name="Admin Super", password_hash=hash_password("admin123"), role="admin"),
        ]
        for u in users:
            db.add(u)

        await db.commit()
        print(f"    ✅ {len(users)} users created")

        # ─── 2. Commodity Prices (60 days) ───
        print("  📊 Generating commodity price data (60 days × 10 commodities × 10 provinces)...")
        price_count = 0
        today = date.today()

        for day_offset in range(60):
            d = today - timedelta(days=day_offset)
            for com_id, com_name in COMMODITIES:
                base = BASE_PRICES[com_id]
                for prov_id, prov_name, _, _ in PROVINCES:
                    # Add regional variation (±15%) and daily noise
                    regional_factor = 1.0 + (hash(f"{prov_id}{com_id}") % 30 - 15) / 100
                    daily_noise = random.uniform(-0.03, 0.03)
                    seasonal = math.sin(day_offset / 10) * 0.05
                    price = int(base * regional_factor * (1 + daily_noise + seasonal))

                    db.add(CommodityPrice(
                        commodity_id=com_id,
                        commodity_name=com_name,
                        province_id=prov_id,
                        province_name=prov_name,
                        price=price,
                        date_observed=d,
                    ))
                    price_count += 1

            if day_offset % 20 == 0:
                await db.commit()  # Batch commit

        await db.commit()
        print(f"    ✅ {price_count} price records created")

        # ─── 3. Market Intel Cache ───────────
        print("  🏪 Seeding market intel products...")
        mi_count = 0
        for keyword, products in MARKET_INTEL_PRODUCTS.items():
            for name, price, sold, shop, tier, city in products:
                db.add(MarketIntelCache(
                    keyword=keyword,
                    product_id=f"TKP-{random.randint(100000, 999999)}",
                    product_name=name,
                    price=price,
                    sold_count=sold,
                    rating=round(random.uniform(3.5, 5.0), 1),
                    shop_name=shop,
                    shop_tier=tier,
                    shop_city=city,
                ))
                mi_count += 1

        await db.commit()
        print(f"    ✅ {mi_count} products across {len(MARKET_INTEL_PRODUCTS)} keywords")

        # ─── 4. ML Models ────────────────────
        print("  🤖 Seeding ML model history...")
        models = [
            MLModel(model_version="v1.0", model_type="prophet", accuracy_score=14.2, last_retrained=datetime.utcnow() - timedelta(days=60), is_active=False),
            MLModel(model_version="v1.5", model_type="prophet", accuracy_score=12.5, last_retrained=datetime.utcnow() - timedelta(days=45), is_active=False),
            MLModel(model_version="v2.0", model_type="prophet", accuracy_score=10.8, last_retrained=datetime.utcnow() - timedelta(days=30), is_active=False),
            MLModel(model_version="v2.1", model_type="prophet", accuracy_score=11.2, last_retrained=datetime.utcnow() - timedelta(days=17), is_active=False),
            MLModel(model_version="v2.2", model_type="prophet", accuracy_score=9.1, last_retrained=datetime.utcnow() - timedelta(days=10), is_active=False),
            MLModel(model_version="v2.3", model_type="prophet", accuracy_score=8.4, last_retrained=datetime.utcnow() - timedelta(days=3), is_active=True),
        ]
        for m in models:
            db.add(m)
        await db.commit()
        print(f"    ✅ {len(models)} model versions (v2.3 active)")

        # ─── 5. Scrape Logs ──────────────────
        print("  📋 Seeding scrape logs...")
        log_count = 0
        for day_offset in range(30):
            dt = datetime.utcnow() - timedelta(days=day_offset, hours=random.randint(0, 12))
            # BI PIHPS daily scrape
            db.add(ScrapeLog(
                source="bi_pihps",
                status="success" if random.random() > 0.1 else "error",
                records_count=random.randint(80, 100),
                error_message=None if random.random() > 0.1 else "Connection timeout",
                duration_ms=random.randint(800, 3000),
                created_at=dt,
            ))
            log_count += 1

            # Tokopedia scrapes (2-3 per day)
            for _ in range(random.randint(2, 3)):
                dt2 = dt + timedelta(hours=random.randint(1, 8))
                db.add(ScrapeLog(
                    source="tokopedia",
                    status="success" if random.random() > 0.15 else "error",
                    records_count=random.randint(20, 90),
                    error_message=None if random.random() > 0.15 else "429 Too Many Requests",
                    duration_ms=random.randint(2000, 8000),
                    created_at=dt2,
                ))
                log_count += 1

        await db.commit()
        print(f"    ✅ {log_count} scrape log entries")

        print("\n🎉 Seeding complete!")
        print("   Demo credentials:")
        print("   - Petani: petani_demo / password123")
        print("   - UMKM:   umkm_demo / password123")
        print("   - Admin:  admin_demo / admin123")


if __name__ == "__main__":
    asyncio.run(seed_data())
