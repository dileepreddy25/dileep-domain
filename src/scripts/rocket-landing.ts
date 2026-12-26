/** Land the Rocket: draws the game and connects it to the mouse, finger and keyboard. The rules are in lander-game.ts. */
import { engine, isSoundOn, sounds, wakeSounds } from './game-sounds';
import { CRASH_COST, createFlight, rankFor, SAFE_SPEED, worlds, type Flight } from './lander-game';
import { onPage } from './on-page';

const BEST_KEY = 'dileep_cosmos_lander_best';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const SAFE = '#86efac';
const DANGER = '#fb7185';
const STEER: Record<string, number> = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };
const FIRE = ['ArrowUp', 'w', ' '];

const stars = Array.from({ length: 45 }, () => [Math.random(), Math.random() * 0.8, 0.5 + Math.random()]);
const body = new Path2D('M0-42c7 7 9 15 9 23 0 5-1 9-3 13H-6c-2-4-3-8-3-13 0-8 2-16 9-23z');
const fins = new Path2D('M-8.5-16-16-3v3l9-6zM8.5-16 16-3v3L7-6z');
const flame = new Path2D('M-5-6C-5 4-2 10 0 17 2 10 5 4 5-6z');

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-lander]');
  const canvas = root?.querySelector('canvas');
  const context = canvas?.getContext('2d');
  if (!root || !canvas || !context) return;

  const find = (name: string) => root.querySelector<HTMLElement>(`[data-lander-${name}]`)!;
  const [overlay, title, text, button] = ['overlay', 'title', 'text', 'button'].map(find);
  const [speedLabel, fuelLabel, scoreLabel] = ['speed', 'fuel', 'score'].map(find);
  const pageLeft = new AbortController();

  let level = 0;
  let score = 0;
  let best = readBest();
  let flight: Flight | undefined;
  let running = false;
  let endedFor = 0; // Seconds since touchdown, so the result can be seen before the message covers it.
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;
  let pressed = false;
  let target: number | undefined;
  const keys = new Set<string>();
  let sparks: { x: number; y: number; vx: number; vy: number; age: number }[] = [];

  /** Pixels per game unit. The ground takes the bottom 12%, and the rocket needs room at the top. */
  const ground = () => height * 0.88;
  const unit = () => (ground() - 46) / 100;

  function draw() {
    if (!width) return;
    const ctx = context!;
    const world = worlds[level];
    const theme = getComputedStyle(document.documentElement);
    const floor = ground();
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = '#fff';
    for (const [x, y, size] of stars) {
      ctx.globalAlpha = 0.25 + size * 0.2;
      ctx.fillRect(x * width, y * height, size, size);
    }
    ctx.globalAlpha = 1;

    // Low hills, then flat ground in front.
    ctx.fillStyle = world.colors[1];
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let x = 0; x <= width + 8; x += 8) {
      ctx.lineTo(x, floor - 7 - 7 * Math.sin(x / 47 + level * 2) - 5 * Math.sin(x / 19 + level));
    }
    ctx.lineTo(width, height);
    ctx.fill();
    const soil = ctx.createLinearGradient(0, floor, 0, height);
    soil.addColorStop(0, world.colors[0]);
    soil.addColorStop(1, world.colors[1]);
    ctx.fillStyle = soil;
    ctx.fillRect(0, floor, width, height - floor);
    if (!flight) return;

    const padWidth = world.pad * unit();
    const padLeft = flight.padX * unit() - padWidth / 2;
    ctx.fillStyle = ctx.shadowColor = SAFE;
    ctx.shadowBlur = 14;
    ctx.fillRect(padLeft, floor - 4, padWidth, 5);
    ctx.shadowBlur = 0;

    const x = flight.x * unit();
    const y = floor - 4 - flight.y * unit();
    if (flight.state === 'flying' || flight.state === 'landed') {
      ctx.save();
      ctx.translate(x, y);
      // Leans a little into each turn. Only for looks.
      if (flight.state === 'flying') ctx.rotate(flight.speedX * 0.008);
      if (flight.power > 0.05) {
        ctx.save();
        ctx.translate(0, -6);
        const flicker = reducedMotion.matches ? 1 : 0.85 + Math.random() * 0.3;
        ctx.scale(flight.power, flight.power * 1.5 * flicker);
        ctx.translate(0, 6);
        ctx.fillStyle = '#fdba74';
        ctx.fill(flame);
        ctx.restore();
      }
      ctx.fillStyle = theme.getPropertyValue('--accent');
      ctx.fill(fins);
      ctx.fillStyle = '#f8fafc';
      ctx.fill(body);
      ctx.fillStyle = theme.getPropertyValue('--accent-2');
      ctx.beginPath();
      ctx.arc(0, -23, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (flight.state === 'flying') {
      // The one thing to watch, right beside the rocket.
      const safe = flight.speed <= SAFE_SPEED;
      ctx.font = `700 13px ${getComputedStyle(root!).fontFamily}`;
      ctx.fillStyle = safe ? SAFE : DANGER;
      ctx.textAlign = x > width - 110 ? 'right' : 'left';
      ctx.fillText(safe ? 'Safe speed' : 'Too fast!', x + (ctx.textAlign === 'right' ? -22 : 22), y - 18);
    }

    for (const spark of sparks) {
      ctx.globalAlpha = Math.max(0, 1 - spark.age / 0.9);
      ctx.fillStyle = spark.age < 0.3 ? '#fde68a' : '#fb923c';
      ctx.beginPath();
      ctx.arc(spark.x, spark.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function showNumbers() {
    const speed = Math.max(0, Math.round(flight?.speed ?? 0));
    speedLabel.textContent = String(speed);
    speedLabel.style.color = flight?.state === 'flying' ? (flight.speed <= SAFE_SPEED ? SAFE : DANGER) : '';
    fuelLabel.textContent = `${Math.ceil((flight?.fuel ?? 1) * 100)}%`;
    scoreLabel.textContent = String(score);
  }

  function letGo() {
    pressed = false;
    keys.clear();
    engine(false);
  }

  function showOverlay(heading: string, message: string, action: string) {
    running = false;
    cancelAnimationFrame(frame);
    letGo();
    title.textContent = heading;
    text.textContent = message;
    button.textContent = action;
    overlay.hidden = false;
    delete canvas!.dataset.playing;
  }

  function touchDown({ state, points, x }: Flight) {
    letGo();
    if (state === 'landed') {
      score += points;
      if (isSoundOn()) sounds.gold();
      return;
    }
    score = Math.max(0, score - CRASH_COST);
    if (isSoundOn()) sounds.bug();
    if (reducedMotion.matches) return;
    for (let index = 0; index < 34; index++) {
      const angle = -Math.random() * Math.PI;
      const speed = 40 + Math.random() * 150;
      sparks.push({ x: x * unit(), y: ground() - 12, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0 });
    }
  }

  function showResult({ state, points }: Flight) {
    flight = undefined;
    const { name } = worlds[level];
    if (state !== 'landed') {
      const reason =
        state === 'missed'
          ? 'You missed the pad. Line up with it early, while you are still high.'
          : 'That was too fast. Fire the engine a little earlier, and land while it says “Safe speed”.';
      showOverlay('Well, that’s one way to land', `${reason} The new rocket cost ${CRASH_COST} points.`, 'Try again');
    } else if (level < worlds.length - 1) {
      level++;
      const next = worlds[level].name;
      showOverlay(`Touchdown on ${name}!`, `${points} points. Next stop: ${next}. It pulls harder, and the pad is smaller.`, `Fly to ${next}`);
    } else {
      const isBest = score > best;
      if (isBest) {
        best = score;
        try {
          localStorage.setItem(BEST_KEY, String(best));
        } catch {
          // Storage can be blocked; the best score lasts for this visit.
        }
      }
      const rank = rankFor(score);
      if (isSoundOn()) sounds.finish();
      showOverlay(rank.name, `${score} points${isBest ? ', your best yet' : `. Your best is ${best}`}. ${rank.text}`, 'Fly again');
      level = 0;
      score = 0;
    }
    draw();
    button.focus({ preventScroll: true });
  }

  function tick(now: number) {
    if (!running || !flight) return;
    frame = requestAnimationFrame(tick);
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (flight.state === 'flying') {
      const burning = pressed || FIRE.some((key) => keys.has(key));
      const direction = [...keys].reduce((sum, key) => sum + (STEER[key] ?? 0), 0);
      if (direction) target = undefined;
      flight.step(seconds, { burning, direction, target });
      engine(burning && flight.fuel > 0 && flight.state === 'flying');
      if (flight.state !== 'flying') touchDown(flight);
    } else {
      endedFor += seconds;
    }
    for (const spark of sparks) {
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      spark.vy += 160 * seconds;
      spark.age += seconds;
    }
    sparks = sparks.filter(({ age }) => age < 0.9);
    showNumbers();
    draw();
    if (endedFor > 1) showResult(flight);
  }

  function play() {
    if (!flight) {
      flight = createFlight(worlds[level], width / unit());
      endedFor = 0;
      sparks = [];
      target = undefined;
    }
    overlay.hidden = true;
    canvas!.dataset.playing = '';
    canvas!.focus({ preventScroll: true });
    running = true;
    last = performance.now();
    showNumbers();
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    if (running) showOverlay('Paused', 'The rocket is holding its breath.', 'Keep flying');
  }

  button.addEventListener('click', () => {
    wakeSounds();
    play();
  });

  const steerTo = ({ clientX }: PointerEvent) => {
    target = (clientX - canvas.getBoundingClientRect().left) / unit();
  };
  canvas.addEventListener('pointerdown', (event) => {
    if (!running) return;
    pressed = true;
    steerTo(event);
  });
  const { signal } = pageLeft;
  // Works outside the game area too, so there's no need to stay inside it.
  document.addEventListener('pointermove', (event) => running && (pressed || event.pointerType === 'mouse') && steerTo(event), { signal });
  for (const type of ['pointerup', 'pointercancel']) document.addEventListener(type, () => (pressed = false), { signal });
  // A long press would otherwise open a menu on phones.
  canvas.addEventListener('contextmenu', (event) => running && event.preventDefault());

  document.addEventListener(
    'keydown',
    (event) => {
      if (!running) return;
      if (event.key === 'Escape') {
        pause();
        button.focus({ preventScroll: true });
      } else if (event.key in STEER || FIRE.includes(event.key)) {
        event.preventDefault();
        keys.add(event.key);
      }
    },
    { signal },
  );
  document.addEventListener('keyup', ({ key }) => keys.delete(key), { signal });
  window.addEventListener('blur', letGo, { signal });

  // Pauses when the visitor switches tabs, picks another section or scrolls away.
  document.addEventListener('visibilitychange', () => document.hidden && pause(), { signal });
  const inView = new IntersectionObserver((changes) => {
    if (!changes[changes.length - 1].isIntersecting) pause();
  });
  inView.observe(canvas);
  const sizeWatcher = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  });
  sizeWatcher.observe(canvas);
  document.addEventListener(
    'astro:before-swap',
    () => {
      running = false;
      cancelAnimationFrame(frame);
      letGo();
      pageLeft.abort();
      inView.disconnect();
      sizeWatcher.disconnect();
    },
    { once: true },
  );
});
