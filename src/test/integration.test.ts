import { describe, expect, it } from 'vitest';
import { GameSession } from '../game/systems/session';
import { SaveRepository, type StorageLike } from '../game/systems/save';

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

describe('run progression', () => {
  it('progresses from run start through checkout bonus without soft lock', () => {
    const storage = new MemoryStorage();
    const session = new GameSession(new SaveRepository(storage));

    const seeded = session.startNewRun(99);
    seeded.points = 2000;
    seeded.inventory['aroma-wrap'] = 40;
    seeded.inventory['steam-ritual'] = 40;
    seeded.inventory['mineral-soak'] = 40;
    seeded.inventory['tea-ceremony'] = 40;
    session.hydrateFromSnapshot(seeded);

    for (let index = 0; index < 8; index += 1) {
      session.visitRoom('soak-1');
      session.createEncounter('soak-1');
      while (!session.canResolveEncounter()) {
        session.applyServiceUse('aroma-wrap');
      }
      const result = session.resolveActiveEncounter(index % 2 === 0 ? 'safe' : 'spontaneous');
      expect(result.finalPoints).toBeGreaterThanOrEqual(0);
    }

    const beforeCheckout = session.getSnapshot();
    expect(beforeCheckout?.checkoutUnlocked).toBe(true);

    session.completeCheckout({
      hits: 10,
      misses: 4,
      accuracy: 10 / 14,
      bonusPoints: 220,
      multiplier: 1.35,
    });

    const afterCheckout = session.getSnapshot();
    expect(afterCheckout?.checkoutResult).not.toBeNull();
    expect((afterCheckout?.points ?? 0) > (beforeCheckout?.points ?? 0)).toBe(true);
  });
});