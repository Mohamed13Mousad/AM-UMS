-- =====================================================
-- AL AHLY MOMKN UAT SYSTEM — POSTGRESQL DATABASE SCHEMA
-- Compatible with PostgreSQL 13, 14, 15, 16+
-- =====================================================

-- 0. Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. ROLES TABLE
CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50) DEFAULT 'fas fa-shield-halved',
    color VARCHAR(20) DEFAULT '#1A56DB',
    is_system BOOLEAN DEFAULT false,
    permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role_id VARCHAR(50) NOT NULL REFERENCES roles(id) ON UPDATE CASCADE,
    department VARCHAR(100) DEFAULT 'QA Engineering',
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Suspended')),
    avatar VARCHAR(10) DEFAULT 'U',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ
);

-- 3. TEST CASES TABLE
CREATE TABLE IF NOT EXISTS test_cases (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(300) NOT NULL,
    module VARCHAR(100) NOT NULL DEFAULT 'General',
    priority VARCHAR(20) NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Critical', 'High', 'Medium', 'Low')),
    status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Passed', 'Failed', 'In Progress', 'Pending', 'Blocked')),
    assigned_to VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    description TEXT,
    preconditions TEXT,
    steps JSONB NOT NULL DEFAULT '[]'::jsonb,
    expected_result TEXT,
    actual_result TEXT DEFAULT '',
    environment VARCHAR(50) DEFAULT 'UAT',
    version VARCHAR(50) DEFAULT '2.4.0',
    created_by VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. BUGS TABLE
CREATE TABLE IF NOT EXISTS bugs (
    id VARCHAR(50) PRIMARY KEY,
    title VARCHAR(300) NOT NULL,
    linked_tc VARCHAR(50) REFERENCES test_cases(id) ON DELETE SET NULL,
    severity VARCHAR(20) NOT NULL DEFAULT 'Medium' CHECK (severity IN ('Critical', 'High', 'Medium', 'Low')),
    status VARCHAR(30) NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved', 'Closed', 'Reopened')),
    reported_by VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    assigned_to VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    module VARCHAR(100) NOT NULL DEFAULT 'General',
    description TEXT,
    steps_to_reproduce TEXT,
    fix_notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. AUDIT LOGS TABLE
CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL PRIMARY KEY,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_name VARCHAR(150) NOT NULL,
    action VARCHAR(50) NOT NULL,
    entity VARCHAR(100) NOT NULL,
    details TEXT,
    ip VARCHAR(50) DEFAULT '127.0.0.1'
);

-- 6. SETTINGS TABLE
CREATE TABLE IF NOT EXISTS settings (
    key VARCHAR(100) PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================= INDEXES FOR HIGH PERFORMANCE =================
CREATE INDEX IF NOT EXISTS idx_users_email ON users(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_tc_status ON test_cases(status);
CREATE INDEX IF NOT EXISTS idx_tc_module ON test_cases(module);
CREATE INDEX IF NOT EXISTS idx_tc_assigned ON test_cases(assigned_to);
CREATE INDEX IF NOT EXISTS idx_bugs_status ON bugs(status);
CREATE INDEX IF NOT EXISTS idx_bugs_severity ON bugs(severity);
CREATE INDEX IF NOT EXISTS idx_audit_time ON audit_logs(timestamp DESC);

-- ================= SEED INITIAL DATA =================

-- Default Roles
INSERT INTO roles (id, name, description, icon, color, is_system, permissions)
VALUES 
(
    'role-super', 'Super Admin', 'Full system access — all permissions', 'fas fa-crown', '#7C3AED', true,
    '["create_tc","edit_tc","delete_tc","run_tc","create_bug","edit_bug","delete_bug","manage_users","manage_roles","view_reports","export_reports","view_audit","manage_settings"]'::jsonb
),
(
    'role-lead', 'QA Lead', 'Manage test cases & bugs, view all reports', 'fas fa-user-tie', '#1A56DB', false,
    '["create_tc","edit_tc","delete_tc","run_tc","create_bug","edit_bug","delete_bug","view_reports","export_reports","view_audit"]'::jsonb
),
(
    'role-tester', 'QA Tester', 'Create and execute test cases, report bugs', 'fas fa-flask', '#059669', false,
    '["create_tc","edit_tc","run_tc","create_bug","edit_bug","view_reports"]'::jsonb
)
ON CONFLICT (id) DO UPDATE SET 
    name = EXCLUDED.name, 
    permissions = EXCLUDED.permissions;

-- Default Users (Super Admin: Mohamed Medhat)
INSERT INTO users (id, name, email, password, role_id, department, status, avatar)
VALUES
(
    'user-super', 'Mohamed Medhat', 'super@alahly.com', 'Admin@123',
    'role-super', 'QA Engineering', 'Active', 'MM'
),
(
    'user-lead1', 'Sarah Hassan', 'sarah.hassan@alahly.com', 'QALead@123',
    'role-lead', 'QA Engineering', 'Active', 'SH'
),
(
    'user-tester1', 'Ahmed Khaled', 'ahmed.khaled@alahly.com', 'Tester@123',
    'role-tester', 'Fintech Testing', 'Active', 'AK'
)
ON CONFLICT (id) DO NOTHING;

-- Default Test Cases
INSERT INTO test_cases (id, title, module, priority, status, assigned_to, description, preconditions, steps, expected_result, created_by)
VALUES
(
    'TC-001', 'Verify biometric login on Android 14', 'KYC', 'High', 'Passed',
    'user-super', 'Verify biometric login behavior.', 'User registered biometric.',
    '["1. Open app","2. Place finger on sensor","3. Confirm biometric prompt"]'::jsonb,
    'User logged in instantly to home screen', 'user-super'
),
(
    'TC-002', 'Verify wallet-to-wallet transfer with OTP', 'Wallets', 'Critical', 'Passed',
    'user-tester1', 'Ensure money transfer is secured with OTP.', 'Sender balance > 100 EGP.',
    '["1. Go to Transfer","2. Enter recipient wallet & amount","3. Receive and submit OTP"]'::jsonb,
    'Transfer completed successfully with reference ID', 'user-super'
),
(
    'TC-003', 'Verify bill payment under low balance', 'Payments', 'High', 'Failed',
    'user-lead1', 'Ensure proper error when balance is insufficient.', 'User balance is 0.',
    '["1. Select bill type","2. Enter bill number","3. Click Pay"]'::jsonb,
    'System displays Insufficient Funds error gracefully', 'user-super'
)
ON CONFLICT (id) DO NOTHING;

-- Default Bug
INSERT INTO bugs (id, title, linked_tc, severity, status, reported_by, assigned_to, module, description, steps_to_reproduce)
VALUES
(
    'BUG-001', 'App crash on bill payment with 0 balance', 'TC-003', 'Critical', 'Open',
    'user-lead1', 'user-super', 'Payments',
    'NullReference exception thrown during checkout when balance is zero.',
    '1. Open bill payment\n2. Pay with zero balance\n3. Observe crash'
)
ON CONFLICT (id) DO NOTHING;

-- Default Settings
INSERT INTO settings (key, value)
VALUES
(
    'system', 
    '{"systemName": "Al Ahly Momkn UAT", "theme": "light", "accentColor": "#1A56DB", "modules": ["Payments", "KYC", "Lending", "Cards", "Wallets", "Transfers", "Reports"], "autoAssign": "user-super"}'::jsonb
)
ON CONFLICT (key) DO NOTHING;

-- Default Audit Entry
INSERT INTO audit_logs (timestamp, user_name, action, entity, details, ip)
VALUES
(
    NOW(), 'System', 'INIT', 'Database', 'PostgreSQL database schema initialized for Al Ahly Momkn UAT System', '127.0.0.1'
);
