# Enhanced routes file with improved pagination and search (no caching)
import boto3
import json
from botocore.exceptions import ClientError
from decimal import Decimal
from model import Product
from schema import ProductSchema
import base64
from typing import Optional, Dict, Any, List

# Use DynamoDB resource for automatic type conversion
dynamodb = boto3.resource('dynamodb', region_name='us-east-1')
table = dynamodb.Table('FinalProductsTable')  

def lambda_handler(event, context):
    """Main Lambda handler for product API"""
    
    # Handle CORS preflight requests
    if event.get('httpMethod') == 'OPTIONS':
        return {
            'statusCode': 200,
            'headers': {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization'
            },
            'body': ''
        }
    
    # Route to appropriate handler based on HTTP method and path
    http_method = event.get('httpMethod')
    path = event.get('path', '')
    path_parameters = event.get('pathParameters') or {}
    query_parameters = event.get('queryStringParameters') or {}
    
    # Remove stage prefix for routing
    if path.startswith('/prod/'):
        clean_path = path[5:]
    else:
        clean_path = path
    
    print(f"HTTP Method: {http_method}, Clean Path: {clean_path}")
    
    try:
        if http_method == 'GET' and clean_path.startswith('/products/search'):
            return search_products(event, context)
        elif http_method == 'GET' and clean_path.startswith('/products/slug/'):
            return get_product_by_slug(event, context)
        elif http_method == 'GET' and clean_path.startswith('/products/'):
            return get_product_by_id(event, context)
        elif http_method == 'GET' and clean_path == '/products':
            return get_all_products(event, context)
        
        else:
            return ProductSchema.create_error_response(404, 'Route not found')
            
    except Exception as e:
        print(f"Error in lambda_handler: {e}")
        return ProductSchema.create_internal_error_response(str(e))

def search_products(event, context):
    """Enhanced search products with better pagination and filters"""
    try:
        # Debug the full event structure first
        print(f"=== DEBUGGING QUERY PARAMETERS ===")
        print(f"Original URL from path: {event.get('path', 'N/A')}")
        print(f"Raw queryStringParameters: {event.get('queryStringParameters')}")
        print(f"Raw multiValueQueryStringParameters: {event.get('multiValueQueryStringParameters')}")
        
        # Handle query parameters - API Gateway can return None
        raw_query_params = event.get('queryStringParameters')
        query_params = raw_query_params if raw_query_params is not None else {}
        
        # Also check multiValueQueryStringParameters as fallback and merge
        multi_params = event.get('multiValueQueryStringParameters')
        if multi_params:
            # Convert multi-value to single value (take first value) and merge
            for k, v in multi_params.items():
                if v and k not in query_params:
                    query_params[k] = v[0]
        
        print(f"Final merged query_params: {query_params}")
        print(f"=== END DEBUGGING ===")
        
        # EMERGENCY FALLBACK: Parse from raw event if we're missing expected params
        if len(query_params) == 1 and 'brand' in query_params:
            print("WARNING: Only found brand parameter, checking for URL parsing issues...")
            # Check if there's a rawQueryString or similar field
            for key in event.keys():
                if 'query' in key or 'raw' in key:
                    print(f"Found potential query field '{key}': {event[key]}")
            
            # Try to parse from requestContext if available
            request_context = event.get('requestContext', {})
            if request_context:
                print(f"Request context path: {request_context.get('path', 'N/A')}")
                print(f"Request context resource: {request_context.get('resource', 'N/A')}")
        
        print(f"Final query_params being used: {query_params}")
        
        # Build filter expressions
        filter_expressions = []
        expression_attribute_values = {}
        expression_attribute_names = {}
        
        # Text search across multiple fields
        search_query = query_params.get('search', '').strip()
        if search_query:
            print(f"Adding search filter for: {search_query}")
            # Search across brand, model, display_name, and canonical_name
            search_expressions = [
                'contains(#brand_search, :search)',
                'contains(#model_search, :search)',
                'contains(#display_name_search, :search)',
                'contains(#canonical_name_search, :search)'
            ]
            filter_expressions.append(f"({' OR '.join(search_expressions)})")
            expression_attribute_values[':search'] = search_query
            expression_attribute_names.update({
                '#brand_search': 'brand',
                '#model_search': 'model',
                '#display_name_search': 'display_name',
                '#canonical_name_search': 'canonical_name'
            })
        
        # Filter by brand (case-insensitive contains match)
        brand_param = query_params.get('brand')
        if brand_param:
            print(f"Adding brand filter for: {brand_param}")
            filter_expressions.append('contains(#brand_filter, :brand)')
            expression_attribute_values[':brand'] = brand_param
            expression_attribute_names['#brand_filter'] = 'brand'
        
        # Filter by category
        category_param = query_params.get('category')
        if category_param:
            print(f"Adding category filter for: {category_param}")
            if ProductSchema.validate_category(category_param):
                filter_expressions.append('#category = :category')
                expression_attribute_values[':category'] = category_param
                expression_attribute_names['#category'] = 'category'
        
        # Filter by gender
        gender_param = query_params.get('gender')
        if gender_param:
            print(f"Adding gender filter for: {gender_param}")
            if ProductSchema.validate_gender(gender_param):
                filter_expressions.append('#gender = :gender')
                expression_attribute_values[':gender'] = gender_param
                expression_attribute_names['#gender'] = 'gender'
        
        # Filter by collaborator
        collaborator_param = query_params.get('collaborator')
        if collaborator_param:
            print(f"Adding collaborator filter for: {collaborator_param}")
            filter_expressions.append('contains(#collaborator, :collaborator)')
            expression_attribute_values[':collaborator'] = collaborator_param
            expression_attribute_names['#collaborator'] = 'collaborator'
        
        # Filter by colorway
        colorway_param = query_params.get('colorway')
        if colorway_param:
            print(f"Adding colorway filter for: {colorway_param}")
            filter_expressions.append('contains(#colorway, :colorway)')
            expression_attribute_values[':colorway'] = colorway_param
            expression_attribute_names['#colorway'] = 'colorway'
        
        # Filter by minimum AI confidence
        min_confidence_param = query_params.get('min_confidence')
        if min_confidence_param:
            print(f"Adding min_confidence filter for: {min_confidence_param}")
            try:
                min_conf_value = float(min_confidence_param)
                filter_expressions.append('ai_confidence >= :min_confidence')
                expression_attribute_values[':min_confidence'] = Decimal(str(min_conf_value))
            except ValueError:
                print(f"Invalid min_confidence value: {min_confidence_param}")
                return ProductSchema.create_bad_request_response('Invalid min_confidence value')
        
        # Combine filters with AND
        filter_expression = None
        if filter_expressions:
            filter_expression = ' AND '.join(filter_expressions)
            print(f"Final filter expression: {filter_expression}")
        
        # Handle pagination - get limit from query params
        limit_param = query_params.get('limit')
        print(f"Raw limit parameter: {limit_param} (type: {type(limit_param)})")
        
        if limit_param:
            try:
                limit = min(int(limit_param), 100)
                print(f"Parsed limit: {limit}")
            except (ValueError, TypeError) as e:
                print(f"Error parsing limit '{limit_param}': {e}")
                limit = 10  # Default fallback
        else:
            limit = 10  # Default when no limit provided
            print(f"No limit provided, using default: {limit}")
        
        # Handle sort parameters
        sort_by = query_params.get('sort', 'updated_at')
        sort_order = query_params.get('order', 'desc')
        print(f"Sort by: {sort_by}, Order: {sort_order}")
        
        # Debug logging
        print(f"All query params processed: {query_params}")
        print(f"Final limit set to: {limit}")
        print(f"Filter expression: {filter_expression}")
        print(f"Expression attribute values: {expression_attribute_values}")
        print(f"Expression attribute names: {expression_attribute_names}")
        
        # Handle cursor-based pagination
        cursor = query_params.get('cursor')
        start_key = None
        if cursor:
            try:
                start_key = json.loads(base64.b64decode(cursor).decode('utf-8'))
                print(f"Using cursor start_key: {start_key}")
            except Exception as e:
                print(f"Invalid cursor: {e}")
                return ProductSchema.create_bad_request_response('Invalid cursor')
        
        # Scan with a reasonable batch size to balance performance and results
        collected_items = []
        last_evaluated_key = start_key
        scan_count = 0
        max_scans = 10  # Limit number of scan operations to prevent timeouts
        
        while len(collected_items) < limit and scan_count < max_scans:
            scan_kwargs = {
                'Limit': 1000  # Scan more items per operation to find matches faster
            }
            
            # Only add filter expression if we have filters
            if filter_expression:
                scan_kwargs['FilterExpression'] = filter_expression
                scan_kwargs['ExpressionAttributeValues'] = expression_attribute_values
            
            if expression_attribute_names:
                scan_kwargs['ExpressionAttributeNames'] = expression_attribute_names
            
            if last_evaluated_key:
                scan_kwargs['ExclusiveStartKey'] = last_evaluated_key
            
            print(f"Scan {scan_count + 1}: {scan_kwargs}")
            
            response = table.scan(**scan_kwargs)
            items = response.get('Items', [])
            
            print(f"Scan {scan_count + 1} returned {len(items)} items")
            
            # Convert items to products with error handling
            for item in items:
                try:
                    product = Product.from_dynamo_item(item)
                    collected_items.append(product)
                    # Stop collecting once we reach the limit
                    if len(collected_items) >= limit:
                        break
                except Exception as e:
                    print(f"Error converting item to Product: {e}")
                    print(f"Problematic item: {item}")
                    # Skip invalid items and continue with others
                    continue
            
            last_evaluated_key = response.get('LastEvaluatedKey')
            scan_count += 1
            
            print(f"After scan {scan_count}: collected {len(collected_items)} items, last_key exists: {bool(last_evaluated_key)}")
            
            # If we have enough items or no more data, break
            if len(collected_items) >= limit or not last_evaluated_key:
                break
        
        # Ensure we only return the requested limit
        products = collected_items[:limit]
        
        # Sort results
        if sort_by in ['updated_at', 'created_at', 'ai_confidence', 'serp_confidence']:
            reverse = sort_order.lower() == 'desc'
            products.sort(key=lambda x: getattr(x, sort_by, ''), reverse=reverse)
        elif sort_by in ['brand', 'model', 'display_name']:
            reverse = sort_order.lower() == 'desc'
            products.sort(key=lambda x: getattr(x, sort_by, '').lower(), reverse=reverse)
        
        # Create next cursor - only if we have more data
        next_cursor = None
        has_next_page = bool(last_evaluated_key) and len(collected_items) >= limit
        if has_next_page:
            next_cursor = base64.b64encode(
                json.dumps(last_evaluated_key).encode('utf-8')
            ).decode('utf-8')
        
        print(f"FINAL RESULT: Scanned {scan_count} times, found {len(products)} products (limit was {limit})")
        print(f"Has next page: {has_next_page}")
        
        return ProductSchema.create_enhanced_paginated_response(
            products, 
            next_cursor=next_cursor,
            has_next_page=has_next_page,
            page_size=limit,
            filters=query_params
        )
        
    except Exception as e:
        print(f"ERROR searching products: {str(e)}")
        import traceback
        print(f"Full traceback: {traceback.format_exc()}")
        return ProductSchema.create_internal_error_response('An unexpected error occurred')

def get_all_products(event, context):
    """Enhanced get all products with better pagination"""
    try:
        query_params = event.get('queryStringParameters') or {}
        
        # Enhanced pagination
        limit = min(int(query_params.get('limit', 20)), 100)
        
        scan_kwargs = {'Limit': limit}
        
        # Handle cursor-based pagination
        cursor = query_params.get('cursor')
        if cursor:
            try:
                last_key = json.loads(base64.b64decode(cursor).decode('utf-8'))
                scan_kwargs['ExclusiveStartKey'] = last_key
            except Exception as e:
                print(f"Invalid cursor: {e}")
                return ProductSchema.create_bad_request_response('Invalid cursor')
        
        response = table.scan(**scan_kwargs)
        
        items = response.get('Items', [])
        products = [Product.from_dynamo_item(item) for item in items]
        
        # Sort by updated_at descending by default
        products.sort(key=lambda x: x.updated_at, reverse=True)
        
        # Create next cursor
        next_cursor = None
        if 'LastEvaluatedKey' in response:
            next_cursor = base64.b64encode(
                json.dumps(response['LastEvaluatedKey']).encode('utf-8')
            ).decode('utf-8')
        
        return ProductSchema.create_enhanced_paginated_response(
            products, 
            next_cursor=next_cursor,
            has_next_page=bool(next_cursor),
            page_size=limit
        )
        
    except Exception as e:
        print(f"Error getting all products: {str(e)}")
        import traceback
        print(f"Traceback: {traceback.format_exc()}")
        return ProductSchema.create_internal_error_response('An unexpected error occurred')

def get_product_by_slug(event, context):
    """Get a single product by slug - enhanced with better error handling"""
    try:
        path = event.get('path', '')
        print(f"Full path: {path}")
        
        if path.startswith('/prod/'):
            clean_path = path[5:]
        else:
            clean_path = path
            
        path_parts = clean_path.strip('/').split('/')
        print(f"Path parts: {path_parts}")
        
        if len(path_parts) >= 3 and path_parts[0] == 'products' and path_parts[1] == 'slug':
            slug = path_parts[2]
        else:
            return ProductSchema.create_bad_request_response('slug is required')
        
        if not slug or slug.strip() == '':
            return ProductSchema.create_bad_request_response('slug is required')
        
        try:
            import urllib.parse
            slug = urllib.parse.unquote(slug)
        except Exception:
            pass
        
        if not ProductSchema.validate_slug(slug):
            return ProductSchema.create_bad_request_response('Invalid slug format')
        
        print(f"Looking for slug: {slug}")
        
        try:
            response = table.scan(
                FilterExpression='slug = :slug',
                ExpressionAttributeValues={':slug': slug},
                ConsistentRead=False
            )
            
            items = response.get('Items', [])
            
            if not items:
                return ProductSchema.create_not_found_response('Product not found')
            
            if len(items) > 1:
                print(f"Warning: Multiple products found with slug {slug}")
                try:
                    items.sort(key=lambda x: x.get('updated_at', ''), reverse=True)
                except Exception:
                    pass
            
            item = items[0]
            
            if not item.get('product_id'):
                print(f"Product found but missing product_id")
                return ProductSchema.create_internal_error_response('Product data is corrupted')
    
            try:
                product = Product.from_dynamo_item(item)
                return ProductSchema.create_success_response(product)
            except Exception as e:
                print(f"Error creating Product object: {str(e)}")
                return ProductSchema.create_internal_error_response('Error processing product data')
            
        except ClientError as e:
            error_code = e.response['Error']['Code']
            print(f"DynamoDB error: {error_code}")
            
            if error_code == 'ResourceNotFoundException':
                return ProductSchema.create_internal_error_response('Table not found')
            elif error_code == 'ValidationException':
                return ProductSchema.create_bad_request_response('Invalid query parameters')
            elif error_code == 'ThrottlingException':
                return ProductSchema.create_internal_error_response('Service temporarily unavailable')
            else:
                return ProductSchema.create_internal_error_response(f'Database error: {error_code}')
    
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        import traceback
        print(f"Traceback: {traceback.format_exc()}")
        return ProductSchema.create_internal_error_response('An unexpected error occurred')

def get_product_by_id(event, context):
    """Get a single product by product_id - enhanced with better error handling"""
    try:
        path = event.get('path', '')
        print(f"Full path: {path}")
        
        if path.startswith('/prod/'):
            clean_path = path[5:]
        else:
            clean_path = path
            
        path_parts = clean_path.strip('/').split('/')
        print(f"Path parts: {path_parts}")
        
        if len(path_parts) >= 2 and path_parts[0] == 'products':
            product_id = path_parts[1]
        else:
            return ProductSchema.create_bad_request_response('product_id is required')
        
        if not product_id:
            return ProductSchema.create_bad_request_response('product_id is required')
        
        if not ProductSchema.validate_product_id(product_id):
            return ProductSchema.create_bad_request_response('Invalid product_id format')
        
        print(f"Looking for product_id: {product_id}")
        
        try:
            response = table.get_item(
                Key={'product_id': product_id}
            )
            
            if 'Item' not in response:
                return ProductSchema.create_not_found_response()
            
            item = response['Item']
            product = Product.from_dynamo_item(item)
            return ProductSchema.create_success_response(product)
            
        except ClientError as e:
            error_code = e.response['Error']['Code']
            print(f"DynamoDB error: {error_code}")
            return ProductSchema.create_internal_error_response(f'Database error: {error_code}')
    
    except Exception as e:
        print(f"Unexpected error: {str(e)}")
        import traceback
        print(f"Traceback: {traceback.format_exc()}")
        return ProductSchema.create_internal_error_response('An unexpected error occurred')
