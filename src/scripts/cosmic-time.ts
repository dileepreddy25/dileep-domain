/**
 * Cosmic Time: each step is drawn as dots, one for every unit of the step before, with one of them lit.
 * Zooming out shrinks the whole picture into the lit dot of the next one. The counts are real.
 */
import { ages } from '../data/ages';
import { onPage } from './on-page';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const FULL_TURN = Math.PI * 2;

/** Dots in a sunflower spiral, which fills a circle evenly. Sizes are fractions of the circle's radius. */
const pictures = ages.map(({ dots }) => {
  if (dots === 1) return { points: [[0, 0]], dotRadius: 0.13, lit: 0, extent: 0.13 };
  const points = Array.from({ length: dots }, (_, index) => {
    const distance = 0.95 * Math.sqrt((index + 0.5) / dots);
    return [distance * Math.cos(index * GOLDEN_ANGLE), distance * Math.sin(index * GOLDEN_ANGLE)];
  });
  // `extent` is how much of the circle shrinks into the next lit dot.
  return { points, dotRadius: 0.62 / Math.sqrt(dots), lit: Math.floor(dots * 0.3), extent: 1 };
});

const clamp = (value: number) => Math.min(1, Math.max(0, value));

onPage(() => {
  const root = document.querySelector('[data-cosmic-time]');
  const canvas = root?.querySelector<HTMLCanvasElement>('[data-dots]');
  const context = canvas?.getContext('2d');
  const label = root?.querySelector<HTMLElement>('[data-lit-label]');
  if (!root || !canvas || !context || !label) return;

  const steps = [...root.querySelectorAll<HTMLButtonElement>('[data-step]')];
  const entries = root.querySelectorAll('[data-entry]');
  let size = 0;
  let zoom = 0; // Which step is shown. In between two steps while moving.
  let frame = 0;
  let accent = '';

  /** Draws one step's dots around (x, y), leaving out the lit one. */
  function drawDots(step: number, x: number, y: number, scale: number, opacity: number) {
    const { points, dotRadius, lit } = pictures[step];
    const radius = dotRadius * scale;
    const middle = size / 2;
    if (opacity <= 0) return;
    context!.globalAlpha = 0.6 * opacity;
    context!.fillStyle = accent;
    context!.beginPath();
    for (let index = 0; index < points.length; index++) {
      if (index === lit) continue;
      const left = x + points[index][0] * scale;
      const top = y + points[index][1] * scale;
      if (Math.hypot(left - middle, top - middle) > middle + radius) continue;
      if (radius < 1.2) context!.rect(left - radius, top - radius, radius * 2, radius * 2);
      else {
        context!.moveTo(left + radius, top);
        context!.arc(left, top, radius, 0, FULL_TURN);
      }
    }
    context!.fill();
  }

  function drawLit(x: number, y: number, radius: number, opacity: number) {
    if (opacity <= 0) return;
    context!.globalAlpha = opacity;
    context!.fillStyle = '#fff';
    context!.shadowColor = accent;
    context!.shadowBlur = 16;
    context!.beginPath();
    context!.arc(x, y, Math.max(radius, 1.8), 0, FULL_TURN);
    context!.fill();
    context!.shadowBlur = 0;
    // A ring helps the eye find it among thousands.
    if (radius < 5) {
      context!.strokeStyle = '#fff';
      context!.lineWidth = 1.2;
      context!.beginPath();
      context!.arc(x, y, 8, 0, FULL_TURN);
      context!.stroke();
    }
  }

  function draw() {
    if (!size) return;
    const middle = size / 2;
    const full = middle - 1;
    context!.clearRect(0, 0, size, size);
    context!.save();
    context!.beginPath();
    context!.arc(middle, middle, full, 0, FULL_TURN);
    context!.clip();

    const step = Math.floor(zoom);
    const progress = zoom - step;
    const { points, dotRadius, lit } = pictures[step];
    const [litX, litY] = points[lit];
    if (!progress) {
      drawDots(step, middle, middle, full, 1);
      drawLit(middle + litX * full, middle + litY * full, dotRadius * full, 1);
    } else {
      // The next picture starts so large that its lit dot is the size of this whole picture, then shrinks to fit.
      const next = pictures[step + 1];
      const [nextX, nextY] = next.points[next.lit];
      const start = pictures[step].extent / next.dotRadius;
      const scale = start ** (1 - progress);
      const travel = (start - scale) / (start - 1);
      const x = middle + nextX * full * travel;
      const y = middle + nextY * full * travel;
      const swap = clamp((progress - 0.3) / 0.35);
      const inner = (scale / start) * full;

      drawDots(step + 1, x - nextX * full * scale, y - nextY * full * scale, full * scale, 1);
      drawDots(step, x, y, inner, 1 - swap);
      drawLit(x + litX * inner, y + litY * inner, dotRadius * inner, 1 - swap);
      drawLit(x, y, next.dotRadius * full * scale, swap);
    }
    context!.restore();

    context!.globalAlpha = 0.5;
    context!.strokeStyle = accent;
    context!.lineWidth = 1;
    context!.beginPath();
    context!.arc(middle, middle, full - 0.5, 0, FULL_TURN);
    context!.stroke();
    context!.globalAlpha = 1;
  }

  function placeLabel() {
    const { points, dotRadius, lit } = pictures[zoom];
    const [x, y] = points[lit];
    const half = size / 2;
    label!.textContent = ages[zoom].lit;
    label!.style.left = `${half + x * half}px`;
    label!.style.top = `${half + y * half + Math.max(dotRadius * half, 8) + 5}px`;
    label!.style.opacity = '1';
  }

  function zoomTo(target: number) {
    cancelAnimationFrame(frame);
    label!.style.opacity = '0';
    const from = zoom;
    const start = performance.now();
    const duration = reducedMotion.matches ? 0 : 1100 + 700 * Math.abs(target - from);
    const move = (now: number) => {
      const progress = duration ? clamp((now - start) / duration) : 1;
      zoom = progress === 1 ? target : from + (target - from) * (0.5 - Math.cos(progress * Math.PI) / 2);
      draw();
      if (progress < 1) frame = requestAnimationFrame(move);
      else placeLabel();
    };
    if (target === from) placeLabel();
    else move(start);
  }

  steps.forEach((step, picked) =>
    step.addEventListener('click', () => {
      steps.forEach((other, index) => other.setAttribute('aria-pressed', String(index === picked)));
      entries.forEach((entry, index) => entry.classList.toggle('invisible', index !== picked));
      zoomTo(picked);
    }),
  );

  const readTheme = () => {
    accent = getComputedStyle(document.documentElement).getPropertyValue('--accent');
    draw();
  };
  const themeWatcher = new MutationObserver(readTheme);
  themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  document.addEventListener(
    'astro:before-swap',
    () => {
      cancelAnimationFrame(frame);
      themeWatcher.disconnect();
    },
    { once: true },
  );
  readTheme();

  // Also runs when the section is first shown, which is when its size becomes known.
  new ResizeObserver(() => {
    size = canvas.clientWidth;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.height = size * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
    if (Number.isInteger(zoom)) placeLabel();
  }).observe(canvas);
});
