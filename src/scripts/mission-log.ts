/** Mission Log: picking a stop flies the rocket there and shows its entry. */
import { pointAt } from './flight-path';
import { onPage } from './on-page';

const HOVER_PX = 24; // How far above the line the rocket flies.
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
    const ahead = pointAt(position + 0.01);
    const angle = Math.atan2((ahead.y - y) * height, (ahead.x - x) * width);
    const left = (x / 100) * width + Math.sin(angle) * HOVER_PX;
    const top = (y / 100) * height - Math.cos(angle) * HOVER_PX;
    rocket.style.transform = `translate(${left}px, ${top}px) translate(-50%, -50%) rotate(${angle}rad)`;
  };

  const flyTo = (target: number) => {
    cancelAnimationFrame(flight);
    const from = position;
    const start = performance.now();
    const duration = reducedMotion.matches ? 0 : 500 + Math.abs(target - from) * 900;
    const step = (time: number) => {
      const progress = duration ? Math.min(1, Math.max(0, (time - start) / duration)) : 1;
      position = from + (target - from) * (0.5 - Math.cos(progress * Math.PI) / 2);
      place();
      if (progress < 1) flight = requestAnimationFrame(step);
    };
    step(start);
  };

  stops.forEach((stop, index) =>
    stop.addEventListener('click', () => {
      stops.forEach((other) => other.setAttribute('aria-pressed', String(other === stop)));
      entries.forEach((entry, entryIndex) => entry.classList.toggle('invisible', entryIndex !== index));
      flyTo(Number(stop.dataset.stop));
    }),
  );

  // Also runs when the section is first shown, which is when its size becomes known.
  new ResizeObserver(place).observe(area);
});
