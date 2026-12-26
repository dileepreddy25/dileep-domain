/**
 * Live Sky: everything here comes from live services, asked again while the section is open. Each one fails on its
 * own, so one outage doesn't empty the page. None needs a key.
 */
import { cities } from '../data/cities';
import { onPage } from './on-page';

const PLANETS_MS = 60_000;
const FACTS_MS = 600_000;

interface Place {
  name: string;
  latitude: number;
  longitude: number;
  zone: string;
}

async function ask(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/** Hours ahead of UTC in this time zone, now. */
function offset(zone: string) {
  const text = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' }).formatToParts().find(({ type }) => type === 'timeZoneName')!.value;
  const [, sign, hours, minutes] = text.match(/([+-])(\d+):(\d+)/) ?? ['', '+', '0', '0'];
  return (sign === '-' ? -1 : 1) * (Number(hours) + Number(minutes) / 60);
}

const clock = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;
};
const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]);

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-sky]');
  const picker = root?.querySelector<HTMLSelectElement>('[data-place]');
  if (!root || !picker) return;
  const find = (name: string) => root.querySelector<HTMLElement>(`[data-${name}]`)!;
  const put = (name: string, text: string) => {
    const element = find(name);
    if (element.textContent !== text) element.textContent = text;
  };
  const fact = (key: string, value: string, detail = '') => {
    put(`fact=${key}`, value);
    put(`detail=${key}`, detail);
  };
  const bodies = [...root.querySelectorAll<HTMLElement>('[data-body]')];

  const myZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const sameZone = cities.findIndex(({ zone }) => zone === myZone);
  const sameTime = cities.findIndex(({ zone }) => offset(zone) === offset(myZone));
  let chosen = String(sameZone >= 0 ? sameZone : Math.max(0, sameTime));
  let place: Place = cities[Number(chosen)];
  picker.value = chosen;

  let up: string[] | undefined;
  let clouds: number | undefined;
  let night: boolean | undefined;

  function summarize() {
    if (!up) return;
    // At the start of a sentence: "The Moon".
    const sentence = up.length ? list(up).replace(/^the/, 'The') : '';
    if (night === undefined) put('sky-text', up.length ? `Above the horizon: ${list(up)}.` : 'Nothing bright is up right now.');
    else if (!night) put('sky-text', up.length ? `It's daytime. ${sentence} ${up.length > 1 ? 'are' : 'is'} up there too, but hard to spot in daylight.` : "It's daytime, and the planets are off duty.");
    else if (!up.length) put('sky-text', 'No planets right now, just stars. Still a good deal.');
    else if (clouds === undefined) put('sky-text', `Look up for ${list(up)}.`);
    else if (clouds < 30) put('sky-text', `Clear and dark. Go outside and find ${list(up)}.`);
    else if (clouds < 75) put('sky-text', `Some clouds. You may catch ${list(up)} in the gaps.`);
    else put('sky-text', `${sentence} ${up.length > 1 ? 'are' : 'is'} up, but the clouds have other plans.`);
  }

  async function planets(at: Place) {
    try {
      const { data } = await ask(`https://api.visibleplanets.dev/v3?latitude=${at.latitude}&longitude=${at.longitude}&aboveHorizon=false`);
      if (at !== place) return; // Another place was picked while waiting.
      root!.removeAttribute('data-offline');
      const down: string[] = [];
      const shown: { x: number; y: number }[] = [];
      up = [];
      for (const body of bodies) {
        const name = body.dataset.body!;
        const found = data.find((item: { name: string }) => item.name === name);
        const visible = found?.altitude > 0;
        body.hidden = !visible;
        if (!found) continue;
        const label = name === 'Moon' ? 'the Moon' : name;
        if (!visible) {
          down.push(label);
          continue;
        }
        up.push(label);
        const x = found.azimuth / 3.6;
        const y = found.altitude / 0.9;
        body.style.left = `${x}%`;
        body.style.bottom = `${y}%`;
        // Neighbors put their names on opposite sides.
        const crowded = shown.some((other) => Math.abs(other.x - x) < 12 && Math.abs(other.y - y) < 16);
        body.toggleAttribute('data-name-above', crowded);
        shown.push({ x, y });
      }
      put('below', down.length ? `Below the horizon: ${list(down)}.` : '');
      const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      put('updated', `Live positions from visibleplanets.dev. Updated at ${time}, and every minute while you're here.`);
      summarize();
    } catch {
      if (at === place) root!.setAttribute('data-offline', '');
      if (at === place) put('updated', "Can't reach the planet service right now. Trying again in a minute.");
      if (at === place && !up) put('sky-text', 'The planets are not picking up. Trying again soon.');
    }
  }

  async function weather(at: Place) {
    try {
      const { current } = await ask(`https://api.open-meteo.com/v1/forecast?latitude=${at.latitude}&longitude=${at.longitude}&current=cloud_cover,is_day`);
      if (at !== place) return;
      clouds = current.cloud_cover as number;
      night = !current.is_day;
      find('view').toggleAttribute('data-day', !night);
      fact('clouds', `${clouds}% covered`, clouds < 30 ? 'Mostly clear' : clouds < 75 ? 'Partly cloudy' : 'Mostly cloudy');
      summarize();
    } catch {
      if (at === place) fact('clouds', 'Not available');
    }
  }

  async function moon(at: Place) {
    try {
      const date = new Intl.DateTimeFormat('en-CA', { timeZone: at.zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format();
      const { properties } = await ask(`https://aa.usno.navy.mil/api/rstt/oneday?date=${date}&coords=${at.latitude},${at.longitude}&tz=${offset(at.zone)}`);
      if (at !== place) return;
      const { curphase, fracillum, moondata } = properties.data;
      const times = (moondata as { phen: string; time: string }[])
        .filter(({ phen }) => phen === 'Rise' || phen === 'Set')
        .map(({ phen, time }) => `${phen === 'Rise' ? 'rises' : 'sets'} ${clock(time)}`)
        .join(', ');
      fact('moon', `${curphase}, ${fracillum} lit`, times.charAt(0).toUpperCase() + times.slice(1));
    } catch {
      if (at === place) fact('moon', 'Not available');
    }
  }

  async function aurora() {
    try {
      const readings: { Kp: number }[] = await ask('https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json');
      const kp = Number(readings.at(-1)!.Kp);
      if (!Number.isFinite(kp)) throw new Error('No reading');
      const [level, detail] = kp < 4 ? ['Quiet', 'Only near the Arctic'] : kp < 5 ? ['Waking up', 'Good near the Arctic'] : kp < 7 ? ['Storm', 'May reach the northern US'] : ['Big storm', 'May reach far south'];
      fact('aurora', `${level}, ${kp.toFixed(1)} out of 9`, detail);
    } catch {
      fact('aurora', 'Not available');
    }
  }

  function facts() {
    weather(place);
    moon(place);
    aurora();
  }

  function moveTo(next: Place) {
    place = next;
    up = clouds = night = undefined;
    bodies.forEach((body) => (body.hidden = true));
    find('view').removeAttribute('data-day');
    put('sky-text', 'Asking the sky…');
    put('below', '');
    fact('clouds', '…');
    fact('moon', '…');
    planets(place);
    facts();
    checked = Date.now();
  }

  picker.addEventListener('change', () => {
    if (picker.value !== 'me') {
      chosen = picker.value;
      moveTo(cities[Number(chosen)]);
      return;
    }
    const refuse = () => {
      if (picker.value !== 'me') return;
      picker.value = chosen;
      put('sky-text', `Couldn't get your location, so this is still ${cities[Number(chosen)].name}.`);
    };
    if (!navigator.geolocation) return refuse();
    put('sky-text', 'Waiting for your location…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (picker.value !== 'me') return;
        // Rounded to about 10 km: enough for the sky, and it keeps the exact spot private.
        const round = (value: number) => Math.round(value * 10) / 10;
        moveTo({ name: 'you', latitude: round(coords.latitude), longitude: round(coords.longitude), zone: myZone });
      },
      refuse,
      { timeout: 15_000 },
    );
  });

  // Only ask while the section is open, in the tab being looked at.
  let onScreen = false;
  let running = false;
  let checked = 0;

  async function track() {
    if (running) return;
    running = true;
    while (onScreen && root!.isConnected) {
      if (!document.hidden) {
        planets(place);
        if (Date.now() - checked > FACTS_MS) {
          checked = Date.now();
          facts();
        }
      }
      await new Promise((resolve) => setTimeout(resolve, PLANETS_MS));
    }
    running = false;
  }

  new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (onScreen) track();
  }).observe(root);
});
