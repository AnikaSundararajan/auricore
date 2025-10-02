# api/products/model.py
from datetime import datetime
from typing import Optional, List, Dict, Any
from dataclasses import dataclass
from decimal import Decimal


@dataclass
class Product:
    """Product model for FinalProductsTable"""
    product_id: str
    model: str
    created_at: datetime
    colorway: str
    source_url: str
    original_product_name: str
    slug: str
    brand: str
    ai_confidence: float
    collaborator: str
    source_domain: str
    gender: str
    display_name: str
    updated_at: datetime
    embedding_generated: bool
    serp_confidence: float
    source_scores: Dict[str, Any]
    category: str
    main_image_url: str
    canonical_name: str
    source_sites: List[str]
    all_image_urls: List[str]

    @classmethod
    def from_dynamo_item(cls, item: dict) -> 'Product':
        """Convert DynamoDB item to Product model
        
        This handles the native Python format that boto3.resource returns
        Uses .get() method to safely access dictionary keys with default values
        """
        # Helper function to safely parse datetime strings
        def safe_datetime_parse(date_str):
            if not date_str:
                return datetime.now()
            try:
                return datetime.fromisoformat(date_str)
            except (ValueError, TypeError):
                return datetime.now()
        
        # Helper function to safely convert to float
        def safe_float(value, default=0.0):
            if value is None:
                return default
            try:
                return float(value)
            except (ValueError, TypeError):
                return default
        
        return cls(
            product_id=item.get('product_id', ''),
            model=item.get('model', ''),
            created_at=safe_datetime_parse(item.get('created_at')),
            colorway=item.get('colorway', ''),
            source_url=item.get('source_url', ''),
            original_product_name=item.get('original_product_name', ''),
            slug=item.get('slug', ''),
            brand=item.get('brand', ''),
            ai_confidence=safe_float(item.get('ai_confidence'), 0.0),
            collaborator=item.get('collaborator', ''),
            source_domain=item.get('source_domain', ''),  # This was the problematic line
            gender=item.get('gender', ''),
            display_name=item.get('display_name', ''),
            updated_at=safe_datetime_parse(item.get('updated_at')),
            embedding_generated=item.get('embedding_generated', False),
            serp_confidence=safe_float(item.get('serp_confidence'), 0.0),
            source_scores=item.get('source_scores', {}),
            category=item.get('category', ''),
            main_image_url=item.get('main_image_url', ''),
            canonical_name=item.get('canonical_name', ''),
            source_sites=item.get('source_sites', []),
            all_image_urls=item.get('all_image_urls', [])
        )

    def to_dict(self) -> dict:
        """Convert Product model to dictionary for JSON serialization"""
        return {
            'product_id': self.product_id,
            'model': self.model,
            'created_at': self.created_at.isoformat(),
            'colorway': self.colorway,
            'source_url': self.source_url,
            'original_product_name': self.original_product_name,
            'slug': self.slug,
            'brand': self.brand,
            'ai_confidence': self.ai_confidence,
            'collaborator': self.collaborator,
            'source_domain': self.source_domain,
            'gender': self.gender,
            'display_name': self.display_name,
            'updated_at': self.updated_at.isoformat(),
            'embedding_generated': self.embedding_generated,
            'serp_confidence': self.serp_confidence,
            'source_scores': self.source_scores,
            'category': self.category,
            'main_image_url': self.main_image_url,
            'canonical_name': self.canonical_name,
            'source_sites': self.source_sites,
            'all_image_urls': self.all_image_urls
        }

    @classmethod
    def validate_required_fields(cls, item: dict) -> List[str]:
        """Validate that required fields are present and return list of missing fields"""
        required_fields = ['product_id', 'brand', 'category', 'gender']
        missing_fields = []
        
        for field in required_fields:
            if field not in item or not item[field]:
                missing_fields.append(field)
        
        return missing_fields
