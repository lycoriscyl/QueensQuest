import { gameConfig } from '../config';
import type { HiddenTrait, RngService, VisitorProfile } from '../types';

const firstNames = ['Aiden', 'Noah', 'Luca', 'Owen', 'Mason', 'Eli', 'Kai', 'Rowan', 'Julian', 'Asher', 'Theo', 'Felix'];
const bios = [
  'Age confirmed adult guest who values calm, respectful conversation.',
  'Adult social regular who prefers clear communication and mutual comfort.',
  'Adult traveler visiting after late club hours and looking for recharge.',
  'Adult local member who likes familiar routines and steady pacing.',
  'Adult newcomer who enjoys thoughtful, low-pressure interactions.',
];

const hiddenTraitPool: HiddenTrait[] = ['adventurous', 'cautious', 'social-butterfly', 'private', 'curious', 'traditional'];

const idPrefix = 'visitor';
let nextIdCounter = 1;

function nextId(): string {
  const id = `${idPrefix}-${nextIdCounter}`;
  nextIdCounter += 1;
  return id;
}

export function createVisitorProfile(rng: RngService, locationTier: 1 | 2 | 3 | 4 | 5): VisitorProfile {
  const age = rng.nextInt(gameConfig.npcAgeRange.min, gameConfig.npcAgeRange.max);
  const socialClubFrequency = rng.nextInt(1, 5) as VisitorProfile['socialClubFrequency'];
  const relaxationLevel = rng.nextInt(1, 5) as VisitorProfile['relaxationLevel'];
  const lightsOn = rng.nextFloat() < 0.62;
  const requiredServiceUses = rng.nextFloat() < 0.35 ? 2 : rng.nextFloat() < 0.12 ? 3 : 1;
  const traitCount = rng.nextFloat() < 0.4 ? 2 : 1;
  const selectedTraits = new Set<HiddenTrait>();

  while (selectedTraits.size < traitCount) {
    selectedTraits.add(rng.pick(hiddenTraitPool));
  }

  return {
    id: nextId(),
    displayName: rng.pick(firstNames),
    age,
    bio: rng.pick(bios),
    socialClubFrequency,
    relaxationLevel,
    locationTier,
    lightsOn,
    hiddenTraits: Array.from(selectedTraits),
    requiredServiceUses,
  };
}