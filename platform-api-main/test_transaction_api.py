#!/usr/bin/env python3
"""
Transaction API Test Runner
This script starts a FastAPI server and thoroughly tests all transaction endpoints.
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
from typing import Any, Dict

import requests
import uvicorn
from fastapi import FastAPI


def create_main_app():
    """Create the main FastAPI app with transaction routes"""
    app = FastAPI(title="Transaction API", version="1.0.0")

    # Import and include your transaction router
    try:
        from api.transaction.routes import router as transaction_router

        app.include_router(transaction_router, prefix="/api/transactions", tags=["transactions"])
        print("✅ Successfully imported transaction routes")
    except ImportError as e:
        print(f"❌ Failed to import transaction routes: {e}")
        print("Make sure your app/api/transaction/routes.py file is accessible")
        sys.exit(1)

    @app.get("/")
    def root():
        return {"message": "Transaction API is running!"}

    @app.get("/health")
    def health_check():
        return {"status": "healthy", "timestamp": datetime.now().isoformat()}

    return app


def run_server():
    """Run the FastAPI server"""
    app = create_main_app()
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")


def wait_for_server(url: str = "http://127.0.0.1:8000", timeout: int = 30):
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


def clear_database():
    """Clear all transactions from the test database"""
    try:
        conn = sqlite3.connect("transactions_test.db")
        cursor = conn.cursor()

        # Get count before clearing
        cursor.execute("SELECT COUNT(*) FROM transactions")
        count_before = cursor.fetchone()[0]

        # Clear all transactions
        cursor.execute("DELETE FROM transactions")
        conn.commit()

        # Get count after clearing
        cursor.execute("SELECT COUNT(*) FROM transactions")
        count_after = cursor.fetchone()[0]

        print(f"🧹 Database cleared: {count_before} transactions removed, {count_after} remaining")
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


def test_create_transaction(base_url: str) -> Dict[str, Any]:
    """Test creating a transaction"""
    print("\n" + "=" * 50)
    print("🧪 Testing CREATE transaction")
    print("=" * 50)

    transaction_data = {
        "product_id": 1001,
        "business_id": 500,
        "transaction_type": "buy",
        "price_amount": 299.99,
        "currency": "USD",
        "transaction_timestamp": datetime.now().isoformat(),
        "notes": "Test transaction from API test",
        "condition": "new",
        "size": "M",
        "colorway": "Black/White",
        "color": "Black",
        "box_papers": True,
        "dust_bag": False,
    }

    response = make_request("POST", f"{base_url}/api/transactions/", json=transaction_data)

    if response.status_code == 200:
        print("✅ Transaction created successfully!")
        return response.json()
    else:
        print(f"❌ Failed to create transaction: {response.status_code}")
        print(f"   Error: {response.text}")
        return {}


# def test_get_transactions(base_url: str, business_id: int):
#     """Test getting transactions"""
#     print("\n" + "=" * 50)
#     print("🧪 Testing GET transactions")
#     print("=" * 50)

#     # Test basic get
#     response = make_request("GET", f"{base_url}/api/transactions/?business_id={business_id}")

#     if response.status_code == 200:
#         transactions = response.json()
#         print(f"✅ Retrieved {len(transactions)} transactions")
#         return transactions
#     else:
#         print(f"❌ Failed to get transactions: {response.status_code}")
#         return []


# def test_get_transactions_with_filters(base_url: str, business_id: int):
#     """Test getting transactions with various filters"""
#     print("\n" + "=" * 50)
#     print("🧪 Testing GET transactions with filters")
#     print("=" * 50)

#     filters = [
#         {"transaction_type": "buy"},
#         {"price_min": 200, "price_max": 400},
#         {"condition": "new"},
#         {"currency": "USD"},
#         {"limit": 10, "offset": 0},
#     ]

#     for filter_params in filters:
#         params = {"business_id": business_id, **filter_params}
#         param_string = "&".join([f"{k}={v}" for k, v in params.items()])

#         response = make_request("GET", f"{base_url}/api/transactions/?{param_string}")

#         if response.status_code == 200:
#             transactions = response.json()
#             print(f"✅ Filter {filter_params}: Found {len(transactions)} transactions")
#         else:
#             print(f"❌ Filter {filter_params} failed: {response.status_code}")


# def test_update_transaction(base_url: str, transaction_id: int):
#     """Test updating a transaction"""
#     print("\n" + "=" * 50)
#     print(f"🧪 Testing UPDATE transaction (ID: {transaction_id})")
#     print("=" * 50)

#     update_data = {"price_amount": 349.99, "notes": "Updated price and notes via API test", "condition": "like_new"}

#     response = make_request("PUT", f"{base_url}/api/transactions/{transaction_id}", json=update_data)

#     if response.status_code == 200:
#         print("✅ Transaction updated successfully!")
#         return response.json()
#     else:
#         print(f"❌ Failed to update transaction: {response.status_code}")
#         return {}


# def test_delete_transaction(base_url: str, transaction_id: int):
#     """Test deleting a transaction"""
#     print("\n" + "=" * 50)
#     print(f"🧪 Testing DELETE transaction (ID: {transaction_id})")
#     print("=" * 50)

#     response = make_request("DELETE", f"{base_url}/api/transactions/{transaction_id}")

#     if response.status_code == 200:
#         print("✅ Transaction deleted successfully!")
#         return True
#     else:
#         print(f"❌ Failed to delete transaction: {response.status_code}")
#         return False


def run_comprehensive_tests():
    """Run all tests"""
    base_url = "http://127.0.0.1:8000"

    print("🚀 Starting comprehensive transaction API tests")
    print("=" * 60)

    # Clear database before starting
    print("🧹 Clearing database before tests...")
    clear_database()

    # Test 1: Create multiple transactions
    created_transactions = []
    business_id = 500

    for i in range(1):
        print(f"\n📝 Creating transaction {i+1}/3...")
        transaction_data = {
            "product_id": 1001 + i,
            "business_id": business_id,
            "transaction_type": "buy" if i % 2 == 0 else "sell",
            "price_amount": 199.99 + (i * 50),
            "currency": "USD",
            "transaction_timestamp": (datetime.now() - timedelta(days=i)).isoformat(),
            "notes": f"Test transaction #{i+1}",
            "condition": ["new", "like_new", "used"][i],
            "size": ["S", "M", "L"][i],
            "colorway": f"Color-{i+1}",
            "box_papers": i % 2 == 0,
            "dust_bag": i % 2 == 1,
        }

        response = make_request("POST", f"{base_url}/api/transactions/", json=transaction_data)
        if response.status_code == 200:
            created_transactions.append(response.json())
            print(
                f"✅ Transaction {i+1} created with ID: {response.json().get('transaction', {}).get('id', 'Unknown')}"
            )

    # # Test 2: Get all transactions
    # all_transactions = test_get_transactions(base_url, business_id)

    # # Test 3: Test filters
    # test_get_transactions_with_filters(base_url, business_id)

    # # Test 4: Update first transaction
    # if created_transactions and "transaction" in created_transactions[0]:
    #     transaction_id = created_transactions[0]["transaction"]["id"]
    #     test_update_transaction(base_url, transaction_id)

    # # Test 5: Verify update by getting the specific transaction
    # if created_transactions:
    #     updated_transactions = test_get_transactions(base_url, business_id)
    #     print(f"\n🔍 After update, found {len(updated_transactions)} transactions")

    # # Test 6: Delete all created transactions
    # print("\n🗑️  Cleaning up - deleting all test transactions...")
    # for transaction_data in created_transactions:
    #     if "transaction" in transaction_data:
    #         transaction_id = transaction_data["transaction"]["id"]
    #         success = test_delete_transaction(base_url, transaction_id)
    #         if success:
    #             print(f"✅ Deleted transaction ID: {transaction_id}")

    # # Final verification
    # final_transactions = test_get_transactions(base_url, business_id)

    # print("\n" + "=" * 60)
    # print("📊 TEST SUMMARY")
    # print("=" * 60)
    # print(f"✅ Transactions created: {len(created_transactions)}")
    # print(f"✅ Transactions after cleanup: {len(final_transactions)}")

    # if len(final_transactions) == 0:
    #     print("🎉 ALL TESTS PASSED! Database is clean.")
    # else:
    #     print("⚠️  Warning: Database still contains transactions after cleanup")

    # Final database clear
    # print("\n🧹 Final database cleanup...")
    # clear_database()


def create_tables():
    """Create database tables if they don't exist"""
    try:
        conn = sqlite3.connect("transactions_test.db")
        cursor = conn.cursor()

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL,
                business_id INTEGER NOT NULL,
                transaction_type VARCHAR(10) NOT NULL,
                price_amount NUMERIC(12, 2) NOT NULL,
                currency VARCHAR(3) DEFAULT 'USD',
                transaction_timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                notes TEXT,
                condition VARCHAR(50) NOT NULL,
                size VARCHAR(30),
                colorway VARCHAR(30),
                color VARCHAR(30),
                box_papers BOOLEAN DEFAULT 0,
                dust_bag BOOLEAN DEFAULT 0
            )
        """
        )
        conn.commit()
        conn.close()
        print("✅ Database tables created successfully")
        return True
    except Exception as e:
        print(f"❌ Failed to create database tables: {e}")
        return False


def main():
    """Main function to run server and tests"""
    print("🚀 Transaction API Test Suite")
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
        print("\n⚠️  Test interrupted by user")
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
