/** My Solar System: moves the planets, and shows the entry for the one that's picked. */
import { onPage } from './on-page';
import { planetAt } from './orbits';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

onPage(() => {
  const system = document.querySelector('[data-solar-system]');
  const area = system?.querySelector<HTMLElement>('[data-system]');
  if (!system || !area) return;

  const planets = [...system.querySelectorAll<HTMLButtonElement>('[data-planet]')];
  const chips = [...system.querySelectorAll<HTMLButtonElement>('[data-chip]')];
  const orbits = system.querySelectorAll('[data-orbit]');
  const entries = system.querySelectorAll('[data-entry]');

  const pick = (picked: number) => {
    planets.forEach((planet, index) => planet.toggleAttribute('data-selected', index === picked));
    orbits.forEach((orbit, index) => orbit.toggleAttribute('data-selected', index === picked));
    chips.forEach((chip, index) => chip.setAttribute('aria-pressed', String(index === picked)));
    entries.forEach((entry, index) => entry.classList.toggle('invisible', index !== picked));
  };
  planets.forEach((planet, index) => planet.addEventListener('click', () => pick(index)));
  chips.forEach((chip, index) => chip.addEventListener('click', () => pick(index)));

  // The planets hold still under the cursor, so they're easy to click.
  let held = false;
  for (const planet of planets) {
    planet.addEventListener('pointerenter', ({ pointerType }) => (held = pointerType === 'mouse'));
    planet.addEventListener('pointerleave', () => (held = false));
  }

  let seconds = 0;
  let last = 0;
  let frame = 0;
  const move = (now: number) => {
    frame = requestAnimationFrame(move);
    // The cap stops the planets from jumping after a pause.
    if (!held && !reducedMotion.matches) seconds += Math.min(now - last, 100) / 1000;
    last = now;
    planets.forEach((planet, index) => {
      const { x, y } = planetAt(index, planets.length, seconds);
      planet.style.left = `${x}%`;
      planet.style.top = `${y}%`;
    });
  };

  // Only runs while the drawing is on screen.
  new IntersectionObserver((changes) => {
    cancelAnimationFrame(frame);
    if (changes[changes.length - 1].isIntersecting) frame = requestAnimationFrame(move);
  }).observe(area);
  document.addEventListener('astro:before-swap', () => cancelAnimationFrame(frame), { once: true });
});
