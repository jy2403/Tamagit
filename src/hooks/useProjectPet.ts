import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { cancelHungerReminder, scheduleHungerReminder } from '@/lib/hungerReminders';
import type { ProjectPet } from '@/lib/types';

export function useProjectPet(projectId: string) {
  const { token } = useAuth();
  const [pet, setPet] = useState<ProjectPet | null>(null);
  const [loading, setLoading] = useState(true);
  const lastPetId = useRef<number | null>(null);

  const reload = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await apiFetch<ProjectPet>(`/projects/${projectId}/pet`, { token });
      setPet(data);
    } catch {
      setPet(null);
    } finally {
      setLoading(false);
    }
  }, [token, projectId]);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      let cancelled = false;
      setLoading(true);
      apiFetch<ProjectPet>(`/projects/${projectId}/pet`, { token })
        .then((data) => {
          if (!cancelled) setPet(data);
        })
        .catch(() => {
          if (!cancelled) setPet(null);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [token, projectId])
  );

  // Every pet change on this screen (load, reload, feed, rename, colors, create)
  // reschedules the hunger reminders; hiding or deleting it (pet becomes null) cancels them.
  useEffect(() => {
    const current = pet?.pet ?? null;
    if (current) {
      lastPetId.current = current.id;
      scheduleHungerReminder(current, pet!.project.name).catch(() => {});
    } else if (pet && lastPetId.current !== null) {
      const petId = lastPetId.current;
      lastPetId.current = null;
      void cancelHungerReminder(petId);
    }
  }, [pet]);

  return { pet, setPet, loading, reload };
}
