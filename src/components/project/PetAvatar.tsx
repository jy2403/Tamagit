import { useState } from 'react';
import { Image, View, type StyleProp, type ViewStyle } from 'react-native';
import { Pet3DView } from '@/components/Pet3DView';
import { resolveAssetUrl } from '@/lib/cosmetics';
import type { PetItem } from '@/lib/types';
import { colorMascotaPorId, sombras } from '@/estilos';

type PetAvatarProps = {
  pet: {
    id: number;
    name: string;
    bodyColor?: string | null;
    imageUrl?: string | null;
  };
  size?: number;
  shadow?: boolean;
  items?: PetItem[];
  style?: StyleProp<ViewStyle>;
};

export function PetAvatar({ pet, size = 68, shadow = true, items, style }: PetAvatarProps) {
  const color = pet.bodyColor ?? colorMascotaPorId(pet.id).hex;
  const cover = resolveAssetUrl(pet.imageUrl);
  const [failedCover, setFailedCover] = useState<string | null>(null);
  const imageFailed = failedCover === cover;
  const equippedKey = items?.map((entry) => entry.item.id).join(',') ?? '';
  const hasItems = equippedKey.length > 0;

  return (
    <View
      style={[
        shadow ? sombras.suave : null,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: '#FFFFFF',
          overflow: 'hidden',
        },
        style,
      ]}>
      {cover && !imageFailed && !hasItems ? (
        <Image
          key={cover}
          source={{ uri: cover }}
          style={{ width: size, height: size }}
          resizeMode="contain"
          onError={() => setFailedCover(cover)}
        />
      ) : (
        <Pet3DView
          key={`${pet.id}-${color}-${equippedKey}`}
          simple
          camera="portrait"
          bodyColor={color}
          background="#FFFFFF"
          items={items}
          style={{ width: size, height: size }}
        />
      )}
    </View>
  );
}
