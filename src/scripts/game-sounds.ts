/** Short, soft sound effects for the games, made in the browser. No audio files. */
import { onPage } from './on-page';

const SOUND_KEY = 'dileep_cosmos_game_sound';
let context: AudioContext | undefined;
let soundOn = true;
try {
  soundOn = localStorage.getItem(SOUND_KEY) !== 'off';
} catch {
  // Storage can be blocked; sounds start on.
}

export const isSoundOn = () => soundOn;

onPage(() => {
  const buttons = document.querySelectorAll('[data-game-sound]');
  const show = () => buttons.forEach((button) => button.setAttribute('aria-pressed', String(soundOn)));
  for (const button of buttons) {
    button.addEventListener('click', () => {
      soundOn = !soundOn;
      if (!soundOn) engine(false);
      show();
      try {
        localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off');
      } catch {
        // The choice lasts for this visit.
      }
    });
  }
  show();
});

/** Browsers only allow sound after a click, so call this from the Start button. */
export function wakeSounds() {
  context ??= new AudioContext();
  context.resume().catch(() => {});
}

function tone(frequency: number, delay: number, length: number, level: number, wave: OscillatorType = 'sine', slideTo = frequency) {
  if (context?.state !== 'running') return;
  const start = context.currentTime + delay;
  const voice = context.createOscillator();
  const volume = context.createGain();
  voice.type = wave;
  voice.frequency.setValueAtTime(frequency, start);
  voice.frequency.exponentialRampToValueAtTime(slideTo, start + length);
  volume.gain.setValueAtTime(0, start);
  volume.gain.linearRampToValueAtTime(level, start + 0.008);
  volume.gain.exponentialRampToValueAtTime(0.0001, start + length);
  voice.connect(volume).connect(context.destination);
  voice.start(start);
  voice.stop(start + length);
}

let engineVolume: GainNode | undefined;

/** A low rumble for as long as the rocket's engine runs. */
export function engine(on: boolean) {
  if (!context || (!engineVolume && !on)) return;
  if (!engineVolume) {
    // Two seconds of deep noise, looped.
    const noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
    const samples = noise.getChannelData(0);
    let level = 0;
    for (let index = 0; index < samples.length; index++) {
      level = (level + 0.04 * (Math.random() * 2 - 1)) / 1.04;
      samples[index] = level * 3;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    source.buffer = noise;
    source.loop = true;
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    engineVolume = context.createGain();
    engineVolume.gain.value = 0;
    source.connect(filter).connect(engineVolume).connect(context.destination);
    source.start();
  }
  engineVolume.gain.setTargetAtTime(on && soundOn ? 0.16 : 0, context.currentTime, 0.05);
}

// A five-note scale, so any run of catches sounds pleasant.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

export const sounds = {
  /** Climbs the scale as the streak grows. */
  packet: (streak: number) => tone(SCALE[Math.min(streak, SCALE.length) - 1], 0, 0.16, 0.07, 'triangle'),
  gold: () => [1046.5, 1318.51, 1567.98].forEach((note, index) => tone(note, index * 0.06, 0.25, 0.06)),
  bug: () => tone(180, 0, 0.25, 0.09, 'triangle', 70),
  jump: () => tone(300, 0, 0.22, 0.06, 'triangle', 620),
  finish: () => [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => tone(note, index * 0.11, 0.45, 0.06, 'triangle')),
};
