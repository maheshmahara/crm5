from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import Optional
from datetime import date
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

STAGES = ["lead","qualified","proposal","negotiation","won","lost"]

class OpportunityCreate(BaseModel):
    contact_id: int
    title: str
    type: str = "sale"
    stage: str = "lead"
    value_rs: float = 0
    probability: int = 20
    product_type: Optional[str] = None
    quantity_kg: float = 0
    expected_close_date: Optional[date] = None
    lost_reason: Optional[str] = None
    assigned_to: Optional[int] = None
    notes: Optional[str] = None

@router.get("/")
def list_opportunities(
    stage: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    q = db.query(models.CRMOpportunity)
    if stage: q = q.filter(models.CRMOpportunity.stage == stage)
    return q.order_by(models.CRMOpportunity.updated_at.desc()).all()

@router.get("/pipeline")
def pipeline_summary(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    rows = db.query(
        models.CRMOpportunity.stage,
        func.count(models.CRMOpportunity.id).label("count"),
        func.sum(models.CRMOpportunity.value_rs).label("total_value"),
    ).group_by(models.CRMOpportunity.stage).all()
    stage_map = {r.stage: {"count": r.count, "total_value": float(r.total_value or 0)} for r in rows}
    return [{"stage": s, **stage_map.get(s, {"count": 0, "total_value": 0})} for s in STAGES]

@router.post("/")
def create_opportunity(data: OpportunityCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = models.CRMOpportunity(**data.dict(), created_by=current_user.id)
    db.add(r); db.commit(); db.refresh(r)
    return r

@router.get("/{opp_id}")
def get_opportunity(opp_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOpportunity).filter(models.CRMOpportunity.id == opp_id).first()
    if not r: raise HTTPException(404, "Not found")
    return r

@router.put("/{opp_id}")
def update_opportunity(opp_id: int, data: OpportunityCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOpportunity).filter(models.CRMOpportunity.id == opp_id).first()
    if not r: raise HTTPException(404, "Not found")
    for k, v in data.dict().items(): setattr(r, k, v)
    db.commit(); db.refresh(r)
    return r

@router.patch("/{opp_id}/stage")
def move_stage(opp_id: int, stage: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOpportunity).filter(models.CRMOpportunity.id == opp_id).first()
    if not r: raise HTTPException(404, "Not found")
    r.stage = stage
    if stage == "won": r.probability = 100
    elif stage == "lost": r.probability = 0
    db.commit(); db.refresh(r)
    return r

@router.delete("/{opp_id}")
def delete_opportunity(opp_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOpportunity).filter(models.CRMOpportunity.id == opp_id).first()
    if not r: raise HTTPException(404, "Not found")
    db.delete(r); db.commit()
    return {"message": "Deleted"}
