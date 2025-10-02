# api/products/schema.py
import json
import re
from typing import Dict, Any
from decimal import Decimal

class DecimalEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, Decimal):
            # Handle the case where Decimal might be None or invalid
            if obj is None:
                return None
            return float(obj)
        return super(DecimalEncoder, self).default(obj)
    
class ProductSchema:
    """Schema validation and response utilities for Product API"""
    
    @staticmethod
    def validate_product_id(product_id: str) -> bool:
        """Validate product_id format - appears to be 16 character hex string"""
        if not product_id or not isinstance(product_id, str):
            return False
        
        # Check if it's 16-character hex string
        if len(product_id) == 16 and re.match(r'^[a-f0-9]{16}$', product_id):
            return True
        
        return False
    
    @staticmethod
    def validate_slug(slug: str) -> bool:
        """Validate slug format - more permissive for real-world slugs"""
        if not slug or not isinstance(slug, str):
            return False
        
        # Strip whitespace
        slug = slug.strip()
        
        # Check length (reasonable limits)
        if len(slug) < 1:
            return False
        
        # More permissive slug validation for real-world cases
        # Allow letters, numbers, hyphens, underscores, and dots
        # Should not start or end with separator characters
        if re.match(r'^[a-zA-Z0-9][a-zA-Z0-9._-]*[a-zA-Z0-9]$', slug) or len(slug) == 1:
            return True
        
        return False
    
    @staticmethod
    def validate_brand(brand: str) -> bool:
        """Validate brand name"""
        if not brand or not isinstance(brand, str):
            return False
        return len(brand.strip()) > 0
    
    @staticmethod
    def validate_category(category: str) -> bool:
        """Validate category"""
        valid_categories = ['shoes', 'clothing', 'accessories', 'bags', 'watches', 'jewelry']
        return category in valid_categories
    
    @staticmethod
    def validate_gender(gender: str) -> bool:
        """Validate gender field"""
        valid_genders = ['men', 'women', 'unisex', 'kids']
        return gender in valid_genders
    
    @staticmethod
    def create_success_response(product):
        """Create a successful response with proper data handling"""
        try:
            # Handle both single items and lists
            if isinstance(product, list):
                data = [item.to_dict() if hasattr(item, 'to_dict') else item for item in product]
            else:
                data = product.to_dict() if hasattr(product, 'to_dict') else product
            
            response_body = {
                'success': True,
                'data': data
            }
        except Exception as e:
            # Fallback in case of serialization issues
            response_body = {
                'success': True,
                'data': product
            }
    
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            'body': json.dumps(response_body, cls=DecimalEncoder)
        }
    
    @staticmethod
    def create_error_response(status_code: int, error_message: str) -> Dict[str, Any]:
        """Create a standardized error response"""
        # Ensure error_message is serializable and handle edge cases
        if not isinstance(error_message, (str, int, float, bool, type(None))):
            error_message = str(error_message)
            
        return {
            'statusCode': status_code,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            'body': json.dumps({
                'success': False,
                'error': error_message
            }, cls=DecimalEncoder)
        }
    
    @staticmethod
    def create_bad_request_response(message: str) -> Dict[str, Any]:
        """Create a 400 Bad Request response"""
        return ProductSchema.create_error_response(400, message)
    
    @staticmethod
    def create_not_found_response(message: str = 'Product not found') -> Dict[str, Any]:
        """Create a 404 Not Found response"""
        return ProductSchema.create_error_response(404, message)
    
    @staticmethod
    def create_internal_error_response(message: str = 'Internal server error') -> Dict[str, Any]:
        """Create a 500 Internal Server Error response"""
        return ProductSchema.create_error_response(500, message)
    
    @staticmethod
    def create_paginated_response(items: list, total_count: int = None, next_key: str = None) -> Dict[str, Any]:
        """Create a paginated response"""
        # Handle the case where items might be None or not a list
        if items is None:
            items = []
        elif not isinstance(items, list):
            items = [items]
        
        # Safely process items
        processed_items = []
        for item in items:
            try:
                processed_item = item.to_dict() if hasattr(item, 'to_dict') else item
                processed_items.append(processed_item)
            except Exception as e:
                # Log the error but continue processing
                print(f"Error processing item: {e}")
                processed_items.append(item)
        
        response_body = {
            'success': True,
            'data': processed_items,
            'count': len(processed_items)
        }
        
        if total_count is not None:
            response_body['total_count'] = total_count
        
        if next_key:
            response_body['next_key'] = next_key
        
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            'body': json.dumps(response_body, cls=DecimalEncoder)
        }
    
    @staticmethod
    def create_enhanced_paginated_response(items: list, next_cursor: str = None, has_next_page: bool = False, 
                                         page_size: int = 20, filters: dict = None) -> Dict[str, Any]:
        """Create an enhanced paginated response with cursor-based pagination"""
        # Handle the case where items might be None or not a list
        if items is None:
            items = []
        elif not isinstance(items, list):
            items = [items]
        
        # Safely process items
        processed_items = []
        for item in items:
            try:
                processed_item = item.to_dict() if hasattr(item, 'to_dict') else item
                processed_items.append(processed_item)
            except Exception as e:
                # Log the error but continue processing
                print(f"Error processing item: {e}")
                processed_items.append(item)
        
        response_body = {
            'success': True,
            'data': processed_items,
            'pagination': {
                'count': len(processed_items),
                'page_size': page_size,
                'has_next_page': has_next_page
            }
        }
        
        if next_cursor:
            response_body['pagination']['next_cursor'] = next_cursor
        
        if filters:
            response_body['filters'] = filters
        
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            'body': json.dumps(response_body, cls=DecimalEncoder)
        }
    
    @staticmethod
    def create_validation_error_response(field: str, message: str) -> Dict[str, Any]:
        """Create a validation error response"""
        return {
            'statusCode': 400,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            'body': json.dumps({
                'success': False,
                'error': 'Validation error',
                'field': field,
                'message': message
            }, cls=DecimalEncoder)
        }
    
    @staticmethod
    def create_custom_response(status_code: int, data: Any, message: str = None) -> Dict[str, Any]:
        """Create a custom response with any status code and data"""
        response_body = {
            'success': status_code < 400,
            'data': data
        }
        
        if message:
            response_body['message'] = message
        
        return {
            'statusCode': status_code,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Content-Type': 'application/json'
            },
            'body': json.dumps(response_body, cls=DecimalEncoder)
        }
