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


function buildBuiltInTokyoMap(THREE, scene, reason) {
  const group = new THREE.Group();
  group.name = 'BUILT_IN_TOKYO_MINATO';
  const roadSegments = [];
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x303943, roughness: .88, metalness: .04 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1900, 1900), new THREE.MeshStandardMaterial({ color: 0x202a2e, roughness: .96 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -.18;
  ground.receiveShadow = true;
  group.add(ground);

  const addStreet = (coords, width, kind = 'residential') => {
    addRoad(THREE, group, coords, width, kind);
    for (let i = 0; i < coords.length - 1; i++) {
      roadSegments.push({ a: coords[i], b: coords[i + 1], halfWidth: width / 2, kind });
    }
  };

  // A deterministic, always-available Minato-inspired street grid.
  // Main avenues are wider; local streets form connected city blocks.
  const avenueX = [-540, -360, -180, 0, 180, 360, 540];
  const avenueZ = [-540, -360, -180, 0, 180, 360, 540];
  for (let i = 0; i < avenueX.length; i++) {
    const x = avenueX[i] + (i % 2 ? 9 : -7);
    const coords = [];
    for (let z = -680; z <= 680; z += 34) coords.push(new THREE.Vector3(x + Math.sin(z / 145) * 5, 0, z));
    addStreet(coords, i === 3 ? 17 : (i % 3 === 0 ? 13 : 9), i === 3 ? 'primary' : 'secondary');
  }
  for (let i = 0; i < avenueZ.length; i++) {
    const z = avenueZ[i] + (i % 2 ? -8 : 6);
    const coords = [];
    for (let x = -680; x <= 680; x += 34) coords.push(new THREE.Vector3(x, 0, z + Math.sin(x / 170) * 4));
    addStreet(coords, i === 3 ? 16 : (i % 3 === 0 ? 12 : 8), i === 3 ? 'primary' : 'secondary');
  }

  // Small connected side streets make the blocks feel like a real district.
  for (let x = -450; x <= 450; x += 90) {
    for (let z = -450; z <= 450; z += 90) {
      if (Math.abs(x % 180) < 4 || Math.abs(z % 180) < 4) continue;
      const a = new THREE.Vector3(x, 0, z - 38);
      const b = new THREE.Vector3(x + 7, 0, z + 38);
      addStreet([a, b], 5.5, 'residential');
    }
  }

  const facade = [0x414b56,0x59616a,0x4b555e,0x66645f,0x343f4b,0x77736b,0x46515a];
  const windowMat = new THREE.MeshStandardMaterial({ color: 0x9eb7c7, emissive: 0x263f50, emissiveIntensity: .55, roughness: .32, metalness: .22 });
  const litWindow = new THREE.MeshBasicMaterial({ color: 0xffc879 });
  let buildingCount = 0;
  for (let bx = -450; bx <= 450; bx += 180) {
    for (let bz = -450; bz <= 450; bz += 180) {
      for (let n = 0; n < 4; n++) {
        const x = bx + (n % 2 ? 43 : -43) + (Math.random() - .5) * 24;
        const z = bz + (n < 2 ? -48 : 48) + (Math.random() - .5) * 24;
        if (Math.abs(z - 72) < 25 && Math.abs(x) < 560) continue;
        const w = 22 + Math.random() * 25;
        const d = 22 + Math.random() * 28;
        const h = 12 + Math.random() * 70;
        const building = new THREE.Group();
        building.position.set(x, 0, z);
        const shell = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: facade[buildingCount % facade.length], roughness: .78, metalness: .16 }));
        shell.position.y = h / 2;
        shell.castShadow = true; shell.receiveShadow = true; building.add(shell);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w * .72, 1.5, d * .72), roadMat);
        roof.position.set(w * .06, h + .75, 0); building.add(roof);
        const band = new THREE.Mesh(new THREE.BoxGeometry(w * .86, .45, .12), windowMat);
        band.position.set(0, Math.min(h - 2, 3.5), d / 2 + .07); building.add(band);
        if (h > 32) {
          const sign = new THREE.Mesh(new THREE.BoxGeometry(w * .58, 1.2, .18), litWindow);
          sign.position.set(0, 5.5, d / 2 + .12); building.add(sign);
        }
        group.add(building);
        buildingCount++;
      }
    }
  }

  // Landmark and a continuous avenue route that always has a valid spawn.
  addTokyoTower(THREE, group);
  const routePoints = [];
  for (let x = -610; x <= 610; x += 38) {
    routePoints.push(new THREE.Vector3(x, 0, 72 + Math.sin(x / 170) * 4));
  }
  const route = routePoints;
  const routeHalfWidth = 8.5;
  for (let i = 0; i < route.length - 1; i++) {
    roadSegments.push({ a: route[i], b: route[i + 1], halfWidth: routeHalfWidth, kind: 'primary' });
  }
  addStreet(route, 17, 'primary');

  scene.add(group);
  const attribution = document.createElement('div');
  attribution.textContent = 'BUILT-IN TOKYO DISTRICT · MINATO-INSPIRED MAP';
  attribution.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:4;padding:6px 9px;background:#071019cc;color:#c4d0d8;border:1px solid #ffffff22;font:8px monospace;letter-spacing:1px;pointer-events:none';
  document.body.appendChild(attribution);
  console.warn('Using built-in Tokyo map. Live OSM unavailable:', reason);
  return { routePoints, roadSegments, roadCount: roadSegments.length, buildingCount, group, fallback: true };
}

export async function loadTokyoMap(THREE, scene) {
  let data;
  try {
    data = await fetchOSM();
  } catch (error) {
    return buildBuiltInTokyoMap(THREE, scene, error?.message || String(error));
  }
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
