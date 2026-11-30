const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://tama-git-backend.vercel.app';

type ApiOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
};

function humanMessage(value: unknown): string | null {
  if (typeof value === 'string') return value.trim() || null;
  if (Array.isArray(value)) {
    const parts = value.map(humanMessage).filter(Boolean);
    return parts.length ? parts.join(', ') : null;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const key of ['message', 'error', 'details', 'description']) {
      const found = humanMessage(record[key]);
      if (found) return found;
    }
    try {
      const json = JSON.stringify(value);
      return json && json !== '{}' ? json : null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    const message =
      res.status === 413
        ? 'El archivo es demasiado pesado. Comprime la imagen y vuelve a intentarlo.'
        : (humanMessage(data) ?? `Error ${res.status}`);
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export function buildLoginUrl(redirectUri: string): string {
  return `${API_URL}/auth/github/login?redirect_uri=${encodeURIComponent(redirectUri)}`;
}

export { API_URL };
