const SESSION = (() => {
  try { return crypto.randomUUID(); } catch { return String(Date.now()) + Math.random().toString(16).slice(2); }
})();

export function createQAAgent({ version = 'qa-agent-1', endpoint = '/api/qa-report' } = {}) {
  let lastFlush = 0;
  let lastFrameReport = 0;
  let offRoadSeconds = 0;
  let slowFrameSeconds = 0;
  let lowFpsSeconds = 0;
  const queue = [];
  const seen = new Map();

  function report(type, details = {}, severity = 'warning') {
    const now = Date.now();
    const key = type;
    const previous = seen.get(key) || 0;
    if (now - previous < 30000) return;
    seen.set(key, now);
    queue.push({
      type, severity, details: safeDetails(details),
      at: new Date(now).toISOString(),
      session: SESSION,
      version,
      runtime: {
        browser: navigator.userAgent.slice(0, 180),
        platform: navigator.platform || 'unknown',
        screen: Math.min(screen.width, 9999) + 'x' + Math.min(screen.height, 9999),
        online: navigator.onLine
      }
    });
    flush();
  }

  function safeDetails(value) {
    const out = {};
    for (const [key, val] of Object.entries(value || {})) {
      if (typeof val === 'number' && Number.isFinite(val)) out[key] = Math.round(val * 100) / 100;
      else if (typeof val === 'boolean' || (typeof val === 'string' && val.length < 180)) out[key] = val;
    }
    return out;
  }

  async function flush() {
    if (!queue.length || Date.now() - lastFlush < 1200) return;
    lastFlush = Date.now();
    const reports = queue.splice(0, 8);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ source: 'touge-night-run-qa', reports }),
        keepalive: true,
        credentials: 'same-origin'
      });
      if (!response.ok) throw new Error('QA endpoint HTTP ' + response.status);
    } catch (error) {
      // Keep only a small queue; monitoring must never affect the driving loop.
      queue.unshift(...reports);
      if (queue.length > 20) queue.length = 20;
    }
  }

  function event(type, details = {}) {
    report(type, details, 'info');
  }

  function error(type, errorLike) {
    report(type, {
      message: String(errorLike?.message || errorLike || 'Unknown error').slice(0, 170),
      name: String(errorLike?.name || 'Error').slice(0, 50)
    }, 'error');
  }

  function observeFrame(rawDt, state) {
    if (!state.started || state.paused || state.studio) return;
    if (rawDt > .18) slowFrameSeconds += rawDt;
    else slowFrameSeconds = Math.max(0, slowFrameSeconds - rawDt * 1.5);
    if (rawDt > .12) lowFpsSeconds += rawDt;
    else lowFpsSeconds = Math.max(0, lowFpsSeconds - rawDt * 2);
    if (slowFrameSeconds > 2.5 && Date.now() - lastFrameReport > 60000) {
      lastFrameReport = Date.now();
      report('severe_frame_stalls', { stallSeconds: slowFrameSeconds, speedKmh: Math.abs(state.speed || 0) * 3.6 });
      slowFrameSeconds = 0;
    }
    if (lowFpsSeconds > 10) {
      report('sustained_low_frame_rate', { estimatedFps: 8, durationSeconds: lowFpsSeconds });
      lowFpsSeconds = 0;
    }
  }

  function observeDrive(dt, state, nearestRoad) {
    if (!state.started || state.paused || state.studio || Math.abs(state.speed || 0) < 8) {
      offRoadSeconds = Math.max(0, offRoadSeconds - dt * 2);
      return;
    }
    const outside = !nearestRoad?.p || nearestRoad.d > (nearestRoad.halfWidth || 2.5) + 12;
    offRoadSeconds = outside ? offRoadSeconds + dt : Math.max(0, offRoadSeconds - dt * 2);
    if (offRoadSeconds > 3.5) {
      report('possible_road_gap_or_vehicle_leaving_road', {
        roadDistance: nearestRoad?.d ?? 999,
        speedKmh: Math.abs(state.speed || 0) * 3.6,
        durationSeconds: offRoadSeconds
      });
      offRoadSeconds = 0;
    }
  }

  addEventListener('error', event => {
    const target = event.target;
    if (target && target !== window) {
      report('asset_load_failed', { tag: target.tagName || 'resource', url: String(target.src || target.href || '').slice(0, 150) }, 'error');
      return;
    }
    error('javascript_runtime_error', event.error || event.message);
  }, true);

  addEventListener('unhandledrejection', event => error('unhandled_promise_rejection', event.reason));
  addEventListener('offline', () => report('connection_lost', {}, 'warning'));
  addEventListener('online', () => event('connection_restored'));
  addEventListener('pagehide', () => { if (queue.length) flush(); });

  return { event, error, observeFrame, observeDrive };
}
