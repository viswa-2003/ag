#!/usr/bin/env python3
"""
Direct OTP send script - sends OTP to specified email
"""

import os
import sys
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from services.email_service import EmailService

def send_test_otp(email, name="Test User"):
    """Send a test OTP to the specified email"""
    
    print(f"📧 Sending OTP to: {email}")
    print(f"👤 Name: {name}")
    print(f"🔑 Using API Key: {os.getenv('RESEND_API_KEY')[:20]}...")
    print(f"🌐 Email Domain: {os.getenv('EMAIL_DOMAIN')}")
    print("-" * 60)
    
    try:
        # Initialize email service
        email_service = EmailService()
        
        # Generate OTP
        otp_code = EmailService.generate_otp()
        print(f"✓ Generated OTP: {otp_code}")
        
        # Send email
        print(f"📤 Sending email via Resend...")
        result = email_service.send_otp_email(email, otp_code, name)
        
        print("-" * 60)
        if result["success"]:
            print(f"✅ SUCCESS!")
            print(f"   Email ID: {result.get('email_id')}")
            print(f"   Message: {result.get('message')}")
            print(f"\n🔐 OTP Code (for testing): {otp_code}")
            print(f"⏱️  OTP expires in: 10 minutes")
            return True
        else:
            print(f"❌ FAILED!")
            print(f"   Error: {result.get('message')}")
            print(f"   Error Code: {result.get('error_code')}")
            return False
            
    except Exception as e:
        print(f"❌ Exception: {str(e)}")
        import traceback
        traceback.print_exc()
        return False

if __name__ == "__main__":
    if len(sys.argv) > 1:
        email = sys.argv[1]
        name = sys.argv[2] if len(sys.argv) > 2 else "Test User"
    else:
        email = "shyamsundaryedla1@gmail.com"
        name = "Shyam Sundary"
    
    success = send_test_otp(email, name)
    sys.exit(0 if success else 1)
