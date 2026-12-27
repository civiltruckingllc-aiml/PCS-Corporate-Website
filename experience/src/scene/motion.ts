// Input shared with the lightweight HTML navigation. Animation state stays outside React renders.
export const motion = { progress: 0, x: 0, y: 0 };
export function easeBetween(v: number, start: number, end: number) {
  const t = Math.max(0, Math.min(1, (v - start) / (end - start)));
  return t * t * (3 - 2 * t);
}
