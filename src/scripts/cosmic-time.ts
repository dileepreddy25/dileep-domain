/**
 * Cosmic Time: a timeline of the universe that always ends today. Zooming in shortens the time it shows, from
 * 13.8 billion years down to one human life. Everything on the line is to scale at every moment.
 */
import { captions, events, LIFE, UNIVERSE } from '../data/universe';
import { onPage } from './on-page';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const ZOOM_RANGE = Math.log(UNIVERSE / LIFE);
const FIND_MS = 28000;
const RETURN_MS = 3500;

/** Stars stream out of "today" as you zoom in. Each has a direction and a place in the endless stream. */
const STREAM = 5;
const stars = Array.from({ length: 240 }, () => ({
  angle: (Math.random() - 0.5) * 2.4,
  place: Math.random() * STREAM,
  size: 0.6 + Math.random() * 1.1,
}));

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
/** Rises smoothly from 0 to 1 between `from` and `to`. */
const fade = (value: number, from: number, to: number) => {
  const part = clamp((value - from) / (to - from));
  return part * part * (3 - 2 * part);
};

function years(value: number) {
  const [amount, unit] = value >= 1e9 ? [value / 1e9, ' billion'] : value >= 1e6 ? [value / 1e6, ' million'] : [value, ''];
  const digits = unit ? 3 : Math.max(2, value >= 1000 ? 3 : Math.ceil(Math.log10(value + 1)));
  return `${amount.toLocaleString('en-US', { maximumSignificantDigits: digits })}${unit} years`;
}

onPage(() => {
  const root = document.querySelector('[data-cosmic-time]');
  const canvas = root?.querySelector<HTMLCanvasElement>('[data-timeline]');
  const context = canvas?.getContext('2d');
  const slider = root?.querySelector<HTMLInputElement>('[data-zoom]');
  const button = root?.querySelector<HTMLButtonElement>('[data-find]');
  const span = root?.querySelector<HTMLElement>('[data-span]');
  const caption = root?.querySelector<HTMLElement>('[data-caption]');
  if (!root || !canvas || !context || !slider || !button || !span || !caption) return;

  let width = 0;
  let height = 0;
  let zoom = 0; // 0 shows all of time, 1 shows one human life.
  let target = 0;
  let trip: { from: number; to: number; start: number; duration: number } | null = null;
  let frame = 0;
  let lastFrame = 0;
  let accent = '';
  let font = '';

  function draw(speed = 0) {
    if (!width) return;
    const ctx = context!;
    const shown = UNIVERSE * Math.exp(-ZOOM_RANGE * zoom);
    const edge = width < 500 ? 14 : 24;
    const today = width - edge;
    const length = today - edge;
    const line = height - 42;
    const lifeWidth = (LIFE / shown) * length;
    ctx.clearRect(0, 0, width, height);

    // Stars, thinning out near the line's end so that "today" stays clear.
    ctx.fillStyle = ctx.strokeStyle = accent;
    for (const { angle, place, size } of stars) {
      const position = (place + zoom * ZOOM_RANGE) % STREAM;
      const distance = width * 1.1 * Math.exp(position - STREAM);
      const x = today - Math.cos(angle) * distance;
      const y = line - Math.sin(angle) * distance;
      if (x < 0 || y < 0 || y > line + 10) continue; // Leaves room for the label under the line.
      ctx.globalAlpha = 0.5 * fade(position, 0, 1.5) * fade(STREAM - position, 0, 0.3);
      const streak = Math.min(Math.abs(speed) * distance * 0.045, 40);
      if (streak > 2) {
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(angle) * streak, y + Math.sin(angle) * streak);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // The timeline. Once zoomed in, it carries on past the left edge.
    const lineStart = Math.max(0, today - (UNIVERSE / shown) * length);
    const glow = ctx.createLinearGradient(0, 0, today, 0);
    glow.addColorStop(0, `color-mix(in srgb, ${accent} ${lineStart > 0 ? 70 : 10}%, transparent)`);
    glow.addColorStop(0.25, accent);
    glow.addColorStop(1, accent);
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = glow;
    ctx.fillRect(lineStart, line - 1.5, today - lineStart, 3);

    // One tick per year when a life fills the line, taller every ten years.
    const ticks = 1 - fade(shown, 150, 400);
    if (ticks > 0) {
      ctx.fillStyle = accent;
      for (let year = 0; year <= shown; year++) {
        ctx.globalAlpha = 0.5 * ticks;
        const tall = year % 10 === 0 ? 9 : 5;
        ctx.fillRect(today - (year / shown) * length - 0.5, line - tall, 1, tall);
      }
    }

    // Events, in rows so that labels never overlap.
    const phone = width < 500;
    const size = phone ? 11 : 13;
    const high = Math.max(line - height * 0.62, size * 2 + 6);
    const last = phone ? 4 : 2;
    const low = Math.max(line - height * (phone ? 0.13 : 0.2), high + (size * 2 + 8) * last);
    const rowTop = (row: number) => low + ((high - low) * row) / last;
    const visible = events
      .map((event) => {
        const part = event.age / shown;
        const opacity = fade(part, 0.07, 0.16) * (1 - fade(part, 1.01, 1.08));
        return { ...event, opacity, x: today - part * length, top: rowTop(event.rows[phone ? 1 : 0]) };
      })
      .filter(({ opacity }) => opacity > 0);
    for (const { x, top, opacity } of visible) {
      ctx.globalAlpha = opacity * 0.6;
      ctx.fillStyle = accent;
      ctx.fillRect(x - 0.5, top + 4, 1, line - top - 4);
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      ctx.arc(x, line, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    for (const { name, age, x, top, opacity, startsAtLine } of visible) {
      const when = `${years(age)} ago`;
      ctx.font = `600 ${size}px ${font}`;
      const nameWidth = ctx.measureText(name).width;
      ctx.font = `400 ${size - 1}px ${font}`;
      const textWidth = Math.max(nameWidth, ctx.measureText(when).width);
      const left = Math.max(2, startsAtLine ? x - 4 : x - textWidth + 4);
      // Clears stars and other events' lines from behind the text.
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = opacity;
      ctx.fillRect(left - 3, top - size * 2 - 5, textWidth + 6, size * 2 + 8);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(when, left, top - 2);
      ctx.font = `600 ${size}px ${font}`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(name, left, top - size - 5);
    }

    // You: drawn to scale, with a ring around it for as long as it is too small to see.
    ctx.globalAlpha = 1;
    ctx.fillStyle = ctx.strokeStyle = '#fff';
    ctx.shadowColor = accent;
    ctx.shadowBlur = 14;
    ctx.fillRect(today - lifeWidth, line - 3, lifeWidth, 6);
    const ring = 1 - fade(lifeWidth, 8, 30);
    if (ring > 0) {
      ctx.globalAlpha = ring;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(today, line, 9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.font = `700 ${size + 1}px ${font}`;
    const label = lifeWidth < 8 ? 'You are in here' : 'Your life, 80 years';
    const labelWidth = ctx.measureText(label).width;
    ctx.fillText(label, clamp(today - lifeWidth / 2 - labelWidth / 2, 2, width - labelWidth - 2), line + 29);
  }

  function describe() {
    const shown = UNIVERSE * Math.exp(-ZOOM_RANGE * zoom);
    const text = years(shown);
    span!.textContent = text;
    // Allows for rounding at the ends of the slider.
    const next = captions.find(({ from }) => shown * 1.001 >= from)!.text;
    if (caption!.textContent !== next) caption!.textContent = next;
    slider!.setAttribute('aria-valuetext', `Showing the last ${text}`);
    button!.textContent = (trip ? trip.to : target) > 0.98 && zoom > 0.98 ? 'Back to the start' : trip?.to === 1 ? 'Pause' : 'Find me';
  }

  function move(now: number) {
    const seconds = clamp((now - lastFrame) / 1000, 0.001, 0.05);
    lastFrame = now;
    const before = zoom;
    if (trip) {
      const progress = trip.duration ? clamp((now - trip.start) / trip.duration) : 1;
      // Mostly steady, with a soft start and stop.
      const eased = progress - Math.sin(progress * Math.PI * 2) / (Math.PI * 4);
      zoom = target = trip.from + (trip.to - trip.from) * eased;
      if (progress === 1) {
        zoom = target = trip.to;
        trip = null;
      }
      slider!.value = String(zoom * 1000);
    } else {
      zoom = reducedMotion.matches ? target : zoom + (target - zoom) * (1 - Math.exp(-seconds * 10));
      if (Math.abs(target - zoom) < 0.0002) zoom = target;
    }
    const moving = trip !== null || zoom !== target;
    draw(moving && !reducedMotion.matches ? ((zoom - before) * ZOOM_RANGE) / seconds : 0);
    describe();
    frame = moving ? requestAnimationFrame(move) : 0;
  }

  function start() {
    if (frame) return;
    lastFrame = performance.now();
    frame = requestAnimationFrame(move);
  }

  function zoomTo(value: number) {
    trip = null;
    target = clamp(value);
    start();
  }

  slider.addEventListener('input', () => zoomTo(slider.valueAsNumber / 1000));

  button.addEventListener('click', () => {
    if (trip?.to === 1) {
      zoomTo(zoom);
      return;
    }
    const to = zoom > 0.98 ? 0 : 1;
    const duration = reducedMotion.matches ? 0 : to ? Math.max(FIND_MS * (1 - zoom), 1500) : RETURN_MS;
    trip = { from: zoom, to, start: performance.now(), duration };
    start();
  });

  // Dragging the timeline left pulls the past away, which zooms in.
  let drag: { x: number; zoom: number } | null = null;
  canvas.addEventListener('pointerdown', (event) => {
    drag = { x: event.clientX, zoom };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!drag || Math.abs(event.clientX - drag.x) < 3) return;
    zoomTo(drag.zoom + (drag.x - event.clientX) / (width * 1.5));
    slider.value = String(target * 1000);
  });
  for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, () => (drag = null));

  const readTheme = () => {
    const style = getComputedStyle(document.documentElement);
    accent = style.getPropertyValue('--accent').trim();
    font = getComputedStyle(root).fontFamily;
    draw();
  };
  const themeWatcher = new MutationObserver(readTheme);
  themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] });

  // Also runs when the section is first shown, which is when its size becomes known.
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
  // Browsers may restore the slider's old position on reload.
  slider.value = '0';
  describe();
});
