import type { GameSettings, TileEventDef } from './types';

const memoryStore = new Map<string, unknown>();

const STORAGE_KEYS = {
  CUSTOM_EVENTS: 'sugoroku_custom_events_v1',
  SETTINGS: 'sugoroku_settings_v1',
};

async function storageGet<T>(key: string, fallback: T): Promise<T> {
  const pf = window.pillowfort?.storage;
  if (pf) {
    try {
      const val = await pf.get<T>(key, fallback);
      return val ?? fallback;
    } catch {
      return fallback;
    }
  }
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // Sandboxed iframe fallback
  }
  return (memoryStore.has(key) ? (memoryStore.get(key) as T) : fallback);
}

async function storageSet<T>(key: string, value: T): Promise<void> {
  memoryStore.set(key, value);
  const pf = window.pillowfort?.storage;
  if (pf) {
    try {
      const serialized = JSON.stringify(value);
      if (serialized.length <= 60000) {
        await pf.set(key, value);
      }
      return;
    } catch {
      return;
    }
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

export async function loadCustomEvents(): Promise<TileEventDef[]> {
  const raw = await storageGet<TileEventDef[]>(STORAGE_KEYS.CUSTOM_EVENTS, []);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => item && typeof item.id === 'string' && typeof item.name === 'string');
}

export async function saveCustomEvents(events: TileEventDef[]): Promise<void> {
  const customOnly = events.filter((e) => !e.isBuiltin);
  await storageSet(STORAGE_KEYS.CUSTOM_EVENTS, customOnly);
}

export async function loadSavedSettings(): Promise<Partial<GameSettings> | null> {
  const raw = await storageGet<Partial<GameSettings> | null>(STORAGE_KEYS.SETTINGS, null);
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}

export async function saveSettingsSnapshot(settings: GameSettings): Promise<void> {
  // Strip bulky uploaded image data URLs if total JSON would approach the 64KB quota
  let candidate: GameSettings = settings;
  const serialized = JSON.stringify(candidate);
  if (serialized.length > 52000) {
    candidate = {
      ...settings,
      players: settings.players.map((p) => ({ ...p, avatarDataUrl: null })),
    };
  }
  await storageSet(STORAGE_KEYS.SETTINGS, candidate);
}
