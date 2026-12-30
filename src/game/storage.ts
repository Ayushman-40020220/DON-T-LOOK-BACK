import type { ObserverMemory, SavedGameSnapshot, SettingsState } from '../types/game';

const SAVE_KEY = 'dont_look_back_save_v1';
const MEMORY_KEY = 'dont_look_back_observer_memory_v1';
const SETTINGS_KEY = 'dont_look_back_settings_v1';

export const DEFAULT_SETTINGS: SettingsState = {
  masterVolume: 0.8,
  musicVolume: 0.65,
  sfxVolume: 0.85,
  mouseSensitivity: 1.0,
  graphicsQuality: 'medium',
  invertY: false,
  showControlHints: true,
  pointerLockHintSeen: false,
};

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function saveCheckpoint(snapshot: SavedGameSnapshot): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
    window.localStorage.setItem(MEMORY_KEY, JSON.stringify(snapshot.observerMemory));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCheckpoint(): SavedGameSnapshot | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SavedGameSnapshot;
  } catch {
    return null;
  }
}

export function clearCheckpoint(): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
}

export function hasSavedCheckpoint(): boolean {
  return loadCheckpoint() !== null;
}

export function saveObserverMemory(memory: ObserverMemory): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // ignore
  }
}

export function loadObserverMemory(): ObserverMemory | null {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(MEMORY_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ObserverMemory;
  } catch {
    return null;
  }
}

export function saveSettings(settings: SettingsState): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function loadSettings(): SettingsState {
  if (!canUseStorage()) return { ...DEFAULT_SETTINGS };
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<SettingsState>) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}
