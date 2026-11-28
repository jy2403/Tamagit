import { API_URL } from '@/lib/api';
import type { Asset, Item, ItemTransform, PetItem, Slot, Vec3 } from '@/lib/types';

export const SLOT_LABELS: Record<Slot, string> = {
  HEAD: 'Cabeza',
  BODY: 'Cuerpo',
  LEGS: 'Patas',
};

export const SLOT_ORDER: Slot[] = ['HEAD', 'BODY', 'LEGS'];

export const SLOT_HEIGHT: Record<Slot, number> = {
  HEAD: 1.55,
  BODY: 0.95,
  LEGS: 0.25,
};

export const DEFAULT_TRANSFORM: ItemTransform = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
};

function toNumber(value: unknown, fallback: number): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toVec3(value: unknown, fallback: Vec3): Vec3 {
  if (!Array.isArray(value) || value.length < 3) return [...fallback] as Vec3;
  return [
    toNumber(value[0], fallback[0]),
    toNumber(value[1], fallback[1]),
    toNumber(value[2], fallback[2]),
  ];
}

export function normalizeTransform(input: unknown): ItemTransform {
  const raw = input && typeof input === 'object' ? (input as Partial<ItemTransform>) : {};
  return {
    position: toVec3(raw.position, DEFAULT_TRANSFORM.position),
    rotation: toVec3(raw.rotation, DEFAULT_TRANSFORM.rotation),
    scale: toVec3(raw.scale, DEFAULT_TRANSFORM.scale),
  };
}

export function toDegrees(radians: Vec3): Vec3 {
  return [(radians[0] * 180) / Math.PI, (radians[1] * 180) / Math.PI, (radians[2] * 180) / Math.PI];
}

export function toRadians(degrees: Vec3): Vec3 {
  return [(degrees[0] * Math.PI) / 180, (degrees[1] * Math.PI) / 180, (degrees[2] * Math.PI) / 180];
}

export function resolveAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url) || url.startsWith('data:') || url.startsWith('file:')) {
    return url;
  }
  return `${API_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function itemModelUrl(item?: Item | null): string | null {
  if (!item) return null;
  return resolveAssetUrl(item.modelUrl ?? item.asset?.modelUrl ?? item.asset?.url ?? null);
}

export function assetModelUrl(asset?: Asset | null): string | null {
  if (!asset) return null;
  return resolveAssetUrl(asset.modelUrl ?? asset.url ?? null);
}

export function equippedBySlot(items?: PetItem[] | null): Partial<Record<Slot, PetItem>> {
  const result: Partial<Record<Slot, PetItem>> = {};
  for (const entry of items ?? []) {
    if (!entry?.equipped) continue;
    const slot = entry.item?.slot;
    if (slot) result[slot] = entry;
  }
  return result;
}

export function isEquipped(items: PetItem[] | undefined | null, itemId: number): boolean {
  return Boolean(items?.some((entry) => entry.itemId === itemId && entry.equipped));
}

export function formatPrice(price: number): string {
  return `${price} monedas`;
}

export function describeUnlock(item: Item): string {
  if (item.unlockType === 'FREE') return 'Gratis';
  if (item.unlockType === 'LANGUAGE') {
    return item.requiredLanguage
      ? `Solo proyectos en ${item.requiredLanguage}`
      : 'Bloqueado por lenguaje';
  }
  return formatPrice(item.price);
}
