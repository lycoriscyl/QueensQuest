import { SAVE_STORAGE_KEY } from '../config';
import type { SaveDataV1, UnlockFlags } from '../types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const defaultUnlockFlags: UnlockFlags = {
  premiumServicePack: false,
  insightScanner: false,
};

function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }

  return window.localStorage;
}

export function createDefaultSaveData(): SaveDataV1 {
  return {
    version: 1,
    unlockFlags: { ...defaultUnlockFlags },
    lastRunSnapshot: null,
    settings: {
      soundEnabled: true,
    },
  };
}

export function serializeSaveData(saveData: SaveDataV1): string {
  return JSON.stringify(saveData);
}

export function parseSaveData(raw: string | null): SaveDataV1 {
  if (!raw) {
    return createDefaultSaveData();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<SaveDataV1>;

    if (parsed.version !== 1) {
      return createDefaultSaveData();
    }

    return {
      version: 1,
      unlockFlags: {
        premiumServicePack: Boolean(parsed.unlockFlags?.premiumServicePack),
        insightScanner: Boolean(parsed.unlockFlags?.insightScanner),
      },
      lastRunSnapshot: parsed.lastRunSnapshot ?? null,
      settings: {
        soundEnabled: parsed.settings?.soundEnabled ?? true,
      },
    };
  } catch {
    return createDefaultSaveData();
  }
}

export class SaveRepository {
  private readonly storage: StorageLike | null;

  constructor(storage: StorageLike | null = getBrowserStorage()) {
    this.storage = storage;
  }

  load(): SaveDataV1 {
    if (!this.storage) {
      return createDefaultSaveData();
    }

    return parseSaveData(this.storage.getItem(SAVE_STORAGE_KEY));
  }

  save(data: SaveDataV1): void {
    if (!this.storage) {
      return;
    }

    this.storage.setItem(SAVE_STORAGE_KEY, serializeSaveData(data));
  }

  clear(): void {
    this.storage?.removeItem(SAVE_STORAGE_KEY);
  }
}