// Cloudflare Worker deployment baseline. All sensitive APIs fail closed.
const json = (body, status=200) => new Response(JSON.stringify(body), {
  status, headers: {'content-type':'application/json; charset=utf-8','cache-control':'no-store',
    'x-content-type-options':'nosniff'}
});
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') {
      let database = 'not bound';
      if (env.DB) {
        try { await env.DB.prepare('SELECT 1 AS ok').first(); database = 'connected'; }
        catch (_) { database = 'unavailable'; }
      }
      return json({status:'maintenance', service:'AlAhlyMomkn UMS', database});
    }
    if (url.pathname.startsWith('/api/'))
      return json({success:false, message:'API disabled until secure authentication and RBAC are implemented'},503);
    return env.ASSETS.fetch(request);
  }
};
