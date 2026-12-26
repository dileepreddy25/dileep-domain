/** Mission Control: a pretend pipeline run. Messy packets pass four stations and come out as one answer. */
import { stations } from '../data/stations';
import { fitCanvas } from './canvas';
import { onPage } from './on-page';

/** Stations passed per second. */
const SPEED = 0.42;
/** How far the last packet trails the first. Below 1, so each station finishes before the next one starts. */
const TRAIL = 0.85;
const FAIL_SECONDS = 2;
const RETRY_SECONDS = 1.8;
const END = stations.length + 1;
// Fixed colors, so the mess stays a mess in every theme.
const MESSY = ['#f87171', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#f472b6'];
const GOLD = '#fde047';

const packets = Array.from({ length: 33 }, (_, index) => ({
  lag: (index / 32) * TRAIL,
  lane: (index % 3) - 1,
  drift: Math.random() * 2 - 1,
  size: 3 + Math.random() * 3.5,
  color: MESSY[index % MESSY.length],
  round: Math.random() < 0.5,
}));

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-control]');
  const board = root?.querySelector<HTMLElement>('[data-board]');
  const canvas = root?.querySelector('canvas');
  const context = canvas?.getContext('2d');
  const message = root?.querySelector<HTMLElement>('[data-message]');
  const runButton = root?.querySelector<HTMLButtonElement>('[data-run]');
  const breakButton = root?.querySelector<HTMLButtonElement>('[data-break]');
  if (!root || !board || !canvas || !context || !message || !runButton || !breakButton) return;

  /** The director, the stations in order, then the platform, which only has a description. */
  const choices = [...root.querySelectorAll<HTMLButtonElement>('[data-station]')];
  const buttons = choices.slice(0, END);
  const entries = root.querySelectorAll<HTMLElement>('[data-entry]');
  let width = 0;
  let height = 0;
  let accent = '';
  let frame = 0;
  let last = 0;
  let running = false;
  let progress = 0;
  /** Which station breaks (1 to 4), or 0. */
  let failsAt = 0;
  let failedFor = 0;
  let retries = 0;
  /** Middle of each station's icon. The first is the director. */
  let places: { x: number; y: number }[] = [];

  const say = (text: string) => {
    if (message.textContent !== text) message.textContent = text;
  };

  function stateOf(station: number) {
    if (failsAt === station && failedFor > 0) return failedFor < FAIL_SECONDS ? 'failed' : 'retrying';
    if (progress >= station + TRAIL) return 'done';
    return running && progress >= station ? 'running' : 'ready';
  }

  function showStates() {
    const labels = { ready: '', running: 'Working', done: 'Done', failed: 'Failed', retrying: 'Trying again' };
    buttons.forEach((button, index) => {
      const state = index ? stateOf(index) : running ? 'running' : progress ? 'done' : 'ready';
      if (button.dataset.state === state) return;
      button.dataset.state = state;
      const status = button.querySelector<HTMLElement>('[data-status]')!;
      status.textContent = (index || state === 'done' ? labels[state] : running ? 'Directing' : '') || status.dataset.job!;
    });
  }

  function star(x: number, y: number, radius: number) {
    const ctx = context!;
    ctx.beginPath();
    for (let point = 0; point < 10; point++) {
      const angle = (point * Math.PI) / 5 - Math.PI / 2;
      const reach = point % 2 ? radius * 0.45 : radius;
      ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    ctx.closePath();
    ctx.fill();
  }

  function draw() {
    if (!width || !places.length) return;
    const ctx = context!;
    const [tower, ...stops] = places;
    const line = stops[0].y;
    ctx.clearRect(0, 0, width, height);

    // Signals from the director to each station.
    ctx.lineWidth = 1.5;
    stops.forEach(({ x, y }, index) => {
      const state = stateOf(index + 1);
      const busy = state === 'running' || state === 'retrying';
      ctx.strokeStyle = state === 'failed' ? '#f87171' : busy ? accent : 'rgba(255,255,255,0.2)';
      ctx.setLineDash([4, 6]);
      ctx.lineDashOffset = busy ? -performance.now() / 40 : 0;
      ctx.beginPath();
      ctx.moveTo(tower.x, tower.y);
      ctx.bezierCurveTo(tower.x, (tower.y + y) / 2 + 12, x, (tower.y + y) / 2 - 12, x, y - 28);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // The path the data takes.
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(0, line - 1, width, 2);

    const edges = [6, ...stops.map(({ x }) => x), width - 16];
    const gap = Math.min(edges[2] - edges[1], 150);
    if (running) {
      for (const { lag, lane, drift, size, color, round } of packets) {
        const place = progress - lag;
        if (place <= 0 || place >= END) continue;
        const leg = Math.floor(place);
        const part = place - leg;
        const x = edges[leg] + (edges[leg + 1] - edges[leg]) * part;
        // Messy at first, then in lanes, then all alike, then a single answer.
        const y = [drift * gap * 0.18 * Math.sin(part * Math.PI), lane * 8 + drift * 4, lane * 7, lane * 7, lane * 7 * (1 - part)][leg];
        ctx.fillStyle = leg < 2 ? color : leg < 4 ? accent : GOLD;
        const radius = leg === 0 ? size : leg === 1 ? 3.5 : 3;
        ctx.beginPath();
        if (round || leg > 1) ctx.arc(x, line + y, radius, 0, Math.PI * 2);
        else ctx.rect(x - radius, line + y - radius, radius * 2, radius * 2);
        ctx.fill();
      }
    }
    if (progress >= END) {
      ctx.fillStyle = GOLD;
      ctx.shadowColor = GOLD;
      ctx.shadowBlur = 16;
      star(width - 16, line, 7 + 6 * Math.min(1, (progress - END) / TRAIL));
      ctx.shadowBlur = 0;
    }
  }

  function tick(now: number) {
    // The first frame can carry a time from just before the start.
    const seconds = Math.min(Math.max(now - last, 0) / 1000, 0.05);
    last = now;
    if (failsAt && progress >= failsAt + TRAIL / 2 && failedFor < FAIL_SECONDS + RETRY_SECONDS) {
      failedFor += seconds;
      const { name } = stations[failsAt - 1];
      say(failedFor < FAIL_SECONDS ? `${name} failed. Stay calm.` : `Airflow noticed, and is trying ${name} again.`);
    } else {
      if (failedFor) {
        failsAt = failedFor = 0;
        retries++;
      }
      progress += seconds * SPEED;
      const active = Math.floor(progress);
      if (active === 0) say('Airflow gives the go. Data is on its way.');
      else if (active < END) say(stations[active - 1].working);
    }
    if (progress >= END + TRAIL) {
      running = false;
      failsAt = 0;
      say(retries ? 'One answer, delivered. It broke, it recovered, and nobody was woken up.' : 'One clean answer, delivered. Nobody was woken up.');
      runButton!.textContent = 'Run it again';
      runButton!.disabled = false;
    }
    showStates();
    draw();
    frame = running ? requestAnimationFrame(tick) : 0;
  }

  function start() {
    running = true;
    progress = failsAt = failedFor = retries = 0;
    runButton!.textContent = 'Running…';
    runButton!.disabled = true;
    last = performance.now();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(tick);
  }

  runButton.addEventListener('click', start);
  breakButton.addEventListener('click', () => {
    if (failsAt) return; // One disaster at a time.
    if (!running) start();
    // The next station that hasn't reached its halfway point; late in the run, there is nothing left to break.
    const next = Math.max(1, Math.ceil(progress - TRAIL / 2 + 0.05));
    if (next <= stations.length) failsAt = next;
    else say('Too late to break it. The answer is already on its way.');
  });
  choices.forEach((button, index) =>
    button.addEventListener('click', () => {
      choices.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
      entries.forEach((entry, which) => entry.classList.toggle('invisible', which !== index));
    }),
  );

  const readTheme = () => {
    accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    draw();
  };
  const themeWatcher = new MutationObserver(readTheme);
  themeWatcher.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  const stopFitting = fitCanvas(canvas, context, (newWidth, newHeight) => {
    width = newWidth;
    height = newHeight;
    const box = canvas.getBoundingClientRect();
    places = buttons.map((button) => {
      const icon = button.querySelector('.station-icon')!.getBoundingClientRect();
      return { x: icon.left + icon.width / 2 - box.left, y: icon.top + icon.height / 2 - box.top };
    });
    draw();
  });
  document.addEventListener(
    'astro:before-swap',
    () => {
      cancelAnimationFrame(frame);
      themeWatcher.disconnect();
      stopFitting();
    },
    { once: true },
  );
  readTheme();
});
