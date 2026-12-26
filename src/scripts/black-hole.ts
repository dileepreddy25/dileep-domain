/**
 * Black Hole: hold a ship near Sagittarius A* and compare clocks, or drop a star and watch it stretch.
 * Clocks use the real formula for a ship that hovers in place: time passes sqrt(1 - edge / distance) as fast.
 */
import { fitCanvas } from './canvas';
import { onPage } from './on-page';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
/** Radius of the point of no return in km, for 4.3 million Suns. */
const EDGE_KM = 12_700_000;
/** Height above the edge, compared with its radius: from 10 times down to a few meters. */
const heightAt = (closer: number) => 10 ** (1 - 10.6 * closer);
const slowdown = (height: number) => Math.sqrt((1 + height) / height);

const HOUR = 1;
const DAY = 24;
const YEAR = 8766;
const MONTH = YEAR / 12;

function duration(hours: number) {
  if (hours < 2) {
    const minutes = Math.round((hours - 1) * 60);
    return minutes ? `1 hour ${minutes} min` : '1 hour';
  }
  const [amount, unit] = hours < 2 * DAY ? [hours / HOUR, 'hours'] : hours < 2 * MONTH ? [hours / DAY, 'days'] : hours < 2 * YEAR ? [hours / MONTH, 'months'] : [hours / YEAR, 'years'];
  return `${amount < 10 ? amount.toFixed(1) : Math.round(amount)} ${unit}`;
}

function distance(km: number) {
  if (km >= 1e6) return `${(km / 1e6).toFixed(km < 1e7 ? 1 : 0)} million km`;
  if (km >= 1) return `${Number(km.toPrecision(2)).toLocaleString('en-US')} km`;
  return `${Math.round(km * 1000)} meters`;
}

function describe(factor: number) {
  if (factor < 1.12) return 'A safe distance. Your clock and Earth agree, almost.';
  if (factor < 2) return "Your clock is slowing down. You can't feel it.";
  if (factor < DAY) return 'Every hour here costs you many more at home.';
  if (factor < 2 * MONTH) return 'One hour here, and days have gone by on Earth.';
  if (factor < YEAR) return 'One hour here, and you have missed months of messages.';
  return 'One hour here, and your friends on Earth are years older.';
}

/** Bits of the falling star. Distances are in edge radii, with the black hole at (0, 0). */
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
}
const STAR_SECONDS = 13;
/** The star's path is seen at an angle, which keeps it inside the picture. */
const TILT = 0.45;
const sky = Array.from({ length: 110 }, () => [Math.random(), Math.random(), 0.5 + Math.random()]);
const dust = Array.from({ length: 170 }, () => ({ angle: Math.random() * Math.PI * 2, radius: 1.7 + Math.random() * 2.1, size: 0.6 + Math.random() }));

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-hole]');
  const canvas = root?.querySelector('canvas');
  const context = canvas?.getContext('2d');
  const slider = root?.querySelector<HTMLInputElement>('[data-closer]');
  const drop = root?.querySelector<HTMLButtonElement>('[data-drop]');
  if (!root || !canvas || !context || !slider || !drop) return;
  const find = (name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!;
  const earthTime = find('time=earth');
  const hands = ['you', 'earth'].map((key) => root.querySelector<SVGPathElement>(`[data-hand=${key}]`)!);

  let width = 0;
  let height = 0;
  let accent = '';
  let closer = 0;
  let target = 0;
  let factor = 1;
  let frame = 0;
  let last = 0;
  let spin = 0;
  const turns = [0, 0];
  let bits: Bit[] = [];
  let starAge = 0;

  const middle = () => ({ x: width * (width < 500 ? 0.3 : 0.34), y: height / 2, size: Math.min(height * 0.2, width * 0.075) });
  /** The ship's range on the picture, from far to the edge. */
  const range = () => {
    const { x, size } = middle();
    return { far: width - 34, near: x + size + 13 };
  };

  function drawDisk(front: boolean) {
    const ctx = context!;
    const { size } = middle();
    // One side of the disk turns towards us, which makes it brighter.
    const shine = ctx.createLinearGradient(-size * 4, 0, size * 4, 0);
    shine.addColorStop(0, '#fff1d6');
    shine.addColorStop(0.35, '#ffb45e');
    shine.addColorStop(1, '#b8431a');
    ctx.strokeStyle = ctx.fillStyle = shine;
    const [from, to] = front ? [0, Math.PI] : [Math.PI, Math.PI * 2];
    for (let ring = 0; ring < 22; ring++) {
      const radius = size * (1.65 + ring * 0.1);
      ctx.globalAlpha = 0.34 * (1 - ring / 23);
      ctx.lineWidth = size * 0.11;
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.17, 0, from, to);
      ctx.stroke();
    }
    for (const { angle, radius, size: dot } of dust) {
      const now = (angle + (spin * 4) / radius ** 1.5) % (Math.PI * 2);
      if (now < Math.PI !== front) continue;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(Math.cos(now) * radius * size, Math.sin(now) * radius * size * 0.17, dot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    if (!width) return;
    const ctx = context!;
    const { x, y, size } = middle();
    ctx.clearRect(0, 0, width, height);

    // Background stars, pushed outward by the bending of light.
    ctx.fillStyle = '#fff';
    for (const [across, down, dot] of sky) {
      const dx = across * width - x;
      const dy = down * height - y;
      const away = Math.hypot(dx, dy) || 1;
      const bent = (away + Math.sqrt(away * away + 10 * size * size)) / 2;
      ctx.globalAlpha = 0.25 + dot * 0.3;
      ctx.fillRect(x + (dx / away) * bent, y + (dy / away) * bent, dot, dot);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(x, y);
    drawDisk(false);
    // Light from the far side of the disk, bent over and under the hole.
    const halo = ctx.createRadialGradient(0, 0, size * 0.95, 0, 0, size * 1.6);
    halo.addColorStop(0, 'rgba(255,240,214,0.95)');
    halo.addColorStop(0.18, 'rgba(255,180,94,0.6)');
    halo.addColorStop(1, 'rgba(184,67,26,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
    drawDisk(true);

    if (bits.length) {
      ctx.fillStyle = '#bfe3ff';
      const fading = Math.min(1, (STAR_SECONDS - starAge) / 1.5);
      ctx.globalAlpha = 0.9 * fading;
      const scale = Math.min(size, (width - x - 20) / 10);
      for (const bit of bits) {
        const down = bit.y * TILT;
        if (down < 0 && Math.hypot(bit.x, down) * scale < size) continue; // Behind the hole.
        ctx.beginPath();
        ctx.arc(bit.x * scale, down * scale, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // The ship, pointing away from the hole with its engine on, because it has to fight to stay put.
    const { far, near } = range();
    const shipX = far + (near - far) * closer;
    const push = 5 + 9 * closer + (reducedMotion.matches ? 0 : Math.sin(spin * 40) * 1.5);
    ctx.save();
    ctx.translate(shipX, y);
    ctx.shadowColor = accent;
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-9, -3.5);
    ctx.lineTo(-9 - push * 0.5, 0);
    ctx.lineTo(-9, 3.5);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.quadraticCurveTo(6, -8, -9, -6);
    ctx.lineTo(-9, 6);
    ctx.quadraticCurveTo(6, 8, 15, 0);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-3, -6.5);
    ctx.lineTo(-11, -12);
    ctx.lineTo(-9, -5);
    ctx.moveTo(-3, 6.5);
    ctx.lineTo(-11, 12);
    ctx.lineTo(-9, 5);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(4, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function describeNow() {
    const above = heightAt(closer);
    factor = slowdown(above);
    const text = duration(factor);
    if (earthTime.textContent !== text) earthTime.textContent = text;
    const next = bits.length ? "Gravity pulls harder on the star's near side, so it stretches into spaghetti. That is the real term." : describe(factor);
    if (find('hole-text').textContent !== next) find('hole-text').textContent = next;
    find('height').textContent = `You are ${distance(above * EDGE_KM)} above the point of no return.`;
    slider!.setAttribute('aria-valuetext', `1 hour for you is ${text} on Earth`);
  }

  function moveStar(seconds: number) {
    starAge += seconds;
    const steps = 12;
    const step = (seconds * 6.5) / steps;
    for (let count = 0; count < steps; count++) {
      for (const bit of bits) {
        const r = Math.hypot(bit.x, bit.y);
        // A standard stand-in for a black hole's pull. The small drag lets the leftovers spiral in.
        const pull = 0.5 / Math.max(r - 1, 0.05) ** 2 / r;
        bit.vx += (-bit.x * pull - bit.vx * 0.004) * step;
        bit.vy += (-bit.y * pull - bit.vy * 0.004) * step;
        bit.x += bit.vx * step;
        bit.y += bit.vy * step;
      }
      bits = bits.filter(({ x, y }) => Math.hypot(x, y) > 1.06);
    }
    if (starAge >= STAR_SECONDS) bits = [];
    drop!.disabled = bits.length > 0;
  }

  function tick(now: number) {
    const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05);
    last = now;
    closer = reducedMotion.matches ? target : closer + (target - closer) * (1 - Math.exp(-seconds * 9));
    if (Math.abs(closer - target) < 0.0004) closer = target;
    if (bits.length) moveStar(seconds);
    describeNow();
    if (!reducedMotion.matches) {
      spin += seconds * 0.5;
      // Earth's clock keeps a steady pace, and yours falls behind.
      turns[1] += seconds * 90;
      turns[0] += (seconds * 90) / factor;
      hands.forEach((hand, index) => hand.setAttribute('transform', `rotate(${turns[index] % 360})`));
    }
    draw();
    const still = reducedMotion.matches && closer === target && !bits.length;
    frame = width && !still ? requestAnimationFrame(tick) : 0;
  }

  function start() {
    if (frame || !width) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  slider.addEventListener('input', () => {
    target = slider.valueAsNumber / 1000;
    start();
  });
  drop.addEventListener('click', () => {
    starAge = 0;
    bits = Array.from({ length: 420 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.sqrt(Math.random()) * 0.42;
      return { x: 8.6 + Math.cos(angle) * radius, y: -1.2 + (Math.sin(angle) * radius) / TILT / 1.3, vx: -0.12, vy: 0.262 };
    });
    start();
  });

  let grabbed: number | null = null;
  canvas.addEventListener('pointerdown', (event) => {
    const { far, near } = range();
    grabbed = event.offsetX - (far + (near - far) * closer);
    if (Math.abs(grabbed) > 40) grabbed = 0;
    canvas.setPointerCapture(event.pointerId);
    steer(event);
  });
  function steer(event: PointerEvent) {
    if (grabbed === null) return;
    const { far, near } = range();
    target = Math.min(1, Math.max(0, (event.offsetX - grabbed - far) / (near - far)));
    slider!.value = String(target * 1000);
    start();
  }
  canvas.addEventListener('pointermove', steer);
  for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => (grabbed = null));

  const readTheme = () => {
    accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    draw();
  };
  const themeWatcher = new MutationObserver(readTheme);
  themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  // Moves only while the section is open: its size is 0 when hidden.
  const stopFitting = fitCanvas(canvas, context, (newWidth, newHeight) => {
    width = newWidth;
    height = newHeight;
    draw();
    start();
  });
  document.addEventListener(
    'astro:before-swap',
    () => {
      width = 0;
      cancelAnimationFrame(frame);
      themeWatcher.disconnect();
      stopFitting();
    },
    { once: true },
  );
  readTheme();
  // Browsers may restore the slider's old position on reload.
  slider.value = '0';
  describeNow();
});
