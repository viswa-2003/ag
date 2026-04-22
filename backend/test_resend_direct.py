import resend
from resend.emails import send

# Set up the API key
resend.api_key = "re_7oiDFjxA_EmzMpMu95nwhwMjB8wxFPsJQ"

# Try to send an email
try:
    result = send({
        "from": "noreply@promptify.fun",
        "to": "shyamsundaryedla1@gmail.com",
        "subject": "Test OTP",
        "html": "<h1>OTP: 123456</h1>"
    })
    print("✅ Email sent successfully!")
    print("Result:", result)
except Exception as e:
    print("❌ Error:", type(e).__name__)
    print("Message:", str(e))
    import traceback
    traceback.print_exc()
