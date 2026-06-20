export type RoomType = 'encounter' | 'shop' | 'lounge' | 'checkout';

export type SocialClubFrequency = 1 | 2 | 3 | 4 | 5;

export type ServiceId = 'aroma-wrap' | 'steam-ritual' | 'mineral-soak' | 'tea-ceremony';

export type HiddenTrait =
  | 'adventurous'
  | 'cautious'
  | 'social-butterfly'
  | 'private'
  | 'curious'
  | 'traditional';

export interface GameConfig {
  readonly playerAge: number;
  readonly npcAgeRange: {
    readonly min: number;
    readonly max: number;
  };
  readonly maxEncountersBeforeCheckout: number;
  readonly startingPoints: number;
  readonly startingInventory: Record<ServiceId, number>;
  readonly serviceCosts: Record<ServiceId, number>;
  readonly scoreWeights: {
    readonly socialClubFrequency: number;
    readonly ageDifferencePenalty: number;
    readonly relaxationLevel: number;
    readonly locationTier: number;
    readonly lightsOnBonus: number;
  };
  readonly spontaneousModifierBounds: {
    readonly min: number;
    readonly max: number;
  };
  readonly servicePenaltyBounds: {
    readonly min: number;
    readonly max: number;
  };
  readonly pacing: {
    readonly encounterProgressBonus: number;
    readonly locationFloorBonus: number;
    readonly servicePenaltyReliefEveryConnections: number;
    readonly rescueDiscountPointThreshold: number;
    readonly rescueDiscountPercent: number;
    readonly lowInventoryRescueThreshold: number;
    readonly lowInventoryRescuePercent: number;
    readonly lateRunPriceIncreaseStart: number;
    readonly lateRunPriceIncreasePercent: number;
    readonly connectionBonusStep: number;
    readonly connectionBonusCap: number;
  };
}

export interface RoomNode {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly type: RoomType;
  readonly locationTier: 1 | 2 | 3 | 4 | 5;
  readonly links: string[];
}

export interface ServiceDefinition {
  readonly id: ServiceId;
  readonly displayName: string;
  readonly description: string;
}

export interface VisitorProfile {
  readonly id: string;
  readonly displayName: string;
  readonly age: number;
  readonly bio: string;
  readonly socialClubFrequency: SocialClubFrequency;
  readonly relaxationLevel: 1 | 2 | 3 | 4 | 5;
  readonly locationTier: 1 | 2 | 3 | 4 | 5;
  readonly lightsOn: boolean;
  readonly hiddenTraits: HiddenTrait[];
  readonly requiredServiceUses: number;
}

export type EncounterChoice = 'safe' | 'spontaneous';

export interface ScoreModifier {
  readonly label: string;
  readonly delta: number;
  readonly detail: string;
}

export interface EncounterInput {
  readonly roomId: string;
  readonly choice: EncounterChoice;
  readonly serviceUses: ServiceId[];
}

export interface EncounterResult {
  readonly visitorId: string;
  readonly visitorName: string;
  readonly roomId: string;
  readonly baseScore: number;
  readonly preChoiceScore: number;
  readonly servicePenalty: number;
  readonly safeModifier: number;
  readonly spontaneousModifier: number;
  readonly multiConnectionBonus: number;
  readonly specialExperienceBonus: number;
  readonly finalPoints: number;
  readonly modifiers: ScoreModifier[];
}

export interface CheckoutResult {
  readonly hits: number;
  readonly misses: number;
  readonly accuracy: number;
  readonly bonusPoints: number;
  readonly multiplier: number;
}

export interface UnlockFlags {
  premiumServicePack: boolean;
  insightScanner: boolean;
}

export interface EncounterSnapshot {
  roomId: string;
  visitor: VisitorProfile;
  baseScore: number;
  workingScore: number;
  requiredServiceUsesLeft: number;
  serviceUses: ServiceId[];
  servicePenalty: number;
}

export interface RunState {
  readonly seed: number;
  readonly startedAtIso: string;
  points: number;
  inventory: Record<ServiceId, number>;
  visitedRooms: string[];
  encounterHistory: EncounterResult[];
  checkoutResult: CheckoutResult | null;
  encountersCompleted: number;
  checkoutUnlocked: boolean;
  connections: number;
  specialExperiences: number;
  activeEncounter: EncounterSnapshot | null;
  unlockFlags: UnlockFlags;
}

export interface SaveDataV1 {
  version: 1;
  unlockFlags: UnlockFlags;
  lastRunSnapshot: RunState | null;
  settings: {
    soundEnabled: boolean;
  };
}

export interface RngService {
  nextFloat(): number;
  nextInt(minInclusive: number, maxInclusive: number): number;
  pick<T>(values: readonly T[]): T;
}
