/** Background music menu. Music is off until the visitor opens the menu, and pauses when the tab is hidden. */
import { createAmbience, tracks } from './ambience';

const STORAGE_KEY = 'dileep_cosmos_music';
const VOLUME = 0.8;
const FADE_SECONDS = 0.6; // The fade is almost complete after three times this.
const OFF = 'off';

const button = document.querySelector<HTMLButtonElement>('[data-music]');
const menu = document.querySelector<HTMLElement>('[data-music-menu]');
const options = [...document.querySelectorAll<HTMLInputElement>('[data-music-menu] input')];

let choice = OFF;
let lastTrack = tracks[0].id; // What the button plays when the music is off.
let context: AudioContext | undefined;
let volume: GainNode;
let playing: (ReturnType<typeof createAmbience> & { id: string }) | undefined;
let pauseTimer: number | undefined;

function readChoice() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return tracks.some(({ id }) => id === saved) ? saved! : OFF;
  } catch {
    return OFF;
  }
}

/** The icon shows what can be heard, not just what was chosen: browsers may hold the sound back until a click. */
function showState() {
  button?.toggleAttribute('data-playing', choice !== OFF && context?.state === 'running');
  for (const option of options) option.checked = option.value === choice;
}

/** Keeps the music written a few seconds ahead. Does nothing until the browser allows sound. */
function write() {
  if (context?.state !== 'running') return;
  const track = tracks.find(({ id }) => id === choice);
  if (track && playing?.id !== track.id) {
    playing?.stop();
    playing = { id: track.id, ...createAmbience(context, volume, track) };
  }
  playing?.writeUntil(context.currentTime + 4);
}

function fadeTo(level: number) {
  if (!context) return;
  volume.gain.cancelScheduledValues(context.currentTime);
  volume.gain.setTargetAtTime(level, context.currentTime, FADE_SECONDS);
}

function play() {
  clearTimeout(pauseTimer);
  if (!context) {
    context = new AudioContext();
    volume = context.createGain();
    volume.gain.value = 0;
    volume.connect(context.destination);
    context.addEventListener('statechange', () => {
      showState();
      write();
    });
    setInterval(write, 1000);
  }
  context.resume().catch(() => {});
  fadeTo(VOLUME);
  write();
}

function pause() {
  if (!context) return;
  fadeTo(0);
  clearTimeout(pauseTimer);
  pauseTimer = window.setTimeout(() => context?.suspend(), FADE_SECONDS * 4000);
}

function update() {
  if (choice !== OFF && !document.hidden) play();
  else pause();
  showState();
}

if (button && menu) {
  const choose = (id: string) => {
    choice = id;
    if (id !== OFF) lastTrack = id;
    try {
      localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // Storage can be blocked; the menu still works on this page.
    }
    update();
  };
  for (const option of options) option.addEventListener('change', () => choose(option.value));

  // Glows briefly for visitors who haven't used the menu yet.
  try {
    button.toggleAttribute('data-new', localStorage.getItem(STORAGE_KEY) === null);
  } catch {
    // Storage can be blocked; there's just no glow.
  }
  const stopGlow = () => button.removeAttribute('data-new');
  button.addEventListener('animationend', stopGlow);
  button.addEventListener('click', stopGlow);

  // Opens under the button, but never past the edge of the screen.
  // Opening it while the music is off also starts the music; closing it changes nothing.
  menu.addEventListener('beforetoggle', (event) => {
    if (event.newState !== 'open') return;
    if (choice === OFF) choose(lastTrack);
    const { right, bottom } = button.getBoundingClientRect();
    const width = parseFloat(getComputedStyle(menu).width);
    menu.style.left = `${Math.max(12, right - width)}px`;
    menu.style.top = `${bottom + 8}px`;
  });

  // If the browser held the sound back after a page change, start it on the next click or key press.
  const startIfWaiting = () => {
    if (choice !== OFF && context?.state !== 'running') update();
  };
  document.addEventListener('click', startIfWaiting);
  document.addEventListener('keydown', startIfWaiting);

  // The browser clears the selected option when the menu is carried over to another page.
  document.addEventListener('astro:after-swap', showState);

  document.addEventListener('visibilitychange', update);
  // Also runs when the Back button restores this page, where the choice may have changed since.
  addEventListener('pageshow', () => {
    choice = readChoice();
    update();
  });
}
