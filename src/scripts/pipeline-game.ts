/** The rules of Pipeline Rescue, without any drawing. Positions are fractions of the play area, from 0 to 1. */
export const GAME_SECONDS = 30;

const SHIP_Y = 0.8;
// In play-area widths per second.
const KEYBOARD_SPEED = 1.3;
const POINTER_SPEED = 1.8;
// Generous for data and strict for bugs, so close calls go the player's way.
const REACH_PX = { packet: 42, gold: 42, bug: 24 };

const POINTS = { packet: 10, gold: 30, bug: -20 };
export type Kind = keyof typeof POINTS;

export interface Item {
  kind: Kind;
  x: number;
  y: number;
  speed: number;
}

/** Where the player wants to go: a position (mouse or finger), or a direction (keyboard). */
export interface Steering {
  target?: number;
  direction: number;
}

/** Catches in a row, without hitting a bug, multiply the points. */
export const multiplierFor = (streak: number) => (streak >= 10 ? 3 : streak >= 5 ? 2 : 1);

/** Highest first. */
const RANKS = [
  { from: 1000, name: 'On-Call Hero', text: 'Zero incidents. The dashboards are weeping with joy.' },
  { from: 650, name: 'Senior Pipeline Pilot', text: 'Smooth delivery. Someone might even read the documentation you wrote.' },
  { from: 350, name: 'Data Engineer', text: 'Most of the data arrived. We call that "eventually consistent".' },
  { from: 120, name: 'Junior Engineer', text: 'A few rows went missing. Nobody has noticed yet.' },
  { from: 0, name: 'Intern', text: 'You found the bugs! With your face, but still.' },
];

export const rankFor = (score: number) => RANKS.find(({ from }) => score >= from) ?? RANKS[RANKS.length - 1];

export function createGame() {
  const items: Item[] = [];
  let untilNext = 0.3;
  let lastX = 0.5;

  const game = {
    shipX: 0.5,
    shipY: SHIP_Y,
    items,
    score: 0,
    streak: 0,
    timeLeft: GAME_SECONDS,

    /** Moves everything forward and returns what the ship touched, with the points for each. */
    step(seconds: number, steering: Steering, width: number, height: number) {
      game.timeLeft = Math.max(0, game.timeLeft - seconds);
      const progress = 1 - game.timeLeft / GAME_SECONDS;

      if (steering.target !== undefined) {
        // Glides toward the mouse or finger instead of jumping, so small twitches don't matter.
        const glide = (steering.target - game.shipX) * Math.min(1, seconds * 9);
        const most = POINTER_SPEED * seconds;
        game.shipX += Math.min(most, Math.max(-most, glide));
      } else game.shipX += steering.direction * KEYBOARD_SPEED * seconds;
      const margin = 20 / width;
      game.shipX = Math.min(1 - margin, Math.max(margin, game.shipX));

      untilNext -= seconds;
      if (untilNext <= 0) {
        untilNext = 0.65 - 0.27 * progress;
        // Lands away from the last one, so a bug never hides a packet.
        const edge = 24 / width;
        let x = lastX;
        while (Math.abs(x - lastX) < 0.15) x = edge + Math.random() * (1 - 2 * edge);
        lastX = x;
        const roll = Math.random();
        const kind: Kind = roll < 0.07 ? 'gold' : roll < 0.37 + 0.13 * progress ? 'bug' : 'packet';
        items.push({ kind, x, y: -0.06, speed: 0.36 + 0.36 * progress });
      }

      const touched: (Item & { points: number })[] = [];
      for (let index = items.length - 1; index >= 0; index--) {
        const item = items[index];
        item.y += item.speed * seconds;
        const distance = Math.hypot((item.x - game.shipX) * width, (item.y - SHIP_Y) * height);
        const hit = distance < REACH_PX[item.kind];
        if (hit) {
          game.streak = item.kind === 'bug' ? 0 : game.streak + 1;
          const points = POINTS[item.kind] * (item.kind === 'bug' ? 1 : multiplierFor(game.streak));
          game.score = Math.max(0, game.score + points);
          touched.push({ ...item, points });
        }
        if (hit || item.y > 1.05) items.splice(index, 1);
      }
      return touched;
    },
  };
  return game;
}

export type Game = ReturnType<typeof createGame>;
