# Troubleshooting Guide

## Common Issues and Solutions

### 1. Manifest Icon Error
**Error:** `Error while trying to use the following icon from the Manifest: http://localhost:3000/logo192.png`

**Solution:** 
- The manifest.json has been updated to use an SVG logo instead of PNG files
- If you want custom icons, replace `public/logo.svg` with your own 192x192 or 512x512 PNG images
- Update `public/manifest.json` to reference your new icons

### 2. API 500 Error on `/api/roles`
**Error:** `Failed to load resource: the server responded with a status of 500 (Internal Server Error)`

**Causes and Solutions:**

#### A. Database Connection Issues
- **Check if MySQL is running**
- **Verify database credentials in `.env` file**
- **Run database test:** `cd backend && node test-db-connection.js`

#### B. Missing Tables
- **Run database initialization:** The database schema is automatically created on server startup
- **Check if roles table exists:** `SELECT * FROM roles;`

#### C. Authentication Issues
- **Ensure you're logged in as admin**
- **Check if JWT_SECRET is set in `.env`**
- **Verify token is valid and not expired**

### 3. Users Page Errors
**Error:** Users page shows errors or doesn't load roles

**Solutions:**
- **Check backend server is running**
- **Verify database connection**
- **Ensure admin user exists:** `admin@domain-system.com` / `admin123`
- **Check browser console for specific error messages**

### 4. Admin Settings Access Denied
**Error:** `Access Denied - You don't have permission to access this page`

**Causes and Solutions:**

#### A. Route Mapping Issue
- **Problem:** `/admin-settings` route not mapped in permissions system
- **Solution:** Fixed - route is now properly mapped to `settings` module

#### B. User Role Issue
- **Problem:** User doesn't have admin role
- **Solution:** 
  - Verify user role in database: `SELECT role FROM users WHERE email = 'admin@domain-system.com'`
  - Should return `admin`
  - If not, update: `UPDATE users SET role = 'admin' WHERE email = 'admin@domain-system.com'`

#### C. Permission Issue
- **Problem:** User doesn't have settings permissions
- **Solution:** Admin users automatically get all permissions including settings

#### D. Frontend State Issue
- **Problem:** Redux state not properly loaded
- **Solution:** 
  - Clear browser storage and log in again
  - Check browser console for errors
  - Verify user data in Redux DevTools

**Test Admin Access:**
```bash
cd backend
node test-admin-access.js
```

## Quick Fix Commands

### Start Backend Server
```bash
# Windows
start-backend.bat

# Manual
cd backend
npm install
node start-server.js
```

### Test Database Connection
```bash
cd backend
node test-db-connection.js
```

### Test API Endpoints
```bash
cd backend
node test-roles-api.js
```

### Test Admin Access
```bash
cd backend
node test-admin-access.js
```

## Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=domain_management

# JWT
JWT_SECRET=your_secret_key_here

# Server
PORT=5000
NODE_ENV=development
```

## Default Admin User

- **Email:** admin@domain-system.com
- **Password:** admin123
- **Role:** admin

## Common Error Messages

### "Network error - unable to connect to server"
- Backend server is not running
- Check if port 5000 is available
- Verify firewall settings

### "Database connection error"
- MySQL service is not running
- Incorrect database credentials
- Database doesn't exist

### "Unauthorized access"
- Not logged in
- Token expired
- Invalid token

### "Admin access required"
- User doesn't have admin role
- Need to login as admin user

### "Access Denied - You don't have permission to access this page"
- Route not mapped in permissions system
- User doesn't have required permissions
- Frontend state issue

## Debugging Steps

1. **Check Backend Logs**
   - Look for error messages in the terminal where server is running
   - Check for database connection errors

2. **Check Browser Console**
   - Open Developer Tools (F12)
   - Look for network errors
   - Check for JavaScript errors

3. **Test API Endpoints**
   - Use the test scripts provided
   - Check if endpoints respond correctly

4. **Verify Database**
   - Connect to MySQL directly
   - Check if tables exist
   - Verify data integrity

5. **Check User Permissions**
   - Verify user role in database
   - Check Redux state for permissions
   - Test admin access with provided scripts

## System Requirements

- **Node.js:** 14.x or higher
- **MySQL:** 5.7 or higher
- **RAM:** 2GB minimum
- **Storage:** 1GB free space 