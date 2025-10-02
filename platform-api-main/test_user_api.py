#!/usr/bin/env python3
"""
User API Test Runner
This script starts a FastAPI server and thoroughly tests all user and business endpoints.
"""

import asyncio
import json
import multiprocessing
import os
import sqlite3
import subprocess
import sys
import time
from datetime import datetime, timedelta
from typing import Any, Dict, List

import requests
import uvicorn
from fastapi import FastAPI


def create_main_app():
    """Create the main FastAPI app with user routes"""
    app = FastAPI(title="User API", version="1.0.0")

    # Import and include your user router
    try:
        from api.user.routes import router as user_router

        app.include_router(user_router, prefix="/api/users", tags=["users"])
        print("✅ Successfully imported user routes")
    except ImportError as e:
        print(f"❌ Failed to import user routes: {e}")
        print("Make sure your app/api/user/routes.py file is accessible")
        sys.exit(1)

    @app.get("/")
    def root():
        return {"message": "User API is running!"}

    @app.get("/health")
    def health_check():
        return {"status": "healthy", "timestamp": datetime.now().isoformat()}

    return app


def run_server():
    """Run the FastAPI server"""
    app = create_main_app()
    uvicorn.run(app, host="127.0.0.1", port=8001, log_level="info")


def wait_for_server(url: str = "http://127.0.0.1:8001", timeout: int = 30):
    """Wait for the server to become available"""
    print(f"🔄 Waiting for server at {url} to start...")
    start_time = time.time()

    while time.time() - start_time < timeout:
        try:
            response = requests.get(f"{url}/health", timeout=2)
            if response.status_code == 200:
                print(f"✅ Server is ready! Response: {response.json()}")
                return True
        except requests.exceptions.RequestException:
            pass
        time.sleep(1)

    print(f"❌ Server did not start within {timeout} seconds")
    return False


def clear_databases():
    """Clear all users and businesses from the test databases"""
    try:
        # Clear users database
        conn = sqlite3.connect("users_test.db")
        cursor = conn.cursor()

        # Get count before clearing
        cursor.execute("SELECT COUNT(*) FROM users")
        users_before = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM businesses")
        businesses_before = cursor.fetchone()[0]

        # Clear all data
        cursor.execute("DELETE FROM users")
        cursor.execute("DELETE FROM businesses")
        conn.commit()

        # Get count after clearing
        cursor.execute("SELECT COUNT(*) FROM users")
        users_after = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM businesses")
        businesses_after = cursor.fetchone()[0]

        print(f"🧹 Database cleared:")
        print(f"   Users: {users_before} removed, {users_after} remaining")
        print(f"   Businesses: {businesses_before} removed, {businesses_after} remaining")
        
        conn.close()
        return True
    except Exception as e:
        print(f"❌ Failed to clear database: {e}")
        return False


def make_request(method: str, url: str, **kwargs) -> requests.Response:
    """Make HTTP request with error handling and logging"""
    try:
        print(f"📤 {method.upper()} {url}")
        if "json" in kwargs:
            print(f"   Data: {json.dumps(kwargs['json'], indent=2)}")
        if "params" in kwargs:
            print(f"   Params: {kwargs['params']}")

        response = requests.request(method, url, **kwargs)

        print(f"📥 Response: {response.status_code}")
        if response.headers.get("content-type", "").startswith("application/json"):
            try:
                response_data = response.json()
                print(f"   Body: {json.dumps(response_data, indent=2)}")
            except:
                print(f"   Body: {response.text}")
        else:
            print(f"   Body: {response.text}")

        return response
    except Exception as e:
        print(f"❌ Request failed: {e}")
        raise


def test_create_business(base_url: str, admin_user_id: str, business_name: str = "Test Business") -> Dict[str, Any]:
    """Test creating a business"""
    print("\n" + "=" * 50)
    print("🧪 Testing CREATE business")
    print("=" * 50)

    business_data = {
        "admin": admin_user_id,
        "business_id": "",  # Will be auto-generated
        "busn_name": business_name
    }

    response = make_request("POST", f"{base_url}/api/users/create-busn", json=business_data)

    if response.status_code == 200:
        print("✅ Business created successfully!")
        return response.json()
    else:
        print(f"❌ Failed to create business: {response.status_code}")
        print(f"   Error: {response.text}")
        return {}


def test_create_user_new_business(base_url: str, user_id: str) -> Dict[str, Any]:
    """Test creating a user with a new business (business_id that doesn't exist)"""
    print("\n" + "=" * 50)
    print("🧪 Testing CREATE user with NEW business")
    print("=" * 50)

    user_data = {
        "user_id": user_id,
        "business_id": "NONEXISTENT_BIZ_ID"  # This should trigger business creation
    }

    response = make_request("POST", f"{base_url}/api/users/create-user", json=user_data)

    if response.status_code == 200:
        print("✅ User created with new business successfully!")
        return response.json()
    else:
        print(f"❌ Failed to create user with new business: {response.status_code}")
        print(f"   Error: {response.text}")
        return {}


def test_create_user_existing_business(base_url: str, user_id: str, business_id: str) -> Dict[str, Any]:
    """Test creating a user and adding them to an existing business"""
    print("\n" + "=" * 50)
    print("🧪 Testing CREATE user with EXISTING business")
    print("=" * 50)

    user_data = {
        "user_id": user_id,
        "business_id": business_id
    }

    response = make_request("POST", f"{base_url}/api/users/create-user", json=user_data)

    if response.status_code == 200:
        print("✅ User added to existing business successfully!")
        return response.json()
    else:
        print(f"❌ Failed to add user to existing business: {response.status_code}")
        print(f"   Error: {response.text}")
        return {}


def test_read_user(base_url: str, user_id: str) -> Dict[str, Any]:
    """Test reading user information"""
    print("\n" + "=" * 50)
    print(f"🧪 Testing READ user (ID: {user_id})")
    print("=" * 50)

    response = make_request("GET", f"{base_url}/api/users/read-user", params={"user_id": user_id})

    if response.status_code == 200:
        print("✅ User retrieved successfully!")
        return response.json()
    else:
        print(f"❌ Failed to read user: {response.status_code}")
        print(f"   Error: {response.text}")
        return {}


def test_update_business(base_url: str, business_id: str, user_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
    """Test updating business information"""
    print("\n" + "=" * 50)
    print(f"🧪 Testing UPDATE business (ID: {business_id})")
    print("=" * 50)

    update_data = {
        "business_id": business_id,
        "user_id": user_id,
        **updates
    }

    response = make_request("POST", f"{base_url}/api/users/update-busn", json=update_data)

    if response.status_code == 200:
        print("✅ Business updated successfully!")
        return response.json()
    else:
        print(f"❌ Failed to update business: {response.status_code}")
        print(f"   Error: {response.text}")
        return {}


def test_delete_user(base_url: str, user_id: str) -> bool:
    """Test deleting a user"""
    print("\n" + "=" * 50)
    print(f"🧪 Testing DELETE user (ID: {user_id})")
    print("=" * 50)

    delete_data = {
        "user_id": user_id
    }

    response = make_request("POST", f"{base_url}/api/users/delete-user", json=delete_data)

    if response.status_code == 200:
        result = response.json()
        if result.get("user_deleted", False):
            print("✅ User deleted successfully!")
            return True
        else:
            print("⚠️ User deletion reported as unsuccessful")
            return False
    else:
        print(f"❌ Failed to delete user: {response.status_code}")
        return False


def test_get_users_list(base_url: str, params: Dict[str, Any] = None) -> List[Dict[str, Any]]:
    """Test getting list of users with optional filters"""
    print("\n" + "=" * 50)
    print("🧪 Testing GET users list")
    print("=" * 50)

    response = make_request("GET", f"{base_url}/api/users/", params=params or {})

    if response.status_code == 200:
        users = response.json()
        print(f"✅ Retrieved {len(users)} users")
        return users
    else:
        print(f"❌ Failed to get users list: {response.status_code}")
        return []


def test_get_user_with_transactions(base_url: str, user_id: str) -> Dict[str, Any]:
    """Test getting user with their transactions"""
    print("\n" + "=" * 50)
    print(f"🧪 Testing GET user with transactions (ID: {user_id})")
    print("=" * 50)

    response = make_request("GET", f"{base_url}/api/users/{user_id}/transactions")

    if response.status_code == 200:
        print("✅ User with transactions retrieved successfully!")
        return response.json()
    else:
        print(f"❌ Failed to get user with transactions: {response.status_code}")
        print(f"   Error: {response.text}")
        return {}


def test_legacy_endpoints(base_url: str, user_id: str, business_id: str):
    """Test legacy endpoints"""
    print("\n" + "=" * 50)
    print("🧪 Testing LEGACY endpoints")
    print("=" * 50)

    # Test legacy get user
    response = make_request("GET", f"{base_url}/api/users/{user_id}")
    if response.status_code == 200:
        print("✅ Legacy GET user endpoint works!")
    else:
        print(f"❌ Legacy GET user failed: {response.status_code}")

    # Test legacy create user
    user_data = {
        "user_id": f"{user_id}_legacy",
        "business_id": business_id
    }
    response = make_request("POST", f"{base_url}/api/users/", json=user_data)
    if response.status_code == 200:
        print("✅ Legacy CREATE user endpoint works!")
    else:
        print(f"❌ Legacy CREATE user failed: {response.status_code}")


def test_error_scenarios(base_url: str):
    """Test various error scenarios"""
    print("\n" + "=" * 50)
    print("🧪 Testing ERROR scenarios")
    print("=" * 50)

    # Test reading non-existent user
    response = make_request("GET", f"{base_url}/api/users/read-user", params={"user_id": "NONEXISTENT_USER"})
    if response.status_code == 404:
        print("✅ Non-existent user returns 404 as expected")
    else:
        print(f"⚠️ Non-existent user returned {response.status_code}, expected 404")

    # Test creating duplicate user
    user_data = {
        "user_id": "DUPLICATE_TEST_USER",
        "business_id": "ANY_BUSINESS"
    }
    
    # Create user first time
    response1 = make_request("POST", f"{base_url}/api/users/create-user", json=user_data)
    # Try to create same user again
    response2 = make_request("POST", f"{base_url}/api/users/create-user", json=user_data)
    
    if response2.status_code == 500:
        print("✅ Duplicate user creation returns 500 as expected")
    else:
        print(f"⚠️ Duplicate user creation returned {response2.status_code}, expected 500")

    # Test unauthorized business update
    update_data = {
        "business_id": "SOME_BUSINESS",
        "user_id": "UNAUTHORIZED_USER",
        "busn_name": "Hacked Business Name"
    }
    response = make_request("POST", f"{base_url}/api/users/update-busn", json=update_data)
    if response.status_code in [403, 404]:
        print("✅ Unauthorized business update rejected as expected")
    else:
        print(f"⚠️ Unauthorized business update returned {response.status_code}")


def run_comprehensive_tests():
    """Run all tests"""
    base_url = "http://127.0.0.1:8001"

    print("🚀 Starting comprehensive user API tests")
    print("=" * 60)

    # Clear database before starting
    print("🧹 Clearing databases before tests...")
    clear_databases()

    # Test data
    admin_user_id = "admin_user_123"
    employee_user_id_1 = "employee_user_456"
    employee_user_id_2 = "employee_user_789"
    
    created_users = []
    created_businesses = []

    try:
        # Test 1: Create a business
        print(f"\n📝 Creating business with admin {admin_user_id}...")
        business_result = test_create_business(base_url, admin_user_id, "Test Company Inc")
        if business_result:
            created_businesses.append(business_result)
            business_id = business_result.get("business_id")
            print(f"✅ Business created with ID: {business_id}")

            # Test 2: Create admin user for existing business
            print(f"\n👤 Creating admin user for existing business...")
            admin_user_result = test_create_user_existing_business(base_url, admin_user_id, business_id)
            if admin_user_result:
                created_users.append(admin_user_result)

            # Test 3: Create employee users
            print(f"\n👥 Creating employee users...")
            for i, emp_id in enumerate([employee_user_id_1, employee_user_id_2], 1):
                print(f"\n📝 Creating employee {i}: {emp_id}")
                emp_result = test_create_user_existing_business(base_url, emp_id, business_id)
                if emp_result:
                    created_users.append(emp_result)

            # Test 4: Read users
            print(f"\n📖 Reading user information...")
            for user_data in created_users:
                user_id = user_data.get("user_id")
                if user_id:
                    test_read_user(base_url, user_id)

            # Test 5: Update business (admin only operations)
            print(f"\n🔧 Testing business updates...")
            if business_id:
                # Test admin updating business name
                test_update_business(base_url, business_id, admin_user_id, {
                    "busn_name": "Updated Company Name"
                })
                
                # Test employee updating transactions (should work)
                test_update_business(base_url, business_id, employee_user_id_1, {
                    "transactions": ["TRANS_001", "TRANS_002"],
                    "watching": ["WATCH_001"]
                })
                
                # Test employee trying to update business name (should fail)
                test_update_business(base_url, business_id, employee_user_id_1, {
                    "busn_name": "Employee Trying to Change Name"
                })

            # Test 6: Get users list with filters
            print(f"\n📋 Testing user list retrieval...")
            test_get_users_list(base_url)
            test_get_users_list(base_url, {"limit": 2})
            test_get_users_list(base_url, {"search": "admin"})

            # Test 7: Get user with transactions
            print(f"\n💰 Testing user with transactions...")
            test_get_user_with_transactions(base_url, admin_user_id)

            # Test 8: Test legacy endpoints
            test_legacy_endpoints(base_url, admin_user_id, business_id)

        # Test 9: Create user with new business (auto-creation)
        print(f"\n🏢 Testing user creation with auto business creation...")
        new_user_id = "new_user_auto_business"
        auto_business_result = test_create_user_new_business(base_url, new_user_id)
        if auto_business_result:
            created_users.append(auto_business_result)

        # Test 10: Error scenarios
        test_error_scenarios(base_url)

        # Test 11: Admin transfer
        if business_id and len(created_users) >= 2:
            print(f"\n👑 Testing admin transfer...")
            test_update_business(base_url, business_id, admin_user_id, {
                "admin": employee_user_id_1
            })

        # Test 12: Delete users
        print(f"\n🗑️ Testing user deletion...")
        users_to_delete = [user_data.get("user_id") for user_data in created_users if user_data.get("user_id")]
        deleted_count = 0
        
        for user_id in users_to_delete:
            if user_id:
                success = test_delete_user(base_url, user_id)
                if success:
                    deleted_count += 1

        print(f"\n📊 Deletion Summary: {deleted_count}/{len(users_to_delete)} users deleted")

    except Exception as e:
        print(f"\n❌ Test suite failed with error: {e}")

    # Final verification
    print(f"\n🔍 Final verification...")
    remaining_users = test_get_users_list(base_url)

    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    print(f"✅ Businesses created: {len(created_businesses)}")
    print(f"✅ Users created: {len(created_users)}")
    print(f"✅ Users remaining after cleanup: {len(remaining_users)}")

    if len(remaining_users) <= 1:  # Some users might remain due to auto-created businesses
        print("🎉 TESTS COMPLETED! Most cleanup successful.")
    else:
        print("⚠️ Warning: Multiple users still remain after cleanup")

    # Final database clear
    print("\n🧹 Final database cleanup...")
    clear_databases()


def create_tables():
    """Create database tables if they don't exist"""
    try:
        conn = sqlite3.connect("users_test.db")
        cursor = conn.cursor()

        # Create users table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                user_id VARCHAR(255) PRIMARY KEY,
                business_id VARCHAR(255) NOT NULL,
                is_admin BOOLEAN DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Create businesses table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS businesses (
                business_id VARCHAR(255) PRIMARY KEY,
                busn_name VARCHAR(255) NOT NULL,
                admin VARCHAR(255) NOT NULL,
                employees TEXT DEFAULT '[]',
                transactions TEXT DEFAULT '[]',
                watching TEXT DEFAULT '[]',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.commit()
        conn.close()
        print("✅ Database tables created successfully")
        return True
    except Exception as e:
        print(f"❌ Failed to create database tables: {e}")
        return False


def main():
    """Main function to run server and tests"""
    print("🚀 User API Test Suite")
    print("=" * 40)

    # Create database tables first
    print("🔧 Creating database tables...")
    if not create_tables():
        print("❌ Could not create database tables. Exiting.")
        return

    # Start server in a separate process
    print("🔧 Starting FastAPI server...")
    server_process = multiprocessing.Process(target=run_server)
    server_process.start()

    try:
        # Wait for server to be ready
        if not wait_for_server():
            print("❌ Could not start server. Exiting.")
            return

        # Run tests
        run_comprehensive_tests()

    except KeyboardInterrupt:
        print("\n⚠️ Test interrupted by user")
    except Exception as e:
        print(f"\n❌ Test failed with error: {e}")
    finally:
        # Clean up
        print("\n🛑 Shutting down server...")
        server_process.terminate()
        server_process.join(timeout=5)
        if server_process.is_alive():
            server_process.kill()
        print("✅ Server stopped")


if __name__ == "__main__":
    main()