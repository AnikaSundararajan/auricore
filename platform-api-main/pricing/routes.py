import boto3
import json
from botocore.exceptions import ClientError
from decimal import Decimal
from model import Product, PricingStats, ProductPriceHistory
from schema import ProductSchema, PricingSchema, ValidationSchema
from typing import Optional, Dict, Any, List
from datetime import datetime, timedelta
import statistics

# Use DynamoDB resource for automatic type conversion
dynamodb = boto3.resource('dynamodb', region_name='us-east-1')
table = dynamodb.Table('ProductsTable')

def lambda_handler(event, context):
    """Main Lambda handler for pricing API"""
    
    # Debug logging
    print(f"Received event: {json.dumps(event, indent=2)}")
    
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
    
    # Debug logging
    print(f"HTTP Method: {http_method}")
    print(f"Original Path: {path}")
    print(f"Path Parameters: {path_parameters}")
    
    # Remove stage prefix for routing
    if path.startswith('/prod/'):
        clean_path = path[5:]
    elif path.startswith('/'):
        clean_path = path[1:]
    else:
        clean_path = path
    
    print(f"Clean Path: {clean_path}")
    
    # Split path into segments for manual parsing if needed
    path_segments = clean_path.split('/')
    print(f"Path segments: {path_segments}")
    
    try:
        # More robust route matching
        if http_method == 'GET':
            if len(path_segments) >= 3 and path_segments[0] == 'pricing' and path_segments[1] == 'average':
                # If path parameters are not working, extract from path segments
                if not path_parameters.get('product_id') and len(path_segments) >= 3:
                    # Manually inject the product_id into path_parameters
                    path_parameters['product_id'] = path_segments[2]
                    print(f"Manually extracted product_id: {path_segments[2]}")
                return get_average_price(event, context)
            elif len(path_segments) >= 3 and path_segments[0] == 'pricing' and path_segments[1] == 'stats':
                if not path_parameters.get('product_id') and len(path_segments) >= 3:
                    path_parameters['product_id'] = path_segments[2]
                return get_pricing_stats(event, context)
            elif len(path_segments) >= 3 and path_segments[0] == 'pricing' and path_segments[1] == 'history':
                if not path_parameters.get('product_id') and len(path_segments) >= 3:
                    path_parameters['product_id'] = path_segments[2]
                return get_price_history(event, context)
            elif clean_path == 'pricing/bulk':
                return get_bulk_average_pricing(event, context)
        
        return ProductSchema.create_error_response(404, 'Route not found')
            
    except Exception as e:
        print(f"Error in lambda_handler: {e}")
        return ProductSchema.create_internal_error_response(str(e))

def get_average_price(event, context):
    """Get average price for a specific product ID"""
    try:
        path_parameters = event.get('pathParameters') or {}
        product_id = path_parameters.get('product_id')
        
        if not product_id:
            return ProductSchema.create_bad_request_response('Product ID is required')
        
        if not ValidationSchema.validate_product_id(product_id):
            return ProductSchema.create_bad_request_response('Invalid product ID format')
        
        query_parameters = event.get('queryStringParameters') or {}
        start_date = query_parameters.get('start_date')
        end_date = query_parameters.get('end_date')
        
        if not ValidationSchema.validate_date_range(start_date, end_date):
            return ProductSchema.create_bad_request_response('Invalid date format')
        
        print(f"Searching for product_id: {product_id}")
        
        # First, let's try a different approach - scan the table to see what data exists
        # This is just for debugging - we'll optimize later
        print("Trying table scan first to see what data exists...")
        
        scan_params = {
            'FilterExpression': 'product_id = :product_id',
            'ExpressionAttributeValues': {':product_id': product_id}
        }
        
        scan_response = table.scan(**scan_params)
        scan_items = scan_response['Items']
        
        print(f"Scan found {len(scan_items)} items")
        if scan_items:
            print(f"First scan item: {json.dumps(scan_items[0], indent=2, default=str)}")
        
        # Now try the GSI query
        print("Trying GSI query...")
        query_params = {
            'IndexName': 'ProductIdIndex',
            'KeyConditionExpression': 'product_id = :product_id',
            'ExpressionAttributeValues': {':product_id': product_id}
        }
        
        print(f"Query params: {json.dumps(query_params, indent=2, default=str)}")
        
        # Execute query
        try:
            response = table.query(**query_params)
            items = response['Items']
            print(f"GSI query found {len(items)} items")
            
            if items:
                print(f"First GSI item: {json.dumps(items[0], indent=2, default=str)}")
                
            # Handle pagination to get all items
            while 'LastEvaluatedKey' in response:
                query_params['ExclusiveStartKey'] = response['LastEvaluatedKey']
                response = table.query(**query_params)
                items.extend(response['Items'])
                print(f"After pagination: {len(items)} total items")
                
        except ClientError as e:
            print(f"GSI query failed: {e}")
            # Fall back to scan results if GSI fails
            items = scan_items
            print(f"Using scan results: {len(items)} items")
        
        if not items:
            return ProductSchema.create_not_found_response(f'No pricing data found for product ID: {product_id}')
        
        # Debug: Print all items to see their structure
        print(f"All items found: {json.dumps(items, indent=2, default=str)}")
        
        # Extract prices and calculate average
        prices = []
        invalid_prices = []
        
        for i, item in enumerate(items):
            print(f"Processing item {i}: {json.dumps(item, indent=2, default=str)}")
            
            if 'listing_price' in item and item['listing_price'] is not None:
                try:
                    price_value = item['listing_price']
                    print(f"Raw price value: {price_value}, type: {type(price_value)}")
                    
                    # Handle Decimal type
                    if isinstance(price_value, Decimal):
                        price = float(price_value)
                    else:
                        price = float(price_value)
                    
                    print(f"Converted price: {price}")
                    
                    if price > 0:  # Only include positive prices
                        prices.append(price)
                        print(f"Added price: {price}")
                    else:
                        invalid_prices.append(f"Non-positive price: {price}")
                        print(f"Skipped non-positive price: {price}")
                        
                except (ValueError, TypeError) as e:
                    invalid_prices.append(f"Conversion error for {price_value}: {e}")
                    print(f"Price conversion error: {e}")
                    continue
            else:
                invalid_prices.append(f"Missing or null price in item {i}")
                print(f"Item {i} has no price field or price is null")
        
        print(f"Valid prices found: {len(prices)}")
        print(f"Invalid prices: {invalid_prices}")
        
        if not prices:
            return ProductSchema.create_not_found_response(
                f'No valid pricing data found for product ID: {product_id}. '
                f'Found {len(items)} items but no valid prices. '
                f'Invalid prices: {invalid_prices}'
            )
        
        # Calculate average price
        average_price = sum(prices) / len(prices)
        
        result = {
            'product_id': product_id,
            'average_price': round(average_price, 3),
            'price_count': len(prices),
            'total_items_found': len(items),
            'invalid_prices_count': len(invalid_prices),
        }
        
        return ProductSchema.create_success_response(result)
        
    except ClientError as e:
        print(f"DynamoDB error: {e}")
        return ProductSchema.create_internal_error_response('Database error occurred')
    except Exception as e:
        print(f"Error in get_average_price: {e}")
        import traceback
        traceback.print_exc()
        return ProductSchema.create_internal_error_response(str(e))

def get_pricing_stats(event, context):
    """Get comprehensive pricing statistics for a specific product ID"""
    try:
        path_parameters = event.get('pathParameters') or {}
        product_id = path_parameters.get('product_id')
        
        if not product_id:
            return ProductSchema.create_bad_request_response('Product ID is required')
        
        if not ValidationSchema.validate_product_id(product_id):
            return ProductSchema.create_bad_request_response('Invalid product ID format')
        
        query_parameters = event.get('queryStringParameters') or {}
        start_date = query_parameters.get('start_date')
        end_date = query_parameters.get('end_date')
        
        if not ValidationSchema.validate_date_range(start_date, end_date):
            return ProductSchema.create_bad_request_response('Invalid date format')
        
        # Query DynamoDB using GSI for product_id
        query_params = {
            'IndexName': 'ProductIdIndex',
            'KeyConditionExpression': 'product_id = :product_id',
            'ExpressionAttributeValues': {':product_id': product_id}
        }
        
        # Add date range filter if provided
        if start_date or end_date:
            filter_expressions = []
            if start_date:
                query_params['ExpressionAttributeValues'][':start_date'] = start_date
                filter_expressions.append('created_at >= :start_date')
            if end_date:
                query_params['ExpressionAttributeValues'][':end_date'] = end_date
                filter_expressions.append('created_at <= :end_date')
            
            if filter_expressions:
                query_params['FilterExpression'] = ' AND '.join(filter_expressions)
        
        # Execute query
        response = table.query(**query_params)
        items = response['Items']
        
        # Handle pagination to get all items
        while 'LastEvaluatedKey' in response:
            query_params['ExclusiveStartKey'] = response['LastEvaluatedKey']
            response = table.query(**query_params)
            items.extend(response['Items'])
        
        if not items:
            return ProductSchema.create_not_found_response(f'No pricing data found for product ID: {product_id}')
        
        # Extract prices and calculate statistics
        prices = []
        for item in items:
            if 'listing_price' in item and item['listing_price'] is not None:
                try:
                    price = float(item['listing_price'])
                    if price > 0:  # Only include positive prices
                        prices.append(price)
                except (ValueError, TypeError):
                    continue
        
        if not prices:
            return ProductSchema.create_not_found_response(f'No valid pricing data found for product ID: {product_id}')
        
        # Calculate comprehensive statistics
        stats = {
            'product_id': product_id,
            'average_price': round(sum(prices) / len(prices), 3),
            'min_price': round(min(prices), 3),
            'max_price': round(max(prices), 3),
            'median_price': round(statistics.median(prices), 3),
            'price_count': len(prices),
            'price_std_dev': round(statistics.stdev(prices) if len(prices) > 1 else 0, 3),
            'last_updated': datetime.now().isoformat(),
            'start_date': start_date,
            'end_date': end_date
            
        }
        
        response_data = PricingSchema.create_pricing_stats_response(stats)
        return ProductSchema.create_success_response(response_data)
        
    except ClientError as e:
        print(f"DynamoDB error: {e}")
        return ProductSchema.create_internal_error_response('Database error occurred')
    except Exception as e:
        print(f"Error in get_pricing_stats: {e}")
        return ProductSchema.create_internal_error_response(str(e))

def get_price_history(event, context):
    """Get price history for a specific product ID"""
    try:
        path_parameters = event.get('pathParameters') or {}
        product_id = path_parameters.get('product_id')
        
        if not product_id:
            return ProductSchema.create_bad_request_response('Product ID is required')
        
        if not ValidationSchema.validate_product_id(product_id):
            return ProductSchema.create_bad_request_response('Invalid product ID format')
        
        query_parameters = event.get('queryStringParameters') or {}
        limit_str = query_parameters.get('limit', '100')
        start_date = query_parameters.get('start_date')
        end_date = query_parameters.get('end_date')
        
        limit, _ = ValidationSchema.validate_pagination_params(limit_str, '0')
        
        if not ValidationSchema.validate_date_range(start_date, end_date):
            return ProductSchema.create_bad_request_response('Invalid date format')
        
        # Query DynamoDB using GSI for product_id
        query_params = {
            'IndexName': 'ProductIdIndex',
            'KeyConditionExpression': 'product_id = :product_id',
            'ExpressionAttributeValues': {':product_id': product_id},
            'Limit': limit,
            'ScanIndexForward': False  # Sort by created_at descending
        }
        
        # Add date range to key condition if provided
        if start_date and end_date:
            query_params['KeyConditionExpression'] += ' AND created_at BETWEEN :start_date AND :end_date'
            query_params['ExpressionAttributeValues'][':start_date'] = start_date
            query_params['ExpressionAttributeValues'][':end_date'] = end_date
        elif start_date:
            query_params['KeyConditionExpression'] += ' AND created_at >= :start_date'
            query_params['ExpressionAttributeValues'][':start_date'] = start_date
        elif end_date:
            query_params['KeyConditionExpression'] += ' AND created_at <= :end_date'
            query_params['ExpressionAttributeValues'][':end_date'] = end_date
        
        # Execute query
        response = table.query(**query_params)
        items = response['Items']
        
        if not items:
            return ProductSchema.create_not_found_response(f'No pricing data found for product ID: {product_id}')
        
        # Extract price history
        price_history = []
        for item in items:
            if 'listing_price' in item and item['listing_price'] is not None:
                try:
                    price = float(item['listing_price'])
                    if price > 0:  # Only include positive prices
                        price_history.append({
                            'price': round(price, 3),
                            'created_at': item['created_at'],
                            'url': item.get('url', ''),
                            'id': item.get('id', '')
                        })
                except (ValueError, TypeError):
                    continue
        
        if not price_history:
            return ProductSchema.create_not_found_response(f'No valid pricing data found for product ID: {product_id}')
        
        # Sort by date descending
        price_history.sort(key=lambda x: x['created_at'], reverse=True)
        
        result = {
            'product_id': product_id,
            'prices': price_history,
            'total_count': len(price_history)
        }
        
        response_data = PricingSchema.create_price_history_response(result)
        return ProductSchema.create_success_response(response_data)
        
    except ClientError as e:
        print(f"DynamoDB error: {e}")
        return ProductSchema.create_internal_error_response('Database error occurred')
    except Exception as e:
        print(f"Error in get_price_history: {e}")
        return ProductSchema.create_internal_error_response(str(e))

def get_bulk_average_pricing(event, context):
    """Get average prices for multiple product IDs via query parameters"""
    try:
        query_parameters = event.get('queryStringParameters') or {}
        ids_param = query_parameters.get('ids')
        
        if not ids_param:
            return ProductSchema.create_bad_request_response('ids parameter is required')
        
        # Split the comma-separated product IDs and clean them
        product_ids = [id.strip() for id in ids_param.split(',') if id.strip()]
        
        if not product_ids:
            return ProductSchema.create_bad_request_response('At least one product ID is required')
        
        if len(product_ids) > 100:
            return ProductSchema.create_bad_request_response('Maximum 100 product IDs allowed')
        
        # Validate all product IDs
        invalid_ids = [pid for pid in product_ids if not ValidationSchema.validate_product_id(pid)]
        if invalid_ids:
            return ProductSchema.create_bad_request_response(
                f'Invalid product ID format for: {", ".join(invalid_ids)}'
            )
        
        print(f"Processing bulk average pricing for {len(product_ids)} product IDs")
        
        # Process each product ID and collect results
        results = []
        failed_products = []
        
        for product_id in product_ids:
            try:
                print(f"Processing product_id: {product_id}")
                
                # Query DynamoDB using GSI
                query_params = {
                    'IndexName': 'ProductIdIndex',
                    'KeyConditionExpression': 'product_id = :product_id',
                    'ExpressionAttributeValues': {':product_id': product_id}
                }
                
                # Execute query and handle pagination
                items = []
                try:
                    response = table.query(**query_params)
                    items = response['Items']
                    
                    # Handle pagination to get all items
                    while 'LastEvaluatedKey' in response:
                        query_params['ExclusiveStartKey'] = response['LastEvaluatedKey']
                        response = table.query(**query_params)
                        items.extend(response['Items'])
                        
                except ClientError as e:
                    print(f"GSI query failed for {product_id}: {e}")
                    # Fall back to scan for this specific product
                    scan_params = {
                        'FilterExpression': 'product_id = :product_id',
                        'ExpressionAttributeValues': {':product_id': product_id}
                    }
                    scan_response = table.scan(**scan_params)
                    items = scan_response['Items']
                
                if not items:
                    # Add entry for product with no data
                    results.append({
                        'product_id': product_id,
                        'average_price': None,
                        'price_count': 0,
                        'status': 'no_data',
                        'message': 'No pricing data found'
                    })
                    continue
                
                # Extract and validate prices
                prices = []
                for item in items:
                    if 'listing_price' in item and item['listing_price'] is not None:
                        try:
                            price_value = item['listing_price']
                            
                            # Handle Decimal type
                            if isinstance(price_value, Decimal):
                                price = float(price_value)
                            else:
                                price = float(price_value)
                            
                            if price > 0:  # Only include positive prices
                                prices.append(price)
                                
                        except (ValueError, TypeError) as e:
                            print(f"Price conversion error for {product_id}: {e}")
                            continue
                
                if not prices:
                    # Add entry for product with no valid prices
                    results.append({
                        'product_id': product_id,
                        'average_price': None,
                        'price_count': 0,
                        'status': 'invalid_data',
                        'message': f'Found {len(items)} items but no valid prices'
                    })
                    continue
                
                # Calculate average price
                average_price = sum(prices) / len(prices)
                
                results.append({
                    'product_id': product_id,
                    'average_price': round(average_price, 3),
                    'price_count': len(prices),
                    'total_items_found': len(items),
                    'status': 'success'
                })
                
            except Exception as e:
                print(f"Error processing product_id {product_id}: {e}")
                failed_products.append({
                    'product_id': product_id,
                    'error': str(e)
                })
        
        # Prepare final response
        response_data = {
            'products': results,
            'total_requested': len(product_ids),
            'total_processed': len(results),
            'successful_count': len([r for r in results if r['status'] == 'success']),
            'no_data_count': len([r for r in results if r['status'] == 'no_data']),
            'invalid_data_count': len([r for r in results if r['status'] == 'invalid_data']),
            'failed_count': len(failed_products)
        }
        
        # Add failed products info if any
        if failed_products:
            response_data['failed_products'] = failed_products
        
        return ProductSchema.create_success_response(response_data)
        
    except ClientError as e:
        print(f"DynamoDB error: {e}")
        return ProductSchema.create_internal_error_response('Database error occurred')
    except Exception as e:
        print(f"Error in get_bulk_average_pricing: {e}")
        import traceback
        traceback.print_exc()
        return ProductSchema.create_internal_error_response(str(e))