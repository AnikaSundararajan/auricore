import json
from decimal import Decimal
from typing import Any, Dict, List, Optional
from datetime import datetime

class ProductSchema:
    """Schema for product API responses"""
    
    @staticmethod
    def create_success_response(data: Any, status_code: int = 200) -> Dict[str, Any]:
        """Create a successful API response"""
        return {
            'statusCode': status_code,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            },
            'body': json.dumps(data, default=ProductSchema._decimal_serializer)
        }
    
    @staticmethod
    def create_error_response(status_code: int, message: str, error_code: str = None) -> Dict[str, Any]:
        """Create an error API response"""
        error_data = {
            'error': {
                'message': message,
                'status_code': status_code
            }
        }
        
        if error_code:
            error_data['error']['code'] = error_code
            
        return {
            'statusCode': status_code,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            },
            'body': json.dumps(error_data)
        }
    
    @staticmethod
    def create_internal_error_response(message: str = "Internal server error") -> Dict[str, Any]:
        """Create a 500 internal server error response"""
        return ProductSchema.create_error_response(500, message, "INTERNAL_ERROR")
    
    @staticmethod
    def create_not_found_response(message: str = "Resource not found") -> Dict[str, Any]:
        """Create a 404 not found response"""
        return ProductSchema.create_error_response(404, message, "NOT_FOUND")
    
    @staticmethod
    def create_bad_request_response(message: str = "Bad request") -> Dict[str, Any]:
        """Create a 400 bad request response"""
        return ProductSchema.create_error_response(400, message, "BAD_REQUEST")
    
    @staticmethod
    def _decimal_serializer(obj):
        """Custom serializer for Decimal objects"""
        if isinstance(obj, Decimal):
            return float(obj)
        raise TypeError(f"Object of type {type(obj)} is not JSON serializable")

class PricingSchema:
    """Schema for pricing API responses"""
    
    @staticmethod
    def create_pricing_stats_response(stats: Dict[str, Any]) -> Dict[str, Any]:
        """Create pricing statistics response"""
        return {
            'success': True,
            'data': {
                'product_id': stats['product_id'],
                'pricing_stats': {
                    'average_price': stats['average_price'],
                    'min_price': stats['min_price'],
                    'max_price': stats['max_price'],
                    'median_price': stats['median_price'],
                    'price_count': stats['price_count'],
                    'price_std_dev': stats['price_std_dev'],
                    'last_updated': stats['last_updated'],
                    'date_range': {
                        'start_date': stats['start_date'],
                        'end_date': stats['end_date']
                    }
                }
            }
        }
    
    @staticmethod
    def create_price_history_response(history: Dict[str, Any]) -> Dict[str, Any]:
        """Create price history response"""
        return {
            'success': True,
            'data': {
                'product_id': history['product_id'],
                'price_history': history['prices']
            }
        }
    
    @staticmethod
    def create_bulk_pricing_response(pricing_data: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Create bulk pricing response"""
        return {
            'success': True,
            'data': {
                'products': pricing_data,
                'total_count': len(pricing_data)
            }
        }

class ValidationSchema:
    """Schema for input validation"""
    
    @staticmethod
    def validate_product_id(product_id: str) -> bool:
        """Validate product ID format"""
        return product_id and isinstance(product_id, str) and len(product_id.strip()) > 0
    
    @staticmethod
    def validate_date_range(start_date: str = None, end_date: str = None) -> bool:
        """Validate date range parameters"""
        if not start_date and not end_date:
            return True
        
        try:
            if start_date:
                datetime.fromisoformat(start_date.replace('Z', '+00:00'))
            if end_date:
                datetime.fromisoformat(end_date.replace('Z', '+00:00'))
            return True
        except ValueError:
            return False
    
    @staticmethod
    def validate_pagination_params(limit: str = None, offset: str = None) -> tuple:
        """Validate and convert pagination parameters"""
        try:
            limit_int = int(limit) if limit else 50
            offset_int = int(offset) if offset else 0
            
            # Enforce reasonable limits
            limit_int = min(max(1, limit_int), 1000)
            offset_int = max(0, offset_int)
            
            return limit_int, offset_int
        except (ValueError, TypeError):
            return 50, 0