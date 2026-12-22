/** The curve of the Mission Log's flight path. Used to draw it and to fly the rocket along it. */

/** Where the last stop sits along the path. The rest is the dotted part: all the time still ahead. */
const NOW = 0.62;

/** Position along the path, from 0 (start) to 1 (end), as percentages of the drawing's width and height. */
export const pointAt = (t: number) => ({ x: 98 * t, y: 82 - 74 * t ** 1.7 });

/** Positions of all stops, given each one's distance from the stop before. The first distance isn't used. */
export function stopPositions(gaps: number[]) {
  const distances = gaps.map((_, index) => gaps.slice(1, index + 1).reduce((sum, gap) => sum + gap, 0));
  const total = distances[distances.length - 1] || 1;
  return distances.map((distance) => (distance / total) * NOW);
}

/** SVG path between two positions, for a 100 x 100 drawing. */
export function pathBetween(from: number, to: number) {
  const steps = 40;
  const points = Array.from({ length: steps + 1 }, (_, step) => {
    const { x, y } = pointAt(from + ((to - from) * step) / steps);
    return `${x.toFixed(2)} ${y.toFixed(2)}`;
  });
  return `M${points.join('L')}`;
}
