import * as THREE from 'three';

/**
 * Generates high-detail seamless procedural textures + matching bump maps
 * inspired directly by Old Damascus basalt flagstones, weathered limestone,
 * ablaq masonry, carved portals, and souq displays.
 */
function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function seededNoise(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createDamascusTextures() {
  // 1. Ablaq Masonry (alternating warm limestone & dark basalt bands - Photo 1)
  const ablaq = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = seededNoise(101);
    const rows = 10;
    const rowH = h / rows;
    ctx.fillStyle = '#4e473d';
    ctx.fillRect(0, 0, w, h);

    for (let r = 0; r < rows; r++) {
      const isBasalt = r % 3 === 1;
      const cols = isBasalt ? 6 : 5;
      const colW = w / cols;
      const offset = (r % 2) * (colW * 0.5);

      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const shade = (rand() - 0.5) * 26;
        if (isBasalt) {
          const v = Math.round(54 + shade);
          ctx.fillStyle = `rgb(${v + 4}, ${v + 3}, ${v})`;
        } else {
          ctx.fillStyle = `rgb(${Math.round(208 + shade)}, ${Math.round(186 + shade)}, ${Math.round(148 + shade)})`;
        }
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        // Weathering pits & mortar edge darkening
        ctx.strokeStyle = 'rgba(30,24,18,0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, colW - 6, rowH - 6);

        for (let k = 0; k < 22; k++) {
          ctx.fillStyle = isBasalt ? 'rgba(255,255,255,0.05)' : 'rgba(80,62,40,0.08)';
          ctx.fillRect(
            x + 4 + rand() * (colW - 10),
            y + 4 + rand() * (rowH - 10),
            2 + rand() * 5,
            2 + rand() * 3
          );
        }
      }
    }
  }, 2, 2);

  const ablaqBump = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = seededNoise(102);
    ctx.fillStyle = '#202020';
    ctx.fillRect(0, 0, w, h);
    const rows = 10;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const cols = r % 3 === 1 ? 6 : 5;
      const colW = w / cols;
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const g = Math.round(170 + (rand() - 0.5) * 40);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);
      }
    }
  }, 2, 2, false);

  // 2. Weathered Ancient Limestone / Umayyad Ashlar Wall (Photo 1 & 3)
  const limestone = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = seededNoise(202);
    ctx.fillStyle = '#8b7e68';
    ctx.fillRect(0, 0, w, h);

    const rows = 11;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 5;
      const colW = w / cols;
      const offset = (r % 2) * (colW * 0.45);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const s = (rand() - 0.5) * 28;
        ctx.fillStyle = `rgb(${Math.round(212 + s)}, ${Math.round(196 + s)}, ${Math.round(166 + s)})`;
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

        // Ancient pitted stone holes & vertical rain streaks
        for (let k = 0; k < 18; k++) {
          ctx.fillStyle = rand() > 0.35 ? 'rgba(92,78,56,0.1)' : 'rgba(245,235,215,0.08)';
          ctx.fillRect(x + 4 + rand() * (colW - 10), y + 4 + rand() * (rowH - 10), 2 + rand() * 6, 2 + rand() * 4);
        }
      }
    }

    // Subtle ground-level grime / weathering gradient at bottom
    const grad = ctx.createLinearGradient(0, h * 0.72, 0, h);
    grad.addColorStop(0, 'rgba(40,32,24,0)');
    grad.addColorStop(1, 'rgba(40,32,24,0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }, 3, 2);

  const limestoneBump = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = seededNoise(203);
    ctx.fillStyle = '#303030';
    ctx.fillRect(0, 0, w, h);
    const rows = 11;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 5;
      const colW = w / cols;
      const offset = (r % 2) * (colW * 0.45);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const g = Math.round(165 + (rand() - 0.5) * 45);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);
        for (let k = 0; k < 10; k++) {
          ctx.fillStyle = 'rgba(40,40,40,0.35)';
          ctx.fillRect(x + 6 + rand() * (colW - 14), y + 6 + rand() * (rowH - 14), 3, 3);
        }
      }
    }
  }, 3, 2, false);

  // 3. Cool Grey Basalt Flagstone Alley Paving + Bump (Photo 2 & 3)
  const cobblestone = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = seededNoise(303);
    ctx.fillStyle = '#3b3c3d';
    ctx.fillRect(0, 0, w, h);

    const rows = 12;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -28;
      while (x < w) {
        const stoneW = 42 + rand() * 38;
        const isPalePatch = rand() > 0.88;
        const v = Math.round(92 + (rand() - 0.5) * 26);
        ctx.fillStyle = isPalePatch
          ? `rgb(${168 + Math.round(rand() * 22)}, ${158 + Math.round(rand() * 18)}, ${138 + Math.round(rand() * 15)})`
          : `rgb(${v}, ${v + 2}, ${v + 5})`;

        ctx.beginPath();
        ctx.roundRect(x + 2, r * rowH + 2, stoneW - 4, rowH - 4, 4);
        ctx.fill();

        // Worn sunlit top bevel
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + 4, r * rowH + 3, stoneW - 8, 4);
        // Dark underside joint
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(x + 4, (r + 1) * rowH - 5, stoneW - 8, 2);
        x += stoneW;
      }
    }
  }, 12, 12);

  const cobbleBump = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = seededNoise(304);
    ctx.fillStyle = '#252525';
    ctx.fillRect(0, 0, w, h);
    const rows = 12;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -28;
      while (x < w) {
        const stoneW = 42 + rand() * 38;
        const g = Math.round(165 + (rand() - 0.5) * 55);
        ctx.fillStyle = `rgb(${g},${g},${g})`;
        ctx.beginPath();
        ctx.roundRect(x + 3, r * rowH + 3, stoneW - 6, rowH - 6, 4);
        ctx.fill();
        x += stoneW;
      }
    }
  }, 12, 12, false);

  // 4. Geometric Courtyard Black & White Paving (Umayyad Plaza - Photo 3)
  const courtyardTile = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const rand = seededNoise(404);
    ctx.fillStyle = '#b9b4aa';
    ctx.fillRect(0, 0, w, h);

    // Subtle stone slabs background
    for (let y = 0; y < h; y += 64) {
      for (let x = 0; x < w; x += 64) {
        const s = (rand() - 0.5) * 18;
        ctx.fillStyle = `rgb(${182 + s}, ${176 + s}, ${166 + s})`;
        ctx.fillRect(x + 1, y + 1, 62, 62);
      }
    }

    // Outer dark basalt frame
    ctx.strokeStyle = '#48494b';
    ctx.lineWidth = 28;
    ctx.strokeRect(26, 26, w - 52, h - 52);

    // Inner pale limestone border
    ctx.strokeStyle = '#ded7c9';
    ctx.lineWidth = 10;
    ctx.strokeRect(52, 52, w - 104, h - 104);

    // Inner basalt rectangle + diamond
    ctx.strokeStyle = '#535456';
    ctx.lineWidth = 14;
    ctx.strokeRect(86, 86, w - 172, h - 172);

    ctx.fillStyle = '#505152';
    ctx.beginPath();
    ctx.moveTo(w / 2, 118);
    ctx.lineTo(w - 118, h / 2);
    ctx.lineTo(w / 2, h - 118);
    ctx.lineTo(118, h / 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#cbc3b4';
    ctx.beginPath();
    ctx.moveTo(w / 2, 168);
    ctx.lineTo(w - 168, h / 2);
    ctx.lineTo(w / 2, h - 168);
    ctx.lineTo(168, h / 2);
    ctx.closePath();
    ctx.fill();
  }, 5, 4);

  // 5. Monumental Carved Wooden Door (Photo 3)
  const carvedWood = makeCanvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#593a23';
    ctx.fillRect(0, 0, w, h);

    for (let x = 0; x < w; x += 16) {
      ctx.fillStyle = x % 32 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,215,170,0.06)';
      ctx.fillRect(x, 0, 14, h);
    }

    ctx.fillStyle = '#29170b';
    ctx.fillRect(w / 2 - 4, 0, 8, h);

    const panels = [30, 152, 274, 392];
    for (const py of panels) {
      ctx.strokeStyle = '#2d1a0d';
      ctx.lineWidth = 6;
      ctx.strokeRect(20, py, w / 2 - 34, 96);
      ctx.strokeRect(w / 2 + 14, py, w / 2 - 34, 96);
    }

    ctx.fillStyle = '#cfa34f';
    for (let y = 26; y < h; y += 44) {
      for (let x = 18; x < w; x += 36) {
        if (Math.abs(x - w / 2) < 10) continue;
        ctx.beginPath();
        ctx.arc(x, y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, 1, 1);

  // 6. Damascene Souq Hanging Scarves, Pashminas & Carpets (Photo 2 & 3)
  const textileBrocade = makeCanvasTexture(256, 256, (ctx, w, h) => {
    const scarves = ['#8e2430', '#e3c9a8', '#22594a', '#5b396b', '#d19843', '#2d4469', '#c85b2c', '#e6ded0'];
    const stripeW = w / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = scarves[i];
      ctx.fillRect(i * stripeW + 2, 16, stripeW - 4, h - 22);

      // Wooden hanger bar at top
      ctx.fillStyle = '#4e331c';
      ctx.fillRect(i * stripeW + 4, 8, stripeW - 8, 6);

      // Woven fabric folds & geometric brocade bands
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let y = 32; y < h - 24; y += 22) {
        ctx.fillRect(i * stripeW + 4, y, stripeW - 8, 4);
      }
      // Fringe at bottom
      ctx.fillStyle = '#f2e8d5';
      for (let fx = i * stripeW + 4; fx < (i + 1) * stripeW - 4; fx += 4) {
        ctx.fillRect(fx, h - 10, 2, 8);
      }
    }
  }, 1, 1);

  // 7. Rich Illuminated Glass Vitrine (Hammered Brass Plates, Silverware & Jewelry Busts - Photo 3!)
  const brassDisplay = makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2a2114';
    ctx.fillRect(0, 0, w, h);

    for (let row = 0; row < 4; row++) {
      const sy = 24 + row * 120;

      // Warm LED/halogen interior glow
      const glow = ctx.createLinearGradient(0, sy, 0, sy + 104);
      glow.addColorStop(0, '#fff2c2');
      glow.addColorStop(1, '#9c7838');
      ctx.fillStyle = glow;
      ctx.fillRect(20, sy, w - 40, 102);

      // Glass shelf edge
      ctx.fillStyle = '#d4b572';
      ctx.fillRect(16, sy + 102, w - 32, 8);

      if (row === 0 || row === 3) {
        // Large hammered brass & silver decorative plates
        for (let col = 0; col < 3; col++) {
          const cx = 96 + col * 160;
          const cy = sy + 52;
          ctx.fillStyle = row === 0 ? '#e5d478' : '#e6e8eb';
          ctx.beginPath();
          ctx.ellipse(cx, cy, 56, 42, -0.15, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#997a2e';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(cx, cy, 34, 24, -0.15, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        // White jewelry busts with dark beaded necklaces (exact Photo 3 foreground!)
        for (let col = 0; col < 4; col++) {
          const cx = 76 + col * 120;
          const cy = sy + 64;
          ctx.fillStyle = '#f2f0eb';
          ctx.beginPath();
          ctx.moveTo(cx - 26, sy + 98);
          ctx.lineTo(cx - 14, cy - 26);
          ctx.lineTo(cx + 14, cy - 26);
          ctx.lineTo(cx + 26, sy + 98);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#2d2822';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(cx, cy - 4, 18, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }
    }

    // Diagonal glass reflection highlight
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(40, 20);
    ctx.lineTo(140, 20);
    ctx.lineTo(360, h - 20);
    ctx.lineTo(260, h - 20);
    ctx.closePath();
    ctx.fill();

    // Brass-trimmed cabinet frame
    ctx.strokeStyle = '#9e7232';
    ctx.lineWidth = 18;
    ctx.strokeRect(9, 9, w - 18, h - 18);
  }, 1, 1);

  return {
    ablaq,
    ablaqBump,
    limestone,
    limestoneBump,
    cobblestone,
    cobbleBump,
    courtyardTile,
    carvedWood,
    textileBrocade,
    brassDisplay,
  };
}
