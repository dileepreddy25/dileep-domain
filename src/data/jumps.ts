/** A normal standing jump on Earth, in meters. Everyone on the page leaves the ground at the speed this takes. */
const EARTH_JUMP = 0.5;
const EARTH_GRAVITY = 9.81;
export const TAKEOFF_SPEED = Math.sqrt(2 * EARTH_GRAVITY * EARTH_JUMP);

/** Strongest pull first, so the jumps rise from left to right. Gravity is in meters per second squared. */
export const jumpWorlds = [
  { name: 'Jupiter', gravity: 24.8, color: '#d6a77a', text: 'On Jupiter you’d barely clear one stair. It has no solid ground either, so we pretended.' },
  { name: 'Earth', gravity: EARTH_GRAVITY, color: '#38bdf8', text: 'On Earth you’d make it onto a chair, and be back down in under a second.' },
  { name: 'Mars', gravity: 3.71, color: '#fb923c', text: 'On Mars you’d jump right over a kitchen table.' },
  { name: 'Moon', gravity: 1.62, color: '#d6d3d1', text: 'On the Moon you’d float up as high as a basketball hoop.' },
  { name: 'Pluto', gravity: 0.62, color: '#e7c9a9', text: 'On Pluto you’d sail as high as a two-story house, and hang there for 10 seconds.' },
].map((world) => ({
  ...world,
  height: TAKEOFF_SPEED ** 2 / (2 * world.gravity),
  seconds: (2 * TAKEOFF_SPEED) / world.gravity,
}));
