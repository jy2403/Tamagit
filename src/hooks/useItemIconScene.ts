import { useCallback, useRef } from 'react';
import { ExpoWebGLRenderingContext } from 'expo-gl';
import { Renderer, THREE } from 'expo-three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { normalizeTransform } from '@/lib/cosmetics';
import '@/lib/progressEventPolyfill';
import { applyToonOutline } from '@/lib/toonOutline';
import type { ItemTransform } from '@/lib/types';

if (!(globalThis as { THREE?: unknown }).THREE) {
  (globalThis as { THREE?: unknown }).THREE = THREE;
}

const TOON_OPTIONS = {
  tones: [0.35, 1] as [number, number],
  thickness: 0.01,
  outlineColor: 0x000000,
};

function disposeObject(object: THREE.Object3D | null) {
  object?.traverse((child) => {
    const mesh = child as THREE.Mesh;
    mesh.geometry?.dispose();
    const material = mesh.material;
    if (Array.isArray(material)) {
      material.forEach((item) => item.dispose());
    } else {
      material?.dispose();
    }
  });
}

async function loadModel(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  const gltf = await new Promise<GLTF>((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', resolve, reject);
  });
  return gltf.scene;
}

function fit(object: THREE.Object3D, targetHeight: number) {
  const box = new THREE.Box3().setFromObject(object);
  const size = new THREE.Vector3();
  box.getSize(size);
  object.scale.multiplyScalar(targetHeight / (size.y || 1));
  box.setFromObject(object);
  const center = new THREE.Vector3();
  box.getCenter(center);
  object.position.x -= center.x;
  object.position.z -= center.z;
  object.position.y -= box.min.y;
}

type UseItemIconSceneOptions = {
  itemUrl: string | null;
  transform: ItemTransform;
  background?: string;
  autoRotate?: boolean;
};

export function useItemIconScene({
  itemUrl,
  transform,
  background = '#F1EFF8',
  autoRotate = true,
}: UseItemIconSceneOptions) {
  const rafRef = useRef<number | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const holderRef = useRef<THREE.Group | null>(null);
  const gradientRef = useRef<THREE.Texture | null>(null);
  const cancelledRef = useRef(false);

  const cleanup = useCallback(() => {
    cancelledRef.current = true;
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    holderRef.current?.parent?.remove(holderRef.current);
    disposeObject(holderRef.current);
    holderRef.current = null;
    gradientRef.current?.dispose();
    gradientRef.current = null;
    if (rendererRef.current) {
      rendererRef.current.dispose();
      rendererRef.current = null;
    }
  }, []);

  const onContextCreate = useCallback(
    async (gl: ExpoWebGLRenderingContext) => {
      if (!itemUrl) return;
      cancelledRef.current = false;
      const width = gl.drawingBufferWidth;
      const height = gl.drawingBufferHeight;

      const renderer = new Renderer({ gl });
      renderer.setSize(width, height);
      renderer.setClearColor(new THREE.Color(background), 1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NoToneMapping;
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(background);
      scene.add(new THREE.AmbientLight(0xffffff, 0.65));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(2, 3, 4);
      scene.add(key);

      const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
      camera.position.set(0, 0.62, 2.6);
      camera.lookAt(0, 0.5, 0);

      let object: THREE.Object3D;
      try {
        object = await loadModel(itemUrl);
      } catch {
        return;
      }
      if (cancelledRef.current) {
        disposeObject(object);
        return;
      }

      const currentTransform = normalizeTransform(transform);
      fit(object, 1);
      gradientRef.current = applyToonOutline(object, TOON_OPTIONS);
      const holder = new THREE.Group();
      holder.add(object);
      holder.rotation.set(
        (currentTransform.rotation[0] * Math.PI) / 180,
        (currentTransform.rotation[1] * Math.PI) / 180,
        (currentTransform.rotation[2] * Math.PI) / 180
      );
      holder.scale.set(...currentTransform.scale);
      scene.add(holder);
      holderRef.current = holder;

      const clock = new THREE.Clock();
      const baseYaw = holder.rotation.y;
      const loop = () => {
        if (cancelledRef.current) return;
        rafRef.current = requestAnimationFrame(loop);
        if (autoRotate) holder.rotation.y = baseYaw + clock.getElapsedTime() * 0.6;
        renderer.render(scene, camera);
        gl.endFrameEXP();
      };
      rafRef.current = requestAnimationFrame(loop);
    },
    [autoRotate, background, itemUrl, transform]
  );

  return { onContextCreate, cleanup };
}
