import { SESSION_STORAGE_KEY, STORAGE_KEY, STORE_VERSION } from '@/config/constants';
import { createSeedStore } from '@/data/seedData';
import type { CivicPulseStoreData, UserSession } from '@/types';

export function isValidStoreData(raw: unknown): raw is CivicPulseStoreData {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<CivicPulseStoreData>;
  return (
    typeof candidate.version === 'number' &&
    Array.isArray(candidate.complaints) &&
    Array.isArray(candidate.notifications) &&
    Array.isArray(candidate.automationRules) &&
    Array.isArray(candidate.automationLogs) &&
    !!candidate.aiConfig &&
    typeof candidate.nextSequenceNumber === 'number'
  );
}

export function loadStoreData(): CivicPulseStoreData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedStore();
      saveStoreData(seeded);
      return seeded;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidStoreData(parsed) || parsed.version !== STORE_VERSION) {
      const seeded = createSeedStore();
      saveStoreData(seeded);
      return seeded;
    }
    return parsed;
  } catch {
    return createSeedStore();
  }
}

export function saveStoreData(data: CivicPulseStoreData): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to persist data in LocalStorage.';
    return { ok: false, error: message };
  }
}

export function loadSession(): UserSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<UserSession>;
    if (!parsed.id || !parsed.role || !parsed.name) return null;
    return parsed as UserSession;
  } catch {
    return null;
  }
}

export function saveSession(session: UserSession | null): void {
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors for session
  }
}

export function getStorageUsageBytes(): { usedBytes: number; quotaEstimateBytes: number } {
  try {
    let used = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const value = window.localStorage.getItem(key) ?? '';
      used += (key.length + value.length) * 2;
    }
    return { usedBytes: used, quotaEstimateBytes: 5 * 1024 * 1024 };
  } catch {
    return { usedBytes: 0, quotaEstimateBytes: 5 * 1024 * 1024 };
  }
}

export function parseBackupJson(jsonText: string): {
  ok: true;
  data: CivicPulseStoreData;
} | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(jsonText);
    if (!isValidStoreData(parsed)) {
      return {
        ok: false,
        error: 'Invalid CivicPulse backup structure. Missing required store collections.',
      };
    }
    return { ok: true, data: parsed };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Could not parse JSON file.',
    };
  }
}
