import { THEME_STORAGE_KEY } from '../data/themes';
import { onPage } from './on-page';

const root = document.documentElement;
let card: HTMLElement | null = null;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Theme dots
const themeButtons = document.querySelectorAll<HTMLButtonElement>('[data-theme-option]');

function markActiveTheme() {
  themeButtons.forEach((button) =>
    button.setAttribute('aria-pressed', String(button.dataset.themeOption === root.dataset.theme)),
  );
}

markActiveTheme();
themeButtons.forEach((button, index) =>
  button.addEventListener('click', () => {
    root.dataset.theme = button.dataset.themeOption;
    markActiveTheme();
    try {
      localStorage.setItem(THEME_STORAGE_KEY, String(index));
    } catch {
      // Storage can be blocked; the theme still changes for this visit.
    }
  }),
);

// The next page arrives with the default theme, so carry the current one over.
document.addEventListener('astro:before-swap', ({ newDocument }) => {
  newDocument.documentElement.dataset.theme = root.dataset.theme;
});

let toastTimer: number | undefined;

onPage(() => {
  card = document.querySelector<HTMLElement>('[data-card]');

  // Visitor's local weekday
  const day = document.querySelector('[data-day]');
  if (day) day.textContent = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  // "Adding soon" message
  const toast = document.querySelector<HTMLElement>('[data-toast]');
  document.querySelectorAll('[data-coming-soon]').forEach((button) =>
    button.addEventListener('click', () => {
      if (!toast) return;
      toast.textContent = `${button.getAttribute('aria-label')}: adding soon...`;
      toast.dataset.visible = '';
      clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => delete toast.dataset.visible, 2500);
    }),
  );
});

// Home card: faint highlight under the cursor, and tilt
function resetCard() {
  card?.style.setProperty('--spotlight', '0');
  card?.style.removeProperty('transform');
}

document.addEventListener('mousemove', ({ clientX, clientY }) => {
  if (!card) return;

  const rect = card.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return resetCard();

  card.style.setProperty('--card-mx', `${x}px`);
  card.style.setProperty('--card-my', `${y}px`);
  card.style.setProperty('--spotlight', '1');

  if (card.hasAttribute('data-tilt') && !reducedMotion.matches) {
    const rotateX = (0.5 - y / rect.height) * 12;
    const rotateY = (x / rect.width - 0.5) * 12;
    card.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale(1.012)`;
  }
});
document.documentElement.addEventListener('mouseleave', resetCard);
