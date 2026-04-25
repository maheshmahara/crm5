from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

class InteractionCreate(BaseModel):
    contact_id: int
    type: str
    direction: str = "out"
    subject: Optional[str] = None
    body: Optional[str] = None
    outcome: Optional[str] = None
    follow_up_date: Optional[date] = None

@router.get("/")
def list_interactions(contact_id: Optional[int] = None, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    q = db.query(models.CRMInteraction)
    if contact_id:
        q = q.filter(models.CRMInteraction.contact_id == contact_id)
    return q.order_by(models.CRMInteraction.interaction_date.desc()).limit(200).all()

@router.post("/")
def log_interaction(data: InteractionCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = models.CRMInteraction(**data.dict(), logged_by=current_user.id)
    db.add(r); db.commit(); db.refresh(r)
    return r

@router.delete("/{interaction_id}")
def delete_interaction(interaction_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMInteraction).filter(models.CRMInteraction.id == interaction_id).first()
    if not r: raise HTTPException(404, "Not found")
    db.delete(r); db.commit()
    return {"message": "Deleted"}
