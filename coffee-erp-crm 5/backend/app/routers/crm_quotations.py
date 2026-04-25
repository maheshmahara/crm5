from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import date
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

class QuotationCreate(BaseModel):
    opportunity_id: int
    contact_id: int
    valid_until: Optional[date] = None
    status: str = "draft"
    items: List[Any] = []
    subtotal: float = 0
    discount_pct: float = 0
    tax_pct: float = 0
    total_rs: float = 0
    terms: Optional[str] = None
    notes: Optional[str] = None

def _gen_quote_number(db):
    count = db.query(models.CRMQuotation).count()
    return f"QT-{date.today().year}-{count+1:04d}"

@router.get("/")
def list_quotations(contact_id: Optional[int] = None, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    q = db.query(models.CRMQuotation)
    if contact_id: q = q.filter(models.CRMQuotation.contact_id == contact_id)
    return q.order_by(models.CRMQuotation.created_at.desc()).all()

@router.post("/")
def create_quotation(data: QuotationCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = models.CRMQuotation(**data.dict(), quote_number=_gen_quote_number(db), created_by=current_user.id)
    db.add(r); db.commit(); db.refresh(r)
    return r

@router.get("/{quot_id}")
def get_quotation(quot_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMQuotation).filter(models.CRMQuotation.id == quot_id).first()
    if not r: raise HTTPException(404, "Not found")
    return r

@router.put("/{quot_id}")
def update_quotation(quot_id: int, data: QuotationCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMQuotation).filter(models.CRMQuotation.id == quot_id).first()
    if not r: raise HTTPException(404, "Not found")
    for k, v in data.dict().items(): setattr(r, k, v)
    db.commit(); db.refresh(r)
    return r

@router.patch("/{quot_id}/status")
def update_status(quot_id: int, status: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMQuotation).filter(models.CRMQuotation.id == quot_id).first()
    if not r: raise HTTPException(404, "Not found")
    r.status = status
    db.commit(); db.refresh(r)
    return r

@router.delete("/{quot_id}")
def delete_quotation(quot_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMQuotation).filter(models.CRMQuotation.id == quot_id).first()
    if not r: raise HTTPException(404, "Not found")
    db.delete(r); db.commit()
    return {"message": "Deleted"}
