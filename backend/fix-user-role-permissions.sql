-- Fix user role permissions for Manage Permissions functionality
-- This script ensures the user role has the necessary permissions to manage role permissions

-- First, let's see what permissions the user role currently has
SELECT 'Current user role permissions:' as info;
SELECT r.name as role_name, rp.module, rp.action, rp.is_enabled
FROM role_permissions rp 
JOIN roles r ON rp.role_id = r.id 
WHERE r.name = 'user'
ORDER BY rp.module, rp.action;

-- Add roles:manage permission to user role if it doesn't exist
INSERT INTO role_permissions (role_id, module, action, is_enabled) 
SELECT r.id, 'roles', 'manage', 1 
FROM roles r 
WHERE r.name = 'user' 
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role_id = r.id AND rp.module = 'roles' AND rp.action = 'manage'
);

-- Add roles:read permission to user role if it doesn't exist
INSERT INTO role_permissions (role_id, module, action, is_enabled) 
SELECT r.id, 'roles', 'read', 1 
FROM roles r 
WHERE r.name = 'user' 
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role_id = r.id AND rp.module = 'roles' AND rp.action = 'read'
);

-- Enable roles:manage permission if it exists but is disabled
UPDATE role_permissions rp
JOIN roles r ON rp.role_id = r.id
SET rp.is_enabled = 1
WHERE r.name = 'user' AND rp.module = 'roles' AND rp.action = 'manage' AND rp.is_enabled = 0;

-- Enable roles:read permission if it exists but is disabled
UPDATE role_permissions rp
JOIN roles r ON rp.role_id = r.id
SET rp.is_enabled = 1
WHERE r.name = 'user' AND rp.module = 'roles' AND rp.action = 'read' AND rp.is_enabled = 0;

-- Show the final state of user role permissions for roles module
SELECT 'Final user role permissions for roles module:' as info;
SELECT r.name as role_name, rp.module, rp.action, rp.is_enabled
FROM role_permissions rp 
JOIN roles r ON rp.role_id = r.id 
WHERE r.name = 'user' AND rp.module = 'roles'
ORDER BY rp.action; 