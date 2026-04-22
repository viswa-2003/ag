"""
Email Service Module - Handles OTP delivery and email communications via Resend API
"""

import os
import logging
from typing import Tuple, Dict, Any
from datetime import datetime, timedelta
import random
import string

try:
    from resend import Resend
    RESEND_AVAILABLE = True
except ImportError:
    RESEND_AVAILABLE = False
    logging.warning("Resend API client not installed. Install with: pip install resend")

logger = logging.getLogger(__name__)


class EmailService:
    """
    Service for managing email communications through Resend API.
    Handles OTP generation and delivery with deduplication logic.
    """

    def __init__(self):
        """Initialize Resend client with API key from environment variables."""
        self.api_key = os.getenv('RESEND_API_KEY')
        self.domain = os.getenv('EMAIL_DOMAIN', 'promptify.fun')
        
        if not self.api_key:
            logger.error("RESEND_API_KEY environment variable not set")
            raise ValueError("RESEND_API_KEY environment variable is required")
        
        if RESEND_AVAILABLE:
            self.client = Resend(api_key=self.api_key)
        else:
            self.client = None
            logger.warning("Resend client not available. Email delivery disabled.")

    @staticmethod
    def generate_otp(length: int = 6) -> str:
        """
        Generate a random OTP code.
        
        Args:
            length: Length of OTP code (default: 6 digits)
            
        Returns:
            String containing random digits
        """
        return ''.join(random.choices(string.digits, k=length))

    def send_otp_email(self, email: str, otp_code: str, user_name: str = None) -> Dict[str, Any]:
        """
        Send OTP email via Resend API.
        
        Args:
            email: Recipient email address
            otp_code: OTP code to send
            user_name: Optional user name for personalization
            
        Returns:
            Dict with status and message
        """
        if not self.client:
            logger.error("Resend client not initialized")
            return {
                "success": False,
                "message": "Email service not configured",
                "error_code": "SERVICE_UNAVAILABLE"
            }

        try:
            # Prepare email content
            subject = "Your OTP for AgriPrice Signup"
            salutation = f"Hi {user_name}," if user_name else "Hello,"
            
            html_content = f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2d5016; margin-bottom: 20px;">AgriPrice Account Verification</h2>
                
                <p style="font-size: 16px; color: #333; line-height: 1.6;">
                    {salutation}
                </p>
                
                <p style="font-size: 14px; color: #666; line-height: 1.6;">
                    You're signing up for AgriPrice. Use the following code to verify your email address:
                </p>
                
                <div style="background-color: #f0f4e8; padding: 20px; border-radius: 8px; text-align: center; margin: 25px 0;">
                    <p style="font-size: 32px; font-weight: bold; color: #2d5016; letter-spacing: 5px; margin: 0;">
                        {otp_code}
                    </p>
                </div>
                
                <p style="font-size: 14px; color: #666; line-height: 1.6;">
                    This code will expire in 10 minutes. If you didn't request this code, please ignore this email.
                </p>
                
                <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
                
                <p style="font-size: 12px; color: #999; line-height: 1.4;">
                    AgriPrice Intelligence<br>
                    Delivering real-time agricultural market insights<br>
                    <a href="https://{self.domain}" style="color: #2d5016; text-decoration: none;">promptify.fun</a>
                </p>
            </div>
            """
            
            # Send email via Resend
            response = self.client.emails.send({
                "from": f"noreply@{self.domain}",
                "to": email,
                "subject": subject,
                "html": html_content,
            })
            
            logger.info(f"OTP email sent successfully to {email}")
            return {
                "success": True,
                "message": "OTP email sent successfully",
                "email_id": response.get('id') if isinstance(response, dict) else str(response)
            }
            
        except Exception as e:
            logger.error(f"Failed to send OTP email to {email}: {str(e)}")
            return {
                "success": False,
                "message": f"Failed to send OTP email: {str(e)}",
                "error_code": "EMAIL_SEND_FAILED"
            }

    def send_verification_email(self, email: str, verification_link: str, user_name: str = None) -> Dict[str, Any]:
        """
        Send verification email with link.
        
        Args:
            email: Recipient email address
            verification_link: Link for email verification
            user_name: Optional user name
            
        Returns:
            Dict with status and message
        """
        if not self.client:
            return {
                "success": False,
                "message": "Email service not configured",
                "error_code": "SERVICE_UNAVAILABLE"
            }

        try:
            salutation = f"Hi {user_name}," if user_name else "Hello,"
            
            html_content = f"""
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2d5016; margin-bottom: 20px;">Verify Your Email</h2>
                
                <p style="font-size: 16px; color: #333; line-height: 1.6;">
                    {salutation}
                </p>
                
                <p style="font-size: 14px; color: #666; line-height: 1.6;">
                    Please verify your email address to complete your AgriPrice registration:
                </p>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{verification_link}" style="background-color: #2d5016; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">
                        Verify Email
                    </a>
                </div>
                
                <p style="font-size: 12px; color: #999;">
                    Or copy this link: <a href="{verification_link}" style="color: #2d5016;">{verification_link}</a>
                </p>
            </div>
            """
            
            response = self.client.emails.send({
                "from": f"noreply@{self.domain}",
                "to": email,
                "subject": "Verify Your AgriPrice Email",
                "html": html_content,
            })
            
            logger.info(f"Verification email sent to {email}")
            return {
                "success": True,
                "message": "Verification email sent successfully"
            }
            
        except Exception as e:
            logger.error(f"Failed to send verification email: {str(e)}")
            return {
                "success": False,
                "message": f"Failed to send email: {str(e)}",
                "error_code": "EMAIL_SEND_FAILED"
            }
