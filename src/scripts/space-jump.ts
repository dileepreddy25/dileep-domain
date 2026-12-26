/** Jump on Other Worlds: five astronauts jump with the same push. Heights and times follow real gravity, to scale. */
import { jumpWorlds, TAKEOFF_SPEED } from '../data/jumps';
import { isSoundOn, sounds, wakeSounds } from './game-sounds';
import { onPage } from './on-page';

/** How many meters the picture is tall: the highest jump, an astronaut and a little air. */
const VIEW_METERS = Math.max(...jumpWorlds.map(({ height }) => height)) + 2.5;
const PERSON = 1.8;
const CROUCH_SECONDS = 0.18;

const stars = Array.from({ length: 50 }, () => [Math.random(), Math.random() * 0.85, 0.5 + Math.random()]);

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-jump]');
  const canvas = root?.querySelector('canvas');
  const context = canvas?.getContext('2d');
  const all = root?.querySelector<HTMLButtonElement>('[data-jump-all]');
  const text = root?.querySelector<HTMLElement>('[data-jump-text]');
  if (!root || !canvas || !context || !all || !text) return;

  const buttons = root.querySelectorAll<HTMLButtonElement>('[data-jump-world]');
  // Seconds since each astronaut started to crouch; undefined while standing.
  const jumps: (number | undefined)[] = jumpWorlds.map(() => undefined);
  const highest = jumpWorlds.map(() => 0);
  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let accent = '';

  /** Height of the feet in meters, at this moment. */
  function feet(index: number) {
    const air = (jumps[index] ?? 0) - CROUCH_SECONDS;
    return air > 0 ? Math.max(0, TAKEOFF_SPEED * air - (jumpWorlds[index].gravity * air * air) / 2) : 0;
  }

  /** An astronaut 10 units tall, standing on (0, 0). `bend` goes from 0 (standing) to 1 (crouching). */
  function drawAstronaut(size: number, bend: number, flying: boolean) {
    const ctx = context!;
    ctx.save();
    ctx.scale(size / 10, size / 10);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1.5;
    const hip = -3.4 + bend * 1.2;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(side * 0.8, hip);
      ctx.lineTo(side * (1 + bend), -0.75);
      ctx.moveTo(side * 1.6, hip - 2.6);
      ctx.lineTo(side * 3.2, hip + (flying ? -4.6 : -0.6));
    }
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(-2.3, hip - 3.2, 4.6, 2.8);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.roundRect(-1.7, hip - 3.4, 3.4, 4, 1);
    ctx.arc(0, hip - 4.7, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.roundRect(-1.2, hip - 5.6, 2.4, 1.7, 0.8);
    ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!width) return;
    const ctx = context!;
    const lane = width / jumpWorlds.length;
    const floor = height - 12;
    const meter = (floor - 4) / VIEW_METERS;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    for (const [x, y, size] of stars) {
      ctx.globalAlpha = 0.2 + size * 0.2;
      ctx.fillRect(x * width, y * height, size, size);
    }
    ctx.globalAlpha = 1;
    jumpWorlds.forEach(({ color }, index) => {
      const middle = lane * (index + 0.5);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(middle, floor + 14, lane * 0.47, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // A dashed line marks the highest point reached by the feet.
      if (highest[index]) {
        const top = floor - highest[index] * meter;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(middle - lane * 0.4, top);
        ctx.lineTo(middle + lane * 0.4, top);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      const time = jumps[index];
      const crouching = time !== undefined && time < CROUCH_SECONDS;
      const up = feet(index);
      ctx.save();
      ctx.translate(middle, floor - 1 - up * meter);
      drawAstronaut(PERSON * meter, crouching ? Math.sin((time / CROUCH_SECONDS) * Math.PI) : 0, up > 0);
      ctx.restore();
    });
  }

  function tick(now: number) {
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    jumpWorlds.forEach((world, index) => {
      const time = jumps[index];
      if (time === undefined) return;
      jumps[index] = time + seconds;
      const air = time + seconds - CROUCH_SECONDS;
      // The exact peak, not the highest frame drawn.
      highest[index] = air * 2 >= world.seconds ? world.height : Math.max(highest[index], feet(index));
      if (air >= world.seconds) jumps[index] = undefined;
    });
    draw();
    frame = jumps.some((time) => time !== undefined) ? requestAnimationFrame(tick) : 0;
  }

  function jump(indexes: number[]) {
    wakeSounds();
    if (isSoundOn()) sounds.jump();
    for (const index of indexes) {
      if (jumps[index] !== undefined) continue; // Still in the air.
      jumps[index] = 0;
      highest[index] = 0;
    }
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  all.addEventListener('click', () => {
    jump(jumpWorlds.map((_, index) => index));
    text.textContent = 'Keep an eye on Pluto. It takes 10 seconds to come back down.';
  });
  buttons.forEach((button, index) =>
    button.addEventListener('click', () => {
      jump([index]);
      text.textContent = jumpWorlds[index].text;
    }),
  );

  const readTheme = () => {
    accent = getComputedStyle(document.documentElement).getPropertyValue('--accent');
    draw();
  };
  const themeWatcher = new MutationObserver(readTheme);
  themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  const sizeWatcher = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  });
  sizeWatcher.observe(canvas);
  document.addEventListener(
    'astro:before-swap',
    () => {
      cancelAnimationFrame(frame);
      themeWatcher.disconnect();
      sizeWatcher.disconnect();
    },
    { once: true },
  );
  readTheme();
});
