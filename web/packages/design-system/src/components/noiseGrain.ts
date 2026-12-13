export interface GrainDot {
  /** Normalised position in [0, 1). */
  readonly x: number;
  readonly y: number;
  /** Alpha multiplier (0.45–1.2) and size in CSS px (0.75–1.4). */
  readonly alphaFactor: number;
  readonly size: number;
}

/** mulberry32: tiny seeded PRNG so the grain pattern is identical on every redraw. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GRAIN_SEED = 0x9e3779b1;

/**
 * Generates `count` grain dots deterministically. The sequence is prefix-stable
 * (`createGrain(n)` is the first `n` of `createGrain(m)` for `m > n`), so resizing the
 * viewport only reveals/hides dots instead of reshuffling every one (no flicker).
 */
export function createGrain(count: number): readonly GrainDot[] {
  const random = mulberry32(GRAIN_SEED);
  const dots: GrainDot[] = [];
  for (let i = 0; i < count; i += 1) {
    dots.push({
      x: random(),
      y: random(),
      alphaFactor: 0.45 + random() * 0.75,
      size: 0.75 + random() * 0.65,
    });
  }
  return dots;
}
