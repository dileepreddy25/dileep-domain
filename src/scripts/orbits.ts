/** Orbit sizes and planet positions for My Solar System. Used to draw it and to move the planets. */

/** Orbit radius as a percentage of the drawing's width and height. */
export function orbitSize(index: number, count: number) {
  const step = count > 1 ? index / (count - 1) : 0;
  return { rx: 19 + 26 * step, ry: 20 + 23 * step };
}

/** Position after some seconds, as percentages. Closer planets go around faster, like real ones. */
export function planetAt(index: number, count: number, seconds: number) {
  const { rx, ry } = orbitSize(index, count);
  // The golden angle (2.4) spreads the starting points around the sun.
  const angle = 0.5 + index * 2.4 + (seconds * Math.PI * 2) / (50 * (rx / 19) ** 1.5);
  return { x: 50 + rx * Math.cos(angle), y: 50 + ry * Math.sin(angle) };
}
