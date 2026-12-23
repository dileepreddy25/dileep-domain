/** Pipeline Rescue: draws the game and connects it to the mouse, finger and keyboard. The rules are in pipeline-game.ts. */
import { sounds, wakeSounds } from './game-sounds';
import { onPage } from './on-page';
import { createGame, multiplierFor, rankFor, type Game, type Item, type Steering } from './pipeline-game';

const BEST_KEY = 'dileep_cosmos_pipeline_best';
const SOUND_KEY = 'dileep_cosmos_game_sound';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
// The same in every theme, so packets, stars and bugs never look alike.
const COLORS = { packet: '#7dd3fc', gold: '#fcd34d', bug: '#fb7185' };
const DIRECTIONS: Record<string, number> = { ArrowLeft: -1, a: -1, ArrowRight: 1, d: 1 };

const rocketBody = new Path2D('M8 6c8-3 16-2 23 4-7 6-15 7-23 4z');
const rocketFins = new Path2D('M12 5 7 1.5 8.5 7zM12 15l-5 3.5L8.5 13z');
const rocketFlame = new Path2D('M8 10 1 6.5 3.5 10 1 13.5z');

function readSound() {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

onPage(() => {
  const root = document.querySelector<HTMLElement>('[data-pipeline]');
  const canvas = root?.querySelector('canvas');
  const context = canvas?.getContext('2d');
  if (!root || !canvas || !context) return;

  const find = (name: string) => root.querySelector<HTMLElement>(`[data-pipeline-${name}]`)!;
  const [overlay, title, text, button] = ['overlay', 'title', 'text', 'button'].map(find);
  const [scoreLabel, timeLabel, bestLabel] = ['score', 'time', 'best'].map(find);
  const pageLeft = new AbortController();

  let game: Game | undefined;
  let running = false;
  let frame = 0;
  let last = 0;
  let width = 0;
  let height = 0;
  let best = readBest();
  let steering: Steering = { direction: 0 };
  const keys = new Set<string>();
  let popups: { x: number; y: number; label: string; color: string; age: number }[] = [];
  let sparks: { x: number; y: number; vx: number; vy: number; color: string; age: number }[] = [];
  let soundOn = readSound();
  let hitAge = 1; // Seconds since the last bug, for the red flash.

  /** A small burst where something was caught. */
  function burst(x: number, y: number, color: string, count: number) {
    if (reducedMotion.matches) return;
    for (let index = 0; index < count; index++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 130;
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, color, age: 0 });
    }
  }

  const showBest = () => (bestLabel.textContent = String(best));

  function drawItem({ kind, x, y }: Item) {
    context!.save();
    context!.translate(x * width, y * height);
    if (kind === 'bug') {
      context!.strokeStyle = context!.fillStyle = COLORS.bug;
      context!.lineWidth = 2;
      context!.beginPath();
      for (const side of [-1, 1]) {
        for (const leg of [-5, 0, 5]) {
          context!.moveTo(side * 6, leg);
          context!.lineTo(side * 13, leg * 1.6);
        }
        context!.moveTo(side * 3, -9);
        context!.lineTo(side * 7, -15);
      }
      context!.stroke();
      context!.beginPath();
      context!.ellipse(0, 0, 8, 10.5, 0, 0, Math.PI * 2);
      context!.fill();
      context!.fillStyle = 'rgba(5, 7, 17, 0.75)';
      context!.fillRect(-0.75, -4, 1.5, 14);
      context!.fillRect(-7, -5, 14, 1.5);
    } else {
      context!.fillStyle = context!.shadowColor = COLORS[kind];
      context!.shadowBlur = kind === 'gold' ? 18 : 8;
      context!.beginPath();
      if (kind === 'gold') {
        for (let point = 0; point < 10; point++) {
          const radius = point % 2 ? 7.5 : 17;
          const angle = (point * Math.PI) / 5 - Math.PI / 2;
          context!.lineTo(radius * Math.cos(angle), radius * Math.sin(angle));
        }
        context!.closePath();
        context!.fill();
      } else {
        context!.roundRect(-12, -12, 24, 24, 5);
        context!.fill();
        // Rows of data.
        context!.shadowBlur = 0;
        context!.fillStyle = 'rgba(5, 7, 17, 0.6)';
        for (const row of [-5, 0, 5]) context!.fillRect(-7, row - 1, row === 5 ? 8 : 14, 2);
      }
    }
    context!.restore();
  }

  function draw() {
    const theme = getComputedStyle(document.documentElement);
    const accent = theme.getPropertyValue('--accent');
    const accent2 = theme.getPropertyValue('--accent-2');
    context!.clearRect(0, 0, width, height);

    // Earth, where the data needs to go.
    const radius = width * 1.1;
    const earth = context!.createLinearGradient(0, height * 0.88, 0, height);
    earth.addColorStop(0, '#38bdf8');
    earth.addColorStop(1, '#1e3a8a');
    context!.fillStyle = earth;
    context!.shadowColor = '#38bdf8';
    context!.shadowBlur = 24;
    context!.beginPath();
    context!.arc(width / 2, height * 0.9 + radius, radius, 0, Math.PI * 2);
    context!.fill();
    context!.shadowBlur = 0;
    if (!game) return;

    for (const item of game.items) drawItem(item);

    context!.save();
    context!.translate(game.shipX * width, game.shipY * height);
    context!.rotate(-Math.PI / 2);
    context!.scale(1.75, 1.75);
    context!.translate(-16, -10);
    context!.fillStyle = accent2;
    context!.fill(rocketFlame);
    context!.fillStyle = accent;
    context!.fill(rocketFins);
    context!.fillStyle = '#f8fafc';
    context!.fill(rocketBody);
    context!.restore();

    for (const { x, y, color, age } of sparks) {
      context!.globalAlpha = 1 - age / 0.5;
      context!.fillStyle = color;
      context!.beginPath();
      context!.arc(x, y, 2.4 * (1 - age), 0, Math.PI * 2);
      context!.fill();
    }
    context!.globalAlpha = 1;

    context!.textAlign = 'center';
    const multiplier = multiplierFor(game.streak);
    if (multiplier > 1) {
      context!.font = `800 18px ${theme.getPropertyValue('--font-sans') || 'sans-serif'}`;
      context!.fillStyle = multiplier === 3 ? COLORS.gold : COLORS.packet;
      context!.fillText(`Streak ×${multiplier}`, width / 2, 28);
    }
    context!.font = `700 16px ${theme.getPropertyValue('--font-sans') || 'sans-serif'}`;
    for (const { x, y, label, color, age } of popups) {
      context!.globalAlpha = 1 - age / 0.8;
      context!.fillStyle = color;
      context!.fillText(label, x, y - 30 - age * 34);
    }
    context!.globalAlpha = 1;
    if (hitAge < 0.3) {
      context!.fillStyle = `rgba(251, 113, 133, ${0.22 * (1 - hitAge / 0.3)})`;
      context!.fillRect(0, 0, width, height);
    }
  }

  function showOverlay(heading: string, message: string, action: string) {
    running = false;
    cancelAnimationFrame(frame);
    keys.clear();
    title.textContent = heading;
    text.textContent = message;
    button.textContent = action;
    overlay.hidden = false;
    delete canvas!.dataset.playing;
  }

  function finish(score: number) {
    if (soundOn) sounds.finish();
    const rank = rankFor(score);
    const isBest = score > best;
    if (isBest) {
      best = score;
      showBest();
      try {
        localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Storage can be blocked; the best score lasts for this visit.
      }
    }
    showOverlay(rank.name, `${score} points${isBest ? ', your best yet' : ''}. ${rank.text}`, 'Play again');
    game = undefined;
    draw(); // Clears the leftover items from behind the result.
    button.focus({ preventScroll: true });
  }

  function tick(now: number) {
    if (!running || !game) return;
    frame = requestAnimationFrame(tick);
    const seconds = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (keys.size) steering = { direction: [...keys].reduce((sum, key) => sum + DIRECTIONS[key], 0) };
    else if (steering.target === undefined) steering.direction = 0;

    for (const { kind, x, y, points } of game.step(seconds, steering, width, height)) {
      burst(x * width, y * height, COLORS[kind], kind === 'gold' ? 18 : 10);
      if (soundOn) sounds[kind](game.streak);
      popups.push({
        x: x * width,
        y: y * height,
        label: points > 0 ? `+${points}` : `−${-points}`,
        color: COLORS[kind],
        age: 0,
      });
      if (kind === 'bug') hitAge = 0;
    }
    hitAge += seconds;
    for (const popup of popups) popup.age += seconds;
    popups = popups.filter(({ age }) => age < 0.8);
    for (const spark of sparks) {
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      spark.age += seconds;
    }
    sparks = sparks.filter(({ age }) => age < 0.5);

    scoreLabel.textContent = String(game.score);
    timeLabel.textContent = String(Math.ceil(game.timeLeft));
    draw();
    if (game.timeLeft <= 0) finish(game.score);
  }

  function play() {
    if (!game) {
      game = createGame();
      popups = [];
      sparks = [];
      hitAge = 1;
      steering = { direction: 0 };
    }
    overlay.hidden = true;
    canvas!.dataset.playing = '';
    canvas!.focus({ preventScroll: true });
    running = true;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  function pause() {
    if (running) showOverlay('Paused', 'The data is waiting for you.', 'Keep going');
  }

  button.addEventListener('click', () => {
    wakeSounds();
    play();
  });

  const soundButton = find('sound');
  const showSound = () => soundButton.setAttribute('aria-pressed', String(soundOn));
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn;
    showSound();
    try {
      localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off');
    } catch {
      // Storage can be blocked; the choice lasts for this visit.
    }
  });
  showSound();

  const steerTo = ({ clientX }: PointerEvent) => {
    const { left } = canvas.getBoundingClientRect();
    steering = { target: (clientX - left) / width, direction: 0 };
  };
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    steerTo(event);
  });
  canvas.addEventListener('pointermove', steerTo);
  // The ship keeps following the mouse outside the game area, so there's no need to stay inside it.
  document.addEventListener('pointermove', (event) => running && event.pointerType === 'mouse' && steerTo(event), {
    signal: pageLeft.signal,
  });

  // The keys work wherever the visitor clicked last.
  const onKeyDown = (event: KeyboardEvent) => {
    if (!running) return;
    if (event.key === 'Escape') {
      pause();
      button.focus({ preventScroll: true });
      return;
    }
    if (!(event.key in DIRECTIONS)) return;
    event.preventDefault();
    keys.add(event.key);
  };
  const onKeyUp = ({ key }: KeyboardEvent) => {
    keys.delete(key);
    steering = { ...steering, direction: 0 };
  };
  document.addEventListener('keydown', onKeyDown, { signal: pageLeft.signal });
  document.addEventListener('keyup', onKeyUp, { signal: pageLeft.signal });
  window.addEventListener('blur', () => keys.clear(), { signal: pageLeft.signal });

  // Pauses when the visitor switches tabs, picks another section or scrolls away.
  document.addEventListener('visibilitychange', () => document.hidden && pause(), { signal: pageLeft.signal });
  new IntersectionObserver((changes) => {
    if (!changes[changes.length - 1].isIntersecting) pause();
  }).observe(canvas);
  document.addEventListener(
    'astro:before-swap',
    () => {
      running = false;
      cancelAnimationFrame(frame);
      pageLeft.abort();
    },
    { once: true },
  );

  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }).observe(canvas);
  showBest();
});
