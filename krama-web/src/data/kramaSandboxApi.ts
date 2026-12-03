const API_BASE_STORAGE_KEY = 'krama_api_base_url_v1';

export function getApiBaseUrl(): string {
  try {
    const custom = localStorage.getItem(API_BASE_STORAGE_KEY);
    if (custom && custom.trim()) return custom.trim().replace(/\/+$/, '');
  } catch {
    // ignore storage access issues
  }
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE_URL;
  if (envUrl && envUrl.trim()) return envUrl.trim().replace(/\/+$/, '');
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.workers.dev')) {
    return '';
  }
  return 'https://krama.anagatam.workers.dev';
}

export function setApiBaseUrl(url: string): string {
  const cleaned = url.trim().replace(/\/+$/, '');
  try {
    if (cleaned) localStorage.setItem(API_BASE_STORAGE_KEY, cleaned);
    else localStorage.removeItem(API_BASE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
  return cleaned;
}

export function apiUrl(path: string): string {
  const base = getApiBaseUrl();
  if (!base) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export async function checkLiveBackendHealth(): Promise<{ online: boolean; version?: string; url: string }> {
  const target = apiUrl('/health');
  try {
    const resp = await fetch(target, { method: 'GET' });
    const ctype = resp.headers.get('content-type') || '';
    if (!resp.ok || !ctype.includes('application/json')) {
      return { online: false, url: getApiBaseUrl() || 'same-origin' };
    }
    const data = await resp.json();
    if (data?.service === 'krama-saas' || data?.status === 'ok') {
      return { online: true, version: data.version, url: getApiBaseUrl() || 'same-origin' };
    }
    return { online: false, url: getApiBaseUrl() || 'same-origin' };
  } catch {
    return { online: false, url: getApiBaseUrl() || 'same-origin' };
  }
}

export async function safeFetchJson(
  path: string,
  init?: RequestInit
): Promise<{ ok: true; data: any } | { ok: false; unavailable: boolean; detail: string; status?: number }> {
  try {
    const resp = await fetch(apiUrl(path), { credentials: 'include', ...init });
    const ctype = resp.headers.get('content-type') || '';
    if (!ctype.includes('application/json')) {
      return { ok: false, unavailable: true, status: resp.status, detail: `Backend API unavailable (${resp.status})` };
    }
    const data = await resp.json();
    if (!resp.ok) {
      return { ok: false, unavailable: false, status: resp.status, detail: data?.detail || JSON.stringify(data) };
    }
    return { ok: true, data };
  } catch {
    return { ok: false, unavailable: true, detail: 'Backend API unreachable' };
  }
}
