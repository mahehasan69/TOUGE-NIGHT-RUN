const UPSTREAMS = [
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass-api.de/api/interpreter",
  "https://overpass.nchc.org.tw/api/interpreter"
];

export async function onRequestPost({ request }) {
  const body = await request.text();
  if (!body.startsWith("data=") || !body.includes("[out:json]") || !body.includes("way[")) {
    return new Response("Invalid Tokyo map query", { status: 400 });
  }

  let lastError = "No Overpass server responded";
  for (const url of UPSTREAMS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const upstream = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": "TougeNightRun/1.0 (Tokyo map loader)" },
        body,
        signal: controller.signal
      });
      if (!upstream.ok) {
        lastError = `Overpass returned HTTP ${upstream.status}`;
        continue;
      }
      const data = await upstream.json();
      if (!Array.isArray(data.elements) || !data.elements.length) {
        lastError = "Overpass returned an empty map tile";
        continue;
      }
      return new Response(JSON.stringify(data), {
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=1800", "Access-Control-Allow-Origin": "*" }
      });
    } catch (error) {
      lastError = error?.name === "AbortError" ? "Overpass request timed out" : (error?.message || "Upstream network error");
    } finally {
      clearTimeout(timeout);
    }
  }
  return Response.json({ error: lastError }, { status: 502 });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } });
}
