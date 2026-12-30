export type SectionId = 'experience' | 'projects' | 'skills' | 'about';

/** The two lines that a cube face shows: a small label and a value. */
export type FaceRows = Record<SectionId, [label: string, value: string][]>;

/** src/scene/index.ts exports: createScene(canvas, rows): CubeScene */
export interface CubeScene {
  /** Play the boot animation. `onName` fires when the name must appear. `skip` jumps to the menu. */
  boot(onName: () => void, onMorph: () => void): { done: Promise<void>; skip(): void };
  /** Turn the cube to the face of a section, or back to the menu face (null). */
  show(section: SectionId | null): Promise<void>;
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
  play(name: SoundName): void;
}
