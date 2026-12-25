import * as THREE from 'three';
import { TilesRenderer } from '3d-tiles-renderer/three';

// Official Project PLATEAU 3D Tiles: Minato-ku (13103), building LOD2.
// PLATEAU distributes the city model as streamed 3D Tiles; the browser only
// requests tiles needed by the current camera instead of downloading a huge ZIP.
const MINATO_TILESET = 'https://api.plateauview.mlit.go.jp/datacatalog/3dtiles/13103-bldg-lod2-latest/tileset.json';
const ORIGIN = { lat: 35.6586, lon: 139.7454, height: 0 };

function geodeticToECEF(latDeg, lonDeg, height = 0) {
  const a = 6378137;
  const e2 = 6.69437999014e-3;
  const lat = THREE.MathUtils.degToRad(latDeg);
  const lon = THREE.MathUtils.degToRad(lonDeg);
  const sinLat = Math.sin(lat), cosLat = Math.cos(lat);
  const n = a / Math.sqrt(1 - e2 * sinLat * sinLat);
  return {
    x: (n + height) * cosLat * Math.cos(lon),
    y: (n + height) * cosLat * Math.sin(lon),
    z: (n * (1 - e2) + height) * sinLat,
    lat, lon
  };
}

export function addPlateauCity(THREE, camera, renderer, scene, onFirstTile = () => {}) {
    const tiles = new TilesRenderer(MINATO_TILESET);
    const origin = geodeticToECEF(ORIGIN.lat, ORIGIN.lon, ORIGIN.height);
    const { lat, lon } = origin;

    // Convert Earth-centred coordinates into the game's local east/up/south
    // frame, centred at Tokyo Tower. This keeps car physics in metre-scale
    // coordinates instead of floating-point ECEF coordinates.
    const east = [-Math.sin(lon), Math.cos(lon), 0];
    const up = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    const south = [Math.sin(lat) * Math.cos(lon), Math.sin(lat) * Math.sin(lon), -Math.cos(lat)];
    const dot = axis => -(axis[0] * origin.x + axis[1] * origin.y + axis[2] * origin.z);
    tiles.group.matrixAutoUpdate = false;
    tiles.group.matrix.set(
      east[0], east[1], east[2], dot(east),
      up[0], up[1], up[2], dot(up),
      south[0], south[1], south[2], dot(south),
      0, 0, 0, 1
    );
    tiles.group.matrixWorldNeedsUpdate = true;
    tiles.group.name = 'PROJECT_PLATEAU_MINATO_LOD2';
    scene.add(tiles.group);

    tiles.setCamera(camera);
    tiles.setResolutionFromRenderer(camera, renderer);
    tiles.errorTarget = 18;
    tiles.lruCache.maxSize = 64;
    tiles.lruCache.minSize = 24;
    tiles.fetchOptions = { mode: 'cors' };

    let firstTileLoaded = false;
    tiles.addEventListener('load-model', () => {
      if (!firstTileLoaded) {
        firstTileLoaded = true;
        onFirstTile();
      }
    });
    const credit = document.createElement('div');
    credit.textContent = '3D CITY DATA © PROJECT PLATEAU / MLIT JAPAN';
    credit.style.cssText = 'position:fixed;left:14px;bottom:34px;z-index:4;padding:5px 8px;background:#071019cc;color:#d4e1e8;border:1px solid #ffffff22;font:8px monospace;letter-spacing:.8px;pointer-events:none';
    document.body.appendChild(credit);
    tiles.addEventListener('load-error', event => {
      console.warn('PLATEAU tile load error', event);
    });

    // Begin the first request now; subsequent requests are driven per frame.
    camera.updateMatrixWorld();
    tiles.update();
  return tiles;
}

export function updatePlateauCity(tiles, camera, renderer) {
  if (!tiles) return;
  camera.updateMatrixWorld();
  tiles.setResolutionFromRenderer(camera, renderer);
  tiles.update();
}
