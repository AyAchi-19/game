import * as THREE from 'three';
import { createDamascusTextures } from './world/textures.js';
import { buildOldDamascusCity } from './world/cityBuilder.js';
import { GolfCart } from './vehicle/GolfCart.js';
import { HudManager } from './ui/HudManager.js';
import { SoundManager } from './audio/SoundManager.js';
import { ASSET_MANIFEST, tryLoadGLB } from './assets/assetLoader.js';

const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

// -----------------------------------------------------------------------------
// RENDERER, SCENE, CAMERA
// -----------------------------------------------------------------------------
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouchDevice, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouchDevice ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 260);

// Lighting
const hemiLight = new THREE.HemisphereLight(0xfff1db, 0x6b563c, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe7c2, 1.9);
sunLight.position.set(42, 64, 30);
sunLight.castShadow = true;
const shadowRes = isTouchDevice ? 1024 : 2048;
sunLight.shadow.mapSize.set(shadowRes, shadowRes);
sunLight.shadow.camera.near = 10;
sunLight.shadow.camera.far = 180;
const d = 68;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0006;
scene.add(sunLight);

// -----------------------------------------------------------------------------
// BUILD OLD DAMASCUS & GOLF CART
// -----------------------------------------------------------------------------
const textures = createDamascusTextures();
const city = buildOldDamascusCity(textures);
scene.add(city.worldGroup);

const cart = new GolfCart();
scene.add(cart.root);

// Optional drop-in custom GLB support (from `public/assets/golf_cart.glb`)
tryLoadGLB(ASSET_MANIFEST.golfCart, 1.9).then((glb) => {
  if (glb) {
    cart.attachCustomModel(glb);
    cart.setHeadlights(cart.headlightsOn, currentNightFactor);
  }
});

const hud = new HudManager();
const sound = new SoundManager();

// -----------------------------------------------------------------------------
// TIME OF DAY LIGHTING PRESETS
// -----------------------------------------------------------------------------
const TIME_PRESETS = {
  morning: {
    sky: 0xdbe9f4,
    fog: 0xdccbb8,
    sunColor: 0xfff0d6,
    sunIntensity: 1.95,
    sunPos: [42, 64, 30],
    hemiSky: 0xfff5e4,
    hemiGround: 0x7a654a,
    hemiIntensity: 0.95,
    lanternLight: 0,
    lanternEmissive: 0.3,
    nightFactor: 0,
  },
  golden: {
    sky: 0xe3a87b,
    fog: 0xc98a5f,
    sunColor: 0xff9d52,
    sunIntensity: 2.1,
    sunPos: [-58, 22, 34],
    hemiSky: 0xffc796,
    hemiGround: 0x4f3928,
    hemiIntensity: 0.72,
    lanternLight: 4.5,
    lanternEmissive: 1.2,
    nightFactor: 0.45,
  },
  night: {
    sky: 0x131926,
    fog: 0x151a24,
    sunColor: 0x7b96c4,
    sunIntensity: 0.42,
    sunPos: [-25, 55, -20],
    hemiSky: 0x3b4d70,
    hemiGround: 0x1d1610,
    hemiIntensity: 0.48,
    lanternLight: 14.0,
    lanternEmissive: 2.1,
    nightFactor: 1.0,
  },
};

let currentNightFactor = 0;
function applyTimePreset(key) {
  const p = TIME_PRESETS[key];
  if (!p) return;
  currentNightFactor = p.nightFactor;

  scene.background = new THREE.Color(p.sky);
  scene.fog = new THREE.FogExp2(p.fog, key === 'night' ? 0.011 : 0.0055);
  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  sunLight.position.set(...p.sunPos);
  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;

  for (const pl of city.lanternLights) pl.intensity = p.lanternLight;
  for (const mat of city.lanternEmissives) mat.emissiveIntensity = p.lanternEmissive;

  cart.setHeadlights(cart.headlightsOn, currentNightFactor);

  document.querySelectorAll('.time-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.time === key);
  });
}

applyTimePreset('morning');

// -----------------------------------------------------------------------------
// INPUT & CAMERA MODES
// -----------------------------------------------------------------------------
const input = {
  forward: false,
  reverse: false,
  left: false,
  right: false,
  brake: false,
};

const CAMERA_MODES = ['Chase', 'Driver', 'Orbit'];
let cameraModeIdx = 0;
let orbitYaw = 0.5;
let orbitPitch = 0.35;
let isDraggingOrbit = false;
let lastMouseX = 0;
let lastMouseY = 0;
let activePhotoSpot = null;

const camLookCurrent = new THREE.Vector3(cart.position.x, 1.4, cart.position.z);

function cycleCamera() {
  cameraModeIdx = (cameraModeIdx + 1) % CAMERA_MODES.length;
  document.getElementById('btn-camera').textContent = `📷 ${CAMERA_MODES[cameraModeIdx]}`;
}

function toggleLights() {
  cart.setHeadlights(!cart.headlightsOn, currentNightFactor);
  document.getElementById('btn-lights').classList.toggle('active', cart.headlightsOn);
}

function toggleAudio() {
  sound.init();
  sound.setMuted(!sound.muted);
  document.getElementById('btn-audio').textContent = sound.muted ? '🔇 Muted' : '🔊 Sound';
}

function capturePostcard() {
  sound.playShutter();
  const prevCamPos = camera.position.clone();
  const prevCamQuat = camera.quaternion.clone();

  if (activePhotoSpot) {
    camera.position.set(activePhotoSpot.x, 2.5, activePhotoSpot.z);
    camera.lookAt(activePhotoSpot.lookAt.x, activePhotoSpot.lookAt.y, activePhotoSpot.lookAt.z);
  }

  renderer.render(scene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');
  const title = activePhotoSpot ? activePhotoSpot.title : 'Old Damascus Snapshot';
  hud.addPostcard(title, dataUrl);

  camera.position.copy(prevCamPos);
  camera.quaternion.copy(prevCamQuat);

  // Brief flash feedback
  canvas.style.filter = 'brightness(1.8)';
  setTimeout(() => {
    canvas.style.filter = '';
  }, 110);
}

// Keyboard listeners
window.addEventListener('keydown', (e) => {
  sound.init();
  sound.resume();

  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = true;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.reverse = true;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = true;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = true;
      break;
    case 'Space':
      input.brake = true;
      break;
    case 'KeyC':
      cycleCamera();
      break;
    case 'KeyL':
      toggleLights();
      break;
    case 'KeyH':
      sound.playHorn();
      break;
    case 'KeyM':
      toggleAudio();
      break;
    case 'KeyP':
      capturePostcard();
      break;
    case 'KeyG':
      hud.toggleGallery(document.getElementById('gallery-modal').classList.contains('hidden'));
      break;
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = false;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.reverse = false;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = false;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = false;
      break;
    case 'Space':
      input.brake = false;
      break;
  }
});

// Mouse & single-finger touch drag for Orbit mode
canvas.addEventListener('mousedown', (e) => {
  isDraggingOrbit = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});
window.addEventListener('mouseup', () => {
  isDraggingOrbit = false;
});
window.addEventListener('mousemove', (e) => {
  if (!isDraggingOrbit || CAMERA_MODES[cameraModeIdx] !== 'Orbit') return;
  const dx = e.clientX - lastMouseX;
  const dy = e.clientY - lastMouseY;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
  orbitYaw -= dx * 0.006;
  orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.005, 0.12, 1.15);
});

let orbitTouchId = null;
canvas.addEventListener(
  'touchstart',
  (e) => {
    if (CAMERA_MODES[cameraModeIdx] !== 'Orbit' || orbitTouchId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    orbitTouchId = t.identifier;
    lastMouseX = t.clientX;
    lastMouseY = t.clientY;
  },
  { passive: true }
);
canvas.addEventListener(
  'touchmove',
  (e) => {
    if (orbitTouchId === null || CAMERA_MODES[cameraModeIdx] !== 'Orbit') return;
    for (const t of e.changedTouches) {
      if (t.identifier === orbitTouchId) {
        const dx = t.clientX - lastMouseX;
        const dy = t.clientY - lastMouseY;
        lastMouseX = t.clientX;
        lastMouseY = t.clientY;
        orbitYaw -= dx * 0.007;
        orbitPitch = THREE.MathUtils.clamp(orbitPitch + dy * 0.006, 0.12, 1.15);
        break;
      }
    }
  },
  { passive: true }
);
const endOrbitTouch = (e) => {
  if (orbitTouchId === null) return;
  for (const t of e.changedTouches) {
    if (t.identifier === orbitTouchId) {
      orbitTouchId = null;
      break;
    }
  }
};
canvas.addEventListener('touchend', endOrbitTouch, { passive: true });
canvas.addEventListener('touchcancel', endOrbitTouch, { passive: true });

// UI Button listeners
document.querySelectorAll('.time-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyTimePreset(btn.dataset.time));
});
document.getElementById('btn-camera').addEventListener('click', cycleCamera);
document.getElementById('btn-lights').addEventListener('click', toggleLights);
document.getElementById('btn-audio').addEventListener('click', toggleAudio);
document.getElementById('btn-snap-photo').addEventListener('click', capturePostcard);

document.getElementById('btn-start').addEventListener('click', () => {
  document.getElementById('welcome-overlay').classList.add('hidden');
  sound.init();
  sound.resume();
});

// Multi-touch pointer controls for mobile/tablet devices
if (isTouchDevice) {
  document.getElementById('touch-controls').classList.remove('hidden');

  document.querySelectorAll('.touch-btn[data-key]').forEach((btn) => {
    const k = btn.dataset.key;
    const activePointers = new Set();

    const release = (e) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        input[k] = false;
        btn.classList.remove('pressed');
      }
    };

    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sound.init();
      sound.resume();
      activePointers.add(e.pointerId);
      input[k] = true;
      btn.classList.add('pressed');
      btn.setPointerCapture?.(e.pointerId);
    });
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
    btn.addEventListener('lostpointercapture', release);
  });

  const touchHorn = document.getElementById('btn-touch-horn');
  if (touchHorn) {
    touchHorn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      touchHorn.classList.add('pressed');
      sound.playHorn();
    });
    const releaseHorn = () => touchHorn.classList.remove('pressed');
    touchHorn.addEventListener('pointerup', releaseHorn);
    touchHorn.addEventListener('pointercancel', releaseHorn);
  }
}

function handleResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

window.addEventListener('resize', handleResize);
window.addEventListener('orientationchange', () => setTimeout(handleResize, 120));

// -----------------------------------------------------------------------------
// ANIMATION LOOP
// -----------------------------------------------------------------------------
const clock = new THREE.Clock();

function updateCamera(dt) {
  const mode = CAMERA_MODES[cameraModeIdx];
  const sinH = Math.sin(cart.heading);
  const cosH = Math.cos(cart.heading);

  if (mode === 'Chase') {
    const dist = 6.2;
    const height = 2.9;
    const targetCamPos = new THREE.Vector3(
      cart.position.x - sinH * dist,
      height,
      cart.position.z - cosH * dist
    );
    camera.position.lerp(targetCamPos, Math.min(1, dt * 6.5));
    const lookTarget = new THREE.Vector3(
      cart.position.x + sinH * 4.5,
      1.35,
      cart.position.z + cosH * 4.5
    );
    camLookCurrent.lerp(lookTarget, Math.min(1, dt * 8));
    camera.lookAt(camLookCurrent);
  } else if (mode === 'Driver') {
    camera.position.set(
      cart.position.x + sinH * 0.12 + cosH * cart.driverSideX,
      1.48,
      cart.position.z + cosH * 0.12 - sinH * cart.driverSideX
    );
    camera.lookAt(
      cart.position.x + sinH * 14 + cosH * cart.driverSideX,
      1.28,
      cart.position.z + cosH * 14 - sinH * cart.driverSideX
    );
  } else {
    const radius = 8.8;
    const cx = cart.position.x + Math.sin(orbitYaw) * Math.cos(orbitPitch) * radius;
    const cy = 1.2 + Math.sin(orbitPitch) * radius;
    const cz = cart.position.z + Math.cos(orbitYaw) * Math.cos(orbitPitch) * radius;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 8));
    camera.lookAt(cart.position.x, 1.3, cart.position.z);
  }
}

function updateCityAnimations(dt, elapsed) {
  // Strolling pedestrians with natural arm/leg swing
  for (const ped of city.pedestrians) {
    const target = ped.waypoints[ped.idx];
    const dx = target.x - ped.mesh.position.x;
    const dz = target.z - ped.mesh.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {
      ped.idx = (ped.idx + 1) % ped.waypoints.length;
    } else {
      ped.mesh.position.x += (dx / dist) * ped.speed * dt;
      ped.mesh.position.z += (dz / dist) * ped.speed * dt;
      ped.mesh.rotation.y = Math.atan2(dx, dz);
      const stride = Math.sin(elapsed * 6.5 + ped.phase);
      ped.mesh.position.y = Math.abs(stride) * 0.035;
      if (ped.leftLeg && ped.rightLeg) {
        ped.leftLeg.rotation.x = stride * 0.45;
        ped.rightLeg.rotation.x = -stride * 0.45;
      }
      if (ped.leftArm && ped.rightArm) {
        ped.leftArm.rotation.x = -stride * 0.35;
        ped.rightArm.rotation.x = stride * 0.35;
      }
    }
  }

  // Pulse scenic photo markers
  for (const pm of city.photoMarkers) {
    const s = 1 + Math.sin(elapsed * 3) * 0.08;
    pm.ring.scale.set(s, s, 1);
  }

  // Subtle fountain water shimmer
  if (city.fountainWater) {
    city.fountainWater.position.y = 0.36 + Math.sin(elapsed * 2.5) * 0.015;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const elapsed = clock.elapsedTime;

  cart.update(dt, input, city.colliders);
  sound.updateMotor(Math.abs(cart.speed));
  updateCamera(dt);
  updateCityAnimations(dt, elapsed);

  hud.updateSpeed(cart.speed);
  activePhotoSpot = hud.checkLandmarksAndSpots(cart.position);
  hud.drawMinimap(cart.position, cart.heading);

  renderer.render(scene, camera);
}

animate();
