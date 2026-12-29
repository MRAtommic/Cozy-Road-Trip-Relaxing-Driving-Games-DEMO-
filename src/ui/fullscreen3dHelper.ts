import * as THREE from 'three';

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
