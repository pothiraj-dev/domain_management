-- Add roles:manage permission to user role
INSERT INTO role_permissions (role_id, module, action, is_enabled) 
SELECT r.id, 'roles', 'manage', 1 
FROM roles r 
WHERE r.name = 'user' 
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role_id = r.id AND rp.module = 'roles' AND rp.action = 'manage'
);

-- Add roles:read permission to user role
INSERT INTO role_permissions (role_id, module, action, is_enabled) 
SELECT r.id, 'roles', 'read', 1 
FROM roles r 
WHERE r.name = 'user' 
AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp 
    WHERE rp.role_id = r.id AND rp.module = 'roles' AND rp.action = 'read'
);

-- Show the updated permissions for user role
SELECT r.name as role_name, rp.module, rp.action, rp.is_enabled
FROM role_permissions rp 
JOIN roles r ON rp.role_id = r.id 
WHERE r.name = 'user' AND rp.module = 'roles'
ORDER BY rp.action; 