import * as THREE from 'three';
import { COOLER_H, COOLER_W, CoolerPlacedItem } from './CoolerOrganizer';
import { createConsumableProp3D } from '../world/ConsumableProps3D';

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

  const width = Math.min(580, Math.max(300, host.clientWidth || 540));
  const height = 310;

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

  // Lightweight Procedural Studio Softbox Environment Map -> gleaming glass bottles, beer caps & chrome trim!
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(mode === 'fridge' ? 0xdbeafe : 0xfff7e6);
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
  scene.environmentIntensity = 0.85;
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
      camera.position.set(0, 2.05, 2.25);
      camera.lookAt(0, 0.08, -0.05);
    }
  };
  applyCamPose();

  // Commercial-grade 3-point studio lighting with crisp 1024px soft shadows!
  const hemi = new THREE.HemisphereLight(mode === 'fridge' ? 0xf0f9ff : 0xfff8eb, 0x2c3440, 0.82);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.25);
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
  const wallH = mode === 'fridge' ? 0.68 : 0.44;

  // Build real 3D Insulated Cooler OR Home Fridge Shell
  const shell = new THREE.Group();
  if (mode === 'cooler') {
    const outerMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.36, metalness: 0.08 });
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.28 });
    const iceMat = new THREE.MeshStandardMaterial({ color: 0xd9f2ff, roughness: 0.16, metalness: 0.12 });

    // Base & gleaming crushed-ice floor
    const floor = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.18, 0.12, trayD + 0.18), outerMat);
    floor.position.y = -0.06;
    floor.receiveShadow = true;
    const iceBed = new THREE.Mesh(new THREE.BoxGeometry(trayW, 0.04, trayD), iceMat);
    iceBed.position.y = 0.0;
    iceBed.receiveShadow = true;
    shell.add(floor, iceBed);

    // 4 insulated walls
    const back = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.18, wallH, 0.1), outerMat);
    back.position.set(0, wallH / 2, -trayD / 2 - 0.04);
    const front = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.18, wallH * 0.72, 0.09), outerMat);
    front.position.set(0, wallH * 0.36, trayD / 2 + 0.04);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, wallH, trayD + 0.18), outerMat);
    left.position.set(-trayW / 2 - 0.04, wallH / 2, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.1, wallH, trayD + 0.18), outerMat);
    right.position.set(trayW / 2 + 0.04, wallH / 2, 0);
    const rimBack = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.2, 0.045, 0.13), innerMat);
    rimBack.position.set(0, wallH + 0.01, -trayD / 2 - 0.04);
    shell.add(back, front, left, right, rimBack);

    // Hinged open insulated lid tilted behind cooler
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, wallH, -trayD / 2 - 0.06);
    lidPivot.rotation.x = -1.18;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.2, 0.08, trayD + 0.18), innerMat);
    lid.position.set(0, 0.04, trayD / 2 + 0.05);
    lidPivot.add(lid);
    shell.add(lidPivot);
  } else {
    // 3D Home Fridge Interior Cavity (brushed white body, tempered glass shelf, cool LED strip!)
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.28, metalness: 0.1 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xcbe8f6, transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xb8c2cc, metalness: 0.85, roughness: 0.22 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff });

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.08, 0.05, trayD + 0.08), glassMat);
    shelf.position.y = -0.01;
    shelf.receiveShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.1, 0.055, 0.04), chromeMat);
    trim.position.set(0, 0.0, trayD / 2 + 0.04);
    const back = new THREE.Mesh(new THREE.BoxGeometry(trayW + 0.2, wallH + 0.55, 0.1), whiteMat);
    back.position.set(0, (wallH + 0.45) / 2, -trayD / 2 - 0.05);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, wallH + 0.55, trayD + 0.16), whiteMat);
    left.position.set(-trayW / 2 - 0.05, (wallH + 0.45) / 2, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.1, wallH + 0.55, trayD + 0.16), whiteMat);
    right.position.set(trayW / 2 + 0.05, (wallH + 0.45) / 2, 0);
    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(trayW * 0.78, 0.035, 0.06), ledMat);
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
      m.scale.setScalar(1.18);
      m.userData = { uid: it.uid };
      m.position.set(toWorldX(it.x + 28), 0.02, toWorldZ(it.y + 28));
      m.rotation.y = it.rot === 90 ? Math.PI / 2 : 0;
      m.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          child.userData.uid = it.uid;
        }
      });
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
        mesh.position.x = THREE.MathUtils.clamp(hitPt.x + dragOffset.x, -halfW, halfW);
        mesh.position.z = THREE.MathUtils.clamp(hitPt.z + dragOffset.z, -halfD, halfD);
        mesh.position.y = 0.24; // lifted cleanly off the ice while dragging!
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
      mesh.position.y = 0.02;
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
