from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import date
from app.database import get_db
from app import models
from app.auth import get_current_user

router = APIRouter()

class OrderCreate(BaseModel):
    contact_id: int
    quotation_id: Optional[int] = None
    order_date: Optional[date] = None
    delivery_date: Optional[date] = None
    status: str = "pending"
    items: List[Any] = []
    subtotal: float = 0
    discount_rs: float = 0
    total_rs: float = 0
    payment_status: str = "unpaid"
    payment_date: Optional[date] = None
    delivery_address: Optional[str] = None
    notes: Optional[str] = None

def _gen_order_number(db):
    count = db.query(models.CRMOrder).count()
    return f"ORD-{date.today().year}-{count+1:04d}"

@router.get("/")
def list_orders(contact_id: Optional[int] = None, status: Optional[str] = None, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    q = db.query(models.CRMOrder)
    if contact_id: q = q.filter(models.CRMOrder.contact_id == contact_id)
    if status: q = q.filter(models.CRMOrder.status == status)
    return q.order_by(models.CRMOrder.order_date.desc()).all()

@router.post("/")
def create_order(data: OrderCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = models.CRMOrder(**data.dict(), order_number=_gen_order_number(db), created_by=current_user.id)
    db.add(r); db.commit(); db.refresh(r)
    return r

@router.get("/{order_id}")
def get_order(order_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOrder).filter(models.CRMOrder.id == order_id).first()
    if not r: raise HTTPException(404, "Not found")
    return r

@router.put("/{order_id}")
def update_order(order_id: int, data: OrderCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOrder).filter(models.CRMOrder.id == order_id).first()
    if not r: raise HTTPException(404, "Not found")
    for k, v in data.dict().items(): setattr(r, k, v)
    db.commit(); db.refresh(r)
    return r

@router.patch("/{order_id}/status")
def update_status(order_id: int, status: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOrder).filter(models.CRMOrder.id == order_id).first()
    if not r: raise HTTPException(404, "Not found")
    r.status = status
    db.commit(); db.refresh(r)
    return r

@router.delete("/{order_id}")
def delete_order(order_id: int, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    r = db.query(models.CRMOrder).filter(models.CRMOrder.id == order_id).first()
    if not r: raise HTTPException(404, "Not found")
    db.delete(r); db.commit()
    return {"message": "Deleted"}
