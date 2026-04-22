from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import random
import os
import logging
from dotenv import load_dotenv
from services.auth_service import AuthService
from services.email_service import EmailService

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize services
try:
    DB_CONNECTION_STRING = os.getenv(
        'DATABASE_URL',
        'postgresql://user:password@localhost:5432/agriprice'
    )
    auth_service = AuthService(DB_CONNECTION_STRING)
    logger.info("AuthService initialized successfully")
except Exception as e:
    logger.error(f"Failed to initialize AuthService: {str(e)}")
    auth_service = None

# Mock database for demonstration
MARKET_DATA = {
    "wheat": {"current": 2350, "trend": "up", "confidence": 88},
    "rice": {"current": 4200, "trend": "down", "confidence": 75},
}


# ============================================================================
# AUTHENTICATION ENDPOINTS
# ============================================================================

@app.route('/api/auth/signup/request-otp', methods=['POST'])
def request_otp():
    """
    Request OTP for email verification during signup.
    
    Request body:
    {
        "email": "user@example.com",
        "name": "User Name"
    }
    
    Returns:
        - 200: OTP sent successfully
        - 400: Invalid input or rate limited
        - 500: Server error
    """
    try:
        if not auth_service:
            return jsonify({
                "success": False,
                "message": "Authentication service not available",
                "error_code": "SERVICE_UNAVAILABLE"
            }), 503

        data = request.json
        
        if not data:
            return jsonify({
                "success": False,
                "message": "Request body is required",
                "error_code": "INVALID_REQUEST"
            }), 400
        
        email = data.get('email', '').strip()
        name = data.get('name', '').strip()
        
        # Validate email format
        if not email or '@' not in email:
            return jsonify({
                "success": False,
                "message": "Valid email address is required",
                "error_code": "INVALID_EMAIL"
            }), 400
        
        if not name:
            return jsonify({
                "success": False,
                "message": "Name is required",
                "error_code": "INVALID_NAME"
            }), 400
        
        # Get client IP for logging
        client_ip = request.remote_addr or request.headers.get('X-Forwarded-For')
        
        # Request OTP
        result = auth_service.request_otp(email, name, client_ip)
        
        if result["success"]:
            return jsonify(result), 200
        else:
            # Rate limiting returns 429
            if result.get("error_code") == "OTP_RATE_LIMITED":
                return jsonify(result), 429
            return jsonify(result), 400
    
    except Exception as e:
        logger.error(f"Error in request_otp endpoint: {str(e)}")
        return jsonify({
            "success": False,
            "message": "Failed to process OTP request",
            "error_code": "INTERNAL_ERROR"
        }), 500


@app.route('/api/auth/signup/verify-otp', methods=['POST'])
def verify_otp():
    """
    Verify OTP and create user account.
    
    Request body:
    {
        "email": "user@example.com",
        "otp": "123456",
        "name": "User Name",
        "password": "securePassword123",
        "region_state": "Maharashtra",
        "region_district": "Pune"
    }
    
    Returns:
        - 200: User created successfully
        - 400: Invalid OTP or input
        - 500: Server error
    """
    try:
        if not auth_service:
            return jsonify({
                "success": False,
                "message": "Authentication service not available",
                "error_code": "SERVICE_UNAVAILABLE"
            }), 503

        data = request.json
        
        if not data:
            return jsonify({
                "success": False,
                "message": "Request body is required",
                "error_code": "INVALID_REQUEST"
            }), 400
        
        email = data.get('email', '').strip()
        otp_code = data.get('otp', '').strip()
        name = data.get('name', '').strip()
        password = data.get('password', '')
        region_state = data.get('region_state', '').strip()
        region_district = data.get('region_district', '').strip()
        
        # Validate required fields
        if not all([email, otp_code, name, password, region_state]):
            return jsonify({
                "success": False,
                "message": "Email, OTP, name, password, and region_state are required",
                "error_code": "MISSING_FIELDS"
            }), 400
        
        # Validate OTP format (should be 6 digits)
        if len(otp_code) != 6 or not otp_code.isdigit():
            return jsonify({
                "success": False,
                "message": "Invalid OTP format. OTP must be 6 digits",
                "error_code": "INVALID_OTP_FORMAT"
            }), 400
        
        # Validate password strength
        if len(password) < 8:
            return jsonify({
                "success": False,
                "message": "Password must be at least 8 characters long",
                "error_code": "WEAK_PASSWORD"
            }), 400
        
        # Signup user
        result = auth_service.signup_user(
            email=email,
            name=name,
            password=password,
            region_state=region_state,
            region_district=region_district,
            otp_code=otp_code
        )
        
        if result["success"]:
            return jsonify(result), 201
        else:
            if result.get("error_code") == "EMAIL_EXISTS":
                return jsonify(result), 409  # Conflict
            elif result.get("error_code") in ["INVALID_OTP", "OTP_EXPIRED"]:
                return jsonify(result), 400
            return jsonify(result), 400
    
    except Exception as e:
        logger.error(f"Error in verify_otp endpoint: {str(e)}")
        return jsonify({
            "success": False,
            "message": "Failed to complete signup",
            "error_code": "INTERNAL_ERROR"
        }), 500


@app.route('/api/auth/resend-otp', methods=['POST'])
def resend_otp():
    """
    Resend OTP if previous one hasn't been used.
    Respects the cooldown period to prevent abuse.
    
    Request body:
    {
        "email": "user@example.com",
        "name": "User Name"
    }
    
    Returns:
        - 200: OTP resent
        - 429: Rate limited (must wait before resending)
        - 400: Invalid input
    """
    try:
        if not auth_service:
            return jsonify({
                "success": False,
                "message": "Authentication service not available",
                "error_code": "SERVICE_UNAVAILABLE"
            }), 503

        data = request.json
        email = data.get('email', '').strip()
        name = data.get('name', '').strip()
        
        if not email:
            return jsonify({
                "success": False,
                "message": "Email is required",
                "error_code": "INVALID_EMAIL"
            }), 400
        
        client_ip = request.remote_addr or request.headers.get('X-Forwarded-For')
        
        # This internally checks cooldown and prevents duplicates
        result = auth_service.request_otp(email, name, client_ip)
        
        if result["success"]:
            return jsonify(result), 200
        elif result.get("error_code") == "OTP_RATE_LIMITED":
            return jsonify(result), 429
        else:
            return jsonify(result), 400
    
    except Exception as e:
        logger.error(f"Error in resend_otp endpoint: {str(e)}")
        return jsonify({
            "success": False,
            "message": "Failed to resend OTP",
            "error_code": "INTERNAL_ERROR"
        }), 500


# ============================================================================
# MARKET & PREDICTION ENDPOINTS (EXISTING)
# ============================================================================

@app.route('/api/predict', methods=['POST'])
def predict_price():
    """
    Endpoint to trigger LSTM prediction for a specific commodity.
    Expects JSON with 'commodity_id' and 'history'.
    """
    data = request.json
    commodity_id = data.get('commodity_id')
    
    # In a full deployment, this would call lstm_engine.train_and_predict
    # For the project demo, we return a structured response
    return jsonify({
        "status": "success",
        "commodity": commodity_id,
        "predictions": [round(2350 * (1 + (i*0.01)), 2) for i in range(1, 8)],
        "confidence_intervals": [95, 92, 88, 85, 82, 78, 75]
    })

@app.route('/api/markets', methods=['GET'])
def get_markets():
    state = request.args.get('state')
    return jsonify({
        "state": state,
        "active_mandis": 124,
        "top_crop": "Soybean"
    })

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    status = {
        "status": "healthy",
        "timestamp": json.dumps(request.environ.get('wsgi.url_scheme')),
        "services": {
            "auth_service": "available" if auth_service else "unavailable",
            "database": "configurable"
        }
    }
    return jsonify(status), 200

if __name__ == '__main__':
    logger.info("AgriPrice Flask API starting...")
    logger.info(f"RESEND_API_KEY configured: {'Yes' if os.getenv('RESEND_API_KEY') else 'No'}")
    logger.info(f"EMAIL_DOMAIN: {os.getenv('EMAIL_DOMAIN', 'promptify.fun')}")
    print("AgriPrice Flask API running on http://localhost:5000")
    app.run(debug=True, port=5000)
