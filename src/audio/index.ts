import { END } from '../boot/times';
import type { AudioController, SoundName } from '../types';
import { playScore } from './boot';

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

const SOUNDS: Record<Exclude<SoundName, 'boot'>, Note[]> = {
  // The click of the button, and the light that comes on.
  power: [
    { at: 0, freq: 170, to: 55, length: 0.09, gain: 0.22, wave: 'triangle' },
    { at: 0.1, freq: 110, to: 220, length: 1.1, gain: 0.05, wave: 'triangle' },
    { at: 0.16, freq: 330, to: 440, length: 1, gain: 0.02 },
  ],
  move: [{ at: 0, freq: 420, to: 560, length: 0.07, gain: 0.09, wave: 'triangle' }],
  select: [
    { at: 0, freq: 523, length: 0.09, gain: 0.09, wave: 'triangle' },
    { at: 0.07, freq: 880, length: 0.18, gain: 0.08 },
  ],
  back: [
    { at: 0, freq: 587, length: 0.08, gain: 0.08, wave: 'triangle' },
    { at: 0.07, freq: 370, to: 330, length: 0.16, gain: 0.09 },
  ],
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

/** A quiet pad under the menu: four slow voices that rise and fall at different speeds. It starts after `delay` seconds. */
function startPad(context: AudioContext, output: AudioNode, delay: number) {
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 620;
  const entry = context.createGain();
  const start = context.currentTime + delay;
  entry.gain.setValueAtTime(0, context.currentTime);
  entry.gain.setValueAtTime(0, start);
  entry.gain.linearRampToValueAtTime(1, start + 1.5);
  filter.connect(entry).connect(output);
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

/** Browsers block sound before the first click or key. This is the time to find out, in ms. */
const PATIENCE = 200;

export function createAudio(): AudioController {
  let enabled = load();
  let context: AudioContext | null = null;
  // All sounds go through one node, so that "off" can cut those still in progress.
  let output: AudioNode | null = null;
  let stopPad: (() => void) | null = null;
  let score: GainNode | null = null;

  /** Resolves to true when the browser lets sounds start. */
  async function wake(patience = PATIENCE): Promise<boolean> {
    if (!enabled) return false;
    try {
      context ??= new AudioContext();
      if (context.state === 'running') return true;
      const current = context;
      await Promise.race([current.resume(), new Promise((resolve) => setTimeout(resolve, patience))]);
      return current.state === ('running' as AudioContextState);
    } catch {
      return false; // sound is optional
    }
  }

  function endScore() {
    if (!score || !context) return;
    const old = score;
    score = null;
    old.gain.setTargetAtTime(0, context.currentTime, 0.04);
    setTimeout(() => old.disconnect(), 400);
  }

  return {
    get enabled() {
      return enabled;
    },
    setEnabled(on) {
      enabled = on;
      save(on);
      if (on) return;
      endScore();
      stopPad?.();
      stopPad = null;
      output?.disconnect();
      output = null;
    },
    wake,
    async play(name) {
      const boot = name === 'boot';
      if (!enabled || !(await wake()) || !enabled || !context) return;
      if (!output) {
        // Many notes at the same time must not become too loud.
        output = context.createDynamicsCompressor();
        output.connect(context.destination);
      }
      endScore();
      if (boot) stopPad?.();
      if (name !== 'power' && (boot || !stopPad)) stopPad = startPad(context, output, boot ? END / 1000 : 0);
      if (name !== 'boot') return schedule(context, output, SOUNDS[name]);
      score = context.createGain();
      score.connect(output);
      playScore(context, score, context.currentTime + 0.02);
    },
    skipBoot() {
      if (!score || !context || !output) return;
      endScore();
      stopPad?.();
      stopPad = startPad(context, output, 0);
    },
  };
}
