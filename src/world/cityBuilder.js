import * as THREE from 'three';
import { PHOTO_SPOTS } from './landmarks.js';

/**
 * Builds a realistic Old Damascus quarter with bump-mapped basalt & limestone,
 * true curved stone arches, Roman Corinthian columns, Al-Nawfara Souq clutter,
 * Mount Qasioun horizon hills, and smooth AABB/circle collision volumes.
 */
export function buildOldDamascusCity(textures) {
  const worldGroup = new THREE.Group();
  const colliders = [];
  const lanternLights = [];
  const lanternEmissives = [];
  const pedestrians = [];
  const photoMarkers = [];

  // Shared PBR Materials with bump maps
  const matLimestone = new THREE.MeshStandardMaterial({
    map: textures.limestone,
    bumpMap: textures.limestoneBump,
    bumpScale: 0.045,
    roughness: 0.88,
    metalness: 0.03,
  });
  const matAblaq = new THREE.MeshStandardMaterial({
    map: textures.ablaq,
    bumpMap: textures.ablaqBump,
    bumpScale: 0.055,
    roughness: 0.84,
    metalness: 0.04,
  });
  const matCobble = new THREE.MeshStandardMaterial({
    map: textures.cobblestone,
    bumpMap: textures.cobbleBump,
    bumpScale: 0.06,
    roughness: 0.74,
    metalness: 0.08,
  });
  const matCourtyard = new THREE.MeshStandardMaterial({
    map: textures.courtyardTile,
    bumpMap: textures.cobbleBump,
    bumpScale: 0.025,
    roughness: 0.68,
    metalness: 0.08,
  });
  const matWood = new THREE.MeshStandardMaterial({
    map: textures.carvedWood,
    roughness: 0.72,
    metalness: 0.05,
  });
  const matDarkWood = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.8 });
  const matGreenWood = new THREE.MeshStandardMaterial({ color: 0x1e4d38, roughness: 0.65 });
  const matTerracotta = new THREE.MeshStandardMaterial({ color: 0xa64930, roughness: 0.82 });
  const matBasalt = new THREE.MeshStandardMaterial({ color: 0x454648, roughness: 0.85 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.55, metalness: 0.5 });
  const matAcWhite = new THREE.MeshStandardMaterial({ color: 0xd9d6ce, roughness: 0.55, metalness: 0.1 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xd6ae54, roughness: 0.32, metalness: 0.74 });
  const matTextile = new THREE.MeshStandardMaterial({
    map: textures.textileBrocade,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const matVitrine = new THREE.MeshStandardMaterial({
    map: textures.brassDisplay,
    emissive: new THREE.Color(0x6e4f1e),
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.2,
  });

  function addBoxCollider(cx, cz, w, d) {
    colliders.push({
      type: 'aabb',
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  }

  function addCircleCollider(x, z, r) {
    colliders.push({ type: 'circle', x, z, r });
  }

  function makeBox(w, h, d, mat, castShadow = true, receiveShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    return mesh;
  }

  /**
   * Extrudes a true stone wall block with a semicircular arch opening.
   */
  function makeArchwayWall(totalW, totalH, depth, openW, springH, mat) {
    const r = openW / 2;
    const hw = totalW / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(-r, 0);
    shape.lineTo(-r, springH);
    shape.absarc(0, springH, r, Math.PI, 0, true);
    shape.lineTo(r, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, totalH);
    shape.lineTo(-hw, totalH);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 20,
    });
    geo.translate(0, 0, -depth / 2);

    // Fix UVs to world-scale tiling so masonry looks crisp on extruded stone
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + pos.getZ(i)) * 0.18, pos.getY(i) * 0.18);
    }

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  // ---------------------------------------------------------------------------
  // 1. GROUND, COURTYARDS & MOUNT QASIOUN DISTANT HILLS
  // ---------------------------------------------------------------------------
  const baseGround = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), matCobble);
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.receiveShadow = true;
  worldGroup.add(baseGround);

  // Geometric Umayyad Courtyard Plaza inlay (North) + stone curb border
  const umayyadFloor = new THREE.Mesh(new THREE.PlaneGeometry(42, 30), matCourtyard);
  umayyadFloor.rotation.x = -Math.PI / 2;
  umayyadFloor.position.set(1, 0.02, -41);
  umayyadFloor.receiveShadow = true;
  worldGroup.add(umayyadFloor);

  // Low stepped basalt border along South edge of Umayyad Courtyard (with wide open cart gaps!)
  for (const [cx, cw] of [
    [-13, 8],
    [13, 10],
  ]) {
    const curb = makeBox(cw, 0.14, 0.7, matBasalt, false, true);
    curb.position.set(cx, 0.07, -26.2);
    worldGroup.add(curb);
  }

  // Central Bahra Courtyard inlay
  const bahraFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), matCourtyard);
  bahraFloor.rotation.x = -Math.PI / 2;
  bahraFloor.position.set(0, 0.02, 0);
  bahraFloor.receiveShadow = true;
  worldGroup.add(bahraFloor);

  // Distant Mount Qasioun ridge behind the Old City (North-West horizon - Photo 1)
  const matHill = new THREE.MeshStandardMaterial({ color: 0x9b8d79, roughness: 0.98 });
  for (const [hx, hz, hr, hh] of [
    [-65, -108, 48, 28],
    [-10, -116, 56, 34],
    [55, -112, 44, 24],
    [-110, -55, 42, 22],
  ]) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(hr, hh, 7), matHill);
    hill.position.set(hx, hh * 0.42, hz);
    hill.scale.set(1.5, 1, 0.7);
    worldGroup.add(hill);
  }

  // ---------------------------------------------------------------------------
  // 2. REALISTIC DAMASCENE HOUSE BLOCKS (WITH AC UNITS, DISHES & RECESSED WINDOWS)
  // ---------------------------------------------------------------------------
  function addACUnit(parent, x, y, z, rotY = 0) {
    const ac = new THREE.Group();
    ac.position.set(x, y, z);
    ac.rotation.y = rotY;
    const box = makeBox(0.78, 0.52, 0.34, matAcWhite);
    ac.add(box);
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 12), matIron);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(-0.12, 0, 0.16);
    ac.add(fan);
    parent.add(ac);
  }

  function addSatelliteDish(parent, x, y, z, rotY = 0.6) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 6), matIron);
    mast.position.y = 0.35;
    g.add(mast);
    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
      new THREE.MeshStandardMaterial({ color: 0xe2dfd7, roughness: 0.45, side: THREE.DoubleSide })
    );
    dish.position.y = 0.68;
    dish.rotation.x = 0.95;
    g.add(dish);
    parent.add(g);
  }

  function buildHouseBlock(x, z, w, h, d, opts = {}) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const wallMat = opts.ablaq ? matAblaq : matLimestone;
    const body = makeBox(w, h, d, wallMat);
    body.position.y = h / 2;
    group.add(body);

    // Stone cornice & parapet wall
    const cornice = makeBox(w + 0.32, 0.32, d + 0.32, matLimestone);
    cornice.position.y = h + 0.14;
    group.add(cornice);

    // Upper rooftop setback room (adds authentic stepped skyline - Photo 2 center!)
    if (opts.setback && w >= 8 && d >= 6) {
      const topW = w * 0.52;
      const topD = d * 0.52;
      const topH = 2.6;
      const penthouse = makeBox(topW, topH, topD, matLimestone);
      penthouse.position.set(w * 0.1, h + topH / 2, -d * 0.1);
      group.add(penthouse);
      addSatelliteDish(group, -w * 0.22, h + 0.28, d * 0.18, 0.8);
      // Rooftop water tank
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 10), matIron);
      tank.position.set(w * 0.25, h + 0.8, d * 0.2);
      group.add(tank);
    }

    if (opts.tiledRoof) {
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.68, 2.5, 4), matTerracotta);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = h + 1.5;
      roof.castShadow = true;
      group.add(roof);
    }

    // Arched windows with stone lintel hood & recessed green shutter depth
    const floors = Math.max(1, Math.floor(h / 4.2));
    const darkGlass = new THREE.MeshStandardMaterial({ color: 0x161c1a, roughness: 0.2 });
    for (let f = 0; f < floors; f++) {
      const wy = 2.4 + f * 3.8;
      if (wy + 1.3 > h) break;
      const countZ = Math.max(1, Math.floor(w / 4.4));
      for (let i = 0; i < countZ; i++) {
        const wx = -w / 2 + ((i + 0.5) * w) / countZ;
        for (const side of [-1, 1]) {
          const zFace = side * (d / 2);
          const recess = makeBox(1.12, 1.85, 0.12, darkGlass, false, false);
          recess.position.set(wx, wy, zFace + side * 0.03);
          group.add(recess);

          const sill = makeBox(1.32, 0.14, 0.22, matLimestone, false, true);
          sill.position.set(wx, wy - 0.96, zFace + side * 0.08);
          group.add(sill);

          // Left & right green shutters
          for (const sh of [-0.46, 0.46]) {
            const shutter = makeBox(0.32, 1.72, 0.08, matGreenWood, false, false);
            shutter.position.set(wx + sh, wy, zFace + side * 0.09);
            group.add(shutter);
          }

          const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 12), matGreenWood);
          arch.rotation.x = Math.PI / 2;
          arch.position.set(wx, wy + 0.92, zFace + side * 0.06);
          group.add(arch);
        }
      }
      if (f === 0 && opts.ac) {
        addACUnit(group, w * 0.22, wy - 0.85, d / 2 + 0.2, 0);
      }
    }

    // Overhanging wooden mashrabiya bay with corbel brackets
    if (opts.mashrabiya) {
      const bayW = Math.min(4.2, w * 0.52);
      const bay = makeBox(bayW, 2.4, 1.05, matDarkWood);
      bay.position.set(0, 4.9, d / 2 + 0.52);
      group.add(bay);
      for (const cx of [-bayW * 0.36, 0, bayW * 0.36]) {
        const corbel = makeBox(0.18, 0.45, 0.85, matDarkWood);
        corbel.position.set(cx, 3.55, d / 2 + 0.35);
        group.add(corbel);
      }
    }

    worldGroup.add(group);
    if (!opts.noCollider) {
      addBoxCollider(x, z, w, d);
    }
    return group;
  }

  // ---------------------------------------------------------------------------
  // 3. LANDMARK 1: ABLAQ MINARET & TRUE ARCHED GATE (Photo 1)
  // ---------------------------------------------------------------------------
  function buildAblaqMinaret(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const totalW = 6.6;
    const openW = 3.8;
    const depth = 5.4;
    const baseH = 5.8;

    // True curved stone archway base!
    const archWall = makeArchwayWall(totalW, baseH, depth, openW, 2.8, matLimestone);
    g.add(archWall);

    // Stepped exterior stone staircase climbing the left pier (Photo 1 signature!)
    for (let s = 0; s < 6; s++) {
      const step = makeBox(0.68, 0.45, 0.78, matLimestone);
      step.position.set(-(totalW / 2 + 0.25), 0.22 + s * 0.45, 1.85 - s * 0.58);
      g.add(step);
    }

    // Green arched door above the stairs
    const greenDoor = makeBox(0.95, 1.55, 0.16, matGreenWood);
    greenDoor.position.set(0, baseH - 0.9, depth / 2 + 0.04);
    g.add(greenDoor);

    // Transition ablaq square tier
    const transTier = makeBox(4.9, 2.6, 4.9, matAblaq);
    transTier.position.y = baseH + 1.3;
    g.add(transTier);

    // Cylindrical ablaq minaret shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.22, 8.4, 24), matAblaq);
    shaft.position.y = baseH + 2.6 + 4.2;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    // Octagonal green-wood balcony + overhanging canopy eaves
    const galleryY = baseH + 11.0;
    const balconyFloor = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 2.35, 0.7, 8), matGreenWood);
    balconyFloor.position.y = galleryY;
    balconyFloor.castShadow = true;
    g.add(balconyFloor);

    const rail = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 2.95, 0.92, 8, 1, true), matGreenWood);
    rail.position.y = galleryY + 0.78;
    g.add(rail);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6), matDarkWood);
      post.position.set(Math.cos(a) * 2.65, galleryY + 1.35, Math.sin(a) * 2.65);
      g.add(post);
    }

    const eaves = new THREE.Mesh(new THREE.ConeGeometry(3.55, 1.05, 8), matDarkWood);
    eaves.position.y = galleryY + 2.75;
    eaves.castShadow = true;
    g.add(eaves);

    // Upper tiered lantern & bronze finial spire
    const upper1 = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 2.4, 8), matAblaq);
    upper1.position.y = galleryY + 4.05;
    upper1.castShadow = true;
    g.add(upper1);

    const upper2 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 1.9, 8), matLimestone);
    upper2.position.y = galleryY + 6.15;
    upper2.castShadow = true;
    g.add(upper2);

    const domeCap = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.85, 12), matLimestone);
    domeCap.position.y = galleryY + 7.95;
    domeCap.castShadow = true;
    g.add(domeCap);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 2.2, 8), matBrass);
    spire.position.y = galleryY + 9.65;
    g.add(spire);

    worldGroup.add(g);

    const pierW = (totalW - openW) / 2;
    addBoxCollider(x - (openW / 2 + pierW / 2), z, pierW, depth);
    addBoxCollider(x + (openW / 2 + pierW / 2), z, pierW, depth);
  }

  buildAblaqMinaret(-16, 34);

  // Neighboring Cream Limestone Building & Church Bell Tower (Photo 1)
  buildHouseBlock(-24, 24, 14, 9.2, 10, { tiledRoof: true, ac: true });
  {
    const bx = -28;
    const bz = 14;
    buildHouseBlock(bx, bz, 8, 11.5, 8, { ac: false });
    const belfry = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.1, 3.8, 8), matLimestone);
    belfry.position.set(bx, 13.4, bz);
    belfry.castShadow = true;
    worldGroup.add(belfry);
    const belfryDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.85, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      matTerracotta
    );
    belfryDome.position.set(bx, 15.2, bz);
    worldGroup.add(belfryDome);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 6), matBrass);
    finial.position.set(bx, 17.4, bz);
    worldGroup.add(finial);
  }

  // Parked cars along Bab Al-Salam street edge (Photo 1)
  function addParkedCar(x, z, rotY, colorHex) {
    const car = new THREE.Group();
    car.position.set(x, 0, z);
    car.rotation.y = rotY;
    const body = makeBox(1.85, 0.72, 4.1, new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.35 }));
    body.position.y = 0.56;
    car.add(body);
    const cabin = makeBox(1.6, 0.62, 2.1, new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.3 }));
    cabin.position.set(0, 1.18, -0.15);
    car.add(cabin);
    const glass = makeBox(1.63, 0.42, 1.9, new THREE.MeshStandardMaterial({ color: 0x1d2630, roughness: 0.12, metalness: 0.6 }));
    glass.position.set(0, 1.18, -0.15);
    car.add(glass);
    worldGroup.add(car);
    addBoxCollider(x, z, 2.2, 4.3);
  }
  addParkedCar(-42, 34.5, Math.PI / 2, 0x21314a);
  addParkedCar(-36, 34.5, Math.PI / 2, 0xd9d7d0);
  addParkedCar(-29, 34.5, Math.PI / 2, 0x5c2323);

  // ---------------------------------------------------------------------------
  // 4. LANTERN & OVERHEAD CABLE HELPERS
  // ---------------------------------------------------------------------------
  function addLantern(x, y, z, includePointLight = false) {
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.13, 0.44, 6),
      new THREE.MeshStandardMaterial({
        color: 0xffd782,
        emissive: 0xffa638,
        emissiveIntensity: 1.3,
        roughness: 0.25,
      })
    );
    housing.position.set(x, y, z);
    worldGroup.add(housing);
    lanternEmissives.push(housing.material);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 6), matIron);
    cap.position.set(x, y + 0.28, z);
    worldGroup.add(cap);

    if (includePointLight) {
      const pl = new THREE.PointLight(0xffb454, 0, 18, 1.6);
      pl.position.set(x, y - 0.2, z);
      worldGroup.add(pl);
      lanternLights.push(pl);
    }
  }

  function addOverheadWire(x1, y1, z1, x2, y2, z2) {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x1, y1, z1),
      new THREE.Vector3((x1 + x2) / 2, Math.min(y1, y2) - 0.45, (z1 + z2) / 2),
      new THREE.Vector3(x2, y2, z2)
    );
    const geo = new THREE.TubeGeometry(curve, 12, 0.02, 5, false);
    const wire = new THREE.Mesh(geo, matIron);
    worldGroup.add(wire);
  }

  function addPottedPlant(x, z, scale = 1) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.22 * scale, 0.45 * scale, 8), matTerracotta);
    pot.position.set(x, 0.22 * scale, z);
    pot.castShadow = true;
    worldGroup.add(pot);

    const bush = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.42 * scale, 1),
      new THREE.MeshStandardMaterial({ color: 0x2f6331, roughness: 0.85 })
    );
    bush.position.set(x, 0.65 * scale, z);
    bush.castShadow = true;
    worldGroup.add(bush);
  }

  function addBrassTrayStack(x, z, rotY = 0) {
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18), matIron);
    tray.position.set(x, 0.55, z);
    tray.rotation.z = Math.PI / 2 - 0.16;
    tray.rotation.y = rotY;
    tray.castShadow = true;
    worldGroup.add(tray);
  }

  // ---------------------------------------------------------------------------
  // 5. LANDMARK 2: AL-NAWFARA SOUQ ALLEY & CAFÉ (Photo 2)
  // ---------------------------------------------------------------------------
  // Raised basalt stone sidewalk curbs along Al-Nawfara Alley (clear road X: 39.8..48.2)
  for (const curbX of [39.1, 48.9]) {
    const curb = makeBox(1.1, 0.16, 60, matBasalt, false, true);
    curb.position.set(curbX, 0.08, 3);
    worldGroup.add(curb);
  }

  for (let z = -22; z <= 28; z += 7.5) {
    const isCrossAlleyGap = Math.abs(z) < 5.5;

    // West shopfront block (skip at Z = 0 so Central Cross-Alley connects seamlessly!)
    if (!isCrossAlleyGap) {
      buildHouseBlock(34.5, z, 8.2, 8.0 + (Math.abs(z) % 2) * 1.6, 7.2, {
        ablaq: z % 15 === 0,
        mashrabiya: z % 15 === 0,
        setback: z === -14.5 || z === 13,
        ac: true,
      });

      const awningW = makeBox(2.3, 0.12, 7.1, matDarkWood);
      awningW.position.set(39.4, 3.65, z);
      awningW.rotation.z = -0.24;
      worldGroup.add(awningW);

      const vitrineW = makeBox(0.82, 2.25, 3.4, matVitrine);
      vitrineW.position.set(39.02, 1.2, z);
      worldGroup.add(vitrineW);

      for (let s = -1; s <= 1; s += 2) {
        const scarf = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.05), matTextile);
        scarf.position.set(39.75, 2.65, z + s * 1.5);
        scarf.rotation.y = Math.PI / 2;
        worldGroup.add(scarf);
      }

      if (z % 15 === 0) addPottedPlant(39.5, z - 2.3, 0.95);
    }

    // East outer souq wall & shops
    buildHouseBlock(53.5, z, 8.5, 8.6 + (Math.abs(z) % 3) * 0.8, 7.2, {
      ablaq: z % 15 !== 0,
      setback: z === -7 || z === 15.5,
      ac: true,
    });

    const awningE = makeBox(2.3, 0.12, 7.1, matDarkWood);
    awningE.position.set(48.6, 3.65, z);
    awningE.rotation.z = 0.24;
    worldGroup.add(awningE);

    const vitrineE = makeBox(0.82, 2.25, 3.4, matVitrine);
    vitrineE.position.set(48.98, 1.2, z);
    worldGroup.add(vitrineE);

    for (let s = -1; s <= 1; s += 2) {
      const scarf2 = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.05), matTextile);
      scarf2.position.set(48.25, 2.65, z + s * 1.5);
      scarf2.rotation.y = -Math.PI / 2;
      worldGroup.add(scarf2);
    }

    addBrassTrayStack(48.45, z + 2.4, 0.12);
    if (z % 15 !== 0) addPottedPlant(48.45, z - 2.4, 1.0);

    // Overhead catenary utility wires & glowing warm street lanterns
    addOverheadWire(39.0, 5.2, z, 49.0, 5.2, z);
    addLantern(44, 4.6, z, z % 15 === 0 || Math.abs(z - 10) < 4);
  }

  // Al-Nawfara Coffee Shop Sign, Fairy Lights & Café Terrace (X = 39.2, Z = 10)
  {
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 160;
    const ctx = signCanvas.getContext('2d');
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#d9ae5a';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#f5e2ba';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('مقهى النوفرة', 256, 66);
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillStyle = '#e5bd68';
    ctx.fillText('AL NAWFARA COFFEE SHOP', 256, 122);

    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signMesh = makeBox(0.25, 1.4, 4.2, new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
    signMesh.position.set(39.4, 4.15, 10);
    worldGroup.add(signMesh);

    // Warm string of café fairy lights across Al-Nawfara
    for (let lx = 39.5; lx <= 48.5; lx += 0.9) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffd782 })
      );
      const sag = Math.sin(((lx - 39.5) / 9) * Math.PI) * 0.45;
      bulb.position.set(lx, 4.35 - sag, 10);
      worldGroup.add(bulb);
    }

    // Café stools & seated guests along sidewalk curb
    for (const sz of [7.8, 9.4, 11.0, 12.6]) {
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.48, 8), matDarkWood);
      stool.position.set(39.65, 0.34, sz);
      stool.castShadow = true;
      worldGroup.add(stool);
    }
    addPottedPlant(39.75, 6.8, 1.15);
    addPottedPlant(39.75, 13.5, 1.15);
  }

  // ---------------------------------------------------------------------------
  // 6. LANDMARK 3: UMAYYAD EAST PORTAL, CORINTHIAN ARCH & VITRINES (Photo 3)
  // ---------------------------------------------------------------------------
  // Monumental North Umayyad Weathered Limestone Wall (Z = -58, X: -19..23)
  {
    const wall = makeBox(42, 14.5, 4.0, matLimestone);
    wall.position.set(2, 7.25, -58);
    worldGroup.add(wall);
    addBoxCollider(2, -58, 42, 4.5);

    // Stone benches built along the wall base (Photo 3 shows visitors sitting here)
    for (const bx of [-10, 11]) {
      const bench = makeBox(5.5, 0.52, 0.75, matLimestone);
      bench.position.set(bx, 0.26, -55.6);
      worldGroup.add(bench);
    }

    // Rainwater drainpipe running down the ancient stone facade (Photo 3)
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 14, 8), matIron);
    pipe.position.set(14.5, 7, -55.9);
    worldGroup.add(pipe);

    // Monumental Carved Wooden Double Portal with stone lintel & semicircular fanlight
    const portalFrame = makeBox(6.8, 8.4, 0.85, matLimestone);
    portalFrame.position.set(1, 4.2, -55.9);
    worldGroup.add(portalFrame);

    const woodenDoors = makeBox(5.2, 6.8, 0.45, matWood);
    woodenDoors.position.set(1, 3.4, -55.5);
    worldGroup.add(woodenDoors);

    const fanlight = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.35, 18, 1, false, 0, Math.PI), matBrass);
    fanlight.rotation.z = Math.PI / 2;
    fanlight.rotation.y = Math.PI / 2;
    fanlight.position.set(1, 6.8, -55.45);
    worldGroup.add(fanlight);

    // Smaller dark side doorway to the right (Photo 3 right of main door)
    const sideDoor = makeBox(2.6, 3.6, 0.3, matDarkWood);
    sideDoor.position.set(18, 1.8, -55.9);
    worldGroup.add(sideDoor);

    // Tall Mosque Minaret rising directly behind the Roman Arch & Umayyad wall
    const uBase = makeBox(4.8, 18, 4.8, matLimestone);
    uBase.position.set(-15, 9, -62);
    worldGroup.add(uBase);
    const uGallery = makeBox(5.4, 0.8, 5.4, matLimestone);
    uGallery.position.set(-15, 18.2, -62);
    worldGroup.add(uGallery);
    const uShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.85, 9.5, 12), matAblaq);
    uShaft.position.set(-15, 23, -62);
    uShaft.castShadow = true;
    worldGroup.add(uShaft);
    const uDome = new THREE.Mesh(new THREE.ConeGeometry(1.65, 3.4, 12), matBrass);
    uDome.position.set(-15, 29.4, -62);
    worldGroup.add(uDome);
  }

  // Roman Corinthian Archway (True semicircular arch + fluted columns - Photo 3 left!)
  {
    const ax = -22;
    const az = -40;
    const totalW = 11.4;
    const openW = 6.2;
    const wallH = 9.4;
    const depth = 2.6;

    const romanArch = makeArchwayWall(totalW, wallH, depth, openW, 4.6, matLimestone);
    romanArch.rotation.y = Math.PI / 2;
    romanArch.position.set(ax, 0, az);
    worldGroup.add(romanArch);

    // Decorative broken entablature & projecting Corinthian columns facing Umayyad Plaza
    const cornice = makeBox(3.4, 1.25, totalW + 0.8, matLimestone);
    cornice.position.set(ax, wallH + 0.62, az);
    worldGroup.add(cornice);

    for (const side of [-1, 1]) {
      const colZ = az + side * (openW / 2 + 1.15);
      const plinth = makeBox(1.9, 1.1, 1.9, matLimestone);
      plinth.position.set(ax + 1.4, 0.55, colZ);
      worldGroup.add(plinth);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 7.6, 16), matLimestone);
      shaft.position.set(ax + 1.4, 4.9, colZ);
      shaft.castShadow = true;
      worldGroup.add(shaft);

      const cap1 = makeBox(1.65, 0.55, 1.65, matLimestone);
      cap1.position.set(ax + 1.4, 8.95, colZ);
      worldGroup.add(cap1);
      const cap2 = makeBox(1.95, 0.35, 1.95, matLimestone);
      cap2.position.set(ax + 1.4, 9.4, colZ);
      worldGroup.add(cap2);
    }

    const pierW = (totalW - openW) / 2;
    addBoxCollider(ax, az - (openW / 2 + pierW / 2), depth + 0.8, pierW);
    addBoxCollider(ax, az + (openW / 2 + pierW / 2), depth + 0.8, pierW);

    // Overhead power cables crossing the plaza entrance (Photo 3)
    addOverheadWire(ax + 1, 9.0, -34, 24, 7.5, -28);
    addOverheadWire(ax + 1, 8.8, -46, 22, 8.0, -54);

    // Photo 3 foreground right: Glowing Brass & Jewelry Display Vitrine + Awning Corner
    const plazaVitrine = makeBox(1.3, 2.7, 3.8, matVitrine);
    plazaVitrine.position.set(22.2, 1.35, -28.2);
    plazaVitrine.rotation.y = -0.35;
    worldGroup.add(plazaVitrine);
    addBoxCollider(22.2, -28.2, 1.9, 3.9);

    const plazaAwning = makeBox(4.2, 0.14, 5.2, matDarkWood);
    plazaAwning.position.set(22.8, 4.1, -28.5);
    plazaAwning.rotation.z = 0.2;
    worldGroup.add(plazaAwning);
  }

  // ---------------------------------------------------------------------------
  // 7. LANDMARK 4: CENTRAL BAHRA COURTYARD FOUNTAIN (0, 0)
  // ---------------------------------------------------------------------------
  let fountainWater = null;
  {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, 0.78, 8), matAblaq);
    rim.position.set(0, 0.39, 0);
    rim.castShadow = true;
    rim.receiveShadow = true;
    worldGroup.add(rim);

    fountainWater = new THREE.Mesh(
      new THREE.CylinderGeometry(2.95, 2.95, 0.68, 8),
      new THREE.MeshStandardMaterial({
        color: 0x2f8799,
        roughness: 0.12,
        metalness: 0.4,
      })
    );
    fountainWater.position.set(0, 0.36, 0);
    worldGroup.add(fountainWater);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 1.9, 8), matLimestone);
    spire.position.set(0, 1.0, 0);
    worldGroup.add(spire);

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.32, 0.35, 8), matLimestone);
    basin.position.set(0, 1.75, 0);
    worldGroup.add(basin);

    addCircleCollider(0, 0, 3.7);
  }

  // ---------------------------------------------------------------------------
  // 8. INNER QUADRANT ARCHITECTURE & OUTER OLD CITY WALLS
  // ---------------------------------------------------------------------------
  buildHouseBlock(-23, -15, 16, 8.8, 14, { ablaq: true, mashrabiya: true, setback: true, ac: true });
  buildHouseBlock(-11, -17, 7, 10.6, 11, { tiledRoof: true });

  buildHouseBlock(-29, 20, 13, 8.2, 12, { mashrabiya: true, setback: true, ac: true });
  buildHouseBlock(-13, 16, 10, 8.0, 12, { ablaq: true });

  buildHouseBlock(20, -16, 15, 9.0, 13, { tiledRoof: true, setback: true, ac: true });
  buildHouseBlock(20, 21, 16, 8.6, 15, { ablaq: true, mashrabiya: true, setback: true });
  buildHouseBlock(14, 10, 8, 7.6, 5, { ac: true });

  // Outer perimeter city blocks framing the horizon
  buildHouseBlock(-57, 0, 10, 11.5, 104, { ablaq: false, setback: true });
  buildHouseBlock(60, 0, 10, 10.5, 104, { ablaq: true, setback: true });
  buildHouseBlock(0, 56, 112, 10.5, 10, { ablaq: false, setback: true });
  buildHouseBlock(-39, -56, 32, 11.5, 10, { ablaq: true });
  buildHouseBlock(40, -56, 34, 11.5, 10, { ablaq: false, setback: true });

  // ---------------------------------------------------------------------------
  // 9. CYPRESS & BITTER ORANGE TREES
  // ---------------------------------------------------------------------------
  function addTree(x, z, type = 'orange') {
    const t = new THREE.Group();
    t.position.set(x, 0, z);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.2, 7), matDarkWood);
    trunk.position.y = 1.1;
    trunk.castShadow = true;
    t.add(trunk);

    if (type === 'cypress') {
      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 6.4, 9),
        new THREE.MeshStandardMaterial({ color: 0x1e4026, roughness: 0.9 })
      );
      foliage.position.y = 4.7;
      foliage.castShadow = true;
      t.add(foliage);
    } else {
      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.45, 1),
        new THREE.MeshStandardMaterial({ color: 0x2e6432, roughness: 0.85 })
      );
      crown.position.y = 2.9;
      crown.castShadow = true;
      t.add(crown);
    }
    worldGroup.add(t);
    addCircleCollider(x, z, 0.65);
  }

  addTree(-21, 31, 'cypress');
  addTree(-11, 31, 'orange');
  addTree(-10, -10, 'orange');
  addTree(10, -10, 'orange');
  addTree(-10, 10, 'orange');
  addTree(10, 10, 'orange');
  addTree(18, -48, 'cypress');
  addTree(-16, -48, 'cypress');

  // Street lanterns along main avenues
  for (const [lx, lz] of [
    [-40, 38],
    [-24, 46],
    [0, 38],
    [22, 46],
    [-40, -12],
    [-40, 14],
    [12, -30],
    [-12, -30],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 6), matBasalt);
    pole.position.set(lx, 2.1, lz);
    worldGroup.add(pole);
    addLantern(lx, 4.25, lz, true);
  }

  // ---------------------------------------------------------------------------
  // 10. MULTI-PART ANIMATED PEDESTRIANS
  // ---------------------------------------------------------------------------
  function addPedestrian(waypoints, shirtColor, speed = 1.6, hasHeadscarf = false) {
    const p = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9ad8b, roughness: 0.7 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262c3a, roughness: 0.9 });

    const torso = makeBox(0.42, 0.64, 0.24, shirtMat);
    torso.position.y = 1.15;
    p.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), skinMat);
    head.position.y = 1.66;
    head.castShadow = true;
    p.add(head);

    if (hasHeadscarf) {
      const scarf = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.85 })
      );
      scarf.position.set(0, 1.68, -0.02);
      p.add(scarf);
    }

    const leftLeg = makeBox(0.15, 0.72, 0.16, pantsMat);
    leftLeg.position.set(-0.11, 0.4, 0);
    p.add(leftLeg);
    const rightLeg = makeBox(0.15, 0.72, 0.16, pantsMat);
    rightLeg.position.set(0.11, 0.4, 0);
    p.add(rightLeg);

    const leftArm = makeBox(0.12, 0.56, 0.12, shirtMat);
    leftArm.position.set(-0.28, 1.12, 0);
    p.add(leftArm);
    const rightArm = makeBox(0.12, 0.56, 0.12, shirtMat);
    rightArm.position.set(0.28, 1.12, 0);
    p.add(rightArm);

    p.position.set(waypoints[0].x, 0, waypoints[0].z);
    worldGroup.add(p);
    pedestrians.push({
      mesh: p,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      waypoints,
      idx: 1,
      speed,
      phase: Math.random() * 6,
    });
  }

  addPedestrian([{ x: 40.3, z: -20 }, { x: 40.3, z: 24 }], 0x2e4b73, 1.5);
  addPedestrian([{ x: 47.4, z: 22 }, { x: 47.4, z: -18 }], 0x8e2e2e, 1.7);
  addPedestrian([{ x: 41.4, z: 16 }, { x: 41.4, z: -14 }], 0xdfd8cb, 1.4, true);
  addPedestrian([{ x: -14, z: -34 }, { x: 14, z: -34 }, { x: 14, z: -50 }, { x: -14, z: -50 }], 0xe2d9c8, 1.35, true);
  addPedestrian([{ x: -8, z: -48 }, { x: 10, z: -46 }], 0xd46a84, 1.25);
  addPedestrian([{ x: -34, z: 38 }, { x: -8, z: 38 }], 0x3b5c42, 1.45);
  addPedestrian([{ x: -6, z: -6 }, { x: 6, z: -6 }, { x: 6, z: 6 }, { x: -6, z: 6 }], 0xc28a3d, 1.25);

  // ---------------------------------------------------------------------------
  // 11. GLOWING PHOTO SPOT MARKERS
  // ---------------------------------------------------------------------------
  for (const spot of PHOTO_SPOTS) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.45, 28),
      new THREE.MeshBasicMaterial({ color: 0xffe07d, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(spot.x, 0.04, spot.z);
    worldGroup.add(ring);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.25, 1.25, 2.2, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd25a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
    );
    pillar.position.set(spot.x, 1.1, spot.z);
    worldGroup.add(pillar);

    photoMarkers.push({ ring, pillar, spot });
  }

  return {
    worldGroup,
    colliders,
    lanternLights,
    lanternEmissives,
    pedestrians,
    fountainWater,
    photoMarkers,
  };
}
