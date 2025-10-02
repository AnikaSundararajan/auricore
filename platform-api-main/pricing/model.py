from decimal import Decimal
from typing import Optional, Dict, Any, List
from datetime import datetime
import json

class Product:
    """Product model for DynamoDB operations"""
    
    def __init__(self, id: str, product_id: str, url: str, created_at: str, 
                 price: Optional[Decimal] = None, **kwargs):
        self.id = id
        self.product_id = product_id
        self.url = url
        self.created_at = created_at
        self.price = price
        # Store any additional attributes
        self.additional_attributes = kwargs
    
    @classmethod
    def from_dynamodb_item(cls, item: Dict[str, Any]) -> 'Product':
        """Create Product instance from DynamoDB item"""
        return cls(
            id=item.get('id'),
            product_id=item.get('product_id'),
            url=item.get('url'),
            created_at=item.get('created_at'),
            price=item.get('price'),
            **{k: v for k, v in item.items() if k not in ['id', 'product_id', 'url', 'created_at', 'price']}
        )
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert Product instance to dictionary"""
        result = {
            'id': self.id,
            'product_id': self.product_id,
            'url': self.url,
            'created_at': self.created_at
        }
        
        if self.price is not None:
            result['price'] = float(self.price) if isinstance(self.price, Decimal) else self.price
            
        # Add additional attributes
        result.update(self.additional_attributes)
        
        return result
    
    def to_json(self) -> str:
        """Convert Product instance to JSON string"""
        return json.dumps(self.to_dict(), default=str)

class PricingStats:
    """Model for pricing statistics"""
    
    def __init__(self, product_id: str, average_price: Decimal, 
                 min_price: Decimal, max_price: Decimal, 
                 price_count: int, last_updated: str):
        self.product_id = product_id
        self.average_price = average_price
        self.min_price = min_price
        self.max_price = max_price
        self.price_count = price_count
        self.last_updated = last_updated
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert PricingStats instance to dictionary"""
        return {
            'product_id': self.product_id,
            'average_price': float(self.average_price),
            'min_price': float(self.min_price),
            'max_price': float(self.max_price),
            'price_count': self.price_count,
            'last_updated': self.last_updated
        }
    
    def to_json(self) -> str:
        """Convert PricingStats instance to JSON string"""
        return json.dumps(self.to_dict(), default=str)

class ProductPriceHistory:
    """Model for product price history"""
    
    def __init__(self, product_id: str, prices: List[Dict[str, Any]]):
        self.product_id = product_id
        self.prices = prices
    
    def to_dict(self) -> Dict[str, Any]:
        """Convert ProductPriceHistory instance to dictionary"""
        return {
            'product_id': self.product_id,
            'prices': [
                {
                    'price': float(price['price']) if isinstance(price['price'], Decimal) else price['price'],
                    'created_at': price['created_at'],
                    'url': price.get('url', '')
                }
                for price in self.prices
            ]
        }
    
    def to_json(self) -> str:
        """Convert ProductPriceHistory instance to JSON string"""
        return json.dumps(self.to_dict(), default=str)