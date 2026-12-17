import * as THREE from 'three';

/**
 * Heritage Old-City Tour Golf Cart with smooth bicycle-model steering,
 * suspension tilt, headlights/brake lights, and sliding collision response.
 */
export class GolfCart {
  constructor() {
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.wheelGroup = new THREE.Group();
    this.root.add(this.bodyGroup);
    this.root.add(this.wheelGroup);

    // Physics state
    this.position = new THREE.Vector3(-44, 0, 42);
    this.heading = Math.PI / 2; // Facing +X (East toward Ablaq Minaret)
    this.speed = 0; // m/s
    this.steerAngle = 0; // radians
    this.radius = 1.05;

    this.maxForwardSpeed = 12.5; // ~45 km/h
    this.maxReverseSpeed = -5.0;
    this.accelRate = 11.5;
    this.brakeRate = 18.0;
    this.dragRate = 3.2;
    this.wheelBase = 1.78;
    this.driverSideX = -0.25;

    this.headlightsOn = true;
    this.wheels = [];
    this.frontKnuckles = [];
    this.headlightMeshes = [];
    this.headlightSpots = [];
    this.brakeMeshes = [];
    this.steeringWheel = null;

    this._buildProceduralCart();
    this.syncTransform();
  }

  _buildProceduralCart() {
    const matCream = new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.35, metalness: 0.15 });
    const matGreen = new THREE.MeshStandardMaterial({ color: 0x1e563f, roughness: 0.4, metalness: 0.18 });
    const matSeat = new THREE.MeshStandardMaterial({ color: 0xa67449, roughness: 0.75 });
    const matDark = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.85 });
    const matTire = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.9 });
    const matRim = new THREE.MeshStandardMaterial({ color: 0xd8c690, roughness: 0.3, metalness: 0.65 });
    const matGlass = new THREE.MeshStandardMaterial({
      color: 0xaad4e6,
      transparent: true,
      opacity: 0.36,
      roughness: 0.1,
      metalness: 0.2,
    });

    // Chassis floor & front cowl
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 2.55), matDark);
    floor.position.set(0, 0.32, 0);
    floor.castShadow = true;
    this.bodyGroup.add(floor);

    const frontHood = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.48, 0.86), matCream);
    frontHood.position.set(0, 0.6, 0.82);
    frontHood.castShadow = true;
    this.bodyGroup.add(frontHood);

    // Forest-green heritage trim stripe
    const greenTrim = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.88), matGreen);
    greenTrim.position.set(0, 0.66, 0.82);
    this.bodyGroup.add(greenTrim);

    // Rear body box
    const rearBody = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.52, 0.92), matCream);
    rearBody.position.set(0, 0.62, -0.82);
    rearBody.castShadow = true;
    this.bodyGroup.add(rearBody);

    const rearTrim = new THREE.Mesh(new THREE.BoxGeometry(1.37, 0.16, 0.94), matGreen);
    rearTrim.position.set(0, 0.68, -0.82);
    this.bodyGroup.add(rearTrim);

    // Front & rear bumpers
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.14), matDark);
    frontBumper.position.set(0, 0.36, 1.32);
    this.bodyGroup.add(frontBumper);

    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.14), matDark);
    rearBumper.position.set(0, 0.36, -1.32);
    this.bodyGroup.add(rearBumper);

    // Cushioned bench seat & backrest
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.56), matSeat);
    seatBase.position.set(0, 0.68, -0.15);
    seatBase.castShadow = true;
    this.bodyGroup.add(seatBase);

    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.48, 0.14), matSeat);
    seatBack.position.set(0, 0.98, -0.4);
    seatBack.castShadow = true;
    this.bodyGroup.add(seatBack);

    // Dashboard & steering wheel
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.2, 0.28), matDark);
    dash.position.set(0, 0.86, 0.48);
    this.bodyGroup.add(dash);

    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.46, 8), matDark);
    column.position.set(-0.28, 0.94, 0.36);
    column.rotation.x = 0.6;
    this.bodyGroup.add(column);

    this.steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.025, 8, 18), matDark);
    this.steeringWheel.position.set(-0.28, 1.12, 0.22);
    this.steeringWheel.rotation.x = 0.6;
    this.bodyGroup.add(this.steeringWheel);

    // Canopy roof & 4 struts
    for (const [sx, sz] of [
      [-0.58, 0.72],
      [0.58, 0.72],
      [-0.58, -1.06],
      [0.58, -1.06],
    ]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.25, 8), matDark);
      strut.position.set(sx, 1.38, sz);
      strut.castShadow = true;
      this.bodyGroup.add(strut);
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.1, 2.02), matCream);
    roof.position.set(0, 2.02, -0.17);
    roof.castShadow = true;
    this.bodyGroup.add(roof);

    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 1.9), matGreen);
    roofCap.position.set(0, 2.08, -0.17);
    this.bodyGroup.add(roofCap);

    // Tinted windshield
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.72, 0.04), matGlass);
    windshield.position.set(0, 1.34, 0.72);
    windshield.rotation.x = -0.14;
    this.bodyGroup.add(windshield);

    // Headlights (front +Z)
    for (const lx of [-0.46, 0.46]) {
      const hlMat = new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        emissive: 0xffe49c,
        emissiveIntensity: 1.4,
      });
      const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), hlMat);
      bulb.rotation.x = Math.PI / 2;
      bulb.position.set(lx, 0.64, 1.26);
      this.bodyGroup.add(bulb);
      this.headlightMeshes.push(hlMat);

      const spot = new THREE.SpotLight(0xffe6a8, 0, 28, Math.PI / 5, 0.45, 1.4);
      spot.position.set(lx, 0.68, 1.3);
      const target = new THREE.Object3D();
      target.position.set(lx * 0.5, 0.1, 14);
      this.bodyGroup.add(target);
      spot.target = target;
      this.bodyGroup.add(spot);
      this.headlightSpots.push(spot);
    }

    // Brake lights (rear -Z)
    for (const rx of [-0.48, 0.48]) {
      const blMat = new THREE.MeshStandardMaterial({
        color: 0x991111,
        emissive: 0xff2222,
        emissiveIntensity: 0.25,
      });
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.05), blMat);
      bl.position.set(rx, 0.66, -1.29);
      this.bodyGroup.add(bl);
      this.brakeMeshes.push(blMat);
    }

    // 4 Wheels
    const wheelPositions = [
      { x: -0.68, z: 0.88, front: true },
      { x: 0.68, z: 0.88, front: true },
      { x: -0.68, z: -0.88, front: false },
      { x: 0.68, z: -0.88, front: false },
    ];

    for (const wp of wheelPositions) {
      const knuckle = new THREE.Group();
      knuckle.position.set(wp.x, 0.28, wp.z);

      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 18), matTire);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheel.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.23, 12), matRim);
      rim.rotation.z = Math.PI / 2;
      wheel.add(rim);

      knuckle.add(wheel);
      this.wheelGroup.add(knuckle);
      this.wheels.push(wheel);
      if (wp.front) this.frontKnuckles.push(knuckle);
    }
  }

  /**
   * Replaces the procedural visual body and wheels with a user-supplied .glb model,
   * automatically wiring up wheel spin/steering and headlights if named parts exist.
   */
  attachCustomModel(glbRoot) {
    this.bodyGroup.clear();
    this.wheelGroup.clear();
    this.wheels = [];
    this.frontKnuckles = [];
    this.headlightMeshes = [];
    this.headlightSpots = [];
    this.brakeMeshes = [];
    this.steeringWheel = null;

    // Measure and bucket parts in local cart space (before parenting under this.root)
    glbRoot.position.set(0, 0, 0);
    glbRoot.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(glbRoot);
    glbRoot.position.y -= bounds.min.y;
    glbRoot.updateMatrixWorld(true);

    const wheelBuckets = {
      fl: [],
      fr: [],
      rl: [],
      rr: [],
    };
    const isWheelPart = /^(tire|tread|rim|spoke|hub)_/i;

    glbRoot.traverse((obj) => {
      if (!obj.isMesh) return;
      if (isWheelPart.test(obj.name)) {
        const b = new THREE.Box3().setFromObject(obj);
        const c = new THREE.Vector3();
        b.getCenter(c);
        const key = `${c.z >= 0 ? 'f' : 'r'}${c.x >= 0 ? 'r' : 'l'}`;
        wheelBuckets[key].push(obj);
      } else if (/^headlight_/i.test(obj.name) && obj.material) {
        obj.material = obj.material.clone();
        obj.material.emissive = new THREE.Color(0xffe49c);
        obj.material.emissiveIntensity = 1.4;
        this.headlightMeshes.push(obj.material);
      }
    });

    const wheelClusters = [];
    for (const [key, meshes] of Object.entries(wheelBuckets)) {
      if (meshes.length === 0) continue;
      const clusterBox = new THREE.Box3();
      for (const m of meshes) clusterBox.expandByObject(m);
      const center = new THREE.Vector3();
      clusterBox.getCenter(center);
      wheelClusters.push({ key, meshes, center });
    }

    // Parent glbRoot under bodyGroup, then reparent wheel clusters cleanly via world matrices
    this.bodyGroup.add(glbRoot);
    for (const cluster of wheelClusters) {
      const knuckle = new THREE.Group();
      knuckle.position.copy(cluster.center);
      const wheelSpin = new THREE.Group();
      knuckle.add(wheelSpin);
      this.wheelGroup.add(knuckle);
      cluster.knuckle = knuckle;
      cluster.wheelSpin = wheelSpin;
    }

    this.root.updateMatrixWorld(true);
    for (const cluster of wheelClusters) {
      for (const m of cluster.meshes) {
        cluster.wheelSpin.attach(m);
      }
      this.wheels.push(cluster.wheelSpin);
      if (cluster.key.startsWith('f')) {
        this.frontKnuckles.push(cluster.knuckle);
      }
    }

    // Add real headlight beams on front of custom model
    const frontZ = bounds.max.z - 0.05;
    for (const lx of [-0.34, 0.34]) {
      const spot = new THREE.SpotLight(0xffe6a8, 0, 28, Math.PI / 5, 0.45, 1.4);
      spot.position.set(lx, 0.62, frontZ);
      const target = new THREE.Object3D();
      target.position.set(lx * 0.5, 0.1, frontZ + 13);
      this.bodyGroup.add(target);
      spot.target = target;
      this.bodyGroup.add(spot);
      this.headlightSpots.push(spot);
    }

    this.wheelBase = 2.2;
    this.driverSideX = 0.25;
    this.setHeadlights(this.headlightsOn, 0);
  }

  setHeadlights(on, nightFactor = 0) {
    this.headlightsOn = on;
    for (const mat of this.headlightMeshes) {
      mat.emissiveIntensity = on ? 1.4 : 0.05;
    }
    for (const spot of this.headlightSpots) {
      spot.intensity = on ? 12 + nightFactor * 26 : 0;
    }
  }

  update(dt, input, colliders) {
    const throttle = (input.forward ? 1 : 0) - (input.reverse ? 1 : 0);
    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);

    // Steering angle smoothing
    const maxSteer = 0.52;
    const targetSteer = steerInput * maxSteer;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 10);

    // Acceleration, braking & rolling drag
    let braking = input.brake;
    if (throttle > 0) {
      if (this.speed < 0) {
        this.speed += this.brakeRate * dt;
        braking = true;
      } else {
        this.speed += this.accelRate * throttle * dt;
      }
    } else if (throttle < 0) {
      if (this.speed > 0.2) {
        this.speed -= this.brakeRate * dt;
        braking = true;
      } else {
        this.speed += this.accelRate * 0.65 * throttle * dt;
      }
    } else {
      const drop = this.dragRate * dt;
      if (Math.abs(this.speed) <= drop) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * drop;
    }

    if (input.brake) {
      const stopDrop = this.brakeRate * dt;
      if (Math.abs(this.speed) <= stopDrop) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * stopDrop;
    }

    this.speed = THREE.MathUtils.clamp(this.speed, this.maxReverseSpeed, this.maxForwardSpeed);

    // Bicycle kinematics
    if (Math.abs(this.speed) > 0.02) {
      const angularVel = (this.speed / this.wheelBase) * Math.tan(this.steerAngle);
      this.heading += angularVel * dt;
    }

    const dirX = Math.sin(this.heading);
    const dirZ = Math.cos(this.heading);
    this.position.x += dirX * this.speed * dt;
    this.position.z += dirZ * this.speed * dt;

    // Sliding collision against city walls & props
    this._resolveCollisions(colliders);

    // Keep within outer perimeter bounds
    this.position.x = THREE.MathUtils.clamp(this.position.x, -51, 53);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -54, 50);

    // Visual animations: wheel spin, front knuckles, steering wheel & suspension roll/pitch
    const wheelSpin = (this.speed * dt) / 0.28;
    for (const w of this.wheels) {
      w.rotation.x += wheelSpin;
    }
    for (const k of this.frontKnuckles) {
      k.rotation.y = this.steerAngle;
    }
    if (this.steeringWheel) {
      this.steeringWheel.rotation.z = -this.steerAngle * 2.2;
    }

    // Subtle suspension pitch & roll
    const targetPitch = braking ? 0.035 : -throttle * 0.022;
    const targetRoll = (this.speed / this.maxForwardSpeed) * this.steerAngle * 0.14;
    this.bodyGroup.rotation.x += (targetPitch - this.bodyGroup.rotation.x) * Math.min(1, dt * 8);
    this.bodyGroup.rotation.z += (targetRoll - this.bodyGroup.rotation.z) * Math.min(1, dt * 8);

    // Brake light glow
    for (const bm of this.brakeMeshes) {
      bm.emissiveIntensity = braking || throttle < 0 ? 1.8 : 0.25;
    }

    this.syncTransform();
  }

  _resolveCollisions(colliders) {
    const r = this.radius;
    for (let pass = 0; pass < 2; pass++) {
      for (const c of colliders) {
        if (c.type === 'aabb') {
          const closestX = THREE.MathUtils.clamp(this.position.x, c.minX, c.maxX);
          const closestZ = THREE.MathUtils.clamp(this.position.z, c.minZ, c.maxZ);
          const dx = this.position.x - closestX;
          const dz = this.position.z - closestZ;
          const distSq = dx * dx + dz * dz;

          if (distSq < r * r) {
            const dist = Math.sqrt(distSq);
            if (dist > 0.0001) {
              const nx = dx / dist;
              const nz = dz / dist;
              const push = r - dist;
              this.position.x += nx * push;
              this.position.z += nz * push;
              // Dampen velocity component into the wall
              const vx = Math.sin(this.heading) * this.speed;
              const vz = Math.cos(this.heading) * this.speed;
              const vn = vx * nx + vz * nz;
              if (vn < 0) {
                this.speed *= 0.65;
              }
            } else {
              this.position.z += r;
              this.speed *= 0.5;
            }
          }
        } else if (c.type === 'circle') {
          const dx = this.position.x - c.x;
          const dz = this.position.z - c.z;
          const minDist = r + c.r;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist) {
            const dist = Math.sqrt(distSq) || 0.001;
            const push = minDist - dist;
            this.position.x += (dx / dist) * push;
            this.position.z += (dz / dist) * push;
            this.speed *= 0.72;
          }
        }
      }
    }
  }

  syncTransform() {
    this.root.position.copy(this.position);
    this.root.rotation.y = this.heading;
  }
}
