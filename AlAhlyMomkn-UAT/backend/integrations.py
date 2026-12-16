import base64
import json
import os
import re
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

BASE = os.getenv('CONFLUENCE_BASE_URL', 'https://momkn.atlassian.net').rstrip('/')
SPACE_KEY = re.sub(r'[^A-Za-z0-9_-]', '', os.getenv('CONFLUENCE_SPACE_KEY', 'PH')) or 'PH'
CACHE = Path(__file__).resolve().parent.parent.parent / '.uat_private' / 'confluence_cache.json'


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)

    def handle_starttag(self, tag, attrs):
        if tag in ('p', 'br', 'li', 'tr', 'h1', 'h2', 'h3', 'h4', 'div'):
            self.parts.append('\n')


class ConfluenceAuthError(PermissionError):
    pass


def _request_json(url, headers):
    try:
        with urlopen(Request(url, headers=headers), timeout=25) as response:
            return json.load(response)
    except HTTPError as exc:
        if exc.code in (401, 403):
            raise ConfluenceAuthError('Confluence authentication failed or expired. Please reconnect your account.')
        raise RuntimeError(f'Confluence API returned HTTP {exc.code}')


def _auth_context(data=None):
    data = data or {}
    access_token = str(data.get('accessToken') or '').strip()
    cloud_id = re.sub(r'[^A-Za-z0-9_-]', '', str(data.get('cloudId') or '').strip())
    if access_token and cloud_id:
        return {
            'mode': 'oauth',
            'api_root': f'https://api.atlassian.com/ex/confluence/{cloud_id}',
            'headers': {'Accept': 'application/json', 'Authorization': f'Bearer {access_token}'},
            'email': str(data.get('email') or '').strip(),
        }

    email = str(data.get('email') or '').strip()
    api_token = str(data.get('apiToken') or '').strip()
    if email and api_token:
        basic = base64.b64encode(f'{email}:{api_token}'.encode('utf-8')).decode('ascii')
        return {
            'mode': 'token',
            'api_root': BASE,
            'headers': {'Accept': 'application/json', 'Authorization': f'Basic {basic}'},
            'email': email,
        }

    raise ConfluenceAuthError('Please authorize and connect your personal Confluence account first.')


def releases_cache():
    try:
        return json.loads(CACHE.read_text(encoding='utf8'))
    except (OSError, ValueError):
        return {'success': True, 'releases': [], 'lastSync': None}


def verify_confluence(data):
    ctx = _auth_context(data)
    user = _request_json(f"{ctx['api_root']}/wiki/rest/api/user/current", ctx['headers'])
    return {
        'success': True,
        'mode': ctx['mode'],
        'account': {
            'accountId': user.get('accountId', ''),
            'displayName': user.get('displayName') or user.get('publicName') or ctx['email'] or 'Confluence User',
            'email': user.get('email') or ctx['email'],
            'profilePicture': (BASE + user['profilePicture']['path']) if user.get('profilePicture', {}).get('path') else '',
        },
    }


def sync_releases(data=None):
    ctx = _auth_context(data)
    current_user = _request_json(f"{ctx['api_root']}/wiki/rest/api/user/current", ctx['headers'])
    results = []
    start = 0
    limit = 25

    for _ in range(4):
        params = urlencode({
            'cql': f'space = "{SPACE_KEY}" AND type = page AND title ~ "Release"',
            'start': start,
            'limit': limit,
            'expand': 'body.storage,version',
        })
        batch = _request_json(f"{ctx['api_root']}/wiki/rest/api/content/search?{params}", ctx['headers'])
        pages = batch.get('results', [])
        for page in pages:
            title = page.get('title', '')
            if not re.search(r'Release\s+Notes?\b', title, re.I):
                continue
            full = page
            if not full.get('body', {}).get('storage', {}).get('value'):
                full = _request_json(
                    f"{ctx['api_root']}/wiki/rest/api/content/{page['id']}?expand=body.storage,version",
                    ctx['headers'],
                )
            parser = Text()
            parser.feed(full.get('body', {}).get('storage', {}).get('value', ''))
            content = re.sub(r'\n{3,}', '\n\n', ' '.join(parser.parts)).strip()
            version = re.search(r'(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{2}(?:\.\d+)?', title, re.I)
            results.append({
                'id': str(full.get('id', page['id'])),
                'title': title,
                'version': version.group() if version else '',
                'status': 'Released',
                'content': content,
                'jiraIssues': sorted(set(re.findall(r'\b[A-Z][A-Z0-9]+-\d+\b', content))),
                'url': f"{BASE}/wiki/spaces/{SPACE_KEY}/pages/{full.get('id', page['id'])}",
                'updatedAt': full.get('version', {}).get('when', ''),
            })
        start += len(pages)
        if len(pages) < limit:
            break

    return {
        'success': True,
        'releases': results,
        'lastSync': datetime.now(timezone.utc).isoformat(),
        'account': {
            'accountId': current_user.get('accountId', ''),
            'displayName': current_user.get('displayName') or current_user.get('publicName') or ctx['email'] or 'Confluence User',
            'email': current_user.get('email') or ctx['email'],
        },
    }


def oauth_config():
    return {
        'oauthConfigured': bool(os.getenv('ATLASSIAN_CLIENT_ID') and os.getenv('ATLASSIAN_CLIENT_SECRET')),
        'siteUrl': BASE,
        'spaceKey': SPACE_KEY,
    }


def _extract_json_array(raw_text):
    cleaned = str(raw_text or '').strip()
    if '```' in cleaned:
        m = re.search(r'```(?:json)?\s*([\s\S]*?)\s*```', cleaned, re.I)
        if m:
            cleaned = m.group(1).strip()
    start = cleaned.find('[')
    end = cleaned.rfind(']')
    if start != -1 and end != -1 and end > start:
        cleaned = cleaned[start:end + 1]
    parsed = json.loads(cleaned)
    if not isinstance(parsed, list):
        raise RuntimeError('AI response was not a list')
    return parsed


def bulk_ai(data):
    provider = str(data.get('provider') or 'gemini').strip().lower()
    note = str(data.get('note', '')).strip()
    project = str(data.get('project') or 'General').strip() or 'General'
    count = max(1, min(50, int(data.get('count', 5))))
    if not note:
        raise ValueError('Requirement is required')

    prompt = (
        f'You are a Senior QA Engineer. Generate exactly {count} distinct UAT test cases for project "{project}" based on:\n{note}\n'
        'Return ONLY a valid JSON array of objects with title, priority, description, preconditions, steps (array of strings), expectedResult. No markdown.'
    )

    if provider == 'copilot':
        endpoint = os.getenv('COPILOT_API_URL', '').strip()
        copilot_key = os.getenv('COPILOT_API_KEY', '').strip()
        if not endpoint or not copilot_key:
            raise RuntimeError('Microsoft Copilot requires COPILOT_API_URL and COPILOT_API_KEY configuration. Use Gemini or Offline Smart Mode instead.')
        req = Request(
            endpoint,
            data=json.dumps({
                'messages': [
                    {'role': 'system', 'content': 'Return ONLY valid JSON array of UAT test cases.'},
                    {'role': 'user', 'content': prompt},
                ],
                'temperature': 0.2,
            }).encode('utf-8'),
            headers={'Content-Type': 'application/json', 'api-key': copilot_key, 'Authorization': f'Bearer {copilot_key}'},
            method='POST',
        )
        with urlopen(req, timeout=90) as response:
            payload = json.load(response)
        raw = payload.get('choices', [{}])[0].get('message', {}).get('content', '')
        return {'success': True, 'testCases': _extract_json_array(raw)[:count], 'providerUsed': 'copilot'}

    if provider != 'gemini':
        raise ValueError('Unsupported AI provider')

    req_key = str(data.get('apiKey') or '').strip()
    key = req_key if (req_key and not req_key.startswith('AQ.')) else os.getenv('GEMINI_API_KEY', '').strip()
    if not key:
        raise RuntimeError('Gemini API key is not configured')
    model = os.getenv('GEMINI_MODEL', 'gemini-2.5-flash')
    req = Request(
        'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
        data=json.dumps({'contents': [{'parts': [{'text': prompt}]}], 'generationConfig': {'temperature': 0.2, 'responseMimeType': 'application/json'}}).encode('utf-8'),
        headers={'Content-Type': 'application/json', 'x-goog-api-key': key},
        method='POST',
    )
    with urlopen(req, timeout=90) as response:
        payload = json.load(response)
    raw = payload['candidates'][0]['content']['parts'][0]['text']
    return {'success': True, 'testCases': _extract_json_array(raw)[:count], 'providerUsed': 'gemini'}
