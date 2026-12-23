/** Short, soft sound effects for Pipeline Rescue, made in the browser. No audio files. */
let context: AudioContext | undefined;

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

// A five-note scale, so any run of catches sounds pleasant.
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

export const sounds = {
  /** Climbs the scale as the streak grows. */
  packet: (streak: number) => tone(SCALE[Math.min(streak, SCALE.length) - 1], 0, 0.16, 0.07, 'triangle'),
  gold: () => [1046.5, 1318.51, 1567.98].forEach((note, index) => tone(note, index * 0.06, 0.25, 0.06)),
  bug: () => tone(180, 0, 0.25, 0.09, 'triangle', 70),
  finish: () => [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => tone(note, index * 0.11, 0.45, 0.06, 'triangle')),
};
