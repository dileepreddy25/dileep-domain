/** Section menu. The selected section is kept in the URL (e.g. /orbit#now), so it can be shared and survives a refresh. */
const tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-tabs] [role="tab"]')];
const sectionId = (tab: HTMLButtonElement) => tab.getAttribute('aria-controls') ?? '';

function select(tab: HTMLButtonElement) {
  for (const other of tabs) {
    const selected = other === tab;
    other.setAttribute('aria-selected', String(selected));
    other.tabIndex = selected ? 0 : -1;
    document.getElementById(sectionId(other))?.toggleAttribute('hidden', !selected);
  }
}

function selectFromUrl() {
  const tab = tabs.find((candidate) => `#${sectionId(candidate)}` === location.hash) ?? tabs[0];
  if (tab) select(tab);
}

function choose(tab: HTMLButtonElement) {
  select(tab);
  // replaceState keeps the page from jumping and keeps the Back button leading out of the page.
  history.replaceState(null, '', `#${sectionId(tab)}`);
}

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
addEventListener('hashchange', selectFromUrl);

export {}; // Makes this file a module, so its variables stay private.
