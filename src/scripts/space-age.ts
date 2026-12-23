/** Your Age in Space: works everything out in the browser. The birthday is never saved or sent. */
import { onPage } from './on-page';

const DAY_MS = 86_400_000;
const EARTH_YEAR_DAYS = 365.25;
const KM_PER_ORBIT = 940e6; // Length of Earth's path around the Sun.

/** Days since 1970 for a calendar date, so clock changes don't matter. */
const dayNumber = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-space-age]');
  const form = root?.querySelector('form');
  const input = root?.querySelector('input');
  const result = root?.querySelector<HTMLElement>('[data-age-result]');
  const summary = root?.querySelector<HTMLElement>('[data-age-summary]');
  if (!root || !form || !input || !result || !summary) return;

  const now = new Date();
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  input.max = `${now.getFullYear()}-${twoDigits(now.getMonth() + 1)}-${twoDigits(now.getDate())}`;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const birth = input.valueAsNumber / DAY_MS;
    const days = dayNumber(new Date()) - birth;
    if (!Number.isFinite(days) || days < 0) return;

    const billionKm = ((days / EARTH_YEAR_DAYS) * KM_PER_ORBIT) / 1e9;
    summary.textContent =
      `You've been on Earth for ${days.toLocaleString('en-US')} days and traveled about ` +
      `${billionKm.toLocaleString('en-US', { maximumFractionDigits: 1 })} billion km around the Sun.`;

    for (const card of root.querySelectorAll<HTMLElement>('[data-year-days]')) {
      const yearDays = Number(card.dataset.yearDays);
      const age = days / yearDays;
      const birthday = new Date(Math.ceil(birth + (Math.floor(age) + 1) * yearDays) * DAY_MS);
      card.querySelector('[data-age]')!.textContent = (Math.floor(age * 10) / 10).toFixed(1);
      card.querySelector('[data-birthday]')!.textContent = birthday.toLocaleDateString('en-US', {
        dateStyle: 'medium',
        timeZone: 'UTC',
      });
    }
    result.hidden = false;
  });
});
