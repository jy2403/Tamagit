import { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { GLView } from 'expo-gl';
import { useCosmeticPreviewScene } from '@/hooks/useCosmeticPreviewScene';
import { ZoomBar } from '@/components/clay/ZoomBar';
import { usePetControls } from '@/hooks/usePetControls';
import type { CaptureRef } from '@/lib/covers';
import type { ItemTransform, Slot } from '@/lib/types';

type CosmeticPreview3DProps = {
  itemUrl: string | null;
  transform: ItemTransform;
  slot: Slot;
  background?: string;
  style?: StyleProp<ViewStyle>;
  captureRef?: CaptureRef;
};

export function CosmeticPreview3D({
  itemUrl,
  transform,
  slot,
  background = '#EDEDF0',
  style,
  captureRef,
}: CosmeticPreview3DProps) {
  const glRef = useRef<GLView | null>(null);
  const yawRef = useRef(0);
  const distRef = useRef(3.4);
  const [zoom, setZoom] = useState(3.4);
  const handleZoom = useCallback((next: number) => {
    distRef.current = next;
    setZoom(next);
  }, []);

  const { onContextCreate, cleanup, loadError } = useCosmeticPreviewScene({
    itemUrl,
    transform,
    slot,
    yawRef,
    distRef,
    background,
  });
  const panResponder = usePetControls(yawRef, distRef, true);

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
      style={[{ overflow: 'hidden', backgroundColor: background }, style]}
      {...panResponder.panHandlers}>
      <GLView ref={glRef} style={{ flex: 1 }} onContextCreate={onContextCreate} />
      <ZoomBar value={zoom} onChange={handleZoom} />
      {loadError ? (
        <View
          style={{
            position: 'absolute',
            left: 12,
            right: 12,
            bottom: 12,
            backgroundColor: 'rgba(180,35,24,0.92)',
            borderRadius: 12,
            padding: 10,
          }}>
          <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
            No se pudo cargar el modelo: {loadError}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
