import type { GameConfig } from './types';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const gameConfig: GameConfig = {
  playerAge: 64,
  npcAgeRange: {
    min: 21,
    max: 55,
  },
  maxEncountersBeforeCheckout: 8,
  startingPoints: 54,
  startingInventory: {
    'aroma-wrap': 2,
    'steam-ritual': 2,
    'mineral-soak': 1,
    'tea-ceremony': 1,
  },
  serviceCosts: {
    'aroma-wrap': 24,
    'steam-ritual': 34,
    'mineral-soak': 44,
    'tea-ceremony': 30,
  },
  scoreWeights: {
    socialClubFrequency: 20,
    ageDifferencePenalty: 1.25,
    relaxationLevel: 14,
    locationTier: 13,
    lightsOnBonus: 16,
  },
  spontaneousModifierBounds: {
    min: -35,
    max: 55,
  },
  servicePenaltyBounds: {
    min: 1,
    max: 5,
  },
  pacing: {
    encounterProgressBonus: 4,
    locationFloorBonus: 3,
    servicePenaltyReliefEveryConnections: 3,
    rescueDiscountPointThreshold: 130,
    rescueDiscountPercent: 0.18,
    lowInventoryRescueThreshold: 2,
    lowInventoryRescuePercent: 0.12,
    lateRunPriceIncreaseStart: 5,
    lateRunPriceIncreasePercent: 0.08,
    connectionBonusStep: 3,
    connectionBonusCap: 30,
  },
};

export const PLAYER_TEXTURE_KEY = 'player-sprite';
export const PLAYER_TRIMMED_TEXTURE_KEY = 'player-sprite-trimmed';
export const PLAYER_SOURCE_PATH = '/assets/Sprite-0001.png';
export const PLAYER_TRIM_BOUNDS = {
  x: 76,
  y: 352,
  width: 300,
  height: 488,
} as const;

export const SAVE_STORAGE_KEY = 'spa-score-quest-save-v1';
