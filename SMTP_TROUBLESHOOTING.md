# SMTP Troubleshooting Guide

This guide will help you resolve common SMTP connection issues in the Domain Management Portal.

## Quick Diagnosis

Run the troubleshooting tool to automatically diagnose issues:

```bash
cd backend
node test-smtp-troubleshooting.js
```

## Common SMTP Issues and Solutions

### 1. Connection Refused (ECONNREFUSED)

**Symptoms:**
- "Unable to connect to email server"
- Connection timeout errors

**Solutions:**
- Verify SMTP server address is correct
- Check if the port number is correct
- Ensure your email provider allows SMTP access
- Check firewall settings

### 2. Authentication Failed (EAUTH)

**Symptoms:**
- "Invalid email credentials"
- "Username and Password not accepted"

**Solutions:**
- Double-check username and password
- Use app-specific passwords if 2FA is enabled
- Ensure you're using the correct email account
- Check if your email provider requires special authentication

### 3. Timeout Errors (ETIMEDOUT)

**Symptoms:**
- Connection times out after 10 seconds
- Slow email sending

**Solutions:**
- Check your internet connection
- Try a different SMTP port
- The email server might be overloaded
- Increase timeout settings if needed

### 4. TLS/SSL Issues

**Symptoms:**
- Certificate errors
- Security-related connection failures

**Solutions:**
- Use the correct port for your security setting
- Port 587 for TLS, Port 465 for SSL
- Some providers require specific TLS settings

## Popular Email Provider Settings

### Gmail
```
Server: smtp.gmail.com
Port: 587 (TLS) or 465 (SSL)
Username: your-email@gmail.com
Password: App-specific password (if 2FA enabled)
```

**Important:** If you have 2FA enabled, you must use an app-specific password, not your regular password.

### Outlook/Hotmail
```
Server: smtp-mail.outlook.com
Port: 587 (TLS)
Username: your-email@outlook.com
Password: Your regular password
```

### Yahoo
```
Server: smtp.mail.yahoo.com
Port: 587 (TLS) or 465 (SSL)
Username: your-email@yahoo.com
Password: App-specific password (recommended)
```

### Office 365
```
Server: smtp.office365.com
Port: 587 (TLS)
Username: your-email@yourdomain.com
Password: Your regular password
```

## Step-by-Step Troubleshooting

### Step 1: Verify SMTP Settings
1. Go to Admin Settings > SMTP Configuration
2. Check all fields are filled correctly
3. Verify server address and port number
4. Ensure username and password are correct

### Step 2: Test Connection
1. Use the "Test Connection" button in the admin panel
2. Check for specific error messages
3. Note any authentication or connection errors

### Step 3: Check Email Provider Settings
1. Log into your email provider's website
2. Look for SMTP settings or app passwords
3. Enable SMTP access if required
4. Generate app-specific password if using 2FA

### Step 4: Network and Firewall
1. Check if your network allows SMTP traffic
2. Verify firewall settings
3. Try from a different network if possible
4. Check if your ISP blocks SMTP ports

### Step 5: Advanced Troubleshooting
1. Run the troubleshooting script: `node test-smtp-troubleshooting.js`
2. Review the detailed error messages
3. Follow the specific recommendations provided

## Common Error Messages and Solutions

| Error Message | Likely Cause | Solution |
|---------------|--------------|----------|
| "Connection refused" | Wrong server/port | Check SMTP settings |
| "Invalid login" | Wrong credentials | Verify username/password |
| "Username and Password not accepted" | 2FA or app password needed | Use app-specific password |
| "Connection timeout" | Network/firewall issue | Check network settings |
| "Certificate error" | TLS/SSL issue | Use correct port (587/465) |
| "No SMTP settings configured" | Settings not saved | Configure SMTP in admin panel |

## Security Best Practices

1. **Use App-Specific Passwords**: For Gmail and Yahoo, use app-specific passwords instead of your main password
2. **Enable 2FA**: Enable two-factor authentication on your email account
3. **Regular Updates**: Keep your email credentials updated
4. **Monitor Logs**: Check activity logs for suspicious email activity

## Getting Help

If you're still experiencing issues:

1. Run the troubleshooting script and note the exact error messages
2. Check your email provider's SMTP documentation
3. Verify your email account settings
4. Contact your email provider's support if needed

## Testing Your Configuration

After making changes:

1. Save your SMTP settings
2. Use the "Test Connection" button
3. Try sending a test email
4. Check the activity logs for any errors

## Troubleshooting Script Output

The troubleshooting script provides detailed information:

- ✅ **Connection Test**: Verifies basic connectivity
- ✅ **Authentication Test**: Checks login credentials
- ✅ **Send Test**: Confirms email sending works
- 📋 **Error Details**: Specific error messages
- 💡 **Recommendations**: Actionable solutions

Run the script and follow the recommendations for the best results. 