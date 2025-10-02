import json
import secrets
import string
from typing import Dict, Any

def lambda_response(status_code: int, body: Dict[str, Any]) -> Dict[str, Any]:
    """Standard Lambda response format"""
    return {
        'statusCode': status_code,
        'headers': {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Access-Control-Allow-Methods': 'OPTIONS,POST,GET,PUT,DELETE'
        },
        'body': json.dumps(body)
    }

def generate_business_id() -> str:
    """Generate a unique 28-character business ID"""
    prefix = "BIZ_"
    random_part = ''.join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(24))
    return prefix + random_part

def parse_event_body(event: Dict[str, Any]) -> Dict[str, Any]:
    """Parse Lambda event body"""
    try:
        if isinstance(event.get('body'), str):
            return json.loads(event['body'])
        return event.get('body', {})
    except json.JSONDecodeError:
        return {}