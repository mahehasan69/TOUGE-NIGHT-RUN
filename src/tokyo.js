import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CENTER = { lat: 35.6586, lon: 139.7454 };
const BBOX = '35.645,139.727,35.674,139.766';
const project = (lat, lon) => {
  const x = (lon - CENTER.lon) * 111320 * Math.cos(CENTER.lat * Math.PI / 180);
  const z = -(lat - CENTER.lat) * 111320;
  return new THREE.Vector3(x, 0, z);
};

async function fetchOSM() {
  // Split the Minato extract into small tiles. A single large Overpass query
  // often times out when it includes both roads, buildings and node recursion.
  const bounds = [
    [35.645, 139.727, 35.6595, 139.7465],
    [35.645, 139.7465, 35.6595, 139.766],
    [35.6595, 139.727, 35.674, 139.7465],
    [35.6595, 139.7465, 35.674, 139.766]
  ];
  const endpoints = [
    '/api/tokyo',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass-api.de/api/interpreter',
    'https://overpass.nchc.org.tw/api/interpreter'
  ];
  const collected = new Map();
  let lastError;
  for (let tileIndex = 0; tileIndex < bounds.length; tileIndex++) {
    const bbox = bounds[tileIndex].join(',');
    const query = `[out:json][timeout:20];(
      way["highway"~"motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street|motorway_link|trunk_link|primary_link"](${bbox});
      way["building"](${bbox});
    );out body;>;out skel qt;`;
    const body = 'data=' + encodeURIComponent(query);
    let tileLoaded = false;
    for (let attempt = 0; attempt < endpoints.length && !tileLoaded; attempt++) {
      const endpoint = endpoints[attempt];
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 28000);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body,
          signal: controller.signal
        });
        if (!response.ok) throw new Error('HTTP ' + response.status + ' from ' + (endpoint.startsWith('/') ? 'same-origin map proxy' : new URL(endpoint).hostname));
        const data = await response.json();
        if (!data.elements?.length) throw new Error('Empty map tile ' + (tileIndex + 1));
        for (const element of data.elements) collected.set(element.type + '/' + element.id, element);
        tileLoaded = true;
      } catch (error) {
        lastError = error?.name === 'AbortError'
          ? new Error('Map tile ' + (tileIndex + 1) + ' timed out')
          : error;
      } finally {
        clearTimeout(timeout);
      }
    }
    if (!tileLoaded) throw new Error('Tokyo map tile ' + (tileIndex + 1) + ' failed after trying backup servers: ' + (lastError?.message || 'network error'));
  }
  return { elements: [...collected.values()] };
}

function addRoad(THREE, group, coords, width, kind) {
  if (coords.length < 2) return;
  const vertices = [], indices = [];
  for (let i = 0; i < coords.length; i++) {
    const prev = coords[Math.max(0, i - 1)], next = coords[Math.min(coords.length - 1, i + 1)];
    const tangent = new THREE.Vector3(next.x - prev.x, 0, next.z - prev.z).normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).multiplyScalar(width / 2);
    vertices.push(coords[i].x - side.x, .045, coords[i].z - side.z, coords[i].x + side.x, .045, coords[i].z + side.z);
    if (i < coords.length - 1) { const k = i * 2; indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  const colors = { motorway: 0x343b44, trunk: 0x343b44, primary: 0x303841, secondary: 0x303740, tertiary: 0x2c333b, residential: 0x272e36, service: 0x252c33, unclassified: 0x282f37, living_street: 0x30363d, motorway_link: 0x343b44, trunk_link: 0x343b44, primary_link: 0x303841 };
  const mat = new THREE.MeshStandardMaterial({ color: colors[kind] || 0x2b323a, roughness: .82, metalness: .08, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geometry, mat); mesh.receiveShadow = true; group.add(mesh);
  // Dashed centre paint on larger roads, kept in one lightweight line object per way.
  if (['motorway','trunk','primary','secondary'].includes(kind)) {
    const linePoints = [];
    for (let i = 0; i < coords.length - 1; i += 2) linePoints.push(new THREE.Vector3(coords[i].x, .061, coords[i].z), new THREE.Vector3(coords[Math.min(i + 1, coords.length - 1)].x, .061, coords[Math.min(i + 1, coords.length - 1)].z));
    if (linePoints.length > 1) group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePoints), new THREE.LineBasicMaterial({ color: 0xc7c5b9, transparent: true, opacity: .55 })));
  }
}

function addBuilding(THREE, coords, tags, index) {
  if (coords.length < 4) return;
  const shape = new THREE.Shape();
  coords.forEach((p, i) => i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z));
  shape.closePath();
  const rawHeight = parseFloat(tags.height);
  const levels = parseFloat(tags['building:levels']);
  const height = Number.isFinite(rawHeight) ? THREE.MathUtils.clamp(rawHeight, 3, 95) : Number.isFinite(levels) ? THREE.MathUtils.clamp(levels * 3.1, 3, 95) : 7 + (index % 7) * 2.1;
  const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, .02, 0);
  return { geo, paletteIndex: index % 6 };
}

function addTokyoTower(THREE, group) {
  const p = project(35.6586, 139.7454);
  const tower = new THREE.Group(); tower.position.set(p.x, 0, p.z);
  const red = new THREE.MeshStandardMaterial({ color: 0xd84b32, roughness: .52, metalness: .38 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe6e3d9, roughness: .48, metalness: .32 });
  const glow = new THREE.MeshBasicMaterial({ color: 0xff5b35 });
  const height = 105;
  const tiers = 18;
  for (let i = 0; i < tiers; i++) {
    const y0 = i * height / tiers, y1 = (i + 1) * height / tiers;
    const half0 = 17 * (1 - y0 / 112) + .65, half1 = 17 * (1 - y1 / 112) + .65;
    const material = i % 2 ? white : red;
    for (const side of [-1, 1]) {
      const a = new THREE.Vector3(-half0, y0, side * half0), b = new THREE.Vector3(half0, y0, side * half0);
      const c = new THREE.Vector3(half1, y1, side * half1), d = new THREE.Vector3(-half1, y1, side * half1);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([...a.toArray(), ...b.toArray(), ...c.toArray(), ...d.toArray()], 3)); geo.setIndex([0,1,2,0,2,3]); geo.computeVertexNormals();
      tower.add(new THREE.Mesh(geo, material));
    }
    if (i % 2 === 0) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(half0 * 2, .32, .32), material); brace.position.set(0, y0 + .4, 0); tower.add(brace);
    }
  }
  for (const y of [34, 68, 91]) {
    const width = 17 * (1 - y / 112) + .65;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(width * 2.15, 2.1, width * 2.15), white); deck.position.y = y; tower.add(deck);
    const band = new THREE.Mesh(new THREE.BoxGeometry(width * 2.2, .35, width * 2.2), glow); band.position.y = y + 1.15; tower.add(band);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.18, .55, 24, 8), red); mast.position.y = 117; tower.add(mast);
  const beacon = new THREE.PointLight(0xff553b, 95, 100, 2); beacon.position.y = 113; tower.add(beacon);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(19, 21, 1.4, 12), new THREE.MeshStandardMaterial({ color: 0x77736c })); base.position.y = .2; tower.add(base);
  group.add(tower);
  const label = document.createElement('div'); label.textContent = 'TOKYO TOWER · MINATO'; label.style.cssText = 'position:fixed;left:14px;top:76px;z-index:4;padding:7px 10px;background:#08131dcc;border:1px solid #ff684b66;color:#ff9b79;font:10px monospace;letter-spacing:1.4px;pointer-events:none'; document.body.appendChild(label);
}

export async function loadTokyoMap(THREE, scene) {
  const data = await fetchOSM();
  const nodes = new Map();
  for (const el of data.elements) if (el.type === 'node') nodes.set(el.id, project(el.lat, el.lon));
  const roads = data.elements.filter(el => el.type === 'way' && el.tags?.highway && el.nodes?.length > 1);
  const buildings = data.elements.filter(el => el.type === 'way' && el.tags?.building && el.nodes?.length > 3);
  const group = new THREE.Group(); group.name = 'REAL_TOKYO_MINATO_OSM';
  const roadWays = [];
  const roadSegments = [];
  const buildingGeometries = Array.from({ length: 6 }, () => []);
  for (const way of roads) {
    const coords = way.nodes.map(id => nodes.get(id)).filter(Boolean);
    if (coords.length < 2) continue;
    const type = way.tags.highway;
    const widths = { motorway: 15, trunk: 13, primary: 11, secondary: 9, tertiary: 7, residential: 5.8, service: 4.2, unclassified: 5.2, living_street: 5.2, motorway_link: 7.5, trunk_link: 7.5, primary_link: 7 };
    const roadWidth = widths[type] || 5.5;
    addRoad(THREE, group, coords, roadWidth, type);
    for (let i = 0; i < coords.length - 1; i++) roadSegments.push({ a: coords[i], b: coords[i + 1], halfWidth: roadWidth / 2, kind: type });
    if (['motorway','trunk','primary','secondary','tertiary'].includes(type)) roadWays.push({ way, coords, score: coords.length + (type === 'trunk' ? 100 : type === 'primary' ? 50 : 0) });
  }
  let buildingIndex = 0;
  for (const way of buildings) {
    const coords = way.nodes.map(id => nodes.get(id)).filter(Boolean);
    if (coords.length >= 4) { const result = addBuilding(THREE, coords, way.tags || {}, buildingIndex++); if (result) buildingGeometries[result.paletteIndex].push(result.geo); }
  }
  const buildingPalette = [0x59616a,0x6b6b68,0x454f5b,0x77746e,0x525b62,0x8a8278];
  buildingGeometries.forEach((geometries, i) => { if (!geometries.length) return; const merged = mergeGeometries(geometries, false); if (!merged) return; const mesh = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: buildingPalette[i], roughness: .88, metalness: .12 })); mesh.receiveShadow = true; group.add(mesh); });
  // Start the guided driving route on the longest mapped arterial near Tokyo Tower.
  roadWays.sort((a,b) => b.score - a.score);
  const origin = project(CENTER.lat, CENTER.lon);
  let selected = roadWays.filter(x => x.coords.length >= 7).sort((a,b) => {
    const da = Math.min(...a.coords.map(p => p.distanceTo(origin)));
    const db = Math.min(...b.coords.map(p => p.distanceTo(origin)));
    return da - db || b.score - a.score;
  })[0] || roadWays[0];
  if (!selected) throw new Error('Tokyo road network was downloaded, but no drivable arterial was found');
  let routePoints = selected.coords;
  let nearest = 0, nearestDist = Infinity;
  routePoints.forEach((p,i) => { const d = p.distanceTo(origin); if (d < nearestDist) { nearestDist = d; nearest = i; } });
  routePoints = routePoints.slice(nearest);
  if (routePoints.length < 4) routePoints = selected.coords.slice().reverse();
  addTokyoTower(THREE, group);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4600, 4600), new THREE.MeshStandardMaterial({ color: 0x20272d, roughness: .95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.16, 0); ground.receiveShadow = true; group.add(ground);
  scene.add(group);
  const attribution = document.createElement('div'); attribution.textContent = 'MAP DATA © OPENSTREETMAP CONTRIBUTORS · MINATO, TOKYO'; attribution.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:4;padding:6px 9px;background:#071019cc;color:#c4d0d8;border:1px solid #ffffff22;font:8px monospace;letter-spacing:1px;pointer-events:none'; document.body.appendChild(attribution);
  return { routePoints, roadSegments, roadCount: roads.length, buildingCount: buildingIndex, group };
}
