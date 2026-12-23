/**
 * Mission Log: when it first comes into view, the rocket flies from the first stop to Now and draws the path.
 * After that, picking a stop flies the rocket there and shows its entry.
 */
import { pointAt } from './flight-path';
import { onPage } from './on-page';

const HOVER_PX = 24; // How far above the line the rocket flies.
const PAUSE_MS = 350; // How long the rocket rests at each stop on its first flight.
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

onPage(() => {
  const log = document.querySelector('[data-mission-log]');
  const area = log?.querySelector<HTMLElement>('[data-flight]');
  const rocket = log?.querySelector<HTMLElement>('[data-rocket]');
  if (!log || !area || !rocket) return;

  const stops = [...log.querySelectorAll<HTMLButtonElement>('[data-stop]')];
  const entries = log.querySelectorAll('[data-entry]');
  let position = Number(stops.find((stop) => stop.getAttribute('aria-pressed') === 'true')?.dataset.stop);
  let flight = 0;

  /** Puts the rocket just above the line, pointing along it. */
  const place = () => {
    const { clientWidth: width, clientHeight: height } = area;
    const { x, y } = pointAt(position);
    area.style.setProperty('--flown', `${x}%`);
    const ahead = pointAt(position + 0.01);
    const angle = Math.atan2((ahead.y - y) * height, (ahead.x - x) * width);
    const left = (x / 100) * width + Math.sin(angle) * HOVER_PX;
    const top = (y / 100) * height - Math.cos(angle) * HOVER_PX;
    rocket.style.transform = `translate(${left}px, ${top}px) translate(-50%, -50%) rotate(${angle}rad)`;
  };

  /** `arrived` runs only if nothing else takes over the rocket on the way. */
  const flyTo = (target: number, duration: number, arrived?: () => void) => {
    cancelAnimationFrame(flight);
    const from = position;
    const start = performance.now();
    const step = (time: number) => {
      const progress = duration ? Math.min(1, Math.max(0, (time - start) / duration)) : 1;
      position = from + (target - from) * (0.5 - Math.cos(progress * Math.PI) / 2);
      place();
      if (progress < 1) flight = requestAnimationFrame(step);
      else arrived?.();
    };
    step(start);
  };

  const stopPosition = (index: number) => Number(stops[index].dataset.stop);
  let rest = 0;

  const endFirstFlight = () => {
    clearTimeout(rest);
    delete area.dataset.firstFlight;
    stops.forEach((stop) => delete stop.dataset.ahead);
  };

  const flyThrough = (index: number) => {
    flyTo(stopPosition(index), 450 + (stopPosition(index) - position) * 1500, () => {
      delete stops[index].dataset.ahead;
      if (index === stops.length - 1) endFirstFlight();
      else rest = window.setTimeout(() => flyThrough(index + 1), PAUSE_MS);
    });
  };

  if (!reducedMotion.matches && stops.length > 1) {
    position = stopPosition(0);
    area.dataset.firstFlight = '';
    stops.slice(1).forEach((stop) => (stop.dataset.ahead = ''));
    place();
    const watcher = new IntersectionObserver(
      (changes) => {
        if (!changes[changes.length - 1].isIntersecting) return;
        watcher.disconnect();
        if ('firstFlight' in area.dataset) rest = window.setTimeout(() => flyThrough(1), PAUSE_MS);
      },
      { threshold: 0.5 },
    );
    watcher.observe(area);
  }

  stops.forEach((stop, index) =>
    stop.addEventListener('click', () => {
      endFirstFlight();
      stops.forEach((other) => other.setAttribute('aria-pressed', String(other === stop)));
      entries.forEach((entry, entryIndex) => entry.classList.toggle('invisible', entryIndex !== index));
      const target = stopPosition(index);
      flyTo(target, reducedMotion.matches ? 0 : 500 + Math.abs(target - position) * 900);
    }),
  );

  // Also runs when the section is first shown, which is when its size becomes known.
  new ResizeObserver(place).observe(area);
});
