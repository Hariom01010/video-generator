import { EasingType } from "../types.js";

export type EasingFunction = (t: number) => number;

export const easingFunctions: Record<EasingType, EasingFunction> = {
  linear: (t: number) => t,
  "ease-in": (t: number) => t * t * t,
  "ease-out": (t: number) => 1 - Math.pow(1 - t, 3),
  spring: (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    const c4 = (2 * Math.PI) / 3;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
  },
};

export function evaluateEasing(type: EasingType, progress: number): number {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  const fn = easingFunctions[type] || easingFunctions.linear;
  return fn(clampedProgress);
}
