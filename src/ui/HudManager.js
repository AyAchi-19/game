import { LANDMARKS, PHOTO_SPOTS } from '../world/landmarks.js';

/**
 * Handles HUD updates: minimap radar, speedometer, landmark discovery cards,
 * photo spot prompts, and the Damascus Postcards gallery.
 */
export class HudManager {
  constructor() {
    this.speedEl = document.getElementById('speed-value');
    this.gearEl = document.getElementById('gear-indicator');
    this.landmarkProgressEl = document.getElementById('landmark-progress');
    this.zoneNameEl = document.getElementById('zone-name');

    this.popupEl = document.getElementById('landmark-popup');
    this.popupTagEl = document.getElementById('popup-tag');
    this.popupTitleEl = document.getElementById('popup-title');
    this.popupDescEl = document.getElementById('popup-desc');

    this.photoBannerEl = document.getElementById('photo-spot-banner');
    this.photoSpotTitleEl = document.getElementById('photo-spot-title');
    this.photoCountBadge = document.getElementById('photo-count-badge');

    this.galleryModal = document.getElementById('gallery-modal');
    this.galleryGrid = document.getElementById('gallery-grid');

    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');

    this.discoveredIds = new Set();
    this.postcards = [];
    this.popupTimer = null;

    document.getElementById('popup-close').addEventListener('click', () => {
      this.popupEl.classList.add('hidden');
    });

    document.getElementById('btn-gallery').addEventListener('click', () => {
      this.toggleGallery(true);
    });
    document.getElementById('gallery-close').addEventListener('click', () => {
      this.toggleGallery(false);
    });
  }

  toggleGallery(open) {
    this.galleryModal.classList.toggle('hidden', !open);
  }

  updateSpeed(speedMs) {
    const kmh = Math.round(Math.abs(speedMs) * 3.6);
    this.speedEl.textContent = String(kmh);
    if (speedMs > 0.15) this.gearEl.textContent = 'D';
    else if (speedMs < -0.15) this.gearEl.textContent = 'R';
    else this.gearEl.textContent = 'P';
  }

  checkLandmarksAndSpots(pos) {
    let nearestZone = 'Old Damascus Streets';
    let nearestDist = Infinity;

    for (const lm of LANDMARKS) {
      const dx = pos.x - lm.x;
      const dz = pos.z - lm.z;
      const d = Math.hypot(dx, dz);
      if (d < nearestDist) {
        nearestDist = d;
        if (d < lm.radius + 8) nearestZone = lm.zone;
      }

      if (d <= lm.radius && !this.discoveredIds.has(lm.id)) {
        this.discoveredIds.add(lm.id);
        this.landmarkProgressEl.textContent = `${this.discoveredIds.size} / ${LANDMARKS.length} Landmarks`;
        this.showLandmarkPopup(lm);
      }
    }

    this.zoneNameEl.textContent = nearestZone;

    // Check active scenic photo spot
    let activeSpot = null;
    for (const spot of PHOTO_SPOTS) {
      const d = Math.hypot(pos.x - spot.x, pos.z - spot.z);
      if (d <= spot.radius) {
        activeSpot = spot;
        break;
      }
    }

    if (activeSpot) {
      this.photoSpotTitleEl.textContent = activeSpot.title;
      this.photoBannerEl.classList.remove('hidden');
    } else {
      this.photoBannerEl.classList.add('hidden');
    }

    return activeSpot;
  }

  showLandmarkPopup(lm) {
    this.popupTagEl.textContent = `LANDMARK DISCOVERED (${this.discoveredIds.size}/${LANDMARKS.length})`;
    this.popupTitleEl.textContent = lm.name;
    this.popupDescEl.textContent = lm.description;
    this.popupEl.classList.remove('hidden');

    if (this.popupTimer) clearTimeout(this.popupTimer);
    this.popupTimer = setTimeout(() => {
      this.popupEl.classList.add('hidden');
    }, 9000);
  }

  addPostcard(title, dataUrl) {
    this.postcards.unshift({ title, dataUrl, time: new Date().toLocaleTimeString() });
    this.photoCountBadge.textContent = String(this.postcards.length);
    this._renderGallery();
  }

  _renderGallery() {
    if (this.postcards.length === 0) return;
    this.galleryGrid.innerHTML = '';
    for (const card of this.postcards) {
      const item = document.createElement('div');
      item.className = 'postcard-item';
      item.innerHTML = `
        <img src="${card.dataUrl}" alt="${card.title}" />
        <div class="postcard-meta">
          <span>${card.title}</span>
          <a href="${card.dataUrl}" download="damascus-${Date.now()}.png">Download</a>
        </div>
      `;
      this.galleryGrid.appendChild(item);
    }
  }

  drawMinimap(pos, heading) {
    const ctx = this.minimapCtx;
    const size = this.minimapCanvas.width;
    const mapRange = 60; // +/- 60m
    const toPx = (v) => ((v + mapRange) / (mapRange * 2)) * size;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#1b1712';
    ctx.fillRect(0, 0, size, size);

    // Draw main street network on minimap
    ctx.strokeStyle = '#474036';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';

    const drawRoad = (x1, z1, x2, z2) => {
      ctx.beginPath();
      ctx.moveTo(toPx(x1), toPx(z1));
      ctx.lineTo(toPx(x2), toPx(z2));
      ctx.stroke();
    };

    drawRoad(-48, 42, 46, 42); // South Ave
    drawRoad(-44, -42, 44, -42); // North / Umayyad
    drawRoad(-44, -44, -44, 44); // West St
    drawRoad(44, -44, 44, 44); // East Al-Nawfara Souq
    drawRoad(-44, 0, 44, 0); // Cross Alley E-W
    drawRoad(0, -42, 0, 42); // Cross Alley N-S

    // Umayyad Plaza & Central Bahra circles
    ctx.fillStyle = '#574e41';
    ctx.fillRect(toPx(-18), toPx(-52), toPx(18) - toPx(-18), toPx(-28) - toPx(-52));
    ctx.beginPath();
    ctx.arc(toPx(0), toPx(0), 14, 0, Math.PI * 2);
    ctx.fill();

    // Landmarks
    for (const lm of LANDMARKS) {
      const lx = toPx(lm.x);
      const lz = toPx(lm.z);
      ctx.fillStyle = this.discoveredIds.has(lm.id) ? '#4ce08a' : '#e6bd6b';
      ctx.beginPath();
      ctx.arc(lx, lz, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Photo spots
    for (const spot of PHOTO_SPOTS) {
      ctx.strokeStyle = '#ffe07d';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(toPx(spot.x) - 3, toPx(spot.z) - 3, 6, 6);
    }

    // Player golf cart arrow
    const px = toPx(pos.x);
    const pz = toPx(pos.z);
    ctx.save();
    ctx.translate(px, pz);
    // In Three.js: forward vector is (sin(heading), cos(heading)). Canvas +Y is +Z, +X is +X.
    ctx.rotate(-heading + Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
