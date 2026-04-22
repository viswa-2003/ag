"""
Authentication Service Module - Handles user signup, OTP management with deduplication
"""

import logging
from typing import Tuple, Dict, Any, Optional
from datetime import datetime, timedelta
import psycopg2
from psycopg2.extras import RealDictCursor
import bcrypt

from .email_service import EmailService

logger = logging.getLogger(__name__)


class AuthService:
    """
    Handles authentication operations including OTP generation, validation, and user signup.
    Implements deduplication logic to prevent duplicate OTP sends.
    """

    def __init__(self, db_connection_string: str):
        """
        Initialize auth service with database connection.
        
        Args:
            db_connection_string: PostgreSQL connection string
        """
        self.db_connection_string = db_connection_string
        self.email_service = EmailService()
        self.otp_cooldown_minutes = 2  # Prevent resend for 2 minutes

    def get_db_connection(self):
        """Get database connection."""
        try:
            conn = psycopg2.connect(self.db_connection_string)
            return conn
        except Exception as e:
            logger.error(f"Database connection failed: {str(e)}")
            raise

    def _check_active_otp_exists(self, email: str, conn=None) -> bool:
        """
        Check if an active (unused and not expired) OTP exists for email.
        This prevents duplicate OTP sends within cooldown period.
        
        Args:
            email: User email
            conn: Database connection (creates new if not provided)
            
        Returns:
            True if active OTP exists, False otherwise
        """
        should_close = conn is None
        try:
            if conn is None:
                conn = self.get_db_connection()
            
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            # Check for active OTP sent within cooldown period
            cursor.execute("""
                SELECT id FROM otp_requests
                WHERE email = %s 
                AND is_used = FALSE 
                AND expires_at > CURRENT_TIMESTAMP
                AND created_at > CURRENT_TIMESTAMP - INTERVAL '%s minutes'
                LIMIT 1
            """, (email, self.otp_cooldown_minutes))
            
            result = cursor.fetchone()
            cursor.close()
            
            return result is not None
            
        except Exception as e:
            logger.error(f"Error checking active OTP: {str(e)}")
            return False
        finally:
            if should_close and conn:
                conn.close()

    def request_otp(self, email: str, user_name: str = None, ip_address: str = None) -> Dict[str, Any]:
        """
        Request OTP for email signup with deduplication.
        Ensures only one OTP is sent within cooldown period.
        
        Args:
            email: User email address
            user_name: Optional user name for personalization
            ip_address: Optional IP address for logging
            
        Returns:
            Dict with status, message, and OTP details
        """
        conn = None
        try:
            conn = self.get_db_connection()
            
            # Check for active OTP (deduplication)
            if self._check_active_otp_exists(email, conn):
                logger.warning(f"OTP request blocked for {email}: Active OTP exists within cooldown")
                return {
                    "success": False,
                    "message": f"OTP already sent. Please wait {self.otp_cooldown_minutes} minutes before requesting new OTP.",
                    "error_code": "OTP_RATE_LIMITED",
                    "retry_after_seconds": self.otp_cooldown_minutes * 60
                }
            
            # Generate new OTP
            otp_code = EmailService.generate_otp(length=6)
            
            cursor = conn.cursor()
            
            # Insert OTP record
            cursor.execute("""
                INSERT INTO otp_requests (email, otp_code, request_ip)
                VALUES (%s, %s, %s)
                RETURNING id, created_at, expires_at
            """, (email, otp_code, ip_address))
            
            otp_record = cursor.fetchone()
            conn.commit()
            
            logger.info(f"OTP generated for {email}")
            
            # Send OTP via email
            email_result = self.email_service.send_otp_email(email, otp_code, user_name)
            
            if email_result["success"]:
                logger.info(f"OTP successfully sent to {email}")
                return {
                    "success": True,
                    "message": "OTP sent to your email address",
                    "email": email,
                    "email_id": email_result.get("email_id")
                }
            else:
                # OTP was generated but email failed
                logger.error(f"Email send failed for {email}: {email_result.get('message')}")
                return {
                    "success": False,
                    "message": email_result.get("message", "Failed to send OTP email"),
                    "error_code": email_result.get("error_code", "EMAIL_SEND_FAILED")
                }
            
        except Exception as e:
            logger.error(f"Error requesting OTP for {email}: {str(e)}")
            return {
                "success": False,
                "message": "Failed to process OTP request",
                "error_code": "OTP_REQUEST_FAILED"
            }
        finally:
            if conn:
                conn.close()

    def verify_otp(self, email: str, otp_code: str) -> Dict[str, Any]:
        """
        Verify OTP code.
        
        Args:
            email: User email
            otp_code: OTP code to verify
            
        Returns:
            Dict with verification status
        """
        conn = None
        try:
            conn = self.get_db_connection()
            cursor = conn.cursor(cursor_factory=RealDictCursor)
            
            # Find valid OTP
            cursor.execute("""
                SELECT id, otp_code, is_used, expires_at FROM otp_requests
                WHERE email = %s 
                AND otp_code = %s
                AND is_used = FALSE
                ORDER BY created_at DESC
                LIMIT 1
            """, (email, otp_code))
            
            otp_record = cursor.fetchone()
            
            if not otp_record:
                logger.warning(f"OTP verification failed for {email}: Invalid or used OTP")
                return {
                    "success": False,
                    "message": "Invalid OTP code",
                    "error_code": "INVALID_OTP"
                }
            
            # Check expiration
            if datetime.now() > otp_record['expires_at']:
                logger.warning(f"OTP verification failed for {email}: Expired OTP")
                return {
                    "success": False,
                    "message": "OTP has expired",
                    "error_code": "OTP_EXPIRED"
                }
            
            # Mark OTP as used
            cursor.execute("""
                UPDATE otp_requests
                SET is_used = TRUE, verified_at = CURRENT_TIMESTAMP
                WHERE id = %s
            """, (otp_record['id'],))
            
            conn.commit()
            logger.info(f"OTP verified successfully for {email}")
            
            return {
                "success": True,
                "message": "OTP verified successfully",
                "email": email
            }
            
        except Exception as e:
            logger.error(f"Error verifying OTP for {email}: {str(e)}")
            return {
                "success": False,
                "message": "Failed to verify OTP",
                "error_code": "OTP_VERIFICATION_FAILED"
            }
        finally:
            if conn:
                conn.close()

    def signup_user(self, email: str, name: str, password: str, region_state: str, 
                   region_district: str = None, otp_code: str = None) -> Dict[str, Any]:
        """
        Create new user account after OTP verification.
        
        Args:
            email: User email
            name: User name
            password: User password (will be hashed)
            region_state: User's state
            region_district: User's district (optional)
            otp_code: OTP code for verification
            
        Returns:
            Dict with signup status
        """
        conn = None
        try:
            # Verify OTP if provided
            if otp_code:
                otp_result = self.verify_otp(email, otp_code)
                if not otp_result["success"]:
                    return otp_result
            
            conn = self.get_db_connection()
            cursor = conn.cursor()
            
            # Hash password
            hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
            
            try:
                # Insert user
                cursor.execute("""
                    INSERT INTO users (name, email, region_state, region_district)
                    VALUES (%s, %s, %s, %s)
                    RETURNING id, email, created_at
                """, (name, email, region_state, region_district))
                
                user = cursor.fetchone()
                conn.commit()
                
                logger.info(f"User signed up successfully: {email}")
                
                return {
                    "success": True,
                    "message": "Signup successful",
                    "user": {
                        "id": user[0],
                        "email": user[1],
                        "created_at": user[2]
                    }
                }
            
            except psycopg2.IntegrityError:
                conn.rollback()
                logger.warning(f"Signup failed for {email}: Email already exists")
                return {
                    "success": False,
                    "message": "Email already registered",
                    "error_code": "EMAIL_EXISTS"
                }
            
        except Exception as e:
            logger.error(f"Error during signup for {email}: {str(e)}")
            return {
                "success": False,
                "message": "Signup failed",
                "error_code": "SIGNUP_FAILED"
            }
        finally:
            if conn:
                conn.close()

    def cleanup_expired_otps(self):
        """
        Clean up expired OTPs from database.
        Can be called periodically via a background job.
        """
        conn = None
        try:
            conn = self.get_db_connection()
            cursor = conn.cursor()
            
            cursor.execute("""
                DELETE FROM otp_requests
                WHERE expires_at < CURRENT_TIMESTAMP - INTERVAL '1 hour'
            """)
            
            deleted_count = cursor.rowcount
            conn.commit()
            
            logger.info(f"Cleaned up {deleted_count} expired OTP records")
            
        except Exception as e:
            logger.error(f"Error cleaning up expired OTPs: {str(e)}")
        finally:
            if conn:
                conn.close()
