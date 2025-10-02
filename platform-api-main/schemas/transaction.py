from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, HttpUrl


class TransactionItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)  # This allows the model to be created from attributes directly

    id: str
    product_id: str
    business_id: str
    user_id: str
    transaction_type: str  # Either "buy" or "sell"
    price_amount: float
    currency: str = "USD"
    transaction_timestamp: datetime
    notes: Optional[str] = None
    condition: str
    size: Optional[str] = None
    colorway: Optional[str] = None
    color: Optional[str] = None
    box_papers: Optional[bool] = None
    dust_bag: Optional[bool] = None
