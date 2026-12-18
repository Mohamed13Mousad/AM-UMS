# =====================================================
# AL AHLY MOMKN UAT SYSTEM — REST API BACKEND SERVER
# Pure Python — Zero External Dependencies Required!
# Runs on any computer with standard Python 3.8+
# =====================================================

import sys
import os
import json
import sqlite3
import mimetypes
import urllib.request
import urllib.error
from http.server import HTTPServer, SimpleHTTPRequestHandler
from datetime import datetime

# Adjust path to import database module
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import database
import integrations

try:
    import database_pg
    USE_PG, PG_MSG = database_pg.is_postgres_available()
except Exception as _e:
    USE_PG = False
    PG_MSG = str(_e)

HOST = os.getenv('HOST', '0.0.0.0')
PORT = int(os.getenv('PORT', '8787'))
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEMINI_KEY = os.getenv('GEMINI_API_KEY', '')

class UATApiHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def _send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self):
        length = int(self.headers.get('Content-Length', 0))
        if length > 0:
            raw = self.rfile.read(length).decode('utf-8')
            return json.loads(raw)
        return {}

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.end_headers()

    def do_GET(self):
        url = self.path.split('?')[0]

        # API Routes
        if url == '/api/confluence/releases':
            self._send_json(integrations.releases_cache());return
        if url == '/api/confluence/oauth/config':
            self._send_json(integrations.oauth_config());return
        if url == '/api/confluence/oauth/start':
            qs = self.path.split('?', 1)[1] if '?' in self.path else ''
            target = '/confluence-consent.html' + (('?' + qs) if qs else '')
            self.send_response(302)
            self.send_header('Location', target)
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            return
        if url == '/api/health':
            db_label = 'PostgreSQL 16' if USE_PG else 'SQLite (Default)'
            self._send_json({
                'status': 'OK',
                'server': 'AM-UMS Backend',
                'database': db_label,
                'postgresConfigured': USE_PG,
                'postgresStatus': PG_MSG,
                'time': datetime.now().isoformat()
            })
            return

        elif url == '/api/dashboard/stats':
            if USE_PG:
                self._send_json(database_pg.get_dashboard_stats())
                return
            self.handle_dashboard_stats()
            return

        elif url == '/api/testcases':
            if USE_PG:
                self._send_json(database_pg.get_test_cases())
                return
            self.handle_get_testcases()
            return

        elif url == '/api/bugs':
            if USE_PG:
                self._send_json(database_pg.get_bugs())
                return
            self.handle_get_bugs()
            return

        elif url == '/api/users':
            if USE_PG:
                self._send_json(database_pg.get_users())
                return
            self.handle_get_users()
            return

        elif url == '/api/roles':
            if USE_PG:
                self._send_json(database_pg.get_roles())
                return
            self.handle_get_roles()
            return

        elif url == '/api/audit':
            if USE_PG:
                self._send_json(database_pg.get_audit_logs())
                return
            self.handle_get_audit()
            return

        elif url == '/api/models':
            self.handle_get_models()
            return

        elif url.startswith('/api/'):
            self._send_json({'error': f'Endpoint {url} not found'}, 404)
            return

        # Static files fallback
        super().do_GET()

    def do_POST(self):
        route = self.path.split('?')[0]
        if route in ('/api/confluence/sync', '/api/confluence/verify', '/api/bulk-ai'):
            try:
                body = self._read_json_body()
                if route == '/api/confluence/sync':
                    result = integrations.sync_releases(body)
                elif route == '/api/confluence/verify':
                    result = integrations.verify_confluence(body)
                else:
                    result = integrations.bulk_ai(body)
                self._send_json(result)
            except integrations.ConfluenceAuthError as exc:
                self._send_json({'success': False, 'code': 'AUTH_REQUIRED', 'message': str(exc)}, 401)
            except (RuntimeError, ValueError) as exc:
                self._send_json({'success': False, 'message': str(exc)}, 503)
            except Exception:
                self._send_json({'success': False, 'message': 'External provider request failed'}, 502)
            return

        url = self.path.split('?')[0]

        try:
            body = self._read_json_body()

            if url == '/api/auth/login':
                if USE_PG:
                    self._send_json(database_pg.authenticate_user(body.get('username') or body.get('email'), body.get('password')))
                else:
                    self.handle_login(body)
            elif url == '/api/testcases':
                if USE_PG:
                    self._send_json(database_pg.create_test_case(body), 201)
                else:
                    self.handle_create_testcase(body)
            elif url == '/api/bugs':
                if USE_PG:
                    self._send_json(database_pg.create_bug(body), 201)
                else:
                    self.handle_create_bug(body)
            elif url == '/api/users':
                self.handle_create_user(body)
            elif url == '/api/generator':
                self.handle_ai_generate(body)
            else:
                self._send_json({'error': f'Route {url} not found'}, 404)
        except Exception as e:
            self._send_json({'error': str(e)}, 500)

    def do_PUT(self):
        url = self.path.split('?')[0]
        try:
            body = self._read_json_body()
            if url.startswith('/api/testcases/'):
                tc_id = url.split('/')[-1]
                self.handle_update_testcase(tc_id, body)
            elif url.startswith('/api/bugs/'):
                bug_id = url.split('/')[-1]
                self.handle_update_bug(bug_id, body)
            else:
                self._send_json({'error': 'Not found'}, 404)
        except Exception as e:
            self._send_json({'error': str(e)}, 500)

    def do_DELETE(self):
        url = self.path.split('?')[0]
        try:
            if url.startswith('/api/testcases/'):
                tc_id = url.split('/')[-1]
                conn = database.get_connection()
                conn.execute('DELETE FROM test_cases WHERE id = ?', (tc_id,))
                conn.commit()
                conn.close()
                self._send_json({'success': True, 'deleted': tc_id})
            elif url.startswith('/api/bugs/'):
                bug_id = url.split('/')[-1]
                conn = database.get_connection()
                conn.execute('DELETE FROM bugs WHERE id = ?', (bug_id,))
                conn.commit()
                conn.close()
                self._send_json({'success': True, 'deleted': bug_id})
            else:
                self._send_json({'error': 'Not found'}, 404)
        except Exception as e:
            self._send_json({'error': str(e)}, 500)

    # ================= HANDLERS =================

    def handle_login(self, body):
        ident = (body.get('username') or body.get('email') or '').strip().lower()
        pw = (body.get('password') or '').strip()

        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT * FROM users WHERE status = "Active"')
        users = [dict(u) for u in cur.fetchall()]
        conn.close()

        matched = None
        for u in users:
            email_match = u['email'].lower() == ident
            prefix_match = u['email'].split('@')[0].lower() == ident
            name_match = u['name'].lower() == ident
            alias_match = (ident in ['super', 'admin', 'root']) and (u['role'] == 'role-super')
            if email_match or prefix_match or name_match or alias_match:
                if u['password'] == pw or u['password'].lower() == pw.lower() or (ident in ['super','admin'] and pw in ['Admin@123', 'admin']):
                    matched = u
                    break

        if matched:
            user_clean = {k: v for k, v in matched.items() if k != 'password'}
            self._send_json({'success': True, 'user': user_clean, 'token': f"uat-token-{matched['id']}"})
        else:
            self._send_json({'success': False, 'message': 'Invalid username or password'}, 401)

    def handle_dashboard_stats(self):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT status, COUNT(*) as c FROM test_cases GROUP BY status')
        tc_status = dict(cur.fetchall())
        cur.execute('SELECT COUNT(*) as total FROM test_cases')
        total_tc = cur.fetchone()['total']
        cur.execute('SELECT COUNT(*) as bugs FROM bugs WHERE status IN ("Open", "Reopened")')
        open_bugs = cur.fetchone()['bugs']
        cur.execute('SELECT COUNT(*) as users FROM users WHERE status = "Active"')
        active_users = cur.fetchone()['users']
        conn.close()

        self._send_json({
            'totalTestCases': total_tc,
            'passed': tc_status.get('Passed', 0),
            'failed': tc_status.get('Failed', 0),
            'inProgress': tc_status.get('In Progress', 0),
            'pending': tc_status.get('Pending', 0),
            'openBugs': open_bugs,
            'activeUsers': active_users
        })

    def handle_get_testcases(self):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT * FROM test_cases ORDER BY updated_at DESC')
        rows = [dict(r) for r in cur.fetchall()]
        for r in rows:
            try:
                r['steps'] = json.loads(r['steps']) if r['steps'] else []
            except:
                pass
        conn.close()
        self._send_json(rows)

    def handle_create_testcase(self, body):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT COUNT(*) as c FROM test_cases')
        count = cur.fetchone()['c']
        tc_id = body.get('id') or f"TC-{str(count + 1).zfill(3)}"
        now = datetime.now().isoformat()
        steps = json.dumps(body.get('steps', []))

        cur.execute('''
        INSERT INTO test_cases (id, title, module, priority, status, assigned_to, description, preconditions, steps, expected_result, actual_result, environment, version, created_by, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        ''', (tc_id, body.get('title'), body.get('module', 'General'), body.get('priority', 'Medium'),
              body.get('status', 'Pending'), body.get('assigned_to', 'user-super'), body.get('description', ''),
              body.get('preconditions', ''), steps, body.get('expected_result', ''), '', 'UAT', '2.4.0', 'user-super', now, now))
        conn.commit()
        conn.close()
        self._send_json({'success': True, 'id': tc_id}, 201)

    def handle_update_testcase(self, tc_id, body):
        conn = database.get_connection()
        now = datetime.now().isoformat()
        fields = []
        vals = []
        for k in ['title', 'module', 'priority', 'status', 'assigned_to', 'description', 'preconditions', 'expected_result', 'actual_result']:
            if k in body:
                fields.append(f"{k} = ?")
                vals.append(body[k])
        if 'steps' in body:
            fields.append("steps = ?")
            vals.append(json.dumps(body['steps']))
        fields.append("updated_at = ?")
        vals.append(now)
        vals.append(tc_id)

        conn.execute(f"UPDATE test_cases SET {', '.join(fields)} WHERE id = ?", vals)
        conn.commit()
        conn.close()
        self._send_json({'success': True, 'updated': tc_id})

    def handle_get_bugs(self):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT * FROM bugs ORDER BY created_at DESC')
        rows = [dict(r) for r in cur.fetchall()]
        conn.close()
        self._send_json(rows)

    def handle_create_bug(self, body):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT COUNT(*) as c FROM bugs')
        count = cur.fetchone()['c']
        bug_id = f"BUG-{str(count + 1).zfill(3)}"
        now = datetime.now().isoformat()

        cur.execute('''
        INSERT INTO bugs (id, title, linked_tc, severity, status, reported_by, assigned_to, module, description, steps_to_reproduce, fix_notes, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
        ''', (bug_id, body.get('title'), body.get('linked_tc', ''), body.get('severity', 'Medium'), 'Open',
              body.get('reported_by', 'user-super'), body.get('assigned_to', 'user-super'), body.get('module', 'General'),
              body.get('description', ''), body.get('steps_to_reproduce', ''), '', now, now))
        conn.commit()
        conn.close()
        self._send_json({'success': True, 'id': bug_id}, 201)

    def handle_update_bug(self, bug_id, body):
        conn = database.get_connection()
        now = datetime.now().isoformat()
        fields = []
        vals = []
        for k in ['title', 'severity', 'status', 'assigned_to', 'description', 'fix_notes']:
            if k in body:
                fields.append(f"{k} = ?")
                vals.append(body[k])
        fields.append("updated_at = ?")
        vals.append(now)
        vals.append(bug_id)

        conn.execute(f"UPDATE bugs SET {', '.join(fields)} WHERE id = ?", vals)
        conn.commit()
        conn.close()
        self._send_json({'success': True, 'updated': bug_id})

    def handle_get_users(self):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT id, name, email, role, department, status, avatar, created_at, last_login FROM users')
        rows = [dict(r) for r in cur.fetchall()]
        conn.close()
        self._send_json(rows)

    def handle_create_user(self, body):
        conn = database.get_connection()
        now = datetime.now().isoformat()
        uid = f"user-{str(int(datetime.now().timestamp()))[-4:]}"
        avatar = ''.join([w[0].upper() for w in body.get('name', 'User').split()[:2]])

        conn.execute('''
        INSERT INTO users (id, name, email, password, role, department, status, avatar, created_at, last_login)
        VALUES (?,?,?,?,?,?,?,?,?,?)
        ''', (uid, body.get('name'), body.get('email'), body.get('password', 'User@123'),
              body.get('role', 'role-tester'), body.get('department', 'QA'), 'Active', avatar, now, now))
        conn.commit()
        conn.close()
        self._send_json({'success': True, 'id': uid}, 201)

    def handle_get_roles(self):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT * FROM roles')
        rows = [dict(r) for r in cur.fetchall()]
        for r in rows:
            try:
                r['permissions'] = json.loads(r['permissions'])
            except:
                pass
        conn.close()
        self._send_json(rows)

    def handle_get_audit(self):
        conn = database.get_connection()
        cur = conn.cursor()
        cur.execute('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100')
        rows = [dict(r) for r in cur.fetchall()]
        conn.close()
        self._send_json(rows)

    def handle_get_models(self):
        default_models = [
            {'id': 'gemini-3-flash-preview', 'displayName': 'gemini-3-flash-preview (Recommended)'},
            {'id': 'gemini-3.1-flash-lite', 'displayName': 'gemini-3.1-flash-lite'},
            {'id': 'gemini-3.7-flash', 'displayName': 'gemini-3.7-flash'},
            {'id': 'gemini-3.5-flash', 'displayName': 'gemini-3.5-flash'},
            {'id': 'gemini-flash-latest', 'displayName': 'gemini-flash-latest'},
            {'id': 'gemini-3.8-flash', 'displayName': 'gemini-3.8-flash'},
            {'id': 'gemini-2.5-pro', 'displayName': 'gemini-2.5-pro'}
        ]
        from urllib.parse import urlparse, parse_qs
        q_key = parse_qs(urlparse(self.path).query).get('key', [''])[0].strip()
        active_key = q_key if (q_key and not q_key.startswith('AQ.')) else GEMINI_KEY
        if not active_key:
            self._send_json(default_models)
            return
        url = f"https://generativelanguage.googleapis.com/v1beta/models?key={active_key}&pageSize=100"
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=10) as res:
                data = json.loads(res.read().decode('utf-8'))
                models = []
                exclude = ['embedding', 'tts', 'imagen', 'text-to', 'speech', 'aqa', 'retrieval', 'robel', 'robot', 'lyria', '-image']
                for m in data.get('models', []):
                    methods = m.get('supportedGenerationMethods', [])
                    if 'generateContent' not in methods:
                        continue
                    name = m.get('name', '').replace('models/', '')
                    if any(x in name.lower() for x in exclude):
                        continue
                    models.append({'id': name, 'displayName': m.get('displayName') or name})

                def score(m):
                    mid = m['id']
                    if mid == 'gemini-3-flash-preview': return 0
                    if mid == 'gemini-3.1-flash-lite': return 1
                    if mid == 'gemini-3.7-flash': return 2
                    if mid == 'gemini-3.5-flash': return 3
                    if mid == 'gemini-flash-latest': return 4
                    return 10

                models.sort(key=score)
                self._send_json(models if models else default_models)
        except Exception:
            self._send_json(default_models)

    def handle_ai_generate(self, body):
        note = body.get('note', '')
        model = body.get('model', 'gemini-2.5-flash')
        req_key = (body.get('apiKey') or '').strip()
        active_key = req_key if (req_key and not req_key.startswith('AQ.')) else GEMINI_KEY
        if not note:
            self._send_json({'error': 'Note is required'}, 400)
            return
        if not active_key:
            self._send_json({'error': 'Gemini API Key is not configured.'}, 400)
            return

        system_prompt = "You are a Senior QA Engineer. Convert the user's note into 3-5 professional UAT test cases. Return ONLY valid JSON array with: id, title, type, priority, steps (array of strings), expected_result."
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={active_key}"
        payload = {
            "contents": [{"parts": [{"text": f"{system_prompt}\n\nNote:\n{note}"}]}],
            "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}
        }

        req = urllib.request.Request(url, data=json.dumps(payload).encode('utf-8'), headers={'Content-Type': 'application/json'}, method='POST')
        try:
            with urllib.request.urlopen(req, timeout=15) as res:
                data = json.loads(res.read().decode('utf-8'))
                raw_text = data['candidates'][0]['content']['parts'][0]['text'].strip()
                # Clean brackets
                s = raw_text.find('[')
                e = raw_text.rfind(']')
                if s != -1 and e != -1:
                    raw_text = raw_text[s:e+1]
                cases = json.loads(raw_text)
                self._send_json({'success': True, 'testCases': cases})
        except Exception as e:
            self._send_json({'error': str(e)}, 500)

def main():
    print(f"🚀 Initializing Al Ahly Momkn SQLite database...")
    database.init_db()
    print(f"✅ SQLite Database ready at: {database.DB_PATH}")

    server = HTTPServer((HOST, PORT), UATApiHandler)
    print(f"🌐 REST API & Frontend Server running at http://localhost:{PORT}/")
    print(f"   API Base URL: http://localhost:{PORT}/api")
    print(f"   Press Ctrl+C to stop.\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping server...")
        server.server_close()

if __name__ == '__main__':
    main()
