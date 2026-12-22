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

// The menu can change size after the font loads or the window is resized.
const menuSize = new ResizeObserver(movePlanet);

onPage(() => {
  tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-tabs] [role="tab"]')];
  orbitLine = document.querySelector<HTMLElement>('[data-orbit-line]');
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => choose(tab));
    tab.addEventListener('keydown', (event) => {
      const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = tabs[(index + step + tabs.length) % tabs.length];
      choose(next);
      next.focus();
    });
  });
  selectFromUrl();

  menuSize.disconnect();
  const menu = document.querySelector('[data-tabs]');
  if (menu) menuSize.observe(menu);
});

addEventListener('hashchange', selectFromUrl);
