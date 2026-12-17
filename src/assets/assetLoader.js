import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Drop-in custom asset loader.
 * Place `.glb` files in `public/assets/` (e.g. `public/assets/golf_cart.glb`)
 * and register them in `ASSET_MANIFEST` to automatically replace procedural meshes.
 */
export const ASSET_MANIFEST = {
  golfCart: '/assets/golf_cart.glb',
  customMinaret: '/assets/minaret.glb',
  customShopProp: '/assets/shop_prop.glb',
};

const gltfLoader = new GLTFLoader();

/**
 * Attempts to load an optional GLB asset. Returns null silently if the file
 * has not been provided yet so the game runs seamlessly with procedural meshes.
 */
export async function tryLoadGLB(url, targetHeight = null) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return null;

    const gltf = await gltfLoader.loadAsync(url);
    const root = gltf.scene;
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    if (targetHeight) {
      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      box.getSize(size);
      if (size.y > 0.001) {
        const s = targetHeight / size.y;
        root.scale.multiplyScalar(s);
      }
    }

    return root;
  } catch {
    return null;
  }
}
