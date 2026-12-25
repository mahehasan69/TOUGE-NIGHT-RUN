import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// CC0 Japanese City Building by Mint. Textures are embedded in the GLB.
// Source: https://mint.gg/free-3d-models/japanese-city-building
// Asset delivery URL is the model's published public GLB, not a generated texture.
const CITY_BUILDING_GLB = 'https://cdn.mint.gg/owned-artifacts/d865e07f5e3ca4d0049e53082bbd862984a9072150fcb149b8962ce82f5d2265';

export async function addRealTokyoBuildings(THREE, map) {
  if (!map?.group || !Array.isArray(map.routePoints) || map.routePoints.length < 8) {
    throw new Error('Tokyo route geometry is not ready for real building placement');
  }

  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(CITY_BUILDING_GLB);
  const source = gltf.scene;
  const bounds = new THREE.Box3().setFromObject(source);
  const size = bounds.getSize(new THREE.Vector3());
  if (!size.y || !Number.isFinite(size.y)) throw new Error('Downloaded GLB has invalid dimensions');

  // The source file is a small display-scale model; scale uniformly to a
  // believable 17–25 m urban building while preserving its proportions.
  const baseHeight = 18.5;
  const baseScale = baseHeight / size.y;
  const step = Math.max(1, Math.floor((map.routePoints.length - 2) / 9));
  const placements = [];

  for (let i = step; i < map.routePoints.length - step; i += step) {
    const prev = map.routePoints[Math.max(0, i - 1)];
    const next = map.routePoints[Math.min(map.routePoints.length - 1, i + 1)];
    const tangent = next.clone().sub(prev).setY(0).normalize();
    if (tangent.lengthSq() < 0.001) continue;
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const p = map.routePoints[i];
    const sideSign = placements.length % 2 === 0 ? 1 : -1;
    const heightScale = baseScale * (0.88 + ((placements.length * 37) % 9) * 0.035);
    const model = source.clone(true);
    model.scale.setScalar(heightScale);

    const scaledBounds = new THREE.Box3().setFromObject(model);
    model.position.set(
      p.x + side.x * sideSign * (13.5 + (placements.length % 3) * 2.2),
      -scaledBounds.min.y,
      p.z + side.z * sideSign * (13.5 + (placements.length % 3) * 2.2)
    );
    // The facade faces the road instead of pointing randomly into the block.
    model.rotation.y = Math.atan2(-side.x * sideSign, -side.z * sideSign);
    model.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = false;
      object.receiveShadow = true;
      object.frustumCulled = true;
      if (Array.isArray(object.material)) object.material.forEach(m => { if (m) m.needsUpdate = true; });
      else if (object.material) object.material.needsUpdate = true;
    });
    model.userData.realAsset = 'Mint Japanese City Building / CC0 1.0';
    map.group.add(model);
    placements.push(model);
  }

  return placements.length;
}
