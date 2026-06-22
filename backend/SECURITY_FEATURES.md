# Security Features Implementation

This document outlines the comprehensive security features implemented in the Domain Management Portal.

## 🚀 Overview

The application now includes enterprise-grade security features including session management, two-factor authentication, API key management, database encryption, and real-time security monitoring.

## 📋 Implemented Features

### 1. Session Management: Token Refresh Mechanism

**Purpose**: Secure, seamless user experience with automatic token refresh.

**Features**:
- JWT access tokens (15-minute expiry)
- Refresh tokens (7-day expiry)
- Automatic token refresh on expiry
- Secure token storage in database
- Token revocation on logout

**Endpoints**:
- `POST /api/auth/login` - Login with rate limiting
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout (revoke refresh token)
- `POST /api/auth/logout-all` - Logout from all devices

**Database Tables**:
- `refresh_tokens` - Stores refresh tokens with expiry and revocation status

### 2. Two-Factor Authentication (2FA)

**Purpose**: Add an additional layer of security using TOTP (Time-based One-Time Password).

**Features**:
- TOTP-based 2FA using authenticator apps (Google Authenticator, Authy, etc.)
- QR code generation for easy setup
- Backup codes for account recovery
- Encrypted secret storage
- Optional 2FA for login process

**Endpoints**:
- `POST /api/2fa/setup` - Initialize 2FA setup
- `POST /api/2fa/verify` - Verify and enable 2FA
- `POST /api/2fa/disable` - Disable 2FA
- `GET /api/2fa/status` - Get 2FA status
- `POST /api/2fa/regenerate-backup-codes` - Generate new backup codes
- `GET /api/2fa/backup-codes` - View backup codes

**Database Tables**:
- `two_factor_auth` - Stores encrypted 2FA secrets and backup codes

### 3. API Key Management

**Purpose**: Secure external integrations and API access.

**Features**:
- Generate secure API keys for external systems
- Permission-based access control
- API key expiration dates
- Usage tracking and monitoring
- Rate limiting for API keys

**Endpoints**:
- `POST /api/api-keys` - Create new API key
- `GET /api/api-keys` - List API keys
- `GET /api/api-keys/stats` - Get API key statistics
- `GET /api/api-keys/:keyId` - Get API key details
- `PUT /api/api-keys/:keyId` - Update API key
- `DELETE /api/api-keys/:keyId` - Revoke API key

**Database Tables**:
- `api_keys` - Stores hashed API keys with permissions and usage data

### 4. Database Encryption (At-Rest)

**Purpose**: Protect sensitive data stored in the database.

**Features**:
- AES-256-CBC encryption for sensitive fields
- Encrypted storage of SMTP credentials
- Encrypted 2FA secrets
- Secure key management
- Automatic encryption/decryption

**Encrypted Data**:
- SMTP passwords and usernames
- 2FA secrets
- API key hashes
- Other sensitive configuration data

### 5. Security Monitoring & Logging

**Purpose**: Real-time security event monitoring and audit trails.

**Features**:
- Comprehensive security event logging
- Real-time security alerts
- Failed login attempt tracking
- Suspicious activity detection
- IP address monitoring
- User activity tracking

**Endpoints**:
- `GET /api/security/logs` - Get security logs with filtering
- `GET /api/security/stats` - Get security statistics
- `GET /api/security/alerts` - Get security alerts
- `GET /api/security/user/:userId` - Get user security summary
- `GET /api/security/export` - Export security logs

**Database Tables**:
- `security_logs` - Stores all security events with metadata

## 🔧 Configuration

### Environment Variables

```bash
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here

# Encryption Key (32 characters)
ENCRYPTION_KEY=your-32-character-encryption-key-here

# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your-password
DB_NAME=domain_management
```

### Security Settings

**Rate Limiting**:
- Login attempts: 5 per 15 minutes
- API key requests: 100 per minute

**Token Expiry**:
- Access tokens: 15 minutes
- Refresh tokens: 7 days

**Password Requirements**:
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

## 🛡️ Security Best Practices

### 1. Password Security
- Strong password validation
- Secure password hashing (bcrypt)
- Password change enforcement on security events

### 2. Session Security
- Short-lived access tokens
- Secure refresh token storage
- Token revocation on logout
- Rate limiting on authentication

### 3. Data Protection
- Encryption at rest for sensitive data
- Input sanitization
- SQL injection prevention
- XSS protection

### 4. Monitoring & Alerting
- Real-time security event logging
- Failed authentication tracking
- Suspicious activity detection
- IP address monitoring

## 🧪 Testing

### Run Security Tests

```bash
# Start the server
node app.js

# In another terminal, run security tests
node test-security-features.js
```

### Test Individual Features

```bash
# Test database tables
node test-docker-issues.js

# Test specific endpoints
curl http://localhost:5000/api/health
curl http://localhost:5000/api/test-smtp
```

## 📊 Security Metrics

The system tracks various security metrics:

- **Authentication Events**: Login attempts, successes, failures
- **2FA Usage**: Setup, verification, disable events
- **API Key Activity**: Creation, usage, revocation
- **Security Alerts**: Failed attempts, suspicious activity
- **User Activity**: Login patterns, IP changes

## 🔍 Monitoring Dashboard

Access security monitoring at:
- Security Logs: `/api/security/logs`
- Security Statistics: `/api/security/stats`
- Security Alerts: `/api/security/alerts`
- User Security Summary: `/api/security/user/:userId`

## 🚨 Security Alerts

The system automatically detects and alerts on:

1. **Failed Login Attempts**: Multiple failed logins from same IP
2. **Suspicious IP Activity**: High volume of failed attempts
3. **Unusual Login Patterns**: New IP addresses for existing users
4. **2FA Bypass Attempts**: Failed 2FA verifications
5. **API Key Abuse**: Excessive API key usage

## 📝 API Documentation

### Authentication Headers

**JWT Token**:
```bash
Authorization: Bearer <jwt_token>
```

**API Key**:
```bash
x-api-key: <api_key>
```

### Example API Calls

**Login with 2FA**:
```bash
# Step 1: Initial login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123"}'

# Step 2: Complete 2FA (if enabled)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com", "password": "password123", "twoFactorCode": "123456"}'
```

**Create API Key**:
```bash
curl -X POST http://localhost:5000/api/api-keys \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "Integration API", "permissions": ["domains:read"]}'
```

**Get Security Logs**:
```bash
curl -X GET "http://localhost:5000/api/security/logs?limit=10&eventType=login_failed" \
  -H "Authorization: Bearer <token>"
```

## 🔐 Security Recommendations

1. **Change Default Passwords**: Update all default credentials
2. **Enable 2FA**: Require 2FA for all admin accounts
3. **Regular Security Audits**: Review security logs regularly
4. **API Key Rotation**: Rotate API keys periodically
5. **Monitor Alerts**: Set up notifications for security alerts
6. **Backup Encryption**: Ensure backups are encrypted
7. **Network Security**: Use HTTPS in production
8. **Access Control**: Implement least privilege access

## 🆘 Troubleshooting

### Common Issues

1. **Encryption Key Error**: Ensure ENCRYPTION_KEY is set and 32 characters
2. **JWT Secret Error**: Ensure JWT_SECRET is set
3. **Database Connection**: Check database credentials and connectivity
4. **2FA Setup Issues**: Verify QR code scanning and time synchronization

### Debug Endpoints

- `/api/health` - Server health check
- `/api/test-smtp` - SMTP configuration test
- `/api/test-user-info` - User authentication test
- `/api/test-smtp-auth` - SMTP with authentication test

## 📞 Support

For security-related issues or questions:
1. Check the security logs for detailed error information
2. Review the troubleshooting section above
3. Test individual components using the provided test scripts
4. Ensure all environment variables are properly configured

---

**Note**: This security implementation follows industry best practices and provides enterprise-grade protection for your domain management system. 