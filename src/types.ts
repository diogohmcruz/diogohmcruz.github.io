export type SectionId = 'experience' | 'projects' | 'skills' | 'about';

/** What a cube face shows: lines with a small label and a value, or memory cards with their names. */
export type Face = { rows: [label: string, value: string][] } | { cards: string[] };
export type Faces = Record<SectionId, Face>;

/** name: the mark is complete. glass: the mark becomes the menu. */
export type BootBeat = 'name' | 'glass';

/** src/scene/index.ts exports: createScene(canvas, content): CubeScene */
export interface CubeScene {
  /** Play the boot animation. `onBeat` fires at each key moment. `skip` jumps to the menu. */
  boot(onBeat: (beat: BootBeat) => void): { done: Promise<void>; skip(): void };
  /** Turn the cube to the face of a section, or back to the menu face (null). */
  show(section: SectionId | null): Promise<void>;
  /** The visitor takes the cube. It stops, and then turns round one axis only: across, or up and down. */
  grab(across: boolean): void;
  /** Turn the cube by hand. `x` and `y` are the way from the place of the grab, in half sides of the cube. */
  drag(x: number, y: number): void;
  /** Let the cube go, with a speed in half sides per second. It turns to the nearest face, which is the result. */
  release(x: number, y: number): SectionId | null;
  /** The cube dissolves, and a detail screen takes its place. */
  open(): Promise<void>;
  /** Go to the state after `open()` at once, for a page that starts on a detail screen. */
  rest(section: SectionId): void;
  /** The cube comes back from a detail screen. */
  close(): Promise<void>;
  /** Make one label of the menu face brighter. */
  highlight(section: SectionId | null): void;
  dispose(): void;
}

export type SoundName = 'move' | 'select' | 'back' | 'boot';

/** src/audio/index.ts exports: createAudio(): AudioController */
export interface AudioController {
  readonly enabled: boolean;
  setEnabled(on: boolean): void;
  /** True when the browser lets sounds start. Browsers block sound before the first click or key. */
  wake(): Promise<boolean>;
  play(name: SoundName): Promise<void>;
  /** Stop the sound of the boot. */
  skipBoot(): void;
}
