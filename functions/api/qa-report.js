const ALLOWED = new Set([
  'tokyo_map_loaded','tokyo_map_load_failed','game_started','javascript_runtime_error',
  'unhandled_promise_rejection','asset_load_failed','connection_lost','connection_restored',
  'webgl_context_lost','severe_frame_stalls','sustained_low_frame_rate',
  'possible_road_gap_or_vehicle_leaving_road'
]);

export async function onRequestPost({ request }) {
  const origin = request.headers.get('Origin');
  const host = new URL(request.url).origin;
  if (origin && origin !== host) return new Response('Forbidden', { status: 403 });
  const length = Number(request.headers.get('Content-Length') || 0);
  if (length > 12000) return new Response('Payload too large', { status: 413 });
  let body;
  try { body = await request.json(); } catch { return new Response('Invalid JSON', { status: 400 }); }
  if (body?.source !== 'touge-night-run-qa' || !Array.isArray(body.reports) || body.reports.length > 8) {
    return new Response('Invalid report batch', { status: 400 });
  }
  const accepted = [];
  for (const item of body.reports) {
    if (!item || !ALLOWED.has(item.type)) continue;
    const report = {
      id: crypto.randomUUID(),
      type: item.type,
      severity: ['info','warning','error'].includes(item.severity) ? item.severity : 'warning',
      at: String(item.at || '').slice(0, 32),
      session: String(item.session || '').slice(0, 48),
      version: String(item.version || '').slice(0, 40),
      details: item.details && typeof item.details === 'object' ? item.details : {},
      runtime: item.runtime && typeof item.runtime === 'object' ? {
        browser: String(item.runtime.browser || '').slice(0, 180),
        platform: String(item.runtime.platform || '').slice(0, 60),
        screen: String(item.runtime.screen || '').slice(0, 24),
        online: Boolean(item.runtime.online)
      } : {}
    };
    accepted.push(report);
    console.log('[TOUGE_QA_REPORT]', JSON.stringify(report));
  }
  return Response.json({ ok: true, accepted: accepted.length }, {
    headers: { 'Cache-Control': 'no-store' }
  });
}

export async function onRequestGet() {
  return Response.json({ service: 'TOUGE NIGHT RUN QA', status: 'online' }, {
    headers: { 'Cache-Control': 'no-store' }
  });
}
