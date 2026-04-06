/** Clamp a value between min and max. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Apply a drift: value moves toward target by rate*dt, then add random noise. */
export function drift(
  value: number,
  target: number,
  rate: number,
  dt: number,
  noise = 0,
): number {
  const diff = target - value;
  const step = diff * rate * dt;
  const jitter = noise > 0 ? (Math.random() - 0.5) * 2 * noise * dt : 0;
  return value + step + jitter;
}

/** Returns true with the given per-second probability over dt seconds. */
export function chancePerSecond(probabilityPerSec: number, dt: number): boolean {
  const p = 1 - Math.pow(1 - probabilityPerSec, dt);
  return Math.random() < p;
}

/** Round to N decimal places. */
export function round(value: number, decimals = 1): number {
  const f = Math.pow(10, decimals);
  return Math.round(value * f) / f;
}
