import * as THREE from 'three';

let sharedActivityRenderer: THREE.WebGLRenderer | null = null;

export interface ActivityRendererOptions {
  exposure?: number;
  shadows?: boolean;
  cursor?: string;
  touchAction?: string;
}

/**
 * Acquires the single shared WebGLRenderer for fullscreen 3D activities.
 * Guarantees the entire app only ever uses 2 WebGL contexts total
 * (main 3D world canvas + 1 reusable overlay activity renderer), completely eliminating
 * "Too many active WebGL contexts" / context-loss black screens on mobile & desktop!
 */
export function acquireActivityRenderer(
  host: HTMLElement,
  opts: ActivityRendererOptions = {}
): THREE.WebGLRenderer {
  host.innerHTML = '';
  const w = Math.max(240, host.clientWidth || window.innerWidth);
  const h = Math.max(180, host.clientHeight || window.innerHeight);

  if (!sharedActivityRenderer) {
    sharedActivityRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    sharedActivityRenderer.outputColorSpace = THREE.SRGBColorSpace;
    sharedActivityRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    sharedActivityRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    sharedActivityRenderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  sharedActivityRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  sharedActivityRenderer.setSize(w, h, false);
  sharedActivityRenderer.toneMappingExposure = opts.exposure ?? 1.08;
  sharedActivityRenderer.shadowMap.enabled = opts.shadows !== false;
  sharedActivityRenderer.shadowMap.needsUpdate = true;
  sharedActivityRenderer.setClearColor(0x000000, 0);
  sharedActivityRenderer.clear();

  const canvas = sharedActivityRenderer.domElement;
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';
  canvas.style.borderRadius = '0';
  canvas.style.touchAction = opts.touchAction ?? 'auto';
  canvas.style.cursor = opts.cursor ?? 'default';
  host.appendChild(canvas);
  return sharedActivityRenderer;
}

/**
 * Releases the shared renderer from a host without destroying the underlying WebGL context.
 * Passing `host` prevents a stale unmount from detaching a newly mounted activity.
 */
export function releaseActivityRenderer(renderer: THREE.WebGLRenderer, host?: HTMLElement): void {
  if (!host || renderer.domElement.parentElement === host) {
    renderer.domElement.remove();
  }
  renderer.renderLists?.dispose();
}

/**
 * Binds a Three.js WebGLRenderer + PerspectiveCamera inside a fullscreen 3D activity host
 * so it ALWAYS fills 100% of the viewport cleanly across PC, mobile portrait & mobile landscape!
 */
export function bindFullscreen3DResize(
  host: HTMLElement,
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera
): () => void {
  const apply = () => {
    const w = Math.max(240, host.clientWidth || window.innerWidth);
    const h = Math.max(180, host.clientHeight || window.innerHeight);
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.objectFit = 'cover';
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  apply();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
  ro?.observe(host);
  window.addEventListener('resize', apply);
  return () => {
    ro?.disconnect();
    window.removeEventListener('resize', apply);
  };
}
