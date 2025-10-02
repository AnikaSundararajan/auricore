from typing import Optional

from pydantic import BaseModel, HttpUrl


class UserItem(BaseModel):
    # I just copied this from the Product model as a placeholder.
    # You can modify it according to your actual User model requirements.

    title: str
    listing_price: str
    currency: Optional[str] = "USD"
    url: HttpUrl
    image_url: Optional[HttpUrl]
    condition: Optional[str] = "Unknown"
    seller: Optional[str] = "Unknown"
    shipping: Optional[str] = "Varies"
    location: Optional[str] = "Unknown"
    top_rated: Optional[bool] = False
    source: str
    original_price: Optional[str]
    discount: Optional[str]

    class Config:
        orm_mode = True
