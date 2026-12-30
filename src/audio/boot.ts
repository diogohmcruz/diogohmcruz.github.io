import { COMPLETE, END, FALL, LEAP, ROLL, TUMBLE, TUMBLES, TUMBLE_LENGTH, whirl } from '../boot/times';
import { LANDINGS, SIDES } from '../scene/mark';

/**
 * The sound of the boot, an original piece in D. It follows the picture:
 * a thud when the small cube lands, one wooden note for each cell, a whirl for the jump, a deep hit with a bell chord
 * when the cube falls into the line, and a rush of air and tones that slows down with the tumble.
 */

const D4 = 293.66;
const note = (steps: number) => D4 * 2 ** (steps / 12);
/** The notes go down when the small cube goes down the side of the large one, and up when it climbs. */
const MELODY = [9, 12, 14, 16, 12, 9, 7, 4, 7, 9, 12, 16, 14, 11, 9, 14];

/** Plays the piece into `output`. `at` is the start, in seconds of the clock of the context. */
export function playScore(context: BaseAudioContext, output: AudioNode, at: number) {
  const time = (ms: number) => at + ms / 1000;

  // A small room: noise that dies away.
  const room = context.createConvolver();
  const tail = context.createBuffer(2, context.sampleRate * 1.6, context.sampleRate);
  for (const channel of [0, 1]) {
    const data = tail.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2;
  }
  room.buffer = tail;
  const wet = context.createGain();
  wet.gain.value = 0.22;
  room.connect(wet).connect(output);

  const hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  hiss.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));

  /** A gain that starts at once and dies away, at a place from -1 (left) to 1 (right). */
  function strike(start: number, gain: number, length: number, side = 0, attack = 0.003) {
    const level = context.createGain();
    level.gain.setValueAtTime(0, start);
    level.gain.linearRampToValueAtTime(gain, start + attack);
    level.gain.exponentialRampToValueAtTime(gain * 0.001, start + length);
    const pan = context.createStereoPanner();
    pan.pan.value = side;
    level.connect(pan);
    pan.connect(output);
    pan.connect(room);
    return level;
  }
  function tone(target: AudioNode, start: number, length: number, from: number, to = from, wave: OscillatorType = 'sine') {
    const oscillator = context.createOscillator();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start);
    if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, start + length * 0.7);
    oscillator.connect(target);
    oscillator.start(start);
    oscillator.stop(start + length);
  }
  function air(target: AudioNode, start: number, length: number, type: BiquadFilterType, from: number, to: number, q = 0.8) {
    const source = context.createBufferSource();
    source.buffer = hiss;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(from, start);
    filter.frequency.exponentialRampToValueAtTime(to, start + length);
    source.connect(filter).connect(target);
    source.start(start);
    source.stop(start + length);
  }
  /** A wooden bar: the note, a short overtone two octaves higher, and the knock of the stick. */
  function wood(start: number, freq: number, gain: number, side: number) {
    tone(strike(start, gain, 0.5, side), start, 0.5, freq);
    tone(strike(start, gain * 0.38, 0.11, side), start, 0.11, freq * 4);
    air(strike(start, gain * 0.35, 0.03, side, 0.001), start, 0.03, 'bandpass', 2600, 1800);
  }
  function bell(start: number, freq: number, gain: number, length: number, side = 0) {
    tone(strike(start, gain, length, side), start, length, freq);
    tone(strike(start, gain * 0.3, length * 0.4, side), start, length * 0.4, freq * 2.76);
  }
  /** A heavy hit. */
  function thud(start: number, gain: number, from: number, to: number, length: number, side = 0) {
    tone(strike(start, gain, length, side), start, length, from, to);
    air(strike(start, gain * 0.7, length * 0.45, side, 0.001), start, length * 0.45, 'lowpass', 900, 90);
  }

  // The small cube falls and lands. The large cube answers with a soft chord while it fades.
  tone(strike(time(0), 0.05, FALL / 1000, 0.4, 0.2), time(0), FALL / 1000, 1400, 420);
  thud(time(FALL), 0.55, 170, 52, 0.4, 0.3);
  wood(time(FALL), note(-12), 0.3, 0.4);
  [0, 7, 14, 21].forEach((steps) => tone(strike(time(FALL), 0.03, 1.1, 0, 0.06), time(FALL), 1.1, note(steps), undefined, 'triangle'));

  // One note for each cell.
  LANDINGS.slice(1).forEach((ms, i) => {
    wood(time(ms), note(MELODY[i]), 0.26, SIDES[i + 1]);
    wood(time(ms), note(MELODY[i] - 12), 0.1, SIDES[i + 1]);
  });

  // The jump: it whirls up through the air.
  const jump = FALL + ROLL;
  tone(strike(time(jump), 0.11, LEAP / 1000, 0.2, 0.04), time(jump), LEAP / 1000, note(2), note(26));
  air(strike(time(jump), 0.16, LEAP / 1000, 0.1, 0.12), time(jump), LEAP / 1000, 'bandpass', 500, 2600, 1.4);
  [16, 19, 21, 24, 26, 28].forEach((steps, i) => bell(time(jump + 90 + i * 85), note(steps), 0.045, 0.3, 0.4 - i * 0.12));

  // The hit, with a wide chord. Then the light goes over the letters, from left to right.
  thud(time(COMPLETE), 0.95, 190, 38, 0.8);
  thud(time(COMPLETE + 230), 0.2, 110, 40, 0.35);
  [-12, -5, 4, 11, 14, 19].forEach((steps, i) => bell(time(COMPLETE + i * 14), note(steps), 0.13, 2.4, (i - 2.5) * 0.24));
  [26, 28, 31, 35].forEach((steps, i) => bell(time(COMPLETE + 260 + i * 85), note(steps), 0.035, 0.7, -0.7 + i * 0.45));

  // The tumble. The pitch, the air and the pulses follow the speed of the turn.
  const parts = 160;
  const length = TUMBLE_LENGTH / 1000;
  const speed = (m: number) => (whirl(Math.min(1, m + 0.005)) - whirl(Math.max(0, m - 0.005))) / 0.01;
  const top = speed(0.2);
  const curve = (value: (m: number, v: number) => number) =>
    Float32Array.from({ length: parts }, (_, i) => value(i / (parts - 1), speed(i / (parts - 1)) / top));
  const pulse = (m: number) => 0.5 + 0.5 * Math.cos(whirl(m) * TUMBLES * Math.PI * 4);
  const from = time(TUMBLE);
  const rush = context.createGain();
  rush.gain.setValueCurveAtTime(curve((m, v) => v ** 1.3 * (0.25 + 0.75 * pulse(m)) * 0.44), from, length);
  const swing = context.createStereoPanner();
  swing.pan.setValueCurveAtTime(curve((m, v) => Math.sin(whirl(m) * TUMBLES * Math.PI * 2) * 0.75 * v), from, length);
  const wind = context.createBiquadFilter();
  wind.type = 'bandpass';
  wind.Q.value = 1.6;
  wind.frequency.setValueCurveAtTime(curve((_, v) => 260 + 2600 * v ** 1.2), from, length);
  const source = context.createBufferSource();
  source.buffer = hiss;
  source.loop = true;
  source.connect(wind).connect(rush);
  source.start(from);
  source.stop(from + length);
  const hum = context.createGain();
  hum.gain.value = 0.3;
  for (const [ratio, wave] of [[1, 'triangle'], [1.5, 'sine'], [2.01, 'sine']] as const) {
    const voice = context.createOscillator();
    voice.type = wave;
    voice.frequency.setValueCurveAtTime(curve((_, v) => note(-12) * ratio * 2 ** (v * 1.6)), from, length);
    voice.connect(hum);
    voice.start(from);
    voice.stop(from + length);
  }
  hum.connect(rush).connect(swing);
  swing.connect(output);
  swing.connect(room);
  // A glass note each time the cube has made half a turn, slower and slower.
  for (let k = 1; k <= TUMBLES * 2; k++) {
    let m = 0;
    while (m < 1 && whirl(m) < k / (TUMBLES * 2) - 0.004) m += 0.002;
    bell(time(TUMBLE + m * TUMBLE_LENGTH), note([14, 19, 21, 26, 28, 33][k - 1]), 0.055 + k * 0.006, 0.5 + k * 0.12, k % 2 ? -0.4 : 0.4);
  }
  // The menu is there.
  [14, 21, 28].forEach((steps, i) => bell(time(END - 120 + i * 45), note(steps), 0.06, 2.2, (i - 1) * 0.4));
}
