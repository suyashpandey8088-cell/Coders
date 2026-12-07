/**
 * Tiny localStorage-backed session store for the demo (no backend DB).
 * Backed by useSyncExternalStore so SSR/hydration stay consistent.
 */

export const STORAGE_KEY = "pm-last-analysis";

export interface SavedSession {
  payload: unknown;
  isSample: boolean;
  result: import("./types").AnalysisResult;
}

const listeners = new Set<() => void>();

export function subscribeSession(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function notify() {
  for (const cb of listeners) cb();
}

export function readSessionRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function parseSession(raw: string | null): SavedSession | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as SavedSession;
    return s?.result && s?.payload ? s : null;
  } catch {
    return null;
  }
}

export function writeSession(session: SavedSession) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* quota — demo still works from the in-memory render */
  }
  notify();
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  notify();
}
