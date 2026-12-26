/** Section menu. The selected section is kept in the URL (e.g. /orbit#now), so it can be shared and survives a refresh. */
import { onPage } from './on-page';

let tabs: HTMLButtonElement[] = [];
let orbitLine: HTMLElement | null = null;
const sectionId = (tab: HTMLButtonElement) => tab.getAttribute('aria-controls') ?? '';

/** Lines the planet up with the middle of the selected menu item. */
function movePlanet() {
  const selected = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
  if (!selected || !orbitLine) return;
  const item = selected.getBoundingClientRect();
  const column = orbitLine.parentElement!.getBoundingClientRect();
  orbitLine.style.setProperty('--planet-y', `${item.top - column.top + item.height / 2}px`);
  orbitLine.dataset.ready = '';
}

function select(tab: HTMLButtonElement) {
  for (const other of tabs) {
    const selected = other === tab;
    other.setAttribute('aria-selected', String(selected));
    other.tabIndex = selected ? 0 : -1;
    document.getElementById(sectionId(other))?.toggleAttribute('hidden', !selected);
  }
  movePlanet();
}

function selectFromUrl() {
  const tab = tabs.find((candidate) => `#${sectionId(candidate)}` === location.hash) ?? tabs[0];
  if (tab) select(tab);
}

function choose(tab: HTMLButtonElement) {
  select(tab);
  // replaceState keeps the page from jumping and keeps the Back button leading out of the page.
  // Astro keeps its own notes in history.state, so pass them along.
  history.replaceState(history.state, '', `#${sectionId(tab)}`);
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** A link from one section to another. From the galaxy map, the view first flies into the center. */
async function follow(link: HTMLElement, tab: HTMLButtonElement) {
  const galaxy = document.querySelector<HTMLElement>('[data-galaxy]');
  if ('dive' in link.dataset && galaxy && !reducedMotion.matches) {
    const flight = galaxy.animate([{}, { transform: 'scale(7)', opacity: 0 }], { duration: 750, easing: 'ease-in', fill: 'forwards' });
    await flight.finished.catch(() => {});
    flight.cancel();
    if (!tab.isConnected) return; // Another page was opened in the meantime.
  }
  choose(tab);
  const section = document.getElementById(sectionId(tab));
  if (!section) return;
  section.dataset.arrived = '';
  section.focus({ preventScroll: true });
  if (matchMedia('(width < 48rem)').matches) section.scrollIntoView();
  if (!reducedMotion.matches) section.animate([{ opacity: 0, transform: 'scale(0.94)' }, {}], { duration: 450, easing: 'ease-out' });
}

// The menu can change size after the font loads or the window is resized.
const menuSize = new ResizeObserver(movePlanet);

onPage(() => {
  tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-tabs] [role="tab"]')];
  orbitLine = document.querySelector<HTMLElement>('[data-orbit-line]');
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      choose(tab);
      delete document.getElementById(sectionId(tab))?.dataset.arrived;
      // On phones the menu fills the screen, so go down to the page that was picked.
      if (matchMedia('(width < 48rem)').matches) document.getElementById(sectionId(tab))?.scrollIntoView();
    });
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(index + step + tabs.length) % tabs.length];
      choose(next);
      next.focus();
    });
  });
  for (const link of document.querySelectorAll<HTMLElement>('[data-go-to]')) {
    link.addEventListener('click', (event) => {
      const tab = tabs.find((candidate) => sectionId(candidate) === link.dataset.goTo);
      if (!tab) return;
      event.preventDefault();
      follow(link, tab);
    });
  }
  selectFromUrl();

  menuSize.disconnect();
  const menu = document.querySelector('[data-tabs]');
  if (menu) menuSize.observe(menu);
});

addEventListener('hashchange', selectFromUrl);
