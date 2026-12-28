import * as THREE from 'three';

function makeSoftCircleTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

interface BurstParticle {
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

/**
 * Multi-Layer GPU Particle Systems covering the ENTIRE 1.75 km map:
 * 1. Ambient floating sunlight dust motes (day) -> glowing golden fireflies (dusk/night) following the player
 * 2. Temple incense smoke wisps rising gracefully at วัดผาสนธรรมาราม
 * 3. Coastal ocean sea-spray mist drifting along the Zone 4 beach
 * 4. Vehicle tire road dust trail behind moving wheels
 * 5. Campfire rising embers & warm sparks when a camp is pitched!
 */
export class WorldParticles {
  public readonly group = new THREE.Group();

  private ambientPoints: THREE.Points;
  private ambientMat: THREE.PointsMaterial;
  private ambientBase: Float32Array;
  private ambientCount = 160;

  private dustPoints: THREE.Points;
  private dustArr: Float32Array;
  private dustPool: BurstParticle[] = [];
  private dustCursor = 0;

  private emberPoints: THREE.Points;
  private emberArr: Float32Array;
  private emberPool: BurstParticle[] = [];
  private emberCursor = 0;

  private incensePoints: THREE.Points;
  private incenseBase: THREE.Vector3;
  private incenseCount = 34;

  private sprayPoints: THREE.Points;
  private sprayBaseX: number;
  private sprayCount = 48;

  private petalPoints: THREE.Points;
  private petalBase: Float32Array;
  private petalCount = 44;

  private campSmokePoints: THREE.Points;
  private campSmokeCount = 26;

  private seagulls: THREE.Group[] = [];

  private dustSpawnTimer = 0;
  private emberSpawnTimer = 0;

  // 9. Persistent Rubber Tire Skidmarks Ring-Buffer (1 InstancedMesh Draw Call = 0 FPS drop!)
  private skidInst: THREE.InstancedMesh;
  private skidCursor = 0;
  private skidTimer = 0;
  private readonly skidDummy = new THREE.Object3D();
  private readonly skidMax = 140;

  constructor(
    scene: THREE.Scene,
    templeIncensePos: THREE.Vector3,
    coastLineX: number
  ) {
    this.incenseBase = templeIncensePos.clone();
    this.sprayBaseX = coastLineX;
    const glowTex = makeSoftCircleTexture('rgba(255,248,220,1)', 'rgba(255,220,140,0)');
    const smokeTex = makeSoftCircleTexture('rgba(230,224,212,0.55)', 'rgba(230,224,212,0)');

    // 1. Ambient Dust Motes / Fireflies (relative offsets recycled smoothly around player!)
    const ambPos = new Float32Array(this.ambientCount * 3);
    this.ambientBase = new Float32Array(this.ambientCount * 3);
    for (let i = 0; i < this.ambientCount; i++) {
      const rx = (Math.random() - 0.5) * 72;
      const ry = 0.6 + Math.random() * 14;
      const rz = (Math.random() - 0.5) * 72;
      ambPos[i * 3] = rx;
      ambPos[i * 3 + 1] = ry;
      ambPos[i * 3 + 2] = rz;
      this.ambientBase[i * 3] = rx;
      this.ambientBase[i * 3 + 1] = ry;
      this.ambientBase[i * 3 + 2] = rz;
    }
    const ambGeo = new THREE.BufferGeometry();
    ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
    this.ambientMat = new THREE.PointsMaterial({
      size: 0.48,
      map: glowTex,
      color: 0xffe8a6,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.ambientPoints = new THREE.Points(ambGeo, this.ambientMat);
    this.ambientPoints.frustumCulled = false;
    this.group.add(this.ambientPoints);

    // 2. Tire Road Dust Trail Pool (50 particles)
    const dCount = 50;
    this.dustArr = new Float32Array(dCount * 3);
    for (let i = 0; i < dCount; i++) {
      this.dustPool.push({ px: 0, py: -50, pz: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
      this.dustArr[i * 3 + 1] = -50;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustArr, 3));
    this.dustPoints = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        size: 1.9,
        map: smokeTex,
        color: 0xc8bfa8,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    this.dustPoints.frustumCulled = false;
    this.group.add(this.dustPoints);

    // 3. Campfire Rising Embers Pool (40 glowing orange sparks)
    const eCount = 40;
    this.emberArr = new Float32Array(eCount * 3);
    for (let i = 0; i < eCount; i++) {
      this.emberPool.push({ px: 0, py: -50, pz: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 });
      this.emberArr[i * 3 + 1] = -50;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(this.emberArr, 3));
    this.emberPoints = new THREE.Points(
      emberGeo,
      new THREE.PointsMaterial({
        size: 0.28,
        map: glowTex,
        color: 0xff8a2b,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.emberPoints.frustumCulled = false;
    this.group.add(this.emberPoints);

    // 9. Persistent Dark Rubber Skidmark Quad Decals (painted onto asphalt during handbrake/drifts!)
    const skidGeo = new THREE.PlaneGeometry(0.32, 0.92);
    skidGeo.rotateX(-Math.PI / 2);
    this.skidInst = new THREE.InstancedMesh(
      skidGeo,
      new THREE.MeshBasicMaterial({
        color: 0x121315,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      }),
      this.skidMax
    );
    this.skidDummy.position.set(0, -100, 0);
    this.skidDummy.updateMatrix();
    for (let i = 0; i < this.skidMax; i++) {
      this.skidInst.setMatrixAt(i, this.skidDummy.matrix);
    }
    this.skidInst.instanceMatrix.needsUpdate = true;
    this.skidInst.frustumCulled = false;
    this.group.add(this.skidInst);

    // 4. Temple Incense Smoke Plume at วัดผาสนธรรมาราม
    const incArr = new Float32Array(this.incenseCount * 3);
    const incGeo = new THREE.BufferGeometry();
    incGeo.setAttribute('position', new THREE.BufferAttribute(incArr, 3));
    this.incensePoints = new THREE.Points(
      incGeo,
      new THREE.PointsMaterial({
        size: 1.35,
        map: smokeTex,
        color: 0xebe6d8,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    this.group.add(this.incensePoints);

    // 5. Coastal Ocean Sea-Spray Mist along Zone 4 beach
    const spArr = new Float32Array(this.sprayCount * 3);
    for (let i = 0; i < this.sprayCount; i++) {
      spArr[i * 3] = this.sprayBaseX + Math.random() * 14;
      spArr[i * 3 + 1] = 0.6 + Math.random() * 3.0;
      spArr[i * 3 + 2] = 1230 + Math.random() * 440;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.BufferAttribute(spArr, 3));
    this.sprayPoints = new THREE.Points(
      spGeo,
      new THREE.PointsMaterial({
        size: 5.5,
        map: smokeTex,
        color: 0xe6f4f7,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    this.group.add(this.sprayPoints);

    // 6. Floating Blossom Petals drifting gently near town & Thai temple!
    const pArr = new Float32Array(this.petalCount * 3);
    this.petalBase = new Float32Array(this.petalCount * 3);
    for (let i = 0; i < this.petalCount; i++) {
      const px = (Math.random() - 0.5) * 44;
      const py = 1.0 + Math.random() * 9.0;
      const pz = (Math.random() - 0.5) * 44;
      pArr[i * 3] = px;
      pArr[i * 3 + 1] = py;
      pArr[i * 3 + 2] = pz;
      this.petalBase[i * 3] = px;
      this.petalBase[i * 3 + 1] = py;
      this.petalBase[i * 3 + 2] = pz;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    this.petalPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        size: 0.34,
        map: glowTex,
        color: 0xf7b2c8,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    this.petalPoints.frustumCulled = false;
    this.group.add(this.petalPoints);

    // 7. Rising Campfire Smoke Plume
    const csArr = new Float32Array(this.campSmokeCount * 3);
    const csGeo = new THREE.BufferGeometry();
    csGeo.setAttribute('position', new THREE.BufferAttribute(csArr, 3));
    this.campSmokePoints = new THREE.Points(
      csGeo,
      new THREE.PointsMaterial({
        size: 1.5,
        map: smokeTex,
        color: 0xd9d4ca,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      })
    );
    this.campSmokePoints.visible = false;
    this.group.add(this.campSmokePoints);

    // 8. Circling Coastal Seagulls soaring gracefully above Zone 4 Lighthouse!
    const wingMat = new THREE.MeshBasicMaterial({ color: 0xf6f3ec, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const bird = new THREE.Group();
      const lWing = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), wingMat);
      lWing.position.x = -0.55;
      lWing.rotation.x = Math.PI / 2;
      const rWing = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), wingMat);
      rWing.position.x = 0.55;
      rWing.rotation.x = Math.PI / 2;
      bird.add(lWing, rWing);
      bird.position.set(this.sprayBaseX + 18, 22 + i * 2.5, 1520);
      this.group.add(bird);
      this.seagulls.push(bird);
    }

    scene.add(this.group);
  }

  public update(
    dt: number,
    elapsed: number,
    focusPos: THREE.Vector3,
    isNight: boolean,
    vehiclePos: THREE.Vector3,
    vehicleSpeedKmh: number,
    campFirePos: THREE.Vector3 | null,
    isDrifting = false,
    vehicleYaw = 0
  ): void {
    // 1. Ambient dust motes / fireflies follow focus position smoothly
    this.ambientPoints.position.set(focusPos.x, focusPos.y, focusPos.z);
    const aPos = this.ambientPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.ambientCount; i++) {
      const bx = this.ambientBase[i * 3];
      const by = this.ambientBase[i * 3 + 1];
      const bz = this.ambientBase[i * 3 + 2];
      aPos.setXYZ(
        i,
        bx + Math.sin(elapsed * 0.45 + i * 1.1) * 1.8,
        by + Math.cos(elapsed * 0.6 + i * 0.7) * 0.9,
        bz + Math.sin(elapsed * 0.38 + i * 1.7) * 1.8
      );
    }
    aPos.needsUpdate = true;
    this.ambientMat.color.setHex(isNight ? 0xffd564 : 0xfff3c8);
    this.ambientMat.size = isNight ? 0.58 + Math.sin(elapsed * 3.8) * 0.14 : 0.38;
    this.ambientMat.opacity = isNight ? 0.65 + Math.sin(elapsed * 2.4) * 0.25 : 0.42;

    // 2. Tire Road Dust Puff when driving > 16 km/h
    // 2. Tire Dust / Thick White Drift Smoke Trail + Real Black Rubber Skidmarks when drifting!
    this.dustSpawnTimer += dt;
    const spawnRate = isDrifting ? 0.022 : 0.06;
    if ((vehicleSpeedKmh > 16 || isDrifting) && this.dustSpawnTimer > spawnRate) {
      this.dustSpawnTimer = 0;
      const p = this.dustPool[this.dustCursor++ % this.dustPool.length];
      p.px = vehiclePos.x + (Math.random() - 0.5) * 1.5;
      p.py = vehiclePos.y + 0.28;
      p.pz = vehiclePos.z + (Math.random() - 0.5) * 1.5;
      p.vx = (Math.random() - 0.5) * (isDrifting ? 1.5 : 0.8);
      p.vy = (isDrifting ? 1.1 : 0.65) + Math.random() * 0.6;
      p.vz = (Math.random() - 0.5) * (isDrifting ? 1.5 : 0.8);
      p.life = 0;
      p.maxLife = isDrifting ? 1.25 : 0.95 + Math.random() * 0.4;
    }
    (this.dustPoints.material as THREE.PointsMaterial).color.setHex(isDrifting ? 0xebeae6 : 0xc8bfa8);
    (this.dustPoints.material as THREE.PointsMaterial).opacity = isDrifting ? 0.62 : 0.42;

    if (isDrifting && vehicleSpeedKmh > 18) {
      this.skidTimer += dt;
      if (this.skidTimer > 0.035) {
        this.skidTimer = 0;
        const rx = Math.cos(vehicleYaw);
        const rz = -Math.sin(vehicleYaw);
        const fx = Math.sin(vehicleYaw);
        const fz = Math.cos(vehicleYaw);
        for (const side of [-0.78, 0.78]) {
          this.skidDummy.position.set(
            vehiclePos.x + rx * side - fx * 1.35,
            vehiclePos.y + 0.075,
            vehiclePos.z + rz * side - fz * 1.35
          );
          this.skidDummy.rotation.set(0, vehicleYaw, 0);
          this.skidDummy.scale.setScalar(1);
          this.skidDummy.updateMatrix();
          this.skidInst.setMatrixAt(this.skidCursor++ % this.skidMax, this.skidDummy.matrix);
        }
        this.skidInst.instanceMatrix.needsUpdate = true;
      }
    }
    const dAttr = this.dustPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.dustPool.length; i++) {
      const p = this.dustPool[i];
      if (p.life < p.maxLife && p.py > -20) {
        p.life += dt;
        p.px += p.vx * dt;
        p.py += p.vy * dt;
        p.pz += p.vz * dt;
        dAttr.setXYZ(i, p.px, p.py, p.pz);
      } else {
        dAttr.setXYZ(i, 0, -50, 0);
      }
    }
    dAttr.needsUpdate = true;

    // 3. Campfire Rising Embers when camp is pitched
    if (campFirePos) {
      this.emberSpawnTimer += dt;
      if (this.emberSpawnTimer > 0.07) {
        this.emberSpawnTimer = 0;
        const p = this.emberPool[this.emberCursor++ % this.emberPool.length];
        p.px = campFirePos.x + (Math.random() - 0.5) * 0.35;
        p.py = campFirePos.y + 0.25;
        p.pz = campFirePos.z + (Math.random() - 0.5) * 0.35;
        p.vx = (Math.random() - 0.5) * 0.45;
        p.vy = 1.4 + Math.random() * 1.2;
        p.vz = (Math.random() - 0.5) * 0.45;
        p.life = 0;
        p.maxLife = 1.3 + Math.random() * 0.7;
      }
    }
    const eAttr = this.emberPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.emberPool.length; i++) {
      const p = this.emberPool[i];
      if (p.life < p.maxLife && p.py > -20) {
        p.life += dt;
        p.px += (p.vx + Math.sin(elapsed * 4 + i) * 0.3) * dt;
        p.py += p.vy * dt;
        p.pz += p.vz * dt;
        eAttr.setXYZ(i, p.px, p.py, p.pz);
      } else {
        eAttr.setXYZ(i, 0, -50, 0);
      }
    }
    eAttr.needsUpdate = true;

    // 4. Temple Incense Smoke rising smoothly (only animate when near temple!)
    if (Math.abs(focusPos.z - this.incenseBase.z) < 260) {
      const iAttr = this.incensePoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.incenseCount; i++) {
        const phase = ((elapsed * 0.22 + i / this.incenseCount) % 1.0);
        const sway = Math.sin(elapsed * 0.9 + phase * 5.0 + i) * phase * 1.4;
        iAttr.setXYZ(
          i,
          this.incenseBase.x + sway,
          this.incenseBase.y + phase * 8.5,
          this.incenseBase.z + Math.cos(elapsed * 0.7 + i) * phase * 0.8
        );
      }
      iAttr.needsUpdate = true;
    }

    // 5. Coastal Sea-Spray Mist gentle drift + Circling Seagulls when near ocean
    if (focusPos.z > 980) {
      const sAttr = this.sprayPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.sprayCount; i++) {
        const sy = 0.6 + ((Math.sin(elapsed * 0.4 + i) * 0.5 + 0.5) * 2.8);
        const sx = this.sprayBaseX + ((i * 7.3 + elapsed * 1.6) % 18);
        sAttr.setX(i, sx);
        sAttr.setY(i, sy);
      }
      sAttr.needsUpdate = true;

      this.seagulls.forEach((b, i) => {
        const a = elapsed * (0.35 + i * 0.04) + i * 1.1;
        const r = 24 + i * 5;
        b.position.set(
          this.sprayBaseX + 20 + Math.cos(a) * r,
          20 + i * 2.4 + Math.sin(elapsed * 1.4 + i) * 1.2,
          1545 + Math.sin(a) * r
        );
        b.rotation.y = -a;
        const flap = Math.sin(elapsed * 6.5 + i * 1.7) * 0.42;
        b.children[0].rotation.y = flap;
        b.children[1].rotation.y = -flap;
      });
    }

    // 6. Floating Blossom Petals in Town & Temple Zones
    const nearBlossoms = focusPos.z < 240 || (focusPos.z > 500 && focusPos.z < 610);
    this.petalPoints.visible = nearBlossoms && !isNight;
    if (this.petalPoints.visible) {
      this.petalPoints.position.set(focusPos.x, focusPos.y, focusPos.z);
      const pAttr = this.petalPoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.petalCount; i++) {
        const bx = this.petalBase[i * 3];
        const by = this.petalBase[i * 3 + 1];
        const bz = this.petalBase[i * 3 + 2];
        const fallY = ((by - elapsed * 0.55) % 9.0 + 9.0) % 9.0 + 0.5;
        pAttr.setXYZ(
          i,
          bx + Math.sin(elapsed * 0.9 + i) * 2.2,
          fallY,
          bz + Math.cos(elapsed * 0.7 + i * 1.3) * 1.8
        );
      }
      pAttr.needsUpdate = true;
    }

    // 7. Rising Campfire Smoke Plume when camp is pitched
    this.campSmokePoints.visible = !!campFirePos;
    if (campFirePos) {
      const cAttr = this.campSmokePoints.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.campSmokeCount; i++) {
        const phase = ((elapsed * 0.35 + i / this.campSmokeCount) % 1.0);
        cAttr.setXYZ(
          i,
          campFirePos.x + Math.sin(elapsed * 1.4 + phase * 6.0 + i) * phase * 0.95,
          campFirePos.y + 0.35 + phase * 5.2,
          campFirePos.z + Math.cos(elapsed * 1.2 + i) * phase * 0.75
        );
      }
      cAttr.needsUpdate = true;
    }
  }
}
