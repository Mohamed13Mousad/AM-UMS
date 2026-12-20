// Shared Confluence integration & Atlassian OAuth 2.0 (3LO) handler for Cloudflare Workers & Pages Functions

const DEFAULT_SITE_URL = 'https://momkn.atlassian.net';
const DEFAULT_SPACE_KEY = 'PH';
const OAUTH_STATE_COOKIE = 'amums_confluence_oauth_state';

export function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function base64EncodeUtf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    });
}

function storageHtmlToText(html) {
  if (!html) return '';
  const withNewlines = String(html)
    .replace(/<(br|hr)\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h1|h2|h3|h4|h5|h6|blockquote)>/gi, '\n')
    .replace(/<(p|li|tr|h1|h2|h3|h4|h5|h6)(\s[^>]*)?>/gi, '\n')
    .replace(/<t[dh](\s[^>]*)?>/gi, ' | ')
    .replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(withNewlines)
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function getSiteBase(env, requestedSiteUrl = '') {
  if (!requestedSiteUrl) {
    return String(env?.CONFLUENCE_BASE_URL || DEFAULT_SITE_URL).trim().replace(/\/+$/, '');
  }
  const raw = String(requestedSiteUrl).trim();
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    const err = new Error('Enter a valid Atlassian site URL, such as https://your-site.atlassian.net.');
    err.status = 400;
    throw err;
  }
  if (
    parsed.protocol !== 'https:' ||
    !/^[a-z0-9-]+\.atlassian\.net$/i.test(parsed.hostname) ||
    parsed.username ||
    parsed.password ||
    (parsed.port && parsed.port !== '443')
  ) {
    const err = new Error('Use an HTTPS Atlassian site URL, such as https://your-site.atlassian.net.');
    err.status = 400;
    throw err;
  }
  return parsed.origin;
}

function getSpaceKey(env) {
  const raw = String(env?.CONFLUENCE_SPACE_KEY || DEFAULT_SPACE_KEY).replace(/[^A-Za-z0-9_-]/g, '');
  return raw || DEFAULT_SPACE_KEY;
}

function isOAuthConfigured(env) {
  return Boolean(env?.ATLASSIAN_CLIENT_ID && env?.ATLASSIAN_CLIENT_SECRET);
}

function buildAuthContext(body, env) {
  const accessToken = String(body?.accessToken || '').trim();
  const cloudId = String(body?.cloudId || '').replace(/[^A-Za-z0-9_-]/g, '');
  if (accessToken && cloudId) {
    const siteBase = getSiteBase(env);
    return {
      mode: 'oauth',
      apiRoot: `https://api.atlassian.com/ex/confluence/${cloudId}`,
      siteBase,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      email: String(body?.email || '').trim(),
    };
  }

  const email = String(body?.email || '').trim();
  const apiToken = String(body?.apiToken || '').trim();
  if (email && apiToken) {
    const siteBase = getSiteBase(env, body?.siteUrl);
    return {
      mode: 'token',
      apiRoot: siteBase,
      siteBase,
      headers: {
        Accept: 'application/json',
        Authorization: `Basic ${base64EncodeUtf8(`${email}:${apiToken}`)}`,
      },
      email,
    };
  }

  return null;
}

async function fetchConfluenceJson(url, headers) {
  const res = await fetch(url, { method: 'GET', headers });
  if (!res.ok) {
    let detail = '';
    try {
      const payload = await res.json();
      detail = payload?.message || payload?.errorMessage || payload?.error || '';
    } catch {
      detail = '';
    }
    const err = new Error(detail || `Confluence API returned HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

export async function handleVerify(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ success: false, message: 'Invalid JSON request body' }, 400);
  }

  let auth;
  try {
    auth = buildAuthContext(body, env);
  } catch (err) {
    return jsonResponse({ success: false, code: 'INVALID_SITE_URL', message: err.message }, err.status || 400);
  }
  if (!auth) {
    return jsonResponse(
      { success: false, code: 'AUTH_REQUIRED', message: 'Atlassian email and personal API token are required.' },
      401
    );
  }

  try {
    const user = await fetchConfluenceJson(`${auth.apiRoot}/wiki/rest/api/user/current`, auth.headers);
    return jsonResponse({
      success: true,
      mode: auth.mode,
      account: {
        accountId: user?.accountId || '',
        displayName: user?.displayName || user?.publicName || auth.email || 'Confluence User',
        email: user?.email || auth.email || '',
        profilePicture: user?.profilePicture?.path ? `${auth.siteBase}${user.profilePicture.path}` : '',
      },
    });
  } catch (err) {
    const status = err.status === 401 || err.status === 403 ? 401 : 502;
    return jsonResponse(
      {
        success: false,
        code: status === 401 ? 'INVALID_CREDENTIALS' : 'UPSTREAM_ERROR',
        message:
          status === 401
            ? 'Authentication with Confluence failed. Please check your Atlassian email and API token.'
            : err.message,
      },
      status
    );
  }
}

export async function handleSync(request, env) {
  let body = {};
  try {
    const text = await request.text();
    if (text) body = JSON.parse(text);
  } catch {
    return jsonResponse({ success: false, message: 'Invalid JSON request body' }, 400);
  }

  let auth;
  try {
    auth = buildAuthContext(body, env);
  } catch (err) {
    return jsonResponse({ success: false, code: 'INVALID_SITE_URL', message: err.message }, err.status || 400);
  }
  if (!auth) {
    return jsonResponse(
      {
        success: false,
        code: 'AUTH_REQUIRED',
        message: 'Please authorize and connect your personal Confluence account first.',
      },
      401
    );
  }

  const cql = 'type = page AND title ~ "Release"';

  try {
    const currentUser = await fetchConfluenceJson(`${auth.apiRoot}/wiki/rest/api/user/current`, auth.headers);
    const releases = [];
    let start = 0;
    const limit = 25;

    for (let pageIndex = 0; pageIndex < 4; pageIndex++) {
      const searchUrl = new URL(`${auth.apiRoot}/wiki/rest/api/content/search`);
      searchUrl.searchParams.set('cql', cql);
      searchUrl.searchParams.set('start', String(start));
      searchUrl.searchParams.set('limit', String(limit));
      searchUrl.searchParams.set('expand', 'body.storage,version');

      const batch = await fetchConfluenceJson(searchUrl.toString(), auth.headers);
      const items = Array.isArray(batch?.results) ? batch.results : [];

      for (const item of items) {
        const title = String(item?.title || '');
        if (!/Release\s+Notes?\b/i.test(title)) continue;

        let full = item;
        if (!full?.body?.storage?.value) {
          full = await fetchConfluenceJson(
            `${auth.apiRoot}/wiki/rest/api/content/${encodeURIComponent(String(item.id))}?expand=body.storage,version`,
            auth.headers
          );
        }

        const content = storageHtmlToText(full?.body?.storage?.value || '');
        const versionMatch = title.match(/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{2}(?:\.\d+)?/i);
        const jiraIssues = [...new Set(content.match(/\b[A-Z][A-Z0-9]+-\d+\b/g) || [])].sort();
        const pageId = String(full?.id || item.id);
        const pageUrl = full?._links?.webui || item?._links?.webui;

        releases.push({
          id: pageId,
          title,
          version: versionMatch ? versionMatch[0] : '',
          status: 'Released',
          content,
          jiraIssues,
          url: pageUrl
            ? new URL(pageUrl, auth.siteBase).toString()
            : `${auth.siteBase}/wiki/pages/${encodeURIComponent(pageId)}`,
          siteUrl: auth.siteBase,
          updatedAt: full?.version?.when || '',
        });
      }

      start += items.length;
      if (items.length < limit) break;
    }

    return jsonResponse({
      success: true,
      releases,
      lastSync: new Date().toISOString(),
      account: {
        accountId: currentUser?.accountId || '',
        displayName: currentUser?.displayName || currentUser?.publicName || auth.email || 'Confluence User',
        email: currentUser?.email || auth.email || '',
      },
    });
  } catch (err) {
    const status = err.status === 401 || err.status === 403 ? 401 : 502;
    return jsonResponse(
      {
        success: false,
        code: status === 401 ? 'INVALID_CREDENTIALS' : 'SYNC_FAILED',
        message:
          status === 401
            ? 'Your Confluence session or API token is invalid or expired. Please reconnect your account.'
            : err.message,
      },
      status
    );
  }
}

export function handleOAuthConfig(env) {
  return jsonResponse({
    oauthConfigured: isOAuthConfigured(env),
    siteUrl: getSiteBase(env),
    spaceKey: getSpaceKey(env),
  });
}

function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) map[k] = decodeURIComponent(v);
  }
  return map;
}

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(String(a || ''));
  const bb = enc.encode(String(b || ''));
  if (ab.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ab.length; i++) {
    diff |= ab[i] ^ bb[i];
  }
  return diff === 0;
}

function renderPopupCallbackHtml(payload) {
  const serialized = JSON.stringify(payload).replace(/</g, '\\u003c');
  return new Response(
    `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>AM-UMS — Confluence Authorization</title></head>
<body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#f8fafc;color:#0f172a;">
  <div style="text-align:center;padding:2rem;max-width:380px;">
    <p id="msg">Completing Confluence authorization…</p>
  </div>
  <script>
    (function(){
      var data = ${serialized};
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(data, window.location.origin);
        window.close();
      } else {
        document.getElementById('msg').textContent = data.approved ? 'Authorized! You may close this window.' : 'Authorization cancelled. You may close this window.';
      }
    })();
  </script>
</body>
</html>`,
    {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Set-Cookie': `${OAUTH_STATE_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`,
      },
    }
  );
}

export function handleOAuthStart(request, env) {
  const reqUrl = new URL(request.url);
  if (!isOAuthConfigured(env)) {
    const target = new URL('/confluence-consent.html', reqUrl.origin);
    reqUrl.searchParams.forEach((v, k) => {
      if (k !== 'direct') target.searchParams.set(k, v);
    });
    return new Response(null, {
      status: 302,
      headers: {
        Location: target.toString(),
        'Cache-Control': 'no-store',
      },
    });
  }

  const state = crypto.randomUUID();
  const redirectUri = `${reqUrl.origin}/api/confluence/oauth/callback`;
  const authUrl = new URL('https://auth.atlassian.com/authorize');
  authUrl.searchParams.set('audience', 'api.atlassian.com');
  authUrl.searchParams.set('client_id', env.ATLASSIAN_CLIENT_ID);
  authUrl.searchParams.set(
    'scope',
    'read:confluence-content.all read:confluence-space.summary read:confluence-user search:confluence read:jira-work read:me offline_access'
  );
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('prompt', 'consent');

  const secureFlag = reqUrl.protocol === 'https:' ? '; Secure' : '';
  return new Response(null, {
    status: 302,
    headers: {
      Location: authUrl.toString(),
      'Cache-Control': 'no-store',
      'Set-Cookie': `${OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; Path=/; Max-Age=600; HttpOnly; SameSite=Lax${secureFlag}`,
    },
  });
}

export async function handleOAuthCallback(request, env) {
  const reqUrl = new URL(request.url);
  const error = reqUrl.searchParams.get('error');
  if (error) {
    return renderPopupCallbackHtml({
      type: 'AMUMS_CONFLUENCE_AUTH',
      approved: false,
      reason: error === 'access_denied' ? 'denied' : error,
      message: reqUrl.searchParams.get('error_description') || 'Confluence authorization was declined.',
    });
  }

  if (!isOAuthConfigured(env)) {
    return renderPopupCallbackHtml({
      type: 'AMUMS_CONFLUENCE_AUTH',
      approved: false,
      reason: 'not_configured',
      message: 'Atlassian OAuth is not configured on the server.',
    });
  }

  const code = reqUrl.searchParams.get('code') || '';
  const state = reqUrl.searchParams.get('state') || '';
  const cookies = parseCookies(request.headers.get('Cookie') || '');
  const expectedState = cookies[OAUTH_STATE_COOKIE] || '';

  if (!code || !state || !expectedState || !timingSafeEqualStr(state, expectedState)) {
    return renderPopupCallbackHtml({
      type: 'AMUMS_CONFLUENCE_AUTH',
      approved: false,
      reason: 'invalid_state',
      message: 'Invalid OAuth state. Please try connecting again.',
    });
  }

  try {
    const redirectUri = `${reqUrl.origin}/api/confluence/oauth/callback`;
    const tokenRes = await fetch('https://auth.atlassian.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        client_id: env.ATLASSIAN_CLIENT_ID,
        client_secret: env.ATLASSIAN_CLIENT_SECRET,
        code,
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData?.access_token) {
      throw new Error(tokenData?.error_description || 'Failed to obtain Atlassian access token.');
    }

    const accessToken = tokenData.access_token;
    const authHeaders = { Accept: 'application/json', Authorization: `Bearer ${accessToken}` };

    const resources = await fetchConfluenceJson(
      'https://api.atlassian.com/oauth/token/accessible-resources',
      authHeaders
    );
    const targetHost = new URL(getSiteBase(env)).host.toLowerCase();
    const matchedSite =
      (Array.isArray(resources) && resources.find((r) => String(r?.url || '').toLowerCase().includes(targetHost))) ||
      (Array.isArray(resources) && resources[0]);

    if (!matchedSite?.id) {
      throw new Error('Your Atlassian account does not have access to the Confluence workspace.');
    }

    let profile = {};
    try {
      profile = await fetchConfluenceJson('https://api.atlassian.com/me', authHeaders);
    } catch {
      profile = {};
    }

    return renderPopupCallbackHtml({
      type: 'AMUMS_CONFLUENCE_AUTH',
      approved: true,
      mode: 'oauth',
      accessToken,
      cloudId: matchedSite.id,
      siteUrl: matchedSite.url || getSiteBase(env),
      remember: true,
      account: {
        accountId: profile?.account_id || '',
        displayName: profile?.name || profile?.email || 'Atlassian User',
        email: profile?.email || '',
      },
    });
  } catch (err) {
    return renderPopupCallbackHtml({
      type: 'AMUMS_CONFLUENCE_AUTH',
      approved: false,
      reason: 'oauth_error',
      message: err?.message || 'OAuth authorization failed.',
    });
  }
}

export async function routeConfluenceApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/api/confluence/oauth/config' && request.method === 'GET') {
    return handleOAuthConfig(env);
  }
  if (path === '/api/confluence/oauth/start' && request.method === 'GET') {
    return handleOAuthStart(request, env);
  }
  if (path === '/api/confluence/oauth/callback' && request.method === 'GET') {
    return handleOAuthCallback(request, env);
  }
  if (path === '/api/confluence/verify' && request.method === 'POST') {
    return handleVerify(request, env);
  }
  if (path === '/api/confluence/sync' && request.method === 'POST') {
    return handleSync(request, env);
  }
  if (path === '/api/confluence/releases' && request.method === 'GET') {
    return jsonResponse({ success: true, releases: [], lastSync: null });
  }
  return null;
}
