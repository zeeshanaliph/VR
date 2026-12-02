import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Kiosk } from './kiosk-model.js';
import { buildPlaceholderRestaurant, contactShadow, ROOM_BOUNDS } from './placeholder.js';

const params = new URLSearchParams(location.search);
const modelUrl = params.get('model') || CONFIG.modelUrl;

// ---------- renderer / scene / rig ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setFoveation(1);
renderer.localClippingEnabled = true;      // receipt slip is clipped at the printer slot
renderer.toneMapping = THREE.NeutralToneMapping;   // keeps brand reds true while taming highlights
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;     // shadows are baked once (static room) = free at runtime on Quest
let shadowFrames = 6;
document.body.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x20242a);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 100);
const rig = new THREE.Group();          // the "player": move/rotate this, not the camera
rig.add(camera);
scene.add(rig);
camera.position.y = 1.6;                // desktop eye height (VR uses real head height)
rig.position.set(CONFIG.spawn.x, 0, CONFIG.spawn.z);
rig.rotation.y = THREE.MathUtils.degToRad(CONFIG.spawn.yawDeg);

const pmrem = new THREE.PMREMGenerator(renderer);      // soft room reflections on metal, glass and floor
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
scene.add(new THREE.HemisphereLight(0xfff4e6, 0x6b5848, 0.55));
// daylight through the left-hand windows: the only shadow-casting light (baked once)
const sun = new THREE.DirectionalLight(0xfff0dc, 2.6);
sun.position.set(-11, 8, 2.5);
sun.target.position.set(0, 0.5, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.025; sun.shadow.radius = 4;
scene.add(sun, sun.target);
// warm interior spots (no shadows, cheap): counter, booths, seating
const spot = (x, z, intensity, angle = 0.9) => {
  const s = new THREE.SpotLight(0xffd9a8, intensity, 9, angle, 0.85, 2);
  s.position.set(x, 3.3, z); s.target.position.set(x, 0, z); scene.add(s, s.target);
};
spot(3.9, -3.6, 40); spot(5.75, 0.1, 55, 1.1); spot(-3.8, -0.4, 55, 1.1); spot(0, 3.0, 25, 1.0);

// ---------- world ----------
let bounds = ROOM_BOUNDS;               // keeps visitors inside the placeholder room
const kiosks = [];
function addKiosks() {
  for (const [x, z] of CONFIG.kioskPositions) {
    const k = new Kiosk({ mount: CONFIG.kioskMount, wallBottom: CONFIG.wallBottom, anisotropy: renderer.capabilities.getMaxAnisotropy() });
    k.group.position.set(x, 0, z);
    k.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(k.group);
    scene.add(contactShadow(x, z, 0.9, 0.9, 0.55));
    kiosks.push(k);
  }
}

if (modelUrl) {
  bounds = null;                        // real model: no invisible walls yet
  new GLTFLoader().load(modelUrl, (gltf) => {
    const m = gltf.scene;
    m.scale.setScalar(CONFIG.modelScale);
    m.position.set(...CONFIG.modelPosition);
    scene.add(m);
    if (CONFIG.keepKiosks) addKiosks();
  }, undefined, (e) => { console.error('Model failed to load', e); alert('Could not load model: ' + modelUrl); });
} else {
  window.__restaurant = buildPlaceholderRestaurant(); scene.add(window.__restaurant);
  addKiosks();
}

// ---------- controllers ----------
const raycaster = new THREE.Raycaster();
const tmpMat = new THREE.Matrix4();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const up = new THREE.Vector3(0, 1, 0);
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();

const marker = new THREE.Group();
marker.add(new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 32).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xee3124 })));
marker.add(new THREE.Mesh(new THREE.CircleGeometry(0.08, 24).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0xffffff })));
marker.position.y = 0.02;
marker.visible = false;
scene.add(marker);

const ctrl = [0, 1].map((i) => {
  const c = renderer.xr.getController(i);
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]),
    new THREE.LineBasicMaterial({ color: 0xffffff }));
  line.scale.z = 3;
  c.add(line, new THREE.Mesh(new THREE.SphereGeometry(0.02), new THREE.MeshBasicMaterial({ color: 0xee3124 })));
  rig.add(c);
  const st = { c, line, kioskHit: null, teleport: null };
  c.addEventListener('selectstart', () => {
    if (st.kioskHit) st.kioskHit.kiosk.press(st.kioskHit.px, st.kioskHit.py);
    else if (st.teleport) teleportTo(st.teleport);
  });
  return st;
});

function rayFrom(obj) {
  tmpMat.identity().extractRotation(obj.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(obj.matrixWorld);
  raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tmpMat);
}

function hitKiosk() {
  const hits = raycaster.intersectObjects(kiosks.map((k) => k.screen), false);
  if (!hits.length) return null;
  const h = hits[0];
  const kiosk = h.object.userData.kiosk;
  const [px, py] = kiosk.uvToPixel(h.uv);
  return { kiosk, px, py, distance: h.distance };
}

function inBounds(x, z) {
  return !bounds || (x > bounds.minX && x < bounds.maxX && z > bounds.minZ && z < bounds.maxZ);
}

function teleportTo(p) {
  camera.getWorldPosition(v1);
  rig.position.x += p.x - v1.x;
  rig.position.z += p.z - v1.z;
}

function clampToBounds() {
  if (!bounds) return;
  camera.getWorldPosition(v1);
  const cx = THREE.MathUtils.clamp(v1.x, bounds.minX, bounds.maxX);
  const cz = THREE.MathUtils.clamp(v1.z, bounds.minZ, bounds.maxZ);
  rig.position.x += cx - v1.x;
  rig.position.z += cz - v1.z;
}

function turnRig(angle) {              // rotate around the player's head, not the rig origin
  camera.getWorldPosition(v1);
  v2.copy(rig.position).sub(v1).applyAxisAngle(up, angle);
  rig.position.copy(v1).add(v2);
  rig.rotation.y += angle;
}

let snapReady = true;
function handleSticks(dt) {
  const session = renderer.xr.getSession();
  if (!session) return;
  for (const src of session.inputSources) {
    const gp = src.gamepad;
    if (!gp || gp.axes.length < 4) continue;
    const x = gp.axes[2], y = gp.axes[3];
    if (src.handedness === 'left' && (Math.abs(x) > 0.15 || Math.abs(y) > 0.15)) {
      camera.getWorldDirection(v1); v1.y = 0; v1.normalize();
      v2.crossVectors(v1, up);
      rig.position.addScaledVector(v1, -y * CONFIG.walkSpeed * dt);
      rig.position.addScaledVector(v2, x * CONFIG.walkSpeed * dt);
    } else if (src.handedness === 'right') {
      if (Math.abs(x) > 0.7 && snapReady) {
        turnRig(-Math.sign(x) * THREE.MathUtils.degToRad(CONFIG.snapTurnDeg));
        snapReady = false;
      } else if (Math.abs(x) < 0.3) snapReady = true;
    }
  }
}

function updateControllers() {
  const hovered = new Map();
  let markerSet = false;
  for (const st of ctrl) {
    st.kioskHit = null; st.teleport = null;
    if (!st.c.visible || !renderer.xr.isPresenting) { st.line.visible = false; continue; }
    st.line.visible = true;
    rayFrom(st.c);
    const kh = hitKiosk();
    if (kh) {
      st.kioskHit = kh;
      st.line.scale.z = kh.distance;
      hovered.set(kh.kiosk, kh.kiosk.buttonAt(kh.px, kh.py));
      continue;
    }
    st.line.scale.z = 3;
    if (raycaster.ray.direction.y < -0.05 && raycaster.ray.intersectPlane(floorPlane, v1)) {
      const d = v1.distanceTo(raycaster.ray.origin);
      if (d < 14 && inBounds(v1.x, v1.z)) {
        st.teleport = v1.clone();
        st.line.scale.z = d;
        if (!markerSet) { marker.position.set(v1.x, 0.02, v1.z); markerSet = true; }
      }
    }
  }
  marker.visible = markerSet;
  for (const k of kiosks) k.setHover(hovered.has(k) ? hovered.get(k) : null);
}

// ---------- desktop testing (mouse + keyboard) ----------
const keys = {};
addEventListener('keydown', (e) => (keys[e.code] = true));
addEventListener('keyup', (e) => (keys[e.code] = false));
let yaw = rig.rotation.y, pitch = 0, drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: e.clientY, moved: 0 }));
addEventListener('pointerup', (e) => {
  if (drag && drag.moved < 5) deskPress(e);
  drag = null;
});
addEventListener('pointermove', (e) => {
  if (renderer.xr.isPresenting) return;
  if (drag) {
    drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    yaw -= e.movementX * 0.003;
    pitch = THREE.MathUtils.clamp(pitch - e.movementY * 0.003, -1.4, 1.4);
    rig.rotation.y = yaw; camera.rotation.x = pitch;
  } else deskHover(e);
});
function deskRay(e) {
  const ndc = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  return hitKiosk();
}
function deskHover(e) {
  const kh = deskRay(e);
  for (const k of kiosks) k.setHover(kh && kh.kiosk === k ? k.buttonAt(kh.px, kh.py) : null);
}
function deskPress(e) {
  if (renderer.xr.isPresenting) return;
  const kh = deskRay(e);
  if (kh) kh.kiosk.press(kh.px, kh.py);
}
function handleKeys(dt) {
  if (renderer.xr.isPresenting) return;
  camera.getWorldDirection(v1); v1.y = 0; v1.normalize();
  v2.crossVectors(v1, up);
  const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  rig.position.addScaledVector(v1, f * CONFIG.walkSpeed * dt).addScaledVector(v2, s * CONFIG.walkSpeed * dt);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- loop ----------
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  handleSticks(dt);
  handleKeys(dt);
  clampToBounds();
  updateControllers();
  for (const k of kiosks) k.update(performance.now());
  window.__restaurant?.userData.update?.(performance.now());
  if (shadowFrames-- > 0) renderer.shadowMap.needsUpdate = true;   // bake the static shadows (a few frames so late-loaded stuff is included)
  renderer.render(scene, camera);
});

// handy for debugging from the browser console
window.__vr = { scene, rig, camera, kiosks, renderer };
