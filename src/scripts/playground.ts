/** Space Playground: switches between the activities. */
import { onPage } from './on-page';

onPage(() => {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-activity-button]')];
  const activities = document.querySelectorAll<HTMLElement>('[data-activity]');
  buttons.forEach((button, picked) =>
    button.addEventListener('click', () => {
      buttons.forEach((other, index) => other.setAttribute('aria-pressed', String(index === picked)));
      activities.forEach((activity, index) => (activity.hidden = index !== picked));
    }),
  );
});
