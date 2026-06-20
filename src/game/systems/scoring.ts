import { gameConfig } from '../config';
import type {
  EncounterChoice,
  EncounterResult,
  HiddenTrait,
  RngService,
  ScoreModifier,
  ServiceId,
  VisitorProfile,
} from '../types';

export interface EncounterResolutionInput {
  readonly visitor: VisitorProfile;
  readonly roomId: string;
  readonly preChoiceScore: number;
  readonly servicePenalty: number;
  readonly serviceUses: ServiceId[];
  readonly choice: EncounterChoice;
  readonly existingConnections: number;
}

export function calculateBaseScore(visitor: VisitorProfile): { base: number; modifiers: ScoreModifier[] } {
  const weights = gameConfig.scoreWeights;
  const social = visitor.socialClubFrequency * weights.socialClubFrequency;
  const ageDelta = Math.abs(gameConfig.playerAge - visitor.age);
  const agePenalty = Math.round(ageDelta * weights.ageDifferencePenalty * -1);
  const relaxation = visitor.relaxationLevel * weights.relaxationLevel;
  const location = visitor.locationTier * weights.locationTier;
  const lights = visitor.lightsOn ? weights.lightsOnBonus : 0;

  const modifiers: ScoreModifier[] = [
    { label: 'Social Club Frequency', delta: social, detail: `Level ${visitor.socialClubFrequency}` },
    { label: 'Age Difference', delta: agePenalty, detail: `Player 64 vs guest ${visitor.age}` },
    { label: 'Relaxation Level', delta: relaxation, detail: `Level ${visitor.relaxationLevel}` },
    { label: 'Location Tier', delta: location, detail: `Tier ${visitor.locationTier}` },
    { label: 'Lights', delta: lights, detail: visitor.lightsOn ? 'Lights on bonus' : 'No lighting bonus' },
  ];

  const base = Math.max(18, social + agePenalty + relaxation + location + lights);

  return { base, modifiers };
}

export function rollServicePenalty(rng: RngService): number {
  return rng.nextInt(gameConfig.servicePenaltyBounds.min, gameConfig.servicePenaltyBounds.max);
}

function applyHiddenTraitModifier(traits: readonly HiddenTrait[], rng: RngService): number {
  let modifier = 0;

  for (const trait of traits) {
    switch (trait) {
      case 'adventurous':
        modifier += rng.nextInt(8, 28);
        break;
      case 'cautious':
        modifier += rng.nextInt(-18, 8);
        break;
      case 'social-butterfly':
        modifier += rng.nextInt(4, 16);
        break;
      case 'private':
        modifier += rng.nextInt(-16, 6);
        break;
      case 'curious':
        modifier += rng.nextInt(-4, 20);
        break;
      case 'traditional':
        modifier += rng.nextInt(-12, 10);
        break;
      default:
        break;
    }
  }

  return Math.min(
    gameConfig.spontaneousModifierBounds.max,
    Math.max(gameConfig.spontaneousModifierBounds.min, modifier),
  );
}

export function resolveEncounter(
  input: EncounterResolutionInput,
  rng: RngService,
): EncounterResult {
  const safeModifier = input.choice === 'safe' ? Math.round(input.preChoiceScore * -0.25) : 0;
  const spontaneousModifier = input.choice === 'spontaneous' ? applyHiddenTraitModifier(input.visitor.hiddenTraits, rng) : 0;

  const multiConnectionBonus =
    input.existingConnections > 0
      ? Math.min(gameConfig.pacing.connectionBonusCap, input.existingConnections * gameConfig.pacing.connectionBonusStep)
      : 0;
  const specialExperienceBonus =
    input.choice === 'spontaneous' && spontaneousModifier >= 20 ? 18 + rng.nextInt(0, 8) : 0;

  const finalPoints = Math.max(
    0,
    input.preChoiceScore + safeModifier + spontaneousModifier + multiConnectionBonus + specialExperienceBonus,
  );

  const modifiers: ScoreModifier[] = [
    { label: 'Service usage total', delta: -input.servicePenalty, detail: `${input.serviceUses.length} service uses` },
    {
      label: 'Safety choice',
      delta: safeModifier,
      detail: input.choice === 'safe' ? 'Safe selected: stable but reduced score' : 'Safe not selected',
    },
    {
      label: 'Spontaneous outcome',
      delta: spontaneousModifier,
      detail:
        input.choice === 'spontaneous'
          ? `Hidden trait response from ${input.visitor.hiddenTraits.join(', ')}`
          : 'No spontaneous risk taken',
    },
    {
      label: 'Connection chain bonus',
      delta: multiConnectionBonus,
      detail: input.existingConnections > 0 ? `Chain length ${input.existingConnections}` : 'First connection this run',
    },
    {
      label: 'Special experience bonus',
      delta: specialExperienceBonus,
      detail: specialExperienceBonus > 0 ? 'High-trust outcome unlocked a bonus' : 'No special bonus',
    },
  ];

  return {
    visitorId: input.visitor.id,
    visitorName: input.visitor.displayName,
    roomId: input.roomId,
    baseScore: input.preChoiceScore + input.servicePenalty,
    preChoiceScore: input.preChoiceScore,
    servicePenalty: input.servicePenalty,
    safeModifier,
    spontaneousModifier,
    multiConnectionBonus,
    specialExperienceBonus,
    finalPoints,
    modifiers,
  };
}
