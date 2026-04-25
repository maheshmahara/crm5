from sqlalchemy import Column, Integer, String, Numeric, Boolean, Date, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

# ─────────────────────────────────────────────────────────────────────────────
# ERP MODELS
# ─────────────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    username = Column(String(50), unique=True, nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(100))
    role = Column(String(20), default="viewer")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class InputParameter(Base):
    __tablename__ = "input_parameters"
    id = Column(Integer, primary_key=True)
    batch_name = Column(String(100), nullable=False)
    batch_date = Column(Date, default=func.current_date())
    created_by = Column(Integer, ForeignKey("users.id"))
    fresh_cherry_qty = Column(Numeric(12,3), default=0)
    fresh_cherry_price = Column(Numeric(12,2), default=0)
    dry_cherry_qty = Column(Numeric(12,3), default=0)
    dry_cherry_price = Column(Numeric(12,2), default=0)
    parchment_qty = Column(Numeric(12,3), default=0)
    parchment_price = Column(Numeric(12,2), default=0)
    green_bean_qty = Column(Numeric(12,3), default=0)
    green_bean_price = Column(Numeric(12,2), default=0)
    fresh_to_parchment_yield = Column(Numeric(6,4), default=0.30)
    dry_to_green_yield = Column(Numeric(6,4), default=0.50)
    parchment_to_green_yield = Column(Numeric(6,4), default=0.75)
    green_to_roasted_yield = Column(Numeric(6,4), default=0.85)
    cups_per_kg_roasted = Column(Numeric(8,2), default=50)
    transport_cost_per_kg = Column(Numeric(10,2), default=30)
    fresh_processing_cost_per_kg = Column(Numeric(10,2), default=20)
    dry_cleaning_cost_per_kg = Column(Numeric(10,2), default=10)
    hulling_electricity_per_kg = Column(Numeric(10,2), default=25)
    hulling_labour_per_kg = Column(Numeric(10,2), default=10)
    roasting_electricity_per_kg = Column(Numeric(10,2), default=25)
    roasting_labour_per_kg = Column(Numeric(10,2), default=10)
    packaging_cost_per_kg = Column(Numeric(10,2), default=60)
    cafe_variable_cost_per_cup = Column(Numeric(10,2), default=30)
    cup_selling_price = Column(Numeric(10,2), default=130)
    annual_fixed_cost = Column(Numeric(14,2), default=416000)
    status = Column(String(20), default="draft")
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    costing_result = relationship("CostingResult", back_populates="batch", uselist=False)

class Procurement(Base):
    __tablename__ = "procurement"
    id = Column(Integer, primary_key=True)
    batch_id = Column(Integer, ForeignKey("input_parameters.id"))
    source_type = Column(String(20), nullable=False)
    supplier_name = Column(String(100))
    contact_id = Column(Integer, ForeignKey("crm_contacts.id"), nullable=True)
    quantity_kg = Column(Numeric(12,3), nullable=False)
    price_per_kg = Column(Numeric(10,2), nullable=False)
    purchase_date = Column(Date, default=func.current_date())
    invoice_ref = Column(String(50))
    transport_cost = Column(Numeric(12,2), default=0)
    notes = Column(Text)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ProcessingStage(Base):
    __tablename__ = "processing_stages"
    id = Column(Integer, primary_key=True)
    batch_id = Column(Integer, ForeignKey("input_parameters.id"))
    stage = Column(String(30), nullable=False)
    input_qty_kg = Column(Numeric(12,3))
    output_qty_kg = Column(Numeric(12,3))
    actual_yield = Column(Numeric(6,4))
    electricity_cost = Column(Numeric(12,2), default=0)
    labour_cost = Column(Numeric(12,2), default=0)
    other_cost = Column(Numeric(12,2), default=0)
    process_date = Column(Date, default=func.current_date())
    operator_name = Column(String(100))
    notes = Column(Text)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class CostingResult(Base):
    __tablename__ = "costing_results"
    id = Column(Integer, primary_key=True)
    batch_id = Column(Integer, ForeignKey("input_parameters.id"), unique=True)
    source_type = Column(String(20), nullable=False)
    roasted_output_kg = Column(Numeric(12,4))
    cups_produced = Column(Numeric(12,2))
    procurement_cost = Column(Numeric(14,2))
    transport_cost = Column(Numeric(14,2))
    processing_cost = Column(Numeric(14,2))
    hulling_cost = Column(Numeric(14,2))
    roasting_cost = Column(Numeric(14,2))
    packaging_cost = Column(Numeric(14,2))
    total_variable_cost = Column(Numeric(14,2))
    cost_per_roasted_kg = Column(Numeric(12,4))
    coffee_cost_per_cup = Column(Numeric(12,4))
    cup_sales_revenue = Column(Numeric(14,2))
    cafe_variable_cost = Column(Numeric(14,2))
    contribution_before_fixed = Column(Numeric(14,2))
    annual_fixed_cost = Column(Numeric(14,2))
    net_profit = Column(Numeric(14,2))
    net_margin = Column(Numeric(8,6))
    breakeven_cups_per_day = Column(Numeric(10,4))
    calculated_at = Column(DateTime(timezone=True), server_default=func.now())
    batch = relationship("InputParameter", back_populates="costing_result")

class Inventory(Base):
    __tablename__ = "inventory"
    id = Column(Integer, primary_key=True)
    item_type = Column(String(30), nullable=False)
    quantity_kg = Column(Numeric(12,3), default=0)
    location = Column(String(100), default="Main Warehouse")
    batch_ref = Column(String(50))
    last_updated = Column(DateTime(timezone=True), server_default=func.now())
    updated_by = Column(Integer, ForeignKey("users.id"))

class Sale(Base):
    __tablename__ = "sales"
    id = Column(Integer, primary_key=True)
    sale_date = Column(Date, default=func.current_date())
    product_type = Column(String(50), default="cafe_cup")
    quantity_cups = Column(Integer, default=0)
    quantity_kg = Column(Numeric(10,3), default=0)
    unit_price = Column(Numeric(10,2), nullable=False)
    customer_type = Column(String(50), default="retail")
    contact_id = Column(Integer, ForeignKey("crm_contacts.id"), nullable=True)
    order_id = Column(Integer, ForeignKey("crm_orders.id"), nullable=True)
    notes = Column(Text)
    recorded_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Expense(Base):
    __tablename__ = "expenses"
    id = Column(Integer, primary_key=True)
    expense_date = Column(Date, default=func.current_date())
    main_title = Column(String(100), nullable=False)
    sub_title = Column(String(100))
    gl_group = Column(String(50))
    amount = Column(Numeric(14,2), nullable=False)
    batch_id = Column(Integer, ForeignKey("input_parameters.id"))
    reference_no = Column(String(50))
    notes = Column(Text)
    recorded_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

# ─────────────────────────────────────────────────────────────────────────────
# CRM MODELS  — ORDER MATTERS: Contact → Opportunity → Quotation → Order → Task
# ─────────────────────────────────────────────────────────────────────────────

class CRMContact(Base):
    __tablename__ = "crm_contacts"
    id = Column(Integer, primary_key=True)
    type = Column(String(20), nullable=False)
    name = Column(String(150), nullable=False)
    company = Column(String(150))
    phone = Column(String(30))
    email = Column(String(120))
    address = Column(Text)
    region = Column(String(100))
    source_type = Column(String(30))
    avg_quality_score = Column(Numeric(3,1), default=0)
    total_purchased_kg = Column(Numeric(14,3), default=0)
    total_sold_value = Column(Numeric(16,2), default=0)
    preferred_payment = Column(String(50))
    tags = Column(String(255))
    status = Column(String(20), default="active")
    assigned_to = Column(Integer, ForeignKey("users.id"))
    notes = Column(Text)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    # Relationships defined here — back_populates targets are declared on child models
    interactions = relationship("CRMInteraction",   back_populates="contact", cascade="all, delete-orphan")
    opportunities = relationship("CRMOpportunity",  back_populates="contact", cascade="all, delete-orphan")
    orders = relationship("CRMOrder",               back_populates="contact", cascade="all, delete-orphan")
    tasks = relationship(
        "CRMTask",
        back_populates="contact",
        cascade="all, delete-orphan",
        foreign_keys="CRMTask.contact_id",
    )


class CRMInteraction(Base):
    __tablename__ = "crm_interactions"
    id = Column(Integer, primary_key=True)
    contact_id = Column(Integer, ForeignKey("crm_contacts.id"), nullable=False)
    type = Column(String(30), nullable=False)
    direction = Column(String(10), default="out")
    subject = Column(String(200))
    body = Column(Text)
    outcome = Column(String(200))
    follow_up_date = Column(Date)
    interaction_date = Column(DateTime(timezone=True), server_default=func.now())
    logged_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    contact = relationship("CRMContact", back_populates="interactions")


class CRMOpportunity(Base):
    __tablename__ = "crm_opportunities"
    id = Column(Integer, primary_key=True)
    contact_id = Column(Integer, ForeignKey("crm_contacts.id"), nullable=False)
    title = Column(String(200), nullable=False)
    type = Column(String(30), default="sale")
    stage = Column(String(30), default="lead")
    value_rs = Column(Numeric(14,2), default=0)
    probability = Column(Integer, default=20)
    product_type = Column(String(50))
    quantity_kg = Column(Numeric(12,3), default=0)
    expected_close_date = Column(Date)
    actual_close_date = Column(Date)
    lost_reason = Column(String(200))
    assigned_to = Column(Integer, ForeignKey("users.id"))
    created_by = Column(Integer, ForeignKey("users.id"))
    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    contact = relationship("CRMContact", back_populates="opportunities")

    # Both child relationships declared here — classes exist below this point
    quotations = relationship(
        "CRMQuotation",
        back_populates="opportunity",
        cascade="all, delete-orphan",
    )
    tasks = relationship(
        "CRMTask",
        back_populates="opportunity",
        cascade="all, delete-orphan",
        foreign_keys="CRMTask.opportunity_id",
    )


class CRMQuotation(Base):
    __tablename__ = "crm_quotations"
    id = Column(Integer, primary_key=True)
    opportunity_id = Column(Integer, ForeignKey("crm_opportunities.id"), nullable=False)
    contact_id = Column(Integer, ForeignKey("crm_contacts.id"), nullable=False)
    quote_number = Column(String(50), unique=True)
    issue_date = Column(Date, default=func.current_date())
    valid_until = Column(Date)
    status = Column(String(20), default="draft")
    items = Column(JSON, default=list)
    subtotal = Column(Numeric(14,2), default=0)
    discount_pct = Column(Numeric(5,2), default=0)
    tax_pct = Column(Numeric(5,2), default=0)
    total_rs = Column(Numeric(14,2), default=0)
    terms = Column(Text)
    notes = Column(Text)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    opportunity = relationship("CRMOpportunity", back_populates="quotations")


class CRMOrder(Base):
    __tablename__ = "crm_orders"
    id = Column(Integer, primary_key=True)
    contact_id = Column(Integer, ForeignKey("crm_contacts.id"), nullable=False)
    quotation_id = Column(Integer, ForeignKey("crm_quotations.id"), nullable=True)
    order_number = Column(String(50), unique=True)
    order_date = Column(Date, default=func.current_date())
    delivery_date = Column(Date)
    status = Column(String(20), default="pending")
    items = Column(JSON, default=list)
    subtotal = Column(Numeric(14,2), default=0)
    discount_rs = Column(Numeric(12,2), default=0)
    total_rs = Column(Numeric(14,2), default=0)
    payment_status = Column(String(20), default="unpaid")
    payment_date = Column(Date)
    delivery_address = Column(Text)
    notes = Column(Text)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    contact = relationship("CRMContact", back_populates="orders")


class CRMTask(Base):
    __tablename__ = "crm_tasks"
    id = Column(Integer, primary_key=True)
    contact_id = Column(Integer, ForeignKey("crm_contacts.id"), nullable=True)
    opportunity_id = Column(Integer, ForeignKey("crm_opportunities.id"), nullable=True)
    title = Column(String(200), nullable=False)
    description = Column(Text)
    due_date = Column(Date)
    priority = Column(String(10), default="medium")
    status = Column(String(20), default="open")
    assigned_to = Column(Integer, ForeignKey("users.id"))
    created_by = Column(Integer, ForeignKey("users.id"))
    completed_at = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    contact = relationship(
        "CRMContact",
        back_populates="tasks",
        foreign_keys=[contact_id],
    )
    opportunity = relationship(
        "CRMOpportunity",
        back_populates="tasks",
        foreign_keys=[opportunity_id],
    )
