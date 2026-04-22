# Quick Start Guide - OTP Implementation

## 🚀 Setup (5 minutes)

### 1. Get Resend API Key
```bash
# Visit https://resend.com and create a free account
# Copy your API key from dashboard
```

### 2. Configure Environment
```bash
cd backend
cp .env.example .env

# Edit .env with your credentials:
# RESEND_API_KEY=re_your_key_here
# EMAIL_DOMAIN=promptify.fun
# DATABASE_URL=postgresql://user:pass@localhost:5432/agriprice
```

### 3. Install & Setup Database
```bash
pip install -r requirements.txt
psql -U username -d agriprice -f db/schema.sql
```

### 4. Verify Resend Domain
1. Go to [Resend Dashboard](https://resend.com)
2. Add domain: `promptify.fun`
3. Add DNS records (follow Resend instructions)
4. Wait for verification (usually 5-15 minutes)

### 5. Start Server
```bash
python api/app.py
```

## 🧪 Test the System

### Run Full Test Suite
```bash
python test_otp_system.py
```

### Manual API Test

**Request OTP:**
```bash
curl -X POST http://localhost:5000/api/auth/signup/request-otp \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "name": "Farmer Name"
  }'
```

**Signup with OTP:**
```bash
curl -X POST http://localhost:5000/api/auth/signup/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "otp": "123456",
    "name": "Farmer Name",
    "password": "SecurePass123!",
    "region_state": "Maharashtra",
    "region_district": "Pune"
  }'
```

## 📋 Key Details

| Feature | Value |
|---------|-------|
| **OTP Length** | 6 digits |
| **OTP Lifetime** | 10 minutes |
| **Rate Limit** | 2 minutes between requests |
| **Email Domain** | promptify.fun |
| **Provider** | Resend API |

## 🔒 Security Features Enabled

- ✅ OTP never sent in duplicates (rate limited)
- ✅ One-time use only per OTP code
- ✅ Auto-expiry after 10 minutes
- ✅ Password hashing with bcrypt
- ✅ IP address logging
- ✅ Email verification required for signup

## 📖 Full Documentation

See [AUTH_OTP_SETUP.md](AUTH_OTP_SETUP.md) for complete API reference, troubleshooting, and production setup.

## ⚠️ Common Issues

**"OTP_RATE_LIMITED" error?**
- Wait 2 minutes before requesting new OTP
- This is intentional to prevent abuse

**Email not received?**
- Check spam folder
- Verify domain is verified in Resend (check dashboard)
- Check API key is correct in .env

**"Service Unavailable" error?**
- Verify DATABASE_URL in .env
- Make sure PostgreSQL is running
- Check all required environment variables are set

**Flask server won't start?**
- Run: `pip install -r requirements.txt` to install dependencies
- Check Python 3.8+ is installed
- Check port 5000 is not already in use

## 🌐 Frontend Integration

The mobile app (React Native) should:

1. **Request OTP Screen**:
   ```
   - Input: email, name
   - Call: POST /api/auth/signup/request-otp
   - Handle 429: Show "Wait X minutes" message
   - Handle 400: Show error message
   ```

2. **Verify OTP Screen**:
   ```
   - Input: 6-digit code, password, region
   - Call: POST /api/auth/signup/verify-otp
   - Handle 201: Signup success
   - Handle 400/409: Show appropriate error
   ```

3. **Error Handling**:
   - 200/201: Success ✓
   - 400: Invalid input or OTP
   - 409: Email already exists
   - 429: Rate limited (wait)
   - 503: Service unavailable

## 📞 Support Endpoints

```
GET /api/health - Check service status
```

Response:
```json
{
  "status": "healthy",
  "services": {
    "auth_service": "available",
    "database": "configurable"
  }
}
```

## 🔧 Troubleshooting

See full troubleshooting guide in [AUTH_OTP_SETUP.md](AUTH_OTP_SETUP.md#troubleshooting)

---

**Ready to go!** Your OTP system is now ready for production. 🎉
