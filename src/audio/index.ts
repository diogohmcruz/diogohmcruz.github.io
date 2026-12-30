import type { AudioController, SoundName } from '../types';

const STORAGE_KEY = 'dc-sound';

interface Note {
  /** Start, in seconds from the start of the sound. */
  at: number;
  freq: number;
  /** Frequency to glide to. */
  to?: number;
  length: number;
  gain: number;
  wave?: OscillatorType;
}

// The boot sound follows the moments in src/scene/mark.ts, in seconds: the small cube lands, light taps climb
// while it rolls, it jumps, and a low hit and a chord sound when it lands in the line. A soft rush goes with the spin.
const LAND = 0.42;
const ROLL = 1.9;
const HIT = 3.02;
const SPIN = 3.92;
const taps: Note[] = [262, 294, 330, 294, 392, 330, 440, 392, 494, 440, 587, 494, 659, 784].map((freq, i, all) => ({
  at: LAND + ((i + 1) / all.length) * ROLL,
  freq,
  length: 0.1,
  gain: 0.05,
  wave: 'triangle',
}));
const chord: Note[] = [147, 220, 370, 554, 740].map((freq, i) => ({ at: HIT + i * 0.03, freq, length: 2, gain: 0.05 }));
const effects: Note[] = [
  { at: LAND, freq: 190, to: 70, length: 0.3, gain: 0.16 },
  { at: LAND, freq: 1480, length: 0.5, gain: 0.03 },
  { at: LAND + ROLL, freq: 240, to: 720, length: 0.5, gain: 0.04 },
  { at: HIT, freq: 130, to: 42, length: 0.55, gain: 0.3 },
  { at: SPIN, freq: 330, to: 990, length: 0.6, gain: 0.03 },
  { at: SPIN + 0.55, freq: 1175, length: 0.9, gain: 0.03 },
];

const SOUNDS: Record<SoundName, Note[]> = {
  move: [{ at: 0, freq: 420, to: 560, length: 0.07, gain: 0.09, wave: 'triangle' }],
  select: [
    { at: 0, freq: 523, length: 0.09, gain: 0.09, wave: 'triangle' },
    { at: 0.07, freq: 880, length: 0.18, gain: 0.08 },
  ],
  back: [
    { at: 0, freq: 587, length: 0.08, gain: 0.08, wave: 'triangle' },
    { at: 0.07, freq: 370, to: 330, length: 0.16, gain: 0.09 },
  ],
  boot: [...effects, ...taps, ...chord],
};

function load(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on';
  } catch {
    return false;
  }
}

function save(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Storage is blocked: the choice lasts for this visit only.
  }
}

function schedule(context: AudioContext, output: AudioNode, notes: Note[]) {
  const now = context.currentTime + 0.01;
  for (const note of notes) {
    const start = now + note.at;
    const end = start + note.length;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = note.wave ?? 'sine';
    oscillator.frequency.setValueAtTime(note.freq, start);
    if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, end);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(note.gain, start + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(envelope).connect(output);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }
}

/** A quiet pad under the menu: four slow voices that rise and fall at different speeds. */
function startPad(context: AudioContext, output: AudioNode) {
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 620;
  filter.connect(output);
  const voices = [73.4, 110, 164.8, 277.2].flatMap((freq, i) => {
    const level = context.createGain();
    level.gain.value = 0.011;
    level.connect(filter);
    const slow = context.createOscillator();
    slow.frequency.value = 0.05 + i * 0.023;
    const depth = context.createGain();
    depth.gain.value = 0.01;
    slow.connect(depth).connect(level.gain);
    const pair = [-3, 4].map((detune) => {
      const voice = context.createOscillator();
      voice.type = 'triangle';
      voice.frequency.value = freq;
      voice.detune.value = detune;
      voice.connect(level);
      return voice;
    });
    return [slow, ...pair];
  });
  voices.forEach((voice) => voice.start());
  return () => voices.forEach((voice) => voice.stop());
}

export function createAudio(): AudioController {
  let enabled = load();
  let context: AudioContext | null = null;
  // All sounds go through one node, so that "off" can cut those still in progress.
  let output: GainNode | null = null;
  let stopPad: (() => void) | null = null;

  return {
    get enabled() {
      return enabled;
    },
    setEnabled(on) {
      enabled = on;
      save(on);
      if (!on) {
        output?.disconnect();
        output = null;
        stopPad?.();
        stopPad = null;
      }
    },
    play(name) {
      if (!enabled) return;
      try {
        // Browsers block audio before the first user input. Drop the sound then,
        // or it would play late, at the first click.
        if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
        context ??= new AudioContext();
        const current = context;
        if (!output) {
          output = current.createGain();
          output.connect(current.destination);
          stopPad = startPad(current, output);
        }
        const target = output;
        if (current.state === 'running') return schedule(current, target, SOUNDS[name]);
        const asked = performance.now();
        current
          .resume()
          .then(() => {
            if (enabled && performance.now() - asked < 300) schedule(current, target, SOUNDS[name]);
          })
          .catch(() => {});
      } catch {
        // Sound is optional.
      }
    },
  };
}
