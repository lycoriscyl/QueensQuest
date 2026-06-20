import type { RngService } from '../types';

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let result = Math.imul(t ^ (t >>> 15), t | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}

export class SeededRng implements RngService {
  private readonly nextRandom: () => number;

  constructor(seed: number) {
    this.nextRandom = mulberry32(seed);
  }

  nextFloat(): number {
    return this.nextRandom();
  }

  nextInt(minInclusive: number, maxInclusive: number): number {
    if (maxInclusive < minInclusive) {
      throw new Error(`Invalid range ${minInclusive}..${maxInclusive}`);
    }

    const span = maxInclusive - minInclusive + 1;
    return minInclusive + Math.floor(this.nextRandom() * span);
  }

  pick<T>(values: readonly T[]): T {
    if (values.length === 0) {
      throw new Error('Cannot pick from an empty array.');
    }

    return values[this.nextInt(0, values.length - 1)];
  }
}

export class MathRng implements RngService {
  nextFloat(): number {
    return Math.random();
  }

  nextInt(minInclusive: number, maxInclusive: number): number {
    if (maxInclusive < minInclusive) {
      throw new Error(`Invalid range ${minInclusive}..${maxInclusive}`);
    }

    const span = maxInclusive - minInclusive + 1;
    return minInclusive + Math.floor(Math.random() * span);
  }

  pick<T>(values: readonly T[]): T {
    if (values.length === 0) {
      throw new Error('Cannot pick from an empty array.');
    }

    return values[this.nextInt(0, values.length - 1)];
  }
}