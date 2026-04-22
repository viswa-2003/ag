# Authentication & OTP System - Setup Guide

## Overview

This backend implements a secure email OTP (One-Time Password) based signup system using the **Resend** email delivery service. The system includes:

- ✅ OTP generation and delivery via email
- ✅ Deduplication to prevent duplicate OTP sends
- ✅ Rate limiting (2-minute cooldown between OTP requests)
- ✅ OTP expiration (10 minutes)
- ✅ Email domain verification with promptify.fun

## Setup Instructions

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Configure Resend API

1. **Create Resend Account**: Go to [resend.com](https://resend.com)
2. **Create API Key**: Get your API key from the dashboard
3. **Verify Domain**: Add and verify `promptify.fun` domain in Resend
4. **Create .env file**:

```bash
cp .env.example .env
```

5. **Update .env with your credentials**:

```env
RESEND_API_KEY=re_YOUR_API_KEY_HERE
EMAIL_DOMAIN=promptify.fun
DATABASE_URL=postgresql://username:password@localhost:5432/agriprice
```

### 3. Setup Database

Run the database migrations to create OTP tables:

```bash
psql -U username -d agriprice -f db/schema.sql
```

This creates:
- `users` table (existing)
- `otp_requests` table (new)
- Indexes for efficient OTP lookups

### 4. Start the Server

```bash
python api/app.py
```

The API will run on `http://localhost:5000`

## API Endpoints

### 1. Request OTP

**Endpoint**: `POST /api/auth/signup/request-otp`

**Request**:
```json
{
  "email": "farmer@example.com",
  "name": "Farmer Name"
}
```

**Response (Success - 200)**:
```json
{
  "success": true,
  "message": "OTP sent to your email address",
  "email": "farmer@example.com",
  "email_id": "email_12345"
}
```

**Response (Rate Limited - 429)**:
```json
{
  "success": false,
  "message": "OTP already sent. Please wait 2 minutes before requesting new OTP.",
  "error_code": "OTP_RATE_LIMITED",
  "retry_after_seconds": 120
}
```

**Response (Active OTP Exists - 400)**:
```json
{
  "success": false,
  "message": "OTP already sent. Please wait 2 minutes before requesting new OTP.",
  "error_code": "OTP_RATE_LIMITED"
}
```

### 2. Verify OTP & Signup

**Endpoint**: `POST /api/auth/signup/verify-otp`

**Request**:
```json
{
  "email": "farmer@example.com",
  "otp": "123456",
  "name": "Farmer Name",
  "password": "SecurePass123!",
  "region_state": "Maharashtra",
  "region_district": "Pune"
}
```

**Response (Success - 201)**:
```json
{
  "success": true,
  "message": "Signup successful",
  "user": {
    "id": 1,
    "email": "farmer@example.com",
    "created_at": "2024-01-15T10:30:45"
  }
}
```

**Response (Invalid OTP - 400)**:
```json
{
  "success": false,
  "message": "Invalid OTP code",
  "error_code": "INVALID_OTP"
}
```

**Response (Email Already Exists - 409)**:
```json
{
  "success": false,
  "message": "Email already registered",
  "error_code": "EMAIL_EXISTS"
}
```

### 3. Resend OTP

**Endpoint**: `POST /api/auth/resend-otp`

**Request**:
```json
{
  "email": "farmer@example.com",
  "name": "Farmer Name"
}
```

**Response**: Same as request-otp endpoint

## Deduplication Logic

The system prevents duplicate OTP sends through:

1. **Cooldown Period**: 2-minute wait between OTP requests
2. **Active OTP Check**: Database query checks for:
   - `is_used = FALSE` (OTP not yet verified)
   - `expires_at > CURRENT_TIMESTAMP` (OTP not expired)
   - `created_at > CURRENT_TIMESTAMP - 2 minutes` (within cooldown)

3. **Database Index**: Efficient lookup using:
```sql
CREATE INDEX idx_otp_email_active ON otp_requests(email) 
WHERE is_used = FALSE AND expires_at > CURRENT_TIMESTAMP;
```

## Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      User Signup Flow                           │
└─────────────────────────────────────────────────────────────────┘

1. User enters email & name
   ↓
2. POST /api/auth/signup/request-otp
   ↓
3. Backend checks for active OTP (deduplication)
   ├─ If active OTP exists → Return "OTP already sent" (429)
   └─ If no active OTP → Continue
   ↓
4. Generate 6-digit OTP code
   ↓
5. Store in otp_requests table with:
   - email, otp_code
   - created_at = NOW()
   - expires_at = NOW() + 10 minutes
   - is_used = FALSE
   ↓
6. Send OTP email via Resend API
   ├─ From: noreply@promptify.fun
   ├─ To: user email
   └─ Subject: Your OTP for AgriPrice Signup
   ↓
7. User receives email with OTP
   ↓
8. User enters OTP, name, password, region
   ↓
9. POST /api/auth/signup/verify-otp
   ↓
10. Backend verifies OTP:
    ├─ Check OTP exists and matches
    ├─ Check OTP not expired
    ├─ Check OTP not already used
    └─ If all valid → Continue
   ↓
11. Hash password with bcrypt
    ↓
12. Create user in users table
    ↓
13. Mark OTP as used (is_used = TRUE)
    ↓
14. Return success with user details
```

## Security Features

1. **OTP Storage**: OTPs stored in database (not sent in plain text)
2. **Expiration**: OTPs expire after 10 minutes
3. **One-time Use**: OTPs marked as used after verification
4. **Rate Limiting**: 2-minute cooldown between requests
5. **Password Hashing**: Passwords hashed with bcrypt
6. **Email Verification**: Each OTP tied to specific email
7. **IP Logging**: Request IP addresses logged for audit trail

## Troubleshooting

### OTP Not Received

1. Check email spam folder
2. Verify RESEND_API_KEY in .env
3. Verify domain `promptify.fun` is verified in Resend dashboard
4. Check logs: `docker logs backend` (if containerized)

### "OTP_RATE_LIMITED" Error

- User must wait 2 minutes before requesting new OTP
- This is by design to prevent abuse
- Email will show remaining wait time

### Database Connection Error

1. Ensure PostgreSQL is running
2. Verify DATABASE_URL in .env
3. Check database credentials
4. Run migration: `psql -U username -d agriprice -f db/schema.sql`

### Resend Service Unavailable

1. Check Resend API status: https://status.resend.com
2. Verify API key is correct
3. Check rate limits on Resend account

## Monitoring & Maintenance

### View OTP Requests

```sql
SELECT email, is_used, created_at, expires_at 
FROM otp_requests 
ORDER BY created_at DESC 
LIMIT 10;
```

### Cleanup Expired OTPs

```sql
DELETE FROM otp_requests
WHERE expires_at < CURRENT_TIMESTAMP - INTERVAL '1 hour';
```

Or call the cleanup method:
```python
auth_service.cleanup_expired_otps()
```

### Monitor Failed OTP Attempts

```sql
SELECT email, COUNT(*) as attempt_count, MAX(created_at) as last_attempt
FROM otp_requests
WHERE is_used = FALSE AND expires_at < CURRENT_TIMESTAMP
GROUP BY email
ORDER BY attempt_count DESC;
```

## Environment Variables Reference

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| RESEND_API_KEY | Yes | API key from Resend | `re_xxxxx` |
| EMAIL_DOMAIN | Yes | Verified email domain | `promptify.fun` |
| DATABASE_URL | Yes | PostgreSQL connection | `postgresql://user:pass@host/db` |
| FLASK_ENV | No | Flask environment | `development` |
| FLASK_DEBUG | No | Enable debug mode | `True` |

## API Error Codes

| Code | HTTP | Meaning |
|------|------|---------|
| INVALID_EMAIL | 400 | Email format invalid |
| INVALID_NAME | 400 | Name required |
| OTP_RATE_LIMITED | 429 | Wait 2 minutes before retry |
| INVALID_OTP | 400 | OTP code incorrect or already used |
| OTP_EXPIRED | 400 | OTP expired (10 min lifetime) |
| EMAIL_EXISTS | 409 | Email already registered |
| WEAK_PASSWORD | 400 | Password < 8 characters |
| SERVICE_UNAVAILABLE | 503 | Auth service not initialized |
| INTERNAL_ERROR | 500 | Server error |

## Frontend Integration Example

```javascript
// Step 1: Request OTP
async function requestOTP(email, name) {
  const response = await fetch('/api/auth/signup/request-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, name })
  });
  
  const data = await response.json();
  
  if (response.status === 429) {
    // Rate limited - show wait time
    alert(`Please wait ${data.retry_after_seconds / 60} minutes`);
  }
  
  return data;
}

// Step 2: Verify OTP and Signup
async function verifyOTPAndSignup(email, otp, name, password, state, district) {
  const response = await fetch('/api/auth/signup/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email, otp, name, password,
      region_state: state,
      region_district: district
    })
  });
  
  return response.json();
}
```

## Production Considerations

1. Use HTTPS only
2. Set `FLASK_DEBUG=False` in production
3. Use strong password requirements
4. Implement CSRF protection
5. Set up monitoring and alerting
6. Regular security audits of OTP table
7. Implement login attempt throttling
8. Use production email domain (verify in Resend)
9. Enable database encryption
10. Regular backups of OTP data

