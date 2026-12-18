import { jsonResponse, routeConfluenceApi } from '../functions/_shared/confluence.js';
import { handleBulkAi } from '../functions/_shared/bulk_ai.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith('/api/confluence/')) {
      try {
        const res = await routeConfluenceApi(request, env);
        if (res) return res;
        return jsonResponse({ success: false, message: 'Confluence endpoint not found' }, 404);
      } catch (err) {
        console.error(JSON.stringify({ event: 'confluence_api_error', path: url.pathname, error: err?.message || String(err) }));
        return jsonResponse({ success: false, message: 'Confluence integration request failed' }, 502);
      }
    }

    if (url.pathname === '/api/bulk-ai' && request.method === 'POST') {
      try {
        return await handleBulkAi(request, env);
      } catch (err) {
        console.error(JSON.stringify({ event: 'bulk_ai_error', error: err?.message || String(err) }));
        return jsonResponse({ success: false, message: err?.message || 'Bulk AI request failed' }, 502);
      }
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({
        status: 'OK',
        server: 'AM-UMS Cloudflare Worker',
        database: 'Browser LocalStorage',
        confluenceOAuthConfigured: Boolean(env?.ATLASSIAN_CLIENT_ID && env?.ATLASSIAN_CLIENT_SECRET),
        time: new Date().toISOString(),
      });
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ success: false, message: `Endpoint ${url.pathname} is not available in static edge mode` }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
