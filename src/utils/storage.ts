import { SavedMemory } from '../types/photobooth';

const STORAGE_KEY = 'senea_memories_v1';
const MAX_STORED_MEMORIES = 24;

export function loadMemories(): SavedMemory[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((m): m is SavedMemory => Boolean(m && typeof m.id === 'string' && typeof m.dataUrl === 'string'));
  } catch {
    return [];
  }
}

export function saveMemory(memory: SavedMemory): { ok: boolean; error?: string; memories: SavedMemory[] } {
  const existing = loadMemories();
  const next = [memory, ...existing.filter((m) => m.id !== memory.id)].slice(0, MAX_STORED_MEMORIES);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return { ok: true, memories: next };
  } catch {
    // Retry trimming older items if localStorage quota is nearly full
    for (let limit = next.length - 1; limit >= 1; limit--) {
      try {
        const trimmed = next.slice(0, limit);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
        return { ok: true, memories: trimmed };
      } catch {
        continue;
      }
    }
    return {
      ok: false,
      error: 'Browser storage is full. Please download your strip directly or delete older memories.',
      memories: existing,
    };
  }
}

export function deleteMemory(id: string): SavedMemory[] {
  const next = loadMemories().filter((m) => m.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
