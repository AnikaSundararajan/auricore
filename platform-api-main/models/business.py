# models/business.py
from datetime import datetime
from typing import List, Optional

from sqlalchemy import String, JSON, DateTime, ARRAY
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import Mapped, mapped_column

Base = declarative_base()


class Business(Base):
    __tablename__ = "businesses"

    business_id: Mapped[str] = mapped_column(String(28), primary_key=True, index=True)
    busn_name: Mapped[str] = mapped_column(String(50))
    admin: Mapped[str] = mapped_column(String(28))  # Firebase UID of admin user
    busn_pin: Mapped[Optional[str]] = mapped_column(String(30))  # NEW: optional pin

    employees: Mapped[List[str]] = mapped_column(ARRAY(String))
    transactions: Mapped[List[str]] = mapped_column(ARRAY(String))
    watching: Mapped[List[str]] = mapped_column(ARRAY(String))
