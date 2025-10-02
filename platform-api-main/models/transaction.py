from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, Numeric, String, text
from sqlalchemy.orm import Mapped, mapped_column

from .base import Base


class Transaction(Base):
    __tablename__ = "transactions"

    id: Mapped[str] = mapped_column(
        String(40), primary_key=True, index=True, server_default=text("gen_random_uuid()::varchar")
    )
    # product_id: Mapped[int] = mapped_column(Integer, ForeignKey("products.id"))
    # business_id: Mapped[int] = mapped_column(Integer, ForeignKey("businesses.id"))
    # Currently I'm not using ForeignKey constraints for simplicity and because we have yet to integrate with the other
    # models.
    product_id: Mapped[str] = mapped_column(String(40))
    business_id: Mapped[str] = mapped_column(String(40))
    user_id: Mapped[str] = mapped_column(String(40))
    transaction_type: Mapped[str] = mapped_column(String(10))  # Either "buy" or "sell"
    price_amount: Mapped[float] = mapped_column(Numeric(12, 2))
    currency: Mapped[str] = mapped_column(String(3), default="USD")  # there will be a whitelist
    transaction_timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    condition: Mapped[str] = mapped_column(String(50))
    size: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    colorway: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    color: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    box_papers: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    dust_bag: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
