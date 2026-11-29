import { useEffect, useState } from 'react';
import { Image, View, type ImageStyle, type StyleProp, type ViewStyle } from 'react-native';
import { GLView } from 'expo-gl';
import { useItemIconScene } from '@/hooks/useItemIconScene';
import { normalizeTransform, resolveAssetUrl } from '@/lib/cosmetics';
import type { ItemTransform } from '@/lib/types';

export type ItemCoverData = {
  imageUrl?: string | null;
  modelUrl?: string | null;
  asset?: { modelUrl?: string | null; url?: string | null } | null;
  transform?: ItemTransform | null;
  slot?: string | null;
};

type ItemCoverProps = {
  item: ItemCoverData;
  size?: number;
  style?: StyleProp<ViewStyle>;
  background?: string;
  autoRotate?: boolean;
};

export function ItemCover({
  item,
  size = 48,
  style,
  background = '#F1EFF8',
  autoRotate = true,
}: ItemCoverProps) {
  const [failedCover, setFailedCover] = useState<string | null>(null);
  const cover = resolveAssetUrl(item.imageUrl);
  const modelUrl = resolveAssetUrl(
    item.modelUrl ?? item.asset?.modelUrl ?? item.asset?.url ?? null
  );
  const { onContextCreate, cleanup } = useItemIconScene({
    itemUrl: cover && failedCover !== cover ? null : modelUrl,
    transform: normalizeTransform(item.transform),
    background,
    autoRotate,
  });

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup, modelUrl]);

  if (cover && failedCover !== cover) {
    return (
      <Image
        key={cover}
        source={{ uri: cover }}
        style={[{ width: size, height: size }, style] as StyleProp<ImageStyle>}
        resizeMode="contain"
        onError={() => setFailedCover(cover)}
        accessibilityLabel={`Portada de ${item.slot ?? 'prenda'}`}
      />
    );
  }

  if (!modelUrl) {
    return (
      <View
        style={[
          { width: size, height: size, borderRadius: size / 4, backgroundColor: background },
          style,
        ]}
        accessibilityLabel="Prenda sin modelo disponible"
      />
    );
  }

  return (
    <View
      style={[
        { width: size, height: size, overflow: 'hidden', backgroundColor: background },
        style,
      ]}>
      <GLView key={modelUrl} style={{ flex: 1 }} onContextCreate={onContextCreate} />
    </View>
  );
}
