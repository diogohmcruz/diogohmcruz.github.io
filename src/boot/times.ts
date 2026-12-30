// The moments of the boot, in ms. The scene and the sound both use them, so they always agree.

/** Before the boot: the light of the power button comes on, and the screen gets dark again. */
export const LIGHT = 1700;

/** The small cube falls. */
export const FALL = 420;
/** It rolls along the line. */
export const ROLL = 1900;
/** It jumps, turns in the air, and falls into the line. */
export const LEAP = 820;
export const SLAM = 150;
/** The moment when the mark is complete. */
export const COMPLETE = FALL + ROLL + LEAP + SLAM;

/** The mark stays for a moment. Then it tumbles and becomes the menu. */
export const TUMBLE = COMPLETE + 1000;
export const TUMBLE_LENGTH = 1700;
export const TUMBLES = 3;
export const END = TUMBLE + TUMBLE_LENGTH;

/** The part of the tumble that is done at a moment from 0 to 1: a fast start, and a long slow end. */
export function whirl(m: number): number {
  const start = 0.2;
  const [a, b] = [start / 2, (1 - start) / 3];
  const done = m < start ? (m * m) / (2 * start) : a + b * (1 - ((1 - m) / (1 - start)) ** 3);
  return done / (a + b);
}
