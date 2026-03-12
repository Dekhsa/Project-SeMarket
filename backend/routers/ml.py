"""
SeMarket — routers/ml.py
ML model management endpoints for Admin role
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from typing import List
from datetime import datetime

from database import get_db
from models.user import User
from models.ml_model import MLModel
from schemas.ml_model import MLModelResponse
from middleware.auth_middleware import require_role

router = APIRouter(prefix="/api/ml", tags=["ML Models"])


@router.get("/models", response_model=List[MLModelResponse])
async def list_models(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """List all ML model versions."""
    result = await db.execute(
        select(MLModel).order_by(desc(MLModel.last_retrained))
    )
    return [MLModelResponse.model_validate(m) for m in result.scalars().all()]


@router.get("/active", response_model=MLModelResponse)
async def get_active_model(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin", "petani")),
):
    """Get the currently active ML model."""
    result = await db.execute(
        select(MLModel).where(MLModel.is_active == True)
    )
    model = result.scalar_one_or_none()

    if not model:
        # Return a default "no model" response
        return MLModelResponse(
            id=0,
            model_version="none",
            model_type="prophet",
            accuracy_score=None,
            last_retrained=None,
            is_active=False,
        )

    return MLModelResponse.model_validate(model)


from fastapi import BackgroundTasks
from services.ml_service import run_model_retraining_task

@router.post("/retrain")
async def trigger_retrain(
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """
    Trigger Prophet model retraining in the background.
    """
    # Get current active model to determine next version
    result = await db.execute(
        select(MLModel).order_by(desc(MLModel.id)).limit(1)
    )
    latest = result.scalar_one_or_none()

    if latest:
        try:
            major, minor = latest.model_version.lstrip("v").split(".")
            new_version = f"v{major}.{int(minor) + 1}"
        except Exception:
            new_version = f"v{(latest.id or 0) + 1}.0"
    else:
        new_version = "v1.0"

    # Deactivate all existing
    existing = await db.execute(select(MLModel).where(MLModel.is_active == True))
    for m in existing.scalars().all():
        m.is_active = False

    # Create new model entry with "training" status
    new_model = MLModel(
        model_version=new_version,
        model_type="prophet",
        accuracy_score=None,  # Will be updated when prediction finishes
        last_retrained=datetime.utcnow(),
        is_active=True,
        metadata_json={
            "trigger": "manual", 
            "user": user.username,
            "status": "training"
        },
    )
    db.add(new_model)
    await db.commit()

    # Launch background task
    background_tasks.add_task(run_model_retraining_task, new_version, user.username)

    return {
        "message": f"Training model {new_version} dimulai di background.",
        "model_version": new_version,
        "status": "training",
    }
