export class SeededRNG {
  private state: number;

  constructor(seed: number) {
    // Normalize seed into non-zero uint32
    this.state = (Math.floor(seed) >>> 0) || 1;
  }

  /** Mulberry32 deterministic PRNG returning [0, 1) */
  next(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Integer in [min, max] inclusive */
  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  /** Float in [min, max) */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Pick an element from a non-empty array */
  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)];
  }

  /** Clone current RNG state for lookahead branching */
  clone(salt = 0): SeededRNG {
    const copy = new SeededRNG(1);
    copy.state = ((this.state ^ (salt * 0x9e3779b9)) >>> 0) || 1;
    return copy;
  }
}
