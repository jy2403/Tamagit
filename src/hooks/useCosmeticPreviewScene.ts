import { useCallback, useEffect, useRef, useState } from 'react';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { ExpoWebGLRenderingContext } from 'expo-gl';
import { Renderer, THREE } from 'expo-three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { normalizeTransform, SLOT_HEIGHT, toRadians } from '@/lib/cosmetics';
import '@/lib/progressEventPolyfill';
import { applyToonOutline } from '@/lib/toonOutline';
import type { ItemTransform, Slot } from '@/lib/types';
import MODEL_ASSET from '../../assets/tamagit-mascota-base.glb';

if (!(globalThis as { THREE?: unknown }).THREE) {
  (globalThis as { THREE?: unknown }).THREE = THREE;
}

const MODEL_HEIGHT = 1.9;
const ITEM_HEIGHT = 0.45;
const MODEL_FACING = -Math.PI / 2;
const TOON_OPTIONS = {
  tones: [0.35, 1] as [number, number],
  thickness: 0.012,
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

async function loadBaseModel() {
  const asset = Asset.fromModule(MODEL_ASSET);
  await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const buffer = await new File(uri).arrayBuffer();
  const gltf = await new Promise<GLTF>((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', resolve, reject);
  });
  return gltf.scene;
}

async function loadRemoteModel(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const buffer = await response.arrayBuffer();
  const gltf = await new Promise<GLTF>((resolve, reject) => {
    new GLTFLoader().parse(buffer, '', resolve, reject);
  });
  return gltf.scene;
}

function fitToHeight(object: THREE.Object3D, targetHeight: number) {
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

type UseCosmeticPreviewSceneOptions = {
  itemUrl: string | null;
  transform: ItemTransform;
  slot: Slot;
  yawRef: React.MutableRefObject<number>;
  distRef: React.MutableRefObject<number>;
  background?: string;
};

export function useCosmeticPreviewScene({
  itemUrl,
  transform,
  slot,
  yawRef,
  distRef,
  background = '#EDEDF0',
}: UseCosmeticPreviewSceneOptions) {
  const rafRef = useRef<number | null>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const itemRef = useRef<THREE.Object3D | null>(null);
  const itemGradientRef = useRef<THREE.Texture | null>(null);
  const baseGradientRef = useRef<THREE.Texture | null>(null);
  const loadedUrlRef = useRef<string | null>(null);
  const itemUrlRef = useRef(itemUrl);
  const transformRef = useRef(normalizeTransform(transform));
  const slotRef = useRef(slot);
  const cancelledRef = useRef(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    itemUrlRef.current = itemUrl;
    transformRef.current = normalizeTransform(transform);
    slotRef.current = slot;
  }, [itemUrl, transform, slot]);

  const clearItem = useCallback(() => {
    if (itemRef.current) {
      itemRef.current.parent?.remove(itemRef.current);
      disposeObject(itemRef.current);
      itemRef.current = null;
    }
    itemGradientRef.current?.dispose();
    itemGradientRef.current = null;
    loadedUrlRef.current = null;
  }, []);

  const cleanup = useCallback(() => {
    cancelledRef.current = true;
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    clearItem();
    if (groupRef.current) {
      disposeObject(groupRef.current);
      groupRef.current = null;
    }
    baseGradientRef.current?.dispose();
    baseGradientRef.current = null;
    if (rendererRef.current) {
      rendererRef.current.dispose();
      rendererRef.current = null;
    }
  }, [clearItem]);

  const onContextCreate = useCallback(
    async (gl: ExpoWebGLRenderingContext) => {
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
      scene.add(new THREE.AmbientLight(0xffffff, 0.4));

      const key = new THREE.DirectionalLight(0xffffff, 2.6);
      key.position.set(2, 3, 4);
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xffffff, 0.8);
      fill.position.set(-3, 2, -2);
      scene.add(fill);

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      const lookAtY = MODEL_HEIGHT * 0.5;
      camera.position.set(0, lookAtY + 0.2, distRef.current);
      camera.lookAt(0, lookAtY, 0);

      let base: THREE.Object3D;
      try {
        base = await loadBaseModel();
      } catch {
        return;
      }
      if (cancelledRef.current) {
        disposeObject(base);
        return;
      }

      const group = new THREE.Group();
      group.add(base);
      fitToHeight(base, MODEL_HEIGHT);
      baseGradientRef.current = applyToonOutline(base, {
        ...TOON_OPTIONS,
        materialColors: { 'Material.002': 0x000000 },
      });
      group.rotation.y = MODEL_FACING + yawRef.current;
      scene.add(group);
      groupRef.current = group;

      const ensureItem = async () => {
        const url = itemUrlRef.current;
        if (!url) {
          clearItem();
          setLoadError(null);
          return;
        }
        if (loadedUrlRef.current === url) return;
        const previous = itemRef.current;
        itemRef.current = null;
        loadedUrlRef.current = url;
        if (previous) {
          previous.parent?.remove(previous);
          disposeObject(previous);
        }
        itemGradientRef.current?.dispose();
        itemGradientRef.current = null;
        try {
          const object = await loadRemoteModel(url);
          if (cancelledRef.current) {
            disposeObject(object);
            return;
          }
          fitToHeight(object, ITEM_HEIGHT);
          const holder = new THREE.Group();
          holder.add(object);
          itemGradientRef.current = applyToonOutline(object, TOON_OPTIONS);
          itemRef.current = holder;
          loadedUrlRef.current = url;
          group.add(holder);
          setLoadError(null);
        } catch (error) {
          loadedUrlRef.current = url;
          setLoadError(error instanceof Error ? error.message : 'No se pudo cargar el GLB');
        }
      };

      const clock = new THREE.Clock();
      const loop = () => {
        if (cancelledRef.current) return;
        rafRef.current = requestAnimationFrame(loop);

        if (itemUrlRef.current !== loadedUrlRef.current) {
          void ensureItem();
        }

        const current = transformRef.current;
        if (itemRef.current) {
          const defaultY = SLOT_HEIGHT[slotRef.current];
          itemRef.current.position.set(
            current.position[0],
            current.position[1] || defaultY,
            current.position[2]
          );
          itemRef.current.rotation.set(...toRadians(current.rotation));
          itemRef.current.scale.set(...current.scale);
        }

        const elapsed = clock.getElapsedTime();
        group.rotation.y = MODEL_FACING + yawRef.current;
        group.position.y = Math.sin(elapsed * 2) * 0.006;

        camera.position.z = distRef.current;
        camera.lookAt(0, lookAtY, 0);
        renderer.render(scene, camera);
        gl.endFrameEXP();
      };

      rafRef.current = requestAnimationFrame(loop);
    },
    [background, clearItem, distRef, yawRef]
  );

  return { onContextCreate, cleanup, loadError };
}
