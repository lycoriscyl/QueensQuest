import { describe, expect, it } from 'vitest';
import { gameConfig } from '../game/config';
import type { VisitorProfile } from '../game/types';
import { SeededRng } from '../game/systems/rng';
import { calculateBaseScore, resolveEncounter, rollServicePenalty } from '../game/systems/scoring';

function createVisitor(overrides: Partial<VisitorProfile> = {}): VisitorProfile {
  return {
    id: 'visitor-1',
    displayName: 'Noah',
    age: 24,
    bio: 'Adult guest.',
    socialClubFrequency: 5,
    relaxationLevel: 5,
    locationTier: 5,
    lightsOn: true,
    hiddenTraits: ['adventurous'],
    requiredServiceUses: 2,
    ...overrides,
  };
}

describe('scoring model', () => {
  it('computes base score from configured factors', () => {
    const visitor = createVisitor();
    const result = calculateBaseScore(visitor);

    expect(result.base).toBeGreaterThan(0);
    expect(result.modifiers).toHaveLength(5);
  });

  it('applies exactly -25% when safe is selected', () => {
    const visitor = createVisitor();
    const preChoiceScore = 160;

    const result = resolveEncounter(
      {
        visitor,
        roomId: 'room-a',
        preChoiceScore,
        servicePenalty: 12,
        serviceUses: ['aroma-wrap', 'steam-ritual'],
        choice: 'safe',
        existingConnections: 0,
      },
      new SeededRng(15),
    );

    expect(result.safeModifier).toBe(-40);
    expect(result.spontaneousModifier).toBe(0);
  });

  it('keeps service penalties in the 1..5 range', () => {
    const rng = new SeededRng(44);

    for (let index = 0; index < 100; index += 1) {
      const penalty = rollServicePenalty(rng);
      expect(penalty).toBeGreaterThanOrEqual(gameConfig.servicePenaltyBounds.min);
      expect(penalty).toBeLessThanOrEqual(gameConfig.servicePenaltyBounds.max);
    }
  });

  it('keeps spontaneous modifiers inside configured bounds', () => {
    const rng = new SeededRng(91);
    const visitor = createVisitor({ hiddenTraits: ['adventurous', 'cautious', 'private'] });

    for (let index = 0; index < 40; index += 1) {
      const result = resolveEncounter(
        {
          visitor,
          roomId: 'room-a',
          preChoiceScore: 120,
          servicePenalty: 9,
          serviceUses: ['aroma-wrap'],
          choice: 'spontaneous',
          existingConnections: 2,
        },
        rng,
      );

      expect(result.spontaneousModifier).toBeGreaterThanOrEqual(gameConfig.spontaneousModifierBounds.min);
      expect(result.spontaneousModifier).toBeLessThanOrEqual(gameConfig.spontaneousModifierBounds.max);
    }
  });
});