# models/user.py
from datetime import datetime
from typing import Optional

from sqlalchemy import JSON, Boolean, DateTime, String
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class User(Base):
    __tablename__ = "users"

    # Using Firebase UID as primary key (VARCHAR(28) as specified in your design)
    user_id: Mapped[str] = mapped_column(String(28), primary_key=True, index=True)
    business_id: Mapped[str] = mapped_column(String(28), index=True)  # FK to Business.business_id
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    name: Mapped[Optional[str]] = mapped_column(String(50), nullable=False)
    email: Mapped[Optional[str]] = mapped_column(String(100), nullable=False)
    # created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    # updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
