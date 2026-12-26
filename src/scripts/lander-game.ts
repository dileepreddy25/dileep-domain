/** The rules of Land the Rocket. No drawing here, so they can be tested without a browser. */

export interface World {
  name: string;
  /** How hard it pulls, in game units. Rises like the real worlds, but gentler so that Earth stays playable. */
  gravity: number;
  /** Width of the landing pad. The sky is 100 units tall. */
  pad: number;
  /** Ground, light and dark. */
  colors: [string, string];
}

export const worlds: World[] = [
  { name: 'the Moon', gravity: 4.5, pad: 30, colors: ['#d6d3d1', '#57534e'] },
  { name: 'Mars', gravity: 6.5, pad: 25, colors: ['#fb923c', '#7c2d12'] },
  { name: 'Earth', gravity: 9, pad: 21, colors: ['#166534', '#052e16'] },
];

/** The fastest touchdown that isn't a crash. */
export const SAFE_SPEED = 16;
export const CRASH_COST = 50;
const FUEL_SECONDS = 14;
const TOP = 100;
/** Half the rocket's width. */
const SHIP = 3;

export interface Controls {
  burning: boolean;
  /** Keyboard: -1 left, 1 right. */
  direction: number;
  /** Mouse or finger: where to glide to. */
  target?: number;
}

export type Flight = ReturnType<typeof createFlight>;

/** One landing attempt. `width` is how wide the sky is, in the same units as its height of 100. */
export function createFlight(world: World, width: number, random = Math.random) {
  const margin = world.pad / 2 + 3;
  const padX = margin + random() * (width - margin * 2);
  // Starts on the other side, so there's always some steering to do.
  const x = padX > width / 2 ? width * 0.18 : width * 0.82;
  const flight = {
    x,
    y: 90,
    speedX: 0,
    /** Downward speed. */
    speed: 0,
    fuel: 1,
    power: 0,
    padX,
    state: 'flying' as 'flying' | 'landed' | 'too fast' | 'missed',
    points: 0,

    step(seconds: number, { burning, direction, target }: Controls) {
      if (flight.state !== 'flying') return;
      const on = burning && flight.fuel > 0;
      // The engine and the steering both ease in, so small taps make small changes.
      flight.power += ((on ? 1 : 0) - flight.power) * Math.min(1, seconds * 9);
      if (on) flight.fuel = Math.max(0, flight.fuel - seconds / FUEL_SECONDS);

      flight.speed = Math.min(36, flight.speed + world.gravity * (1 - 2.1 * flight.power) * seconds);
      flight.y -= flight.speed * seconds;
      if (flight.y > TOP) {
        flight.y = TOP;
        flight.speed = Math.max(0, flight.speed);
      }

      const wanted = target === undefined ? direction * 24 : Math.max(-26, Math.min(26, (target - flight.x) * 1.6));
      flight.speedX += (wanted - flight.speedX) * Math.min(1, seconds * 3.5);
      flight.x = Math.max(SHIP, Math.min(width - SHIP, flight.x + flight.speedX * seconds));

      if (flight.y > 0) return;
      flight.y = 0;
      flight.power = 0;
      if (Math.abs(flight.x - padX) > world.pad / 2) flight.state = 'missed';
      else if (flight.speed > SAFE_SPEED) flight.state = 'too fast';
      else {
        flight.state = 'landed';
        // 100 for landing, up to 50 for a soft touch, up to 100 for fuel left.
        const softness = 1 - Math.max(0, flight.speed) / SAFE_SPEED;
        flight.points = Math.round(100 + 50 * softness + 100 * flight.fuel);
      }
    },
  };
  return flight;
}

const ranks = [
  { from: 600, name: 'Legendary Lander', text: 'The passengers clapped. All of them.' },
  { from: 500, name: 'Mission Commander', text: 'Smooth. Someone at mission control just spilled their coffee.' },
  { from: 350, name: 'Trusted Pilot', text: 'Three worlds, three landings. The rocket can be used again.' },
  { from: 0, name: 'Survivor', text: 'Any landing you can walk away from is a good one.' },
];

export const rankFor = (score: number) => ranks.find(({ from }) => score >= from)!;
