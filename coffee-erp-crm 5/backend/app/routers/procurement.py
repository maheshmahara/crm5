from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import date
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

class ProcurementCreate(BaseModel):
    batch_id: Optional[int] = None
    source_type: str
    supplier_name: Optional[str] = None
    quantity_kg: float
    price_per_kg: float
    purchase_date: Optional[date] = None
    invoice_ref: Optional[str] = None
    transport_cost: float = 0
    notes: Optional[str] = None

@router.get("/")
def list_procurement(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return db.query(models.Procurement).order_by(models.Procurement.created_at.desc()).all()

@router.post("/")
def create_procurement(data: ProcurementCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    record = models.Procurement(**data.dict(), created_by=current_user.id)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record

@router.get("/{record_id}")
def get_procurement(record_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.Procurement).filter(models.Procurement.id == record_id).first()
    if not r:
        raise HTTPException(404, "Not found")
    return r

@router.delete("/{record_id}")
def delete_procurement(record_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.Procurement).filter(models.Procurement.id == record_id).first()
    if not r:
        raise HTTPException(404, "Not found")
    db.delete(r)
    db.commit()
    return {"message": "Deleted"}
