const RESEND_API_KEY = 're_7oiDFjxA_EmzMpMu95nwhwMjB8wxFPsJQ';
const RESEND_DOMAIN = 'promptify.fun';

async function sendTest() {
  console.log('Sending test OTP to shyamsundaryedla1@gmail.com...');
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `AgriPrice <noreply@${RESEND_DOMAIN}>`,
        to: ['shyamsundaryedla1@gmail.com'],
        subject: 'Test OTP - AgriPrice Verification',
        html: `
          <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 30px; border: 1px solid #e0e0e0; border-radius: 12px; text-align: center; background-color: #ffffff;">
            <h2 style="color: #2E7D32; margin-bottom: 20px;">Verification Code</h2>
            <p style="color: #666; font-size: 16px;">This is a test OTP from your new AgriPrice signup system.</p>
            <div style="background-color: #f1f8e9; padding: 25px; border-radius: 12px; margin: 25px 0; display: inline-block; min-width: 150px;">
              <span style="font-size: 40px; font-weight: bold; color: #2E7D32; letter-spacing: 8px;">994400</span>
            </div>
            <p style="color: #999; font-size: 12px; margin-top: 20px;">Domain: promptify.fun</p>
          </div>
        `,
      }),
    });

    const data = await response.json();
    console.log('Response:', JSON.stringify(data, null, 2));
    if (response.ok) {
      console.log('✅ Test OTP sent successfully!');
    } else {
      console.log('❌ Failed to send test OTP.');
    }
  } catch (error) {
    console.error('Error sending test OTP:', error);
  }
}

sendTest();
