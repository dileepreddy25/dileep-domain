/** Calm space music made from scratch: slow chords, a few soft single notes and a long echo. No audio files. */

interface Track {
  id: string;
  name: string;
  /** Notes are MIDI numbers (60 = middle C). Neighboring chords share notes, so changes stay gentle. */
  chords: number[][];
  chordSeconds: number;
  chordLevel: number;
  wave: OscillatorType;
  /** Lower is darker (Hz). */
  brightness: number;
  echo: number;
  /** Single notes over the chords, `gap` seconds apart (shortest, longest). Without `notes`, they follow the chord. */
  bells?: { notes?: number[]; gap: [number, number]; level: number };
}

/** To add a track, add it here. The menu is built from this list. */
export const tracks: Track[] = [
  {
    id: 'drift',
    name: 'Drift', // Warm and slow
    chords: [
      [38, 45, 54, 57, 61, 64],
      [35, 47, 54, 57, 62, 66],
      [43, 50, 55, 59, 62, 66],
      [45, 52, 57, 59, 64, 66],
    ],
    chordSeconds: 15,
    chordLevel: 0.045,
    wave: 'triangle',
    brightness: 900,
    echo: 0.7,
    bells: { notes: [69, 71, 74, 76, 78, 81], gap: [4, 10], level: 0.022 },
  },
  {
    id: 'deep-space',
    name: 'Deep Space', // Dark and still
    chords: [
      [38, 45, 50, 57, 65],
      [34, 41, 50, 53, 60],
      [31, 43, 50, 58, 62],
      [33, 45, 52, 57, 64],
    ],
    chordSeconds: 20,
    chordLevel: 0.05,
    wave: 'sawtooth',
    brightness: 380,
    echo: 0.9,
  },
  {
    id: 'starlight',
    name: 'Starlight', // Bright and twinkling
    chords: [
      [55, 62, 66, 71, 74],
      [52, 59, 67, 71, 74],
      [60, 64, 67, 71, 76],
      [50, 57, 62, 66, 69],
    ],
    chordSeconds: 13,
    chordLevel: 0.032,
    wave: 'sine',
    brightness: 1600,
    echo: 1,
    bells: { notes: [74, 79, 81, 83, 86, 88], gap: [1, 3.5], level: 0.024 },
  },
  {
    id: 'moonrise',
    name: 'Moonrise', // Gentle, with a slow melody
    chords: [
      [41, 48, 57, 60, 64],
      [38, 50, 57, 60, 65],
      [46, 53, 58, 62, 69],
      [48, 55, 60, 64, 67],
    ],
    chordSeconds: 12,
    chordLevel: 0.03,
    wave: 'triangle',
    brightness: 700,
    echo: 0.6,
    bells: { gap: [1.5, 1.5], level: 0.05 },
  },
];

const frequency = (note: number) => 440 * 2 ** ((note - 69) / 12);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Fading noise, used as the shape of a large, empty space. */
function echoShape(context: BaseAudioContext, seconds: number) {
  const buffer = context.createBuffer(2, context.sampleRate * seconds, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  return buffer;
}

/** Starts a track. Call `writeUntil` regularly to keep it going, and `stop` to fade it out for good. */
export function createAmbience(context: BaseAudioContext, destination: AudioNode, track: Track) {
  const { chords, chordSeconds, chordLevel, bells } = track;
  const output = context.createGain();
  const mix = context.createGain();
  const echo = context.createConvolver();
  const echoLevel = context.createGain();
  echo.buffer = echoShape(context, 5);
  echoLevel.gain.value = track.echo;
  mix.connect(output);
  mix.connect(echo).connect(echoLevel).connect(output);
  output.connect(destination);

  // A filter that slowly opens and closes, so the chords seem to breathe.
  const filter = context.createBiquadFilter();
  const drift = context.createOscillator();
  const driftDepth = context.createGain();
  filter.type = 'lowpass';
  filter.frequency.value = track.brightness;
  drift.frequency.value = 0.04;
  driftDepth.gain.value = track.brightness * 0.4;
  drift.connect(driftDepth).connect(filter.frequency);
  drift.start();
  filter.connect(mix);

  function playChord(notes: number[], start: number, fadeIn: number) {
    const end = start + chordSeconds + 7;
    notes.forEach((note, index) => {
      const level = context.createGain();
      const pan = context.createStereoPanner();
      pan.pan.value = index === 0 ? 0 : (index % 2 ? 1 : -1) * 0.12 * index;
      level.gain.setValueAtTime(0, start);
      level.gain.linearRampToValueAtTime(chordLevel, start + fadeIn);
      level.gain.setValueAtTime(chordLevel, start + chordSeconds);
      level.gain.linearRampToValueAtTime(0, end);
      level.connect(pan).connect(filter);
      // Two copies, very slightly out of tune, sound warmer than one.
      for (const detune of [-4, 4]) {
        const voice = context.createOscillator();
        voice.type = track.wave;
        voice.frequency.value = frequency(note);
        voice.detune.value = detune;
        voice.connect(level);
        voice.start(start);
        voice.stop(end);
      }
    });
  }

  function playBell(note: number, start: number, loudness: number) {
    const voice = context.createOscillator();
    const level = context.createGain();
    voice.frequency.value = frequency(note);
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(loudness, start + 0.08);
    level.gain.setTargetAtTime(0, start + 0.08, 1.1);
    voice.connect(level).connect(mix);
    voice.start(start);
    voice.stop(start + 8);
  }

  const firstChord = context.currentTime + 0.1;
  let chord = 0;
  let nextBell = firstChord + 3;

  return {
    writeUntil(time: number) {
      for (let start; (start = firstChord + chord * chordSeconds) < time; chord++) {
        // The first chord arrives sooner, so choosing a track gives a quick response.
        playChord(chords[chord % chords.length], start, chord === 0 ? 2 : 6);
      }
      while (bells && nextBell < time) {
        const current = chords[Math.floor((nextBell - firstChord) / chordSeconds) % chords.length];
        // Following the chord: skip its bass note and play the rest an octave up.
        playBell(pick(bells.notes ?? current.slice(1).map((note) => note + 12)), nextBell, bells.level);
        const [shortest, longest] = bells.gap;
        nextBell += shortest + Math.random() * (longest - shortest);
      }
    },
    stop() {
      output.gain.setTargetAtTime(0, context.currentTime, 0.6);
      drift.stop(context.currentTime + 4);
      setTimeout(() => output.disconnect(), 4000);
    },
  };
}
