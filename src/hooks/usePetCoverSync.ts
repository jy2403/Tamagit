import { useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { captureBase64, uploadPngCover, type CaptureRef } from '@/lib/covers';

type PetCoverSyncOptions = {
  petId?: number | null;
  captureRef?: CaptureRef | null;
  lookKey: string;
  color?: string | null;
  enabled?: boolean;
};

export function usePetCoverSync({
  petId,
  captureRef,
  lookKey,
  color,
  enabled = true,
}: PetCoverSyncOptions) {
  const { token } = useAuth();
  const busyRef = useRef(false);
  const lastKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || !token || !petId || !captureRef) return;
    const key = `${petId}|${lookKey}|${color ?? ''}`;
    if (lastKeyRef.current === key || busyRef.current) return;

    const timer = setTimeout(() => {
      if (busyRef.current || lastKeyRef.current === key) return;
      busyRef.current = true;
      void (async () => {
        try {
          await new Promise((resolve) => setTimeout(resolve, 500));
          const base64 = await captureBase64(captureRef);
          if (!base64) return;
          const url = await uploadPngCover(token, `mascota-${petId}-${Date.now()}.png`, base64);
          if (!url) return;
          await apiFetch(`/pets/${petId}`, {
            token,
            method: 'PATCH',
            body: { imageUrl: url },
          });
          lastKeyRef.current = key;
        } catch {
          return;
        } finally {
          busyRef.current = false;
        }
      })();
    }, 700);

    return () => clearTimeout(timer);
  }, [captureRef, color, enabled, lookKey, petId, token]);
}
