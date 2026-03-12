"""
SeMarket — models/ml_model.py
ML model version registry
"""

from datetime import datetime
from sqlalchemy import String, Float, Boolean, DateTime, Integer, JSON
from sqlalchemy.orm import Mapped, mapped_column
from database import Base


class MLModel(Base):
    __tablename__ = "ml_models"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    model_version: Mapped[str] = mapped_column(String(20), unique=True, nullable=False)
    model_type: Mapped[str] = mapped_column(String(50), default="prophet")
    accuracy_score: Mapped[float] = mapped_column(Float, nullable=True)  # MAPE
    last_retrained: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False)
    metadata_json: Mapped[dict] = mapped_column(JSON, nullable=True)

    def __repr__(self):
        return f"<MLModel({self.model_version}, MAPE={self.accuracy_score}, active={self.is_active})>"
