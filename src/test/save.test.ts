import { describe, expect, it } from 'vitest';
import {
  createDefaultSaveData,
  parseSaveData,
  SaveRepository,
  serializeSaveData,
  type StorageLike,
} from '../game/systems/save';

class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe('save system', () => {
  it('serializes and parses save data with version 1', () => {
    const defaultData = createDefaultSaveData();
    const raw = serializeSaveData(defaultData);
    const parsed = parseSaveData(raw);

    expect(parsed.version).toBe(1);
    expect(parsed.settings.soundEnabled).toBe(true);
  });

  it('falls back to defaults for unsupported version', () => {
    const parsed = parseSaveData(JSON.stringify({ version: 2 }));
    expect(parsed.version).toBe(1);
    expect(parsed.lastRunSnapshot).toBeNull();
  });

  it('loads and saves through repository', () => {
    const memory = new MemoryStorage();
    const repository = new SaveRepository(memory);
    const save = repository.load();

    save.unlockFlags.premiumServicePack = true;
    repository.save(save);

    const loadedAgain = repository.load();
    expect(loadedAgain.unlockFlags.premiumServicePack).toBe(true);
  });
});