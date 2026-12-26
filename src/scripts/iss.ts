import { onPage } from './on-page';
import { placeAt } from './places';

const ENDPOINT = 'https://api.wheretheiss.at/v1/satellites/25544';
const REFRESH_MS = 5000; // The API allows about one request per second.

interface IssPosition {
  latitude: number;
  longitude: number;
  altitude: number;
  velocity: number;
  visibility: string;
}

onPage(() => {
  const panel = document.querySelector('[data-iss]');
  const marker = panel?.querySelector('[data-iss-marker]');
  const status = panel?.querySelector('[data-iss-status]');
  const place = panel?.querySelector('[data-iss-place]');

  function show(key: string, value: string) {
    const el = panel?.querySelector(`[data-iss-value="${key}"]`);
    if (el) el.textContent = value;
  }

  const degrees = (value: number, positive: string, negative: string) =>
    `${Math.abs(value).toFixed(1)}° ${value >= 0 ? positive : negative}`;
  const whole = (value: number) => Math.round(value).toLocaleString('en-US');

  async function update() {
    try {
      const response = await fetch(ENDPOINT, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const iss: IssPosition = await response.json();
      // Wait for the name, so the text and the dot always change together.
      const below = await placeAt(iss.latitude, iss.longitude).catch(() => undefined);
      if (place) place.textContent = below ?? 'Earth';
      marker?.setAttribute('transform', `translate(${iss.longitude + 180} ${90 - iss.latitude})`);
      marker?.setAttribute('visibility', 'visible');
      show('position', `${degrees(iss.latitude, 'N', 'S')}, ${degrees(iss.longitude, 'E', 'W')}`);
      show('altitude', `${whole(iss.altitude)} km`);
      show('speed', `${whole(iss.velocity)} km/h`);
      show('light', iss.visibility === 'daylight' ? 'In sunlight' : "In Earth's shadow");
      if (status?.textContent) status.textContent = '';
      panel?.removeAttribute('data-offline');
    } catch {
      panel?.setAttribute('data-offline', '');
      if (status) status.textContent = "Can't reach the tracker right now. Retrying…";
    }
  }

  // Only ask for the position while the map is on screen, in the tab being looked at.
  let onScreen = false;
  let running = false;

  async function track() {
    if (running) return;
    running = true;
    while (onScreen && panel?.isConnected) {
      if (!document.hidden) await update();
      await new Promise((resolve) => setTimeout(resolve, REFRESH_MS));
    }
    running = false;
  }

  if (panel) {
    new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1].isIntersecting;
      if (onScreen) track();
    }).observe(panel);
  }
});
