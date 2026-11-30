import { useEffect, useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { GLView } from 'expo-gl';
import { usePet3DScene } from '@/hooks/usePet3DScene';
import { usePetControls } from '@/hooks/usePetControls';
import type { CaptureRef } from '@/lib/covers';
import type { PetItem } from '@/lib/types';

type Pet3DViewProps = {
  species?: string;
  style?: StyleProp<ViewStyle>;
  simple?: boolean;
  autoRotate?: boolean;
  idle?: boolean;
  backdrop?: 'none' | 'egg';
  camera?: 'full' | 'portrait';
  bodyColor?: string | null;
  background?: string;
  items?: PetItem[];
  captureRef?: CaptureRef;
};

export function Pet3DView({
  style,
  simple = false,
  autoRotate,
  idle = false,
  backdrop = 'none',
  camera = 'full',
  bodyColor,
  background,
  items,
  captureRef,
}: Pet3DViewProps) {
  const glRef = useRef<GLView | null>(null);
  const yawRef = useRef(0);
  const distRef = useRef(backdrop === 'egg' ? 4.3 : 3.2);
  const backgroundColor =
    background ?? (camera === 'portrait' ? '#F1EFF8' : simple ? '#EDEDF0' : '#F4F4F6');

  const { onContextCreate, cleanup } = usePet3DScene({
    simple,
    yawRef,
    distRef,
    autoRotate,
    idle,
    backdrop,
    camera,
    bodyColor,
    background: backgroundColor,
    items,
  });
  const panResponder = usePetControls(yawRef, distRef, !simple);

  useEffect(() => {
    if (!captureRef) return;
    captureRef.current = async () => {
      const gl = glRef.current;
      if (!gl) return null;
      const snapshot = await gl.takeSnapshotAsync({ format: 'png', compress: 0.85 });
      return snapshot.localUri ?? snapshot.uri ?? null;
    };
    return () => {
      captureRef.current = null;
    };
  }, [captureRef]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return (
    <View
      style={[{ overflow: 'hidden', backgroundColor }, style]}
      {...(simple ? {} : panResponder.panHandlers)}>
      <GLView ref={glRef} style={{ flex: 1 }} onContextCreate={onContextCreate} />
    </View>
  );
}
