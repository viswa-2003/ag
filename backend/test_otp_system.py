"""
Test script for OTP and Email functionality
Run this to verify Resend API integration and OTP system
"""

import os
import sys
from dotenv import load_dotenv
import requests
import json
from datetime import datetime

# Load environment variables
load_dotenv()

# Configuration
BASE_URL = "http://localhost:5000"
API_KEY = os.getenv('RESEND_API_KEY')
EMAIL_DOMAIN = os.getenv('EMAIL_DOMAIN', 'promptify.fun')

TEST_EMAIL = "test@example.com"
TEST_NAME = "Test User"

class bcolors:
    """ANSI color codes for terminal output"""
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'
    UNDERLINE = '\033[4m'


def print_section(title):
    """Print formatted section header"""
    print(f"\n{bcolors.HEADER}{bcolors.BOLD}{'='*70}{bcolors.ENDC}")
    print(f"{bcolors.HEADER}{bcolors.BOLD}{title:^70}{bcolors.ENDC}")
    print(f"{bcolors.HEADER}{bcolors.BOLD}{'='*70}{bcolors.ENDC}\n")


def print_success(msg):
    print(f"{bcolors.OKGREEN}✓ {msg}{bcolors.ENDC}")


def print_error(msg):
    print(f"{bcolors.FAIL}✗ {msg}{bcolors.ENDC}")


def print_info(msg):
    print(f"{bcolors.OKCYAN}ℹ {msg}{bcolors.ENDC}")


def print_warning(msg):
    print(f"{bcolors.WARNING}⚠ {msg}{bcolors.ENDC}")


def check_environment():
    """Check if required environment variables are set"""
    print_section("Environment Configuration Check")
    
    checks = {
        "RESEND_API_KEY": os.getenv('RESEND_API_KEY'),
        "EMAIL_DOMAIN": os.getenv('EMAIL_DOMAIN'),
        "DATABASE_URL": os.getenv('DATABASE_URL'),
    }
    
    all_set = True
    for key, value in checks.items():
        if value:
            print_success(f"{key} is set")
        else:
            print_error(f"{key} is NOT set")
            all_set = False
    
    if not all_set:
        print_error("\nSome required environment variables are missing!")
        print_info("Create .env file with required variables. See .env.example for template.")
        return False
    
    return True


def check_flask_server():
    """Check if Flask server is running"""
    print_section("Flask Server Health Check")
    
    try:
        response = requests.get(f"{BASE_URL}/api/health", timeout=5)
        if response.status_code == 200:
            print_success(f"Flask server is running on {BASE_URL}")
            data = response.json()
            print_info(f"Auth Service: {data.get('services', {}).get('auth_service', 'unknown')}")
            return True
        else:
            print_error(f"Flask server returned status {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print_error(f"Cannot connect to Flask server at {BASE_URL}")
        print_info("Make sure Flask server is running: python api/app.py")
        return False
    except Exception as e:
        print_error(f"Error checking server: {str(e)}")
        return False


def test_request_otp():
    """Test OTP request endpoint"""
    print_section("Test 1: Request OTP")
    
    payload = {
        "email": TEST_EMAIL,
        "name": TEST_NAME
    }
    
    print_info(f"Requesting OTP for: {TEST_EMAIL}")
    print_info(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/auth/signup/request-otp",
            json=payload,
            timeout=10
        )
        
        data = response.json()
        
        print_info(f"Response Status: {response.status_code}")
        print_info(f"Response: {json.dumps(data, indent=2)}")
        
        if response.status_code == 200 and data.get('success'):
            print_success("OTP requested successfully!")
            return data
        elif response.status_code == 429:
            print_warning("Rate limited - OTP already sent recently")
            print_info(f"Retry after: {data.get('retry_after_seconds')} seconds")
            return None
        else:
            print_error(f"Failed to request OTP: {data.get('message')}")
            return None
            
    except requests.exceptions.Timeout:
        print_error("Request timeout - Check if server is running")
        return None
    except Exception as e:
        print_error(f"Error: {str(e)}")
        return None


def test_rate_limiting():
    """Test rate limiting - should fail immediately after first request"""
    print_section("Test 2: Rate Limiting (Duplicate OTP Prevention)")
    
    print_info("Attempting to request OTP immediately after first request...")
    
    payload = {
        "email": TEST_EMAIL,
        "name": TEST_NAME
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/auth/signup/request-otp",
            json=payload,
            timeout=10
        )
        
        data = response.json()
        
        if response.status_code == 429:
            print_success("Rate limiting working correctly!")
            print_info(f"Message: {data.get('message')}")
            print_info(f"Retry after: {data.get('retry_after_seconds')} seconds")
            return True
        elif response.status_code == 200 and not data.get('success'):
            print_success("Duplicate OTP prevented!")
            print_info(f"Message: {data.get('message')}")
            return True
        else:
            print_warning("Rate limiting may not be working as expected")
            print_info(f"Status: {response.status_code}")
            return False
            
    except Exception as e:
        print_error(f"Error: {str(e)}")
        return False


def test_invalid_inputs():
    """Test invalid input validation"""
    print_section("Test 3: Input Validation")
    
    test_cases = [
        {
            "name": "Missing email",
            "payload": {"name": TEST_NAME},
            "expected_error": "INVALID_EMAIL"
        },
        {
            "name": "Invalid email format",
            "payload": {"email": "notanemail", "name": TEST_NAME},
            "expected_error": "INVALID_EMAIL"
        },
        {
            "name": "Missing name",
            "payload": {"email": TEST_EMAIL},
            "expected_error": "INVALID_NAME"
        },
    ]
    
    all_passed = True
    
    for test_case in test_cases:
        print_info(f"\nTesting: {test_case['name']}")
        
        try:
            response = requests.post(
                f"{BASE_URL}/api/auth/signup/request-otp",
                json=test_case['payload'],
                timeout=10
            )
            
            if response.status_code >= 400:
                data = response.json()
                if test_case['expected_error'] in str(data.get('error_code', '')):
                    print_success(f"Correctly rejected: {data.get('message')}")
                else:
                    print_warning(f"Rejected but unexpected error: {data.get('error_code')}")
                    all_passed = False
            else:
                print_error("Should have been rejected!")
                all_passed = False
                
        except Exception as e:
            print_error(f"Error: {str(e)}")
            all_passed = False
    
    return all_passed


def test_health_endpoint():
    """Test health check endpoint"""
    print_section("Test 4: Health Check Endpoint")
    
    try:
        response = requests.get(f"{BASE_URL}/api/health", timeout=5)
        data = response.json()
        
        print_info(f"Status: {data.get('status')}")
        print_info(f"Auth Service: {data.get('services', {}).get('auth_service')}")
        print_info(f"Database: {data.get('services', {}).get('database')}")
        
        print_success("Health check passed!")
        return True
        
    except Exception as e:
        print_error(f"Health check failed: {str(e)}")
        return False


def run_all_tests():
    """Run all tests in sequence"""
    print(f"{bcolors.BOLD}{bcolors.OKCYAN}")
    print("╔" + "═"*68 + "╗")
    print("║" + " "*68 + "║")
    print("║" + "AgriPrice OTP System - Test Suite".center(68) + "║")
    print("║" + " "*68 + "║")
    print("╚" + "═"*68 + "╝")
    print(f"{bcolors.ENDC}\n")
    
    # Pre-flight checks
    if not check_environment():
        print_error("\n❌ Environment setup incomplete. Exiting.")
        return False
    
    if not check_flask_server():
        print_error("\n❌ Flask server not running. Exiting.")
        return False
    
    # Run tests
    results = {
        "Health Check": test_health_endpoint(),
        "Input Validation": test_invalid_inputs(),
        "Request OTP": test_request_otp() is not None,
        "Rate Limiting": test_rate_limiting(),
    }
    
    # Summary
    print_section("Test Summary")
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for test_name, result in results.items():
        if result:
            print_success(f"{test_name}")
        else:
            print_error(f"{test_name}")
    
    print_info(f"\nPassed: {passed}/{total}")
    
    if passed == total:
        print(f"\n{bcolors.OKGREEN}{bcolors.BOLD}✓ All tests passed!{bcolors.ENDC}")
        return True
    else:
        print(f"\n{bcolors.FAIL}{bcolors.BOLD}✗ Some tests failed!{bcolors.ENDC}")
        return False


if __name__ == "__main__":
    success = run_all_tests()
    sys.exit(0 if success else 1)
