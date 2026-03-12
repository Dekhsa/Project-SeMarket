"""
SeMarket — config.py
Application settings loaded from environment
"""

from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./semarket.db"

    # JWT
    SECRET_KEY: str = "semarket-secret-key-change-in-production-2026"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours

    # Scraper URLs
    BI_PIHPS_BASE_URL: str = "https://hargapangan.id"
    TOKOPEDIA_GQL_URL: str = "https://gql.tokopedia.com/graphql/SearchProductQueryV5"

    # App
    APP_NAME: str = "SeMarket"
    DEBUG: bool = True

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
