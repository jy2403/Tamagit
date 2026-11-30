import type { MutableRefObject } from 'react';
import { File } from 'expo-file-system';
import { apiFetch } from '@/lib/api';
import { resolveAssetUrl } from '@/lib/cosmetics';
import type { Asset } from '@/lib/types';

export type CaptureRef = MutableRefObject<(() => Promise<string | null>) | null>;

export async function captureBase64(ref?: CaptureRef | null): Promise<string | null> {
  const uri = await ref?.current?.();
  if (!uri) return null;
  return new File(uri).base64();
}

export async function uploadImageAsset(
  token: string,
  name: string,
  base64: string,
  mimeType = 'image/png'
): Promise<string | null> {
  const asset = await apiFetch<Asset>('/assets', {
    token,
    method: 'POST',
    body: {
      name,
      kind: 'cover',
      data: base64,
      mimeType,
    },
  });
  return resolveAssetUrl(asset.url);
}

export async function uploadPngCover(
  token: string,
  name: string,
  base64: string
): Promise<string | null> {
  return uploadImageAsset(token, name, base64, 'image/png');
}
