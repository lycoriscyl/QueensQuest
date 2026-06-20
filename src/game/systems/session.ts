import { gameConfig } from '../config';
import { roomById } from '../data/rooms';
import { serviceDefinitions } from '../data/services';
import { createVisitorProfile } from '../data/visitors';
import type {
  CheckoutResult,
  EncounterChoice,
  EncounterSnapshot,
  EncounterResult,
  RunState,
  ServiceId,
  UnlockFlags,
} from '../types';
import { SeededRng } from './rng';
import { SaveRepository } from './save';
import { calculateBaseScore, resolveEncounter, rollServicePenalty } from './scoring';

function cloneInventory<T extends Record<string, number>>(inventory: T): T {
  return JSON.parse(JSON.stringify(inventory)) as T;
}

function cloneRun(run: RunState): RunState {
  return JSON.parse(JSON.stringify(run)) as RunState;
}

function createInitialRunState(seed: number, unlockFlags: UnlockFlags): RunState {
  return {
    seed,
    startedAtIso: new Date().toISOString(),
    points: gameConfig.startingPoints,
    inventory: cloneInventory(gameConfig.startingInventory),
    visitedRooms: ['entry'],
    encounterHistory: [],
    checkoutResult: null,
    encountersCompleted: 0,
    checkoutUnlocked: false,
    connections: 0,
    specialExperiences: 0,
    activeEncounter: null,
    unlockFlags: { ...unlockFlags },
  };
}

function maybeUnlockFeatures(run: RunState): UnlockFlags {
  return {
    premiumServicePack: run.points >= 720 || run.specialExperiences >= 4 || run.unlockFlags.premiumServicePack,
    insightScanner: run.connections >= 6 || run.unlockFlags.insightScanner,
  };
}

export class GameSession {
  private readonly saveRepository: SaveRepository;

  private runState: RunState | null = null;

  private unlockFlags: UnlockFlags;

  private soundEnabled = true;

  private rng = new SeededRng(1);

  constructor(saveRepository = new SaveRepository()) {
    this.saveRepository = saveRepository;
    const data = this.saveRepository.load();
    this.unlockFlags = { ...data.unlockFlags };
    this.soundEnabled = data.settings.soundEnabled;
    this.runState = data.lastRunSnapshot ? cloneRun(data.lastRunSnapshot) : null;

    if (this.runState) {
      this.rng = new SeededRng(this.runState.seed);
    }
  }

  hasSnapshot(): boolean {
    return this.runState !== null;
  }

  getSnapshot(): RunState | null {
    return this.runState ? cloneRun(this.runState) : null;
  }

  getUnlockFlags(): UnlockFlags {
    return { ...this.unlockFlags };
  }

  isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    this.persist();
  }

  startNewRun(seed = Date.now()): RunState {
    this.rng = new SeededRng(seed);
    this.runState = createInitialRunState(seed, this.unlockFlags);
    this.persist();
    return this.requireRunState();
  }

  hydrateFromSnapshot(snapshot: RunState): RunState {
    this.runState = cloneRun(snapshot);
    this.rng = new SeededRng(this.runState.seed);
    this.persist();
    return this.requireRunState();
  }

  visitRoom(roomId: string): RunState {
    const run = this.requireRunState();
    if (!run.visitedRooms.includes(roomId)) {
      run.visitedRooms.push(roomId);
    }
    this.persist();
    return run;
  }

  createEncounter(roomId: string): EncounterSnapshot {
    const run = this.requireRunState();
    const room = roomById.get(roomId);

    if (!room || room.type !== 'encounter') {
      throw new Error(`Room ${roomId} cannot create an encounter.`);
    }

    if (run.activeEncounter && run.activeEncounter.roomId === roomId) {
      return run.activeEncounter;
    }

    const visitor = createVisitorProfile(this.rng, room.locationTier);
    const { base: rawBase } = calculateBaseScore(visitor);
    const scaledBase =
      rawBase +
      run.encountersCompleted * gameConfig.pacing.encounterProgressBonus +
      room.locationTier * gameConfig.pacing.locationFloorBonus;

    const snapshot: EncounterSnapshot = {
      roomId,
      visitor,
      baseScore: scaledBase,
      workingScore: scaledBase,
      requiredServiceUsesLeft: visitor.requiredServiceUses,
      serviceUses: [],
      servicePenalty: 0,
    };

    run.activeEncounter = snapshot;
    this.persist();
    return snapshot;
  }

  applyServiceUse(serviceId: ServiceId): EncounterSnapshot {
    const run = this.requireRunState();
    const encounter = this.requireEncounter();

    if (run.inventory[serviceId] <= 0) {
      throw new Error(`No remaining uses for ${serviceId}.`);
    }

    const mitigation = Math.floor(
      run.connections / Math.max(1, gameConfig.pacing.servicePenaltyReliefEveryConnections),
    );
    const penalty = Math.max(gameConfig.servicePenaltyBounds.min, rollServicePenalty(this.rng) - mitigation);
    run.inventory[serviceId] -= 1;
    encounter.serviceUses.push(serviceId);
    encounter.servicePenalty += penalty;
    encounter.workingScore = Math.max(0, encounter.workingScore - penalty);
    encounter.requiredServiceUsesLeft = Math.max(0, encounter.requiredServiceUsesLeft - 1);

    this.persist();
    return encounter;
  }

  canResolveEncounter(): boolean {
    return this.requireEncounter().requiredServiceUsesLeft <= 0;
  }

  resolveActiveEncounter(choice: EncounterChoice): EncounterResult {
    const run = this.requireRunState();
    const encounter = this.requireEncounter();

    if (encounter.requiredServiceUsesLeft > 0) {
      throw new Error('This guest still requires additional services.');
    }

    const result = resolveEncounter(
      {
        visitor: encounter.visitor,
        roomId: encounter.roomId,
        preChoiceScore: encounter.workingScore,
        servicePenalty: encounter.servicePenalty,
        serviceUses: encounter.serviceUses,
        choice,
        existingConnections: run.connections,
      },
      this.rng,
    );

    run.points += result.finalPoints;
    run.encounterHistory.push(result);
    run.encountersCompleted += 1;
    run.connections += 1;

    if (result.specialExperienceBonus > 0) {
      run.specialExperiences += 1;
    }

    run.checkoutUnlocked = run.encountersCompleted >= gameConfig.maxEncountersBeforeCheckout;
    run.activeEncounter = null;

    this.persist();
    return result;
  }

  getLatestEncounterResult(): EncounterResult | null {
    const run = this.requireRunState();
    return run.encounterHistory.at(-1) ?? null;
  }

  purchaseService(serviceId: ServiceId): boolean {
    const run = this.requireRunState();
    const cost = this.getServiceCost(serviceId);

    if (run.points < cost) {
      return false;
    }

    run.points -= cost;
    run.inventory[serviceId] += 1;
    this.persist();
    return true;
  }

  getServiceCatalog(): typeof serviceDefinitions {
    return serviceDefinitions;
  }

  getServiceCost(serviceId: ServiceId): number {
    const run = this.requireRunState();
    const baseCost = gameConfig.serviceCosts[serviceId];
    const totalInventory = Object.values(run.inventory).reduce((sum, value) => sum + value, 0);

    let cost = baseCost;

    if (run.points <= gameConfig.pacing.rescueDiscountPointThreshold) {
      cost *= 1 - gameConfig.pacing.rescueDiscountPercent;
    }

    if (totalInventory <= gameConfig.pacing.lowInventoryRescueThreshold) {
      cost *= 1 - gameConfig.pacing.lowInventoryRescuePercent;
    }

    if (run.encountersCompleted >= gameConfig.pacing.lateRunPriceIncreaseStart) {
      cost *= 1 + gameConfig.pacing.lateRunPriceIncreasePercent;
    }

    return Math.max(8, Math.round(cost));
  }

  completeCheckout(checkoutResult: CheckoutResult): RunState {
    const run = this.requireRunState();
    run.checkoutResult = checkoutResult;
    run.points = Math.round(run.points + checkoutResult.bonusPoints * checkoutResult.multiplier);
    run.unlockFlags = maybeUnlockFeatures(run);
    this.unlockFlags = { ...run.unlockFlags };

    this.persist();
    return run;
  }

  endRun(): void {
    const data = this.saveRepository.load();
    data.unlockFlags = { ...this.unlockFlags };
    data.lastRunSnapshot = null;
    this.saveRepository.save(data);
    this.runState = null;
  }

  private requireRunState(): RunState {
    if (!this.runState) {
      throw new Error('No active run.');
    }

    return this.runState;
  }

  private requireEncounter(): EncounterSnapshot {
    const run = this.requireRunState();

    if (!run.activeEncounter) {
      throw new Error('No active encounter.');
    }

    return run.activeEncounter;
  }

  private persist(): void {
    const data = this.saveRepository.load();
    data.unlockFlags = { ...this.unlockFlags };
    data.settings.soundEnabled = this.soundEnabled;
    data.lastRunSnapshot = this.runState ? cloneRun(this.runState) : null;

    if (this.runState) {
      this.unlockFlags = { ...this.runState.unlockFlags };
      data.unlockFlags = { ...this.unlockFlags };
    }

    this.saveRepository.save(data);
  }
}

export const gameSession = new GameSession();
