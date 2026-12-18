# =====================================================
# AL AHLY MOMKN UAT SYSTEM — DATABASE LAYER (SQLite)
# =====================================================

import sqlite3
import json
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data', 'uat_platform.db')

def get_connection():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()
    cur = conn.cursor()

    # Users Table
    cur.execute('''
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT NOT NULL,
        department TEXT,
        status TEXT DEFAULT 'Active',
        avatar TEXT,
        created_at TEXT,
        last_login TEXT
    )''')

    # Roles Table
    cur.execute('''
    CREATE TABLE IF NOT EXISTS roles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        desc TEXT,
        icon TEXT,
        color TEXT,
        permissions TEXT NOT NULL,
        system INTEGER DEFAULT 0
    )''')

    # Test Cases Table
    cur.execute('''
    CREATE TABLE IF NOT EXISTS test_cases (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        module TEXT NOT NULL,
        priority TEXT NOT NULL,
        status TEXT NOT NULL,
        assigned_to TEXT,
        description TEXT,
        preconditions TEXT,
        steps TEXT,
        expected_result TEXT,
        actual_result TEXT,
        environment TEXT DEFAULT 'UAT',
        version TEXT DEFAULT '2.4.0',
        created_by TEXT,
        created_at TEXT,
        updated_at TEXT
    )''')

    # Bugs Table
    cur.execute('''
    CREATE TABLE IF NOT EXISTS bugs (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        linked_tc TEXT,
        severity TEXT NOT NULL,
        status TEXT NOT NULL,
        reported_by TEXT,
        assigned_to TEXT,
        module TEXT,
        description TEXT,
        steps_to_reproduce TEXT,
        fix_notes TEXT,
        created_at TEXT,
        updated_at TEXT
    )''')

    # Audit Logs Table
    cur.execute('''
    CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        timestamp TEXT NOT NULL,
        user_name TEXT NOT NULL,
        action TEXT NOT NULL,
        entity TEXT NOT NULL,
        details TEXT,
        ip TEXT
    )''')

    # Settings Table
    cur.execute('''
    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
    )''')

    conn.commit()

    # Seed data if empty
    cur.execute('SELECT COUNT(*) as count FROM users')
    if cur.fetchone()['count'] == 0:
        seed_database(conn)

    conn.close()

def seed_database(conn):
    cur = conn.cursor()
    now = datetime.now().isoformat()

    # Roles
    roles = [
        ('role-super', 'Super Admin', 'Full system access — all permissions', 'fas fa-crown', '#7C3AED', json.dumps([
            'create_tc','edit_tc','delete_tc','run_tc','create_bug','edit_bug','delete_bug',
            'manage_users','manage_roles','view_reports','export_reports','view_audit','manage_settings'
        ]), 1),
        ('role-lead', 'QA Lead', 'Manage test cases & bugs, view all reports', 'fas fa-user-tie', '#1A56DB', json.dumps([
            'create_tc','edit_tc','delete_tc','run_tc','create_bug','edit_bug','delete_bug',
            'view_reports','export_reports','view_audit'
        ]), 0),
        ('role-tester', 'QA Tester', 'Create and execute test cases, report bugs', 'fas fa-flask', '#059669', json.dumps([
            'create_tc','edit_tc','run_tc','create_bug','edit_bug','view_reports'
        ]), 0)
    ]
    cur.executemany('INSERT INTO roles VALUES (?,?,?,?,?,?,?)', roles)

    # Users
    users = [
        ('user-super', 'Mohamed Medhat', 'super@alahly.com', 'Admin@123', 'role-super', 'QA Engineering', 'Active', 'MM', now, now),
        ('user-lead1', 'Sarah Hassan', 'sarah.hassan@alahly.com', 'QALead@123', 'role-lead', 'QA Engineering', 'Active', 'SH', now, now),
        ('user-tester1', 'Ahmed Khaled', 'ahmed.khaled@alahly.com', 'Tester@123', 'role-tester', 'Fintech Testing', 'Active', 'AK', now, now)
    ]
    cur.executemany('INSERT INTO users VALUES (?,?,?,?,?,?,?,?,?,?)', users)

    # Test Cases
    modules = ['Payments', 'KYC', 'Lending', 'Cards', 'Wallets', 'Transfers', 'Reports']
    priorities = ['Critical', 'High', 'Medium', 'Low']
    statuses = ['Passed', 'Failed', 'Pending', 'In Progress']

    tc_samples = [
        ('TC-001', 'Verify biometric login on Android 14', 'KYC', 'High', 'Passed', 'user-super',
         'Verify biometric login behavior.', 'User registered biometric.', json.dumps(['1. Open app', '2. Put finger on sensor', '3. Confirm']),
         'User logged in instantly', '', 'UAT', '2.4.0', 'user-super', now, now),
        ('TC-002', 'Verify wallet-to-wallet transfer with OTP', 'Wallets', 'Critical', 'Passed', 'user-tester1',
         'Ensure money transfer is secured with OTP.', 'Sender balance > 100 EGP.', json.dumps(['1. Go to Transfer', '2. Enter amount', '3. Enter OTP']),
         'Transfer completed successfully', '', 'UAT', '2.4.0', 'user-super', now, now),
        ('TC-003', 'Verify bill payment under low balance', 'Payments', 'High', 'Failed', 'user-lead1',
         'Ensure proper error when balance is insufficient.', 'User balance is 0.', json.dumps(['1. Select bill', '2. Click pay']),
         'System displays Insufficient Funds error', 'App crashes with NullReference', 'UAT', '2.4.0', 'user-super', now, now)
    ]
    cur.executemany('INSERT INTO test_cases VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', tc_samples)

    # Bugs
    bugs = [
        ('BUG-001', 'App crash on bill payment with 0 balance', 'TC-003', 'Critical', 'Open', 'user-lead1', 'user-super',
         'Payments', 'NullReference exception thrown during checkout.', '1. Open bill payment\n2. Pay with zero balance', '', now, now)
    ]
    cur.executemany('INSERT INTO bugs VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', bugs)

    # Initial Audit
    cur.execute('INSERT INTO audit_logs (timestamp, user_name, action, entity, details, ip) VALUES (?,?,?,?,?,?)',
                (now, 'System', 'INIT', 'Database', 'Initial SQLite database seeded for Al Ahly Momkn UAT', '127.0.0.1'))

    conn.commit()
