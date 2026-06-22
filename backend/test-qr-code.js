const QRCode = require('qrcode');
const speakeasy = require('speakeasy');

async function testQRCode() {
  try {
    // Generate a test secret
    const secret = speakeasy.generateSecret({
      name: 'Test User (test@example.com)',
      issuer: 'DMS',
      length: 32
    });
    
    console.log('Secret:', secret.base32);
    console.log('OTP Auth URL:', secret.otpauth_url);
    
    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
    console.log('\nQR Code Data URL:');
    console.log(qrCodeUrl);
    
    // Create a simple HTML file
    const html = `
<!DOCTYPE html>
<html>
<head>
    <title>Test QR Code</title>
    <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 20px; }
        .qr-container { margin: 20px; padding: 20px; border: 1px solid #ccc; }
    </style>
</head>
<body>
    <h1>Test QR Code</h1>
    <div class="qr-container">
        <img src="${qrCodeUrl}" alt="Test QR Code" />
    </div>
    <p>Secret: ${secret.base32}</p>
</body>
</html>`;
    
    require('fs').writeFileSync('test-qr.html', html);
    console.log('\n✅ Test QR code HTML file created: test-qr.html');
    
  } catch (error) {
    console.error('Error:', error);
  }
}

testQRCode(); 