export type LibraryItemKind = 'image' | 'video';

export interface LibraryItem {
  id: string;
  kind: LibraryItemKind;
  name: string;
  createdAt: string;
  width: number;
  height: number;
  /** Processed PNG data URL for images, or preview thumbnail data URL for videos. */
  previewUrl: string;
  /** Original image data URL (stored for images so users can re-open and refine). */
  originalUrl?: string;
  /** Optional video duration in seconds. */
  durationSeconds?: number;
  /** Saved background removal percentage (0-100). */
  removedPercent?: number;
  /** Optional tolerance used when saved. */
  tolerance?: number;
  /** Optional feather used when saved. */
  feather?: number;
  /** Optional estimated file size in bytes. */
  fileSizeBytes?: number;
  /** Video metadata status. */
  status: 'completed' | 'queued';
}

export interface AppPreferences {
  defaultTolerance: number;
  defaultFeather: number;
  highContrastGrid: boolean;
  exportScale: 1 | 2;
}

export const DEFAULT_PREFERENCES: AppPreferences = {
  defaultTolerance: 24,
  defaultFeather: 10,
  highContrastGrid: false,
  exportScale: 1,
};

export const LIBRARY_STORAGE_KEY = 'silicon_bg_remover_library_v1';
export const PREFS_STORAGE_KEY = 'silicon_bg_remover_prefs_v1';

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0 || !Number.isFinite(seconds)) return '0:00';
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Saved';
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export function createLibraryId(prefix: LibraryItemKind): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.round((base64.length * 3) / 4);
}

export function loadLibraryFromStorage(): LibraryItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is LibraryItem =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        (item.kind === 'image' || item.kind === 'video') &&
        typeof item.name === 'string' &&
        typeof item.previewUrl === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLibraryToStorage(items: LibraryItem[]): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch {
    // Retry keeping fewer items without originalUrl if storage quota is tight.
    try {
      const compact = items.slice(0, 12).map((item) => ({
        ...item,
        originalUrl: undefined,
      }));
      window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

export function loadPreferencesFromStorage(): AppPreferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      defaultTolerance:
        typeof parsed.defaultTolerance === 'number'
          ? Math.min(80, Math.max(5, parsed.defaultTolerance))
          : DEFAULT_PREFERENCES.defaultTolerance,
      defaultFeather:
        typeof parsed.defaultFeather === 'number'
          ? Math.min(35, Math.max(0, parsed.defaultFeather))
          : DEFAULT_PREFERENCES.defaultFeather,
      highContrastGrid: Boolean(parsed.highContrastGrid),
      exportScale: parsed.exportScale === 2 ? 2 : 1,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferencesToStorage(prefs: AppPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors for preferences.
  }
}
