from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from pydantic import BaseModel
from typing import Optional, List
from datetime import date
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

class ContactCreate(BaseModel):
    type: str
    name: str
    company: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    address: Optional[str] = None
    region: Optional[str] = None
    source_type: Optional[str] = None
    avg_quality_score: float = 0
    preferred_payment: Optional[str] = None
    tags: Optional[str] = None
    status: str = "active"
    assigned_to: Optional[int] = None
    notes: Optional[str] = None

@router.get("/")
def list_contacts(
    type: Optional[str] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user)
):
    q = db.query(models.CRMContact)
    if type:
        q = q.filter(models.CRMContact.type == type)
    if status:
        q = q.filter(models.CRMContact.status == status)
    if search:
        q = q.filter(or_(
            models.CRMContact.name.ilike(f"%{search}%"),
            models.CRMContact.company.ilike(f"%{search}%"),
            models.CRMContact.phone.ilike(f"%{search}%"),
            models.CRMContact.region.ilike(f"%{search}%"),
        ))
    return q.order_by(models.CRMContact.name).all()

@router.post("/")
def create_contact(data: ContactCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    c = models.CRMContact(**data.dict(), created_by=current_user.id)
    db.add(c); db.commit(); db.refresh(c)
    return c

@router.get("/stats")
def contact_stats(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    total = db.query(func.count(models.CRMContact.id)).scalar()
    suppliers = db.query(func.count(models.CRMContact.id)).filter(models.CRMContact.type == "supplier").scalar()
    customers = db.query(func.count(models.CRMContact.id)).filter(models.CRMContact.type == "customer").scalar()
    leads = db.query(func.count(models.CRMContact.id)).filter(models.CRMContact.type == "lead").scalar()
    return {"total": total, "suppliers": suppliers, "customers": customers, "leads": leads}

@router.get("/{contact_id}")
def get_contact(contact_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    c = db.query(models.CRMContact).filter(models.CRMContact.id == contact_id).first()
    if not c: raise HTTPException(404, "Contact not found")
    return c

@router.put("/{contact_id}")
def update_contact(contact_id: int, data: ContactCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    c = db.query(models.CRMContact).filter(models.CRMContact.id == contact_id).first()
    if not c: raise HTTPException(404, "Not found")
    for k, v in data.dict().items():
        setattr(c, k, v)
    db.commit(); db.refresh(c)
    return c

@router.delete("/{contact_id}")
def delete_contact(contact_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    c = db.query(models.CRMContact).filter(models.CRMContact.id == contact_id).first()
    if not c: raise HTTPException(404, "Not found")
    db.delete(c); db.commit()
    return {"message": "Deleted"}

@router.get("/{contact_id}/timeline")
def contact_timeline(contact_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    interactions = db.query(models.CRMInteraction).filter(models.CRMInteraction.contact_id == contact_id).order_by(models.CRMInteraction.interaction_date.desc()).all()
    tasks = db.query(models.CRMTask).filter(models.CRMTask.contact_id == contact_id).order_by(models.CRMTask.created_at.desc()).all()
    opportunities = db.query(models.CRMOpportunity).filter(models.CRMOpportunity.contact_id == contact_id).order_by(models.CRMOpportunity.created_at.desc()).all()
    orders = db.query(models.CRMOrder).filter(models.CRMOrder.contact_id == contact_id).order_by(models.CRMOrder.order_date.desc()).all()
    procurement = db.query(models.Procurement).filter(models.Procurement.contact_id == contact_id).order_by(models.Procurement.purchase_date.desc()).all()
    return {
        "interactions": interactions,
        "tasks": tasks,
        "opportunities": opportunities,
        "orders": orders,
        "procurement": procurement,
    }
