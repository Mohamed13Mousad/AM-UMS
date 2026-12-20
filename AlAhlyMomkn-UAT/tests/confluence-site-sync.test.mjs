import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../functions/_shared/confluence.js', import.meta.url), 'utf8');
const confluence = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const consentPage = await readFile(new URL('../confluence-consent.html', import.meta.url), 'utf8');
const env = {
  CONFLUENCE_BASE_URL: 'https://momkn.atlassian.net',
  CONFLUENCE_SPACE_KEY: 'PH',
};

test('API-token verification targets the submitted Atlassian site', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  let requestedUrl = '';
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return Response.json({ accountId: 'account-1', displayName: 'Test User' });
  };

  const response = await confluence.handleVerify(new Request('https://app.test/api/confluence/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'user@example.com',
      apiToken: 'test-token',
      siteUrl: 'https://another-company.atlassian.net/jira/software/projects/FIN',
    }),
  }), env);

  assert.equal(response.status, 200);
  assert.equal(
    requestedUrl,
    'https://another-company.atlassian.net/wiki/rest/api/user/current'
  );
});

test('standalone sign-in persists the submitted site URL', () => {
  const functionStart = consentPage.indexOf('function notifyOpenerAndFinish(payload) {');
  const functionEnd = consentPage.indexOf('\n      async function verifyCredentials', functionStart);
  assert.notEqual(functionStart, -1);
  assert.notEqual(functionEnd, -1);

  const storedBySession = new Map();
  const storedByLocal = new Map();
  const context = {
    window: { opener: null },
    ctx: { portalUser: { id: 'portal-user-1' } },
    siteUrl: 'https://wrong-default.atlassian.net',
    sessionStorage: { setItem: (key, value) => storedBySession.set(key, value) },
    localStorage: { setItem: (key, value) => storedByLocal.set(key, value) },
    document: { getElementById: () => ({ classList: { remove() {} } }) },
    payload: {
      approved: true,
      mode: 'token',
      email: 'user@example.com',
      apiToken: 'test-token',
      siteUrl: 'https://selected-site.atlassian.net',
      remember: true,
    },
  };

  runInNewContext(
    `${consentPage.slice(functionStart, functionEnd)}\nnotifyOpenerAndFinish(payload);`,
    context
  );

  const storageKey = 'aam_confluence_auth_v1:portal-user-1';
  assert.equal(JSON.parse(storedBySession.get(storageKey)).siteUrl, 'https://selected-site.atlassian.net');
  assert.equal(JSON.parse(storedByLocal.get(storageKey)).siteUrl, 'https://selected-site.atlassian.net');
});

test('rejects non-Atlassian URLs before forwarding credentials', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  let requestSent = false;
  globalThis.fetch = async () => {
    requestSent = true;
    throw new Error('Credentials must not be sent to this host');
  };

  const response = await confluence.handleVerify(new Request('https://app.test/api/confluence/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'user@example.com',
      apiToken: 'test-token',
      siteUrl: 'https://example.com',
    }),
  }), env);

  assert.equal(response.status, 400);
  assert.equal(requestSent, false);
});

test('rejects non-standard ports on Atlassian URLs', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  let requestSent = false;
  globalThis.fetch = async () => {
    requestSent = true;
    throw new Error('Credentials must not be sent to a non-standard port');
  };

  const response = await confluence.handleVerify(new Request('https://app.test/api/confluence/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'user@example.com',
      apiToken: 'test-token',
      siteUrl: 'https://another-company.atlassian.net:8443',
    }),
  }), env);

  assert.equal(response.status, 400);
  assert.equal(requestSent, false);
});

test('sync searches accessible spaces and builds links from the selected site', async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const requests = [];
  globalThis.fetch = async (url) => {
    const parsedUrl = new URL(String(url));
    requests.push(parsedUrl);

    if (parsedUrl.pathname.endsWith('/user/current')) {
      return Response.json({ accountId: 'account-1', displayName: 'Test User' });
    }

    if (parsedUrl.pathname.endsWith('/content/search')) {
      assert.equal(parsedUrl.searchParams.get('cql'), 'type = page AND title ~ "Release"');
      return Response.json({
        results: [
          {
            id: 'release-finance',
            title: 'Release Notes Finance',
            space: { key: 'FIN' },
            _links: { webui: '/wiki/spaces/FIN/pages/release-finance' },
            body: { storage: { value: '<p>Finance update FIN-12</p>' } },
            version: { when: '2026-07-26T00:00:00.000Z' },
          },
          {
            id: 'release-operations',
            title: 'Release Notes Operations',
            space: { key: 'OPS' },
            _links: { webui: '/wiki/spaces/OPS/pages/release-operations' },
            body: { storage: { value: '<p>Operations update OPS-7</p>' } },
            version: { when: '2026-07-26T00:00:00.000Z' },
          },
        ],
      });
    }

    throw new Error(`Unexpected Atlassian request: ${parsedUrl}`);
  };

  const response = await confluence.handleSync(new Request('https://app.test/api/confluence/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'user@example.com',
      apiToken: 'test-token',
      siteUrl: 'https://another-company.atlassian.net',
    }),
  }), env);
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.releases.length, 2);
  assert.deepEqual(result.releases.map((release) => release.siteUrl), [
    'https://another-company.atlassian.net',
    'https://another-company.atlassian.net',
  ]);
  assert.deepEqual(result.releases.map((release) => release.url), [
    'https://another-company.atlassian.net/wiki/spaces/FIN/pages/release-finance',
    'https://another-company.atlassian.net/wiki/spaces/OPS/pages/release-operations',
  ]);
  assert.deepEqual(result.releases.map((release) => release.jiraIssues[0]), ['FIN-12', 'OPS-7']);
  assert.ok(requests.every((request) => request.hostname === 'another-company.atlassian.net'));
});
