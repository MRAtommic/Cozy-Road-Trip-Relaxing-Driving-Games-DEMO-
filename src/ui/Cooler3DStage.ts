import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { COOLER_H, COOLER_W, CoolerPlacedItem } from './CoolerOrganizer';
import { createConsumableProp3D } from '../world/ConsumableProps3D';
import { bindFullscreen3DResize } from './fullscreen3dHelper';

export interface Cooler3DCallbacks {
  onSelect: (uid: number | null) => void;
  onMove: (uid: number, x: number, y: number) => void;
}

/**
 * Interactive REAL 3D Cooler / Home Fridge Cavity Viewer & Free-Drag Organizer!
 * Renders an authentic 3D insulated icebox (cooler) or 3D illuminated fridge cavity (fridge)
 * with true 3D raycast drag-and-drop for EVERY bottle, meat tray, cup & ice bag!
 * Automatically disposes WebGL resources on unmount so driving FPS stays 100% untouched.
 */
export function mountCooler3DStage(
  host: HTMLElement,
  mode: 'cooler' | 'fridge',
  items: CoolerPlacedItem[],
  selectedUid: number | null,
  callbacks: Cooler3DCallbacks
): { update: (nextItems: CoolerPlacedItem[], nextSel: number | null) => void; setTopView: (top: boolean) => void; dispose: () => void } {
  host.innerHTML = '';

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 900;
  const width = Math.min(580, Math.max(280, host.clientWidth || (isMobile ? 340 : 540)));
  const height = isMobile ? 215 : 310;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = 'auto';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.cursor = 'grab';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // Warm sunlit outdoor forest-meadow background for cooler, crisp chilled interior for fridge
  scene.background = new THREE.Color(mode === 'fridge' ? 0xdde8f2 : 0xd7e3c9);

  // Lightweight Procedural Studio Softbox Environment Map -> gleaming glass bottles, beer caps & crystal ice!
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(mode === 'fridge' ? 0xdbeafe : 0xfff8eb);
  const sb1 = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 4),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  sb1.position.set(0, 5, 3);
  sb1.lookAt(0, 0, 0);
  const sb2 = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 3),
    new THREE.MeshBasicMaterial({ color: mode === 'fridge' ? 0xbae6fd : 0xfde68a, side: THREE.DoubleSide })
  );
  sb2.position.set(-4, 2, -2);
  sb2.lookAt(0, 0, 0);
  envScene.add(sb1, sb2);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.05;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 20);
  let topView = false;
  const applyCamPose = () => {
    if (topView) {
      camera.position.set(0, 3.05, 0.35);
      camera.lookAt(0, 0, 0.02);
    } else if (mode === 'fridge') {
      camera.position.set(0, 1.65, 2.55);
      camera.lookAt(0, 0.22, -0.05);
    } else {
      camera.position.set(0, 1.72, 2.68);
      camera.lookAt(0, 0.14, -0.02);
    }
  };
  applyCamPose();
  const stopResize = bindFullscreen3DResize(host, renderer, camera);

  // Commercial-grade 3-point sunlight + sky fill with crisp 1024px soft shadows!
  const hemi = new THREE.HemisphereLight(mode === 'fridge' ? 0xf0f9ff : 0xfff9ee, 0x3b482e, 0.96);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff6e5, 2.35);
  key.position.set(2.4, 4.4, 2.9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 12;
  key.shadow.camera.left = -2.2;
  key.shadow.camera.right = 2.2;
  key.shadow.camera.top = 2.2;
  key.shadow.camera.bottom = -2.2;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 2.4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(mode === 'fridge' ? 0x93d5ff : 0xfcd34d, 0.95);
  rim.position.set(-2.6, 2.2, -2.0);
  scene.add(rim);

  // Dimensions of the 3D tray cavity (mapped 1:1 from COOLER_W x COOLER_H!)
  const trayW = 2.4;
  const trayD = 1.34;
  const wallH = mode === 'fridge' ? 0.68 : 0.82;

  // Build TRUE ROUNDED Real-Life Olive Camping Cooler (matching reference photo!) OR Smooth Fridge Shell
  const shell = new THREE.Group();
  if (mode === 'cooler') {
    const oliveMat = new THREE.MeshPhysicalMaterial({
      color: 0x6c7a57,
      roughness: 0.42,
      metalness: 0.04,
      clearcoat: 0.25,
      clearcoatRoughness: 0.38,
    });
    const whiteMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f5f0,
      roughness: 0.28,
      metalness: 0.03,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xa47449, roughness: 0.72 });

    // Outdoor slatted rounded wooden camping table underneath!
    const slatGeo = new RoundedBoxGeometry(3.9, 0.09, 0.34, 3, 0.02);
    for (let i = -3; i <= 3; i++) {
      const slat = new THREE.Mesh(slatGeo, woodMat);
      slat.position.set(0, -0.34, i * 0.38);
      slat.receiveShadow = true;
      shell.add(slat);
    }

    // Hollow ROUNDED-CORNER molded cooler tub using ExtrudeGeometry + smooth bevels!
    const outerShape = new THREE.Shape();
    const hw = trayW / 2 + 0.14;
    const hd = trayD / 2 + 0.14;
    const cr = 0.24; // lush rounded molded corners just like real Wild Outdoor cooler!
    outerShape.moveTo(-hw + cr, -hd);
    outerShape.lineTo(hw - cr, -hd);
    outerShape.quadraticCurveTo(hw, -hd, hw, -hd + cr);
    outerShape.lineTo(hw, hd - cr);
    outerShape.quadraticCurveTo(hw, hd, hw - cr, hd);
    outerShape.lineTo(-hw + cr, hd);
    outerShape.quadraticCurveTo(-hw, hd, -hw, hd - cr);
    outerShape.lineTo(-hw, -hd + cr);
    outerShape.quadraticCurveTo(-hw, -hd, -hw + cr, -hd);

    const holePath = new THREE.Path();
    const ihw = trayW / 2 + 0.02;
    const ihd = trayD / 2 + 0.02;
    const icr = 0.16;
    holePath.moveTo(-ihw + icr, -ihd);
    holePath.lineTo(ihw - icr, -ihd);
    holePath.quadraticCurveTo(ihw, -ihd, ihw, -ihd + icr);
    holePath.lineTo(ihw, ihd - icr);
    holePath.quadraticCurveTo(ihw, ihd, ihw - icr, ihd);
    holePath.lineTo(-ihw + icr, ihd);
    holePath.quadraticCurveTo(-ihw, ihd, -ihw, ihd - icr);
    holePath.lineTo(-ihw, -ihd + icr);
    holePath.quadraticCurveTo(-ihw, -ihd, -ihw + icr, -ihd);
    outerShape.holes.push(holePath);

    const tubGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 5,
      curveSegments: 16,
    });
    tubGeo.rotateX(Math.PI / 2);
    const tub = new THREE.Mesh(tubGeo, oliveMat);
    tub.position.y = 0.44;
    tub.castShadow = true;
    tub.receiveShadow = true;
    shell.add(tub);

    // Molded rounded bottom base
    const baseGeo = new RoundedBoxGeometry(trayW + 0.24, 0.16, trayD + 0.24, 5, 0.075);
    const base = new THREE.Mesh(baseGeo, oliveMat);
    base.position.y = -0.22;
    base.castShadow = true;
    base.receiveShadow = true;
    shell.add(base);

    // Crisp White Rounded Collar Rim hugging the entire perimeter seamlessly!
    const collarGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.035,
      bevelSegments: 5,
      curveSegments: 16,
    });
    collarGeo.rotateX(Math.PI / 2);
    const collar = new THREE.Mesh(collarGeo, whiteMat);
    collar.position.y = 0.56;
    collar.castShadow = true;
    collar.receiveShadow = true;
    shell.add(collar);

    // Printed Mountain Crest Logo ("Wild Outdoor · ทล.104") cleanly curved on front olive wall
    const lc = document.createElement('canvas');
    lc.width = 256;
    lc.height = 128;
    const lctx = lc.getContext('2d')!;
    lctx.strokeStyle = '#f4f5f0';
    lctx.lineWidth = 6;
    lctx.lineJoin = 'round';
    lctx.beginPath();
    lctx.moveTo(64, 68);
    lctx.lineTo(106, 28);
    lctx.lineTo(132, 54);
    lctx.lineTo(160, 22);
    lctx.lineTo(194, 68);
    lctx.stroke();
    lctx.fillStyle = '#f4f5f0';
    lctx.textAlign = 'center';
    lctx.font = 'italic bold 22px sans-serif';
    lctx.fillText('Wild · ทล.104', 128, 102);
    const logoTex = new THREE.CanvasTexture(lc);
    logoTex.colorSpace = THREE.SRGBColorSpace;
    const logoPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.34),
      new THREE.MeshBasicMaterial({ map: logoTex, transparent: true })
    );
    logoPlate.position.set(0, 0.10, trayD / 2 + 0.18);
    shell.add(logoPlate);

    // Curved Ergonomic Tubular White Swing Handle!
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-hw - 0.02, 0.38, 0.0),
      new THREE.Vector3(-hw - 0.06, 0.28, hd * 0.45),
      new THREE.Vector3(-hw + 0.15, 0.24, hd + 0.22),
      new THREE.Vector3(0, 0.22, hd + 0.26),
      new THREE.Vector3(hw - 0.15, 0.24, hd + 0.22),
      new THREE.Vector3(hw + 0.06, 0.28, hd * 0.45),
      new THREE.Vector3(hw + 0.02, 0.38, 0.0),
    ]);
    const handleMesh = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 32, 0.036, 12, false), whiteMat);
    handleMesh.castShadow = true;
    shell.add(handleMesh);

    // Rounded Chamfered Hinged Open White Insulated Lid tilted behind the cooler!
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.56, -trayD / 2 - 0.12);
    lidPivot.rotation.x = -1.26;
    const lid = new THREE.Mesh(new RoundedBoxGeometry(trayW + 0.32, 0.18, trayD + 0.30, 5, 0.075), whiteMat);
    lid.position.set(0, 0.08, trayD / 2 + 0.12);
    lid.castShadow = true;
    const lidRecess = new THREE.Mesh(
      new RoundedBoxGeometry(trayW - 0.22, 0.05, trayD - 0.22, 4, 0.022),
      new THREE.MeshStandardMaterial({ color: 0xe6e9e2, roughness: 0.34 })
    );
    lidRecess.position.set(0, 0.165, trayD / 2 + 0.12);
    lidPivot.add(lid, lidRecess);
    shell.add(lidPivot);

    // 64 Sparkling Translucent Rounded Crystal Ice Cubes heaped richly inside the olive cooler!
    const iceCubeMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaf8ff,
      roughness: 0.05,
      metalness: 0.04,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const cubeGeo = new RoundedBoxGeometry(0.19, 0.16, 0.19, 3, 0.048);
    for (let i = 0; i < 64; i++) {
      const ix = ((i * 73) % 100) / 100 - 0.5;
      const iz = ((i * 41) % 100) / 100 - 0.5;
      const iceCube = new THREE.Mesh(cubeGeo, iceCubeMat);
      iceCube.position.set(
        ix * (trayW - 0.22),
        0.02 + (i % 4) * 0.055,
        iz * (trayD - 0.18)
      );
      iceCube.rotation.set(i * 0.5, i * 0.85, i * 0.3);
      shell.add(iceCube);
    }
  } else {
    // 3D Home Fridge Interior Cavity (rounded white panels, beveled glass shelf, cool LED strip!)
    const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.26, clearcoat: 0.35 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xcbe8f6, transparent: true, opacity: 0.76, roughness: 0.06, clearcoat: 1.0 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc8d2dc, metalness: 0.9, roughness: 0.18 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });

    const shelf = new THREE.Mesh(new RoundedBoxGeometry(trayW + 0.08, 0.055, trayD + 0.08, 3, 0.015), glassMat);
    shelf.position.y = -0.01;
    shelf.receiveShadow = true;
    const trim = new THREE.Mesh(new RoundedBoxGeometry(trayW + 0.1, 0.06, 0.045, 3, 0.018), chromeMat);
    trim.position.set(0, 0.0, trayD / 2 + 0.04);
    const back = new THREE.Mesh(new RoundedBoxGeometry(trayW + 0.22, wallH + 0.58, 0.12, 4, 0.04), whiteMat);
    back.position.set(0, (wallH + 0.45) / 2, -trayD / 2 - 0.05);
    const left = new THREE.Mesh(new RoundedBoxGeometry(0.12, wallH + 0.58, trayD + 0.18, 4, 0.04), whiteMat);
    left.position.set(-trayW / 2 - 0.05, (wallH + 0.45) / 2, 0);
    const right = new THREE.Mesh(new RoundedBoxGeometry(0.12, wallH + 0.58, trayD + 0.18, 4, 0.04), whiteMat);
    right.position.set(trayW / 2 + 0.05, (wallH + 0.45) / 2, 0);
    const ledBar = new THREE.Mesh(new RoundedBoxGeometry(trayW * 0.78, 0.04, 0.065, 3, 0.015), ledMat);
    ledBar.position.set(0, wallH + 0.34, -trayD / 2 + 0.04);
    shell.add(shelf, trim, back, left, right, ledBar);
  }
  scene.add(shell);

  // Subtle selection highlight ring
  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(0.19, 0.23, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.position.y = 0.025;
  selRing.visible = false;
  scene.add(selRing);

  const itemsGroup = new THREE.Group();
  scene.add(itemsGroup);

  const toWorldX = (px: number) => ((px / COOLER_W) - 0.5) * (trayW - 0.32);
  const toWorldZ = (py: number) => ((py / COOLER_H) - 0.5) * (trayD - 0.26);
  const toPixelX = (wx: number) => Math.round(Math.max(10, Math.min(COOLER_W - 60, ((wx / (trayW - 0.32)) + 0.5) * COOLER_W)));
  const toPixelY = (wz: number) => Math.round(Math.max(10, Math.min(COOLER_H - 60, ((wz / (trayD - 0.26)) + 0.5) * COOLER_H)));

  const meshByUid = new Map<number, THREE.Group>();
  let curItems = items;
  let curSel = selectedUid;

  const rebuildMeshes = () => {
    while (itemsGroup.children.length > 0) itemsGroup.remove(itemsGroup.children[0]);
    meshByUid.clear();
    for (const it of curItems) {
      const m = createConsumableProp3D(it.kind);
      m.scale.setScalar(1.22);
      m.userData = { uid: it.uid };
      m.position.set(toWorldX(it.x + 28), 0.08, toWorldZ(it.y + 28));
      m.rotation.y = it.rot === 90 ? Math.PI / 2 : 0;
      m.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData.uid = it.uid;
        }
      });
      // Generous invisible touch hitbox cylinder so small bottles are super easy to tap on mobile!
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.44, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.18;
      hitMesh.userData.uid = it.uid;
      m.add(hitMesh);
      itemsGroup.add(m);
      meshByUid.set(it.uid, m);
    }
  };
  rebuildMeshes();

  // Raycast 3D drag-and-drop!
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.02);
  const hitPt = new THREE.Vector3();
  let draggingUid: number | null = null;
  let dragOffset = new THREE.Vector3();
  let lastDragPos = new THREE.Vector3();
  const dropBounces = new Map<number, { y: number; vy: number }>();

  const updatePointer = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onDown = (e: PointerEvent) => {
    e.preventDefault();
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(itemsGroup.children, true);
    if (hits.length > 0) {
      const uid = hits[0].object.userData.uid as number | undefined;
      if (uid !== undefined) {
        draggingUid = uid;
        curSel = uid;
        callbacks.onSelect(uid);
        renderer.domElement.setPointerCapture(e.pointerId);
        renderer.domElement.style.cursor = 'grabbing';
        const mesh = meshByUid.get(uid);
        if (mesh && raycaster.ray.intersectPlane(dragPlane, hitPt)) {
          dragOffset.copy(mesh.position).sub(hitPt);
          lastDragPos.copy(mesh.position);
        }
        return;
      }
    }
    curSel = null;
    callbacks.onSelect(null);
  };

  const onMove = (e: PointerEvent) => {
    if (draggingUid === null) return;
    e.preventDefault();
    updatePointer(e);
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.ray.intersectPlane(dragPlane, hitPt)) {
      const mesh = meshByUid.get(draggingUid);
      if (mesh) {
        const halfW = trayW / 2 - 0.18;
        const halfD = trayD / 2 - 0.15;
        const nx = THREE.MathUtils.clamp(hitPt.x + dragOffset.x, -halfW, halfW);
        const nz = THREE.MathUtils.clamp(hitPt.z + dragOffset.z, -halfD, halfD);
        // Physical inertia pendulum lag: bottles tilt slightly backward against drag velocity!
        const vx = (nx - lastDragPos.x);
        const vz = (nz - lastDragPos.z);
        mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, THREE.MathUtils.clamp(-vx * 3.8, -0.32, 0.32), 0.35);
        mesh.rotation.x = THREE.MathUtils.lerp(mesh.rotation.x, THREE.MathUtils.clamp(vz * 3.8, -0.32, 0.32), 0.35);
        lastDragPos.set(nx, 0.24, nz);
        mesh.position.set(nx, 0.24, nz); // lifted cleanly off the ice while dragging!
      }
    }
  };

  const onUp = (e: PointerEvent) => {
    if (draggingUid === null) return;
    const uid = draggingUid;
    draggingUid = null;
    try {
      renderer.domElement.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    renderer.domElement.style.cursor = 'grab';
    const mesh = meshByUid.get(uid);
    if (mesh) {
      mesh.rotation.x = 0;
      mesh.rotation.z = 0;
      dropBounces.set(uid, { y: 0.24, vy: -0.6 }); // physical gravity drop & elastic ice bounce!
      callbacks.onMove(uid, toPixelX(mesh.position.x) - 28, toPixelY(mesh.position.z) - 28);
    }
  };

  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerup', onUp);
  renderer.domElement.addEventListener('pointercancel', onUp);

  let rafId = 0;
  let disposed = false;
  const renderLoop = (ts: number) => {
    if (disposed) return;
    const t = ts * 0.0025;
    // Animate physical gravity drop + damped ice-cube bounce on recently moved bottles!
    for (const [buid, b] of dropBounces.entries()) {
      const m = meshByUid.get(buid);
      if (!m) {
        dropBounces.delete(buid);
        continue;
      }
      b.vy -= 9.8 * 0.016;
      b.y += b.vy * 0.016;
      if (b.y <= 0.08) {
        b.y = 0.08;
        if (Math.abs(b.vy) > 0.35) {
          b.vy = Math.abs(b.vy) * 0.32;
        } else {
          dropBounces.delete(buid);
        }
      }
      m.position.y = b.y;
    }
    if (curSel !== null && meshByUid.has(curSel)) {
      const m = meshByUid.get(curSel)!;
      selRing.visible = true;
      selRing.position.set(m.position.x, 0.025, m.position.z);
      const pulse = 1 + Math.sin(t * 2.2) * 0.08;
      selRing.scale.setScalar(pulse);
    } else {
      selRing.visible = false;
    }
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderLoop);
  };
  rafId = requestAnimationFrame(renderLoop);

  return {
    update: (nextItems, nextSel) => {
      curItems = nextItems;
      curSel = nextSel;
      rebuildMeshes();
    },
    setTopView: (top) => {
      topView = top;
      applyCamPose();
    },
    dispose: () => {
      disposed = true;
      stopResize();
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('pointercancel', onUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose?.();
        }
      });
      envRT.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
