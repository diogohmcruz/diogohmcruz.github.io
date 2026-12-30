import {
  Euler,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { BootBeat, CubeScene, FaceRows, SectionId } from '../types';
import { faceTexture, labelTexture } from './faces';
import { RADIUS, glassMaterial } from './glass';
import { COMPLETE, createMark } from './mark';
import { createTiles } from './tiles';

const DISTANCE = 11;
const FOV = 30;

const euler = (x: number, y: number, z = 0) => new Quaternion().setFromEuler(new Euler(x, y, z));
const FRONT = euler(0, 0);
/** Cube rotation that brings the face of each section to the camera. */
const TURNS: Record<SectionId, Quaternion> = {
  experience: euler(Math.PI / 2, 0), // top face
  about: euler(-Math.PI / 2, 0), // bottom face
  skills: euler(0, Math.PI / 2), // left face
  projects: euler(0, -Math.PI / 2), // right face
};
const IDS = Object.keys(TURNS) as SectionId[];
export const TITLES: Record<SectionId, string> = {
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  about: 'About me',
};
/** A label on each edge of the menu face: x, y, and its turn. */
const LABELS: Record<SectionId, [number, number, number]> = {
  experience: [0, 0.71, 0],
  about: [0, -0.71, 0],
  skills: [-0.715, 0, Math.PI / 2],
  projects: [0.715, 0, -Math.PI / 2],
};
/**
 * The views of the boot mark, as pitch and yaw: the corner view with three equal faces, the D, the C, and a last
 * quarter turn. The glass cube looks the same after each quarter turn, so the menu can start from there.
 */
const VIEWS = {
  corner: [Math.atan(Math.SQRT1_2), -Math.PI / 4],
  d: [0.07, 0.05],
  c: [0.07, -Math.PI / 2 - 0.05],
  menu: [0, -Math.PI],
} as const;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const { clamp, lerp } = MathUtils;

interface Tween {
  start: number;
  length: number;
  update(t: number): void;
  resolve(): void;
}

export function createScene(canvas: HTMLCanvasElement, rows: FaceRows): CubeScene {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true }); // throws without WebGL
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.z = DISTANCE;

  const root = new Group(); // place and size on the screen
  const cube = new Group();
  root.add(cube);
  scene.add(root);

  const shell = new RoundedBoxGeometry(2, 2, 2, 6, RADIUS);
  const glass = glassMaterial();
  const body = new Mesh(shell, glass);
  body.renderOrder = 0;
  const tiles = createTiles();
  tiles.mesh.renderOrder = 1;
  cube.add(body);

  // The blocks stay in front of the viewer while the cube turns around them.
  const blocks = new Group();
  blocks.add(tiles.mesh);
  root.add(blocks);

  const mark = createMark();
  mark.fade(0);
  root.add(mark.group);

  const square = new PlaneGeometry(1.6, 1.6);
  const strip = new PlaneGeometry(1.24, 0.31);
  const surface = () => new MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, opacity: 0 });
  const labels = {} as Record<SectionId, Mesh<PlaneGeometry, MeshBasicMaterial>>;
  const faces = {} as Record<SectionId, Mesh<PlaneGeometry, MeshBasicMaterial>>;
  for (const id of IDS) {
    const [x, y, turn] = LABELS[id];
    const label = (labels[id] = new Mesh(strip, surface()));
    label.position.set(x, y, 1.004);
    label.rotation.z = turn;
    const face = (faces[id] = new Mesh(square, surface()));
    face.quaternion.copy(TURNS[id]).invert();
    face.position.set(0, 0, 1.004).applyQuaternion(face.quaternion);
    label.renderOrder = face.renderOrder = 2;
    cube.add(label, face);
  }
  function paint() {
    for (const id of IDS) {
      for (const [mesh, map] of [
        [labels[id], labelTexture(TITLES[id])],
        [faces[id], faceTexture(TITLES[id], rows[id])],
      ] as const) {
        mesh.material.map?.dispose();
        mesh.material.map = map;
        mesh.material.needsUpdate = true;
      }
    }
  }
  paint();

  // Everything that a tween can change.
  const rotation = new Quaternion();
  let cubeAlpha = 0;
  let zoom = 1;
  let wobble = 0;
  let labelAlpha = 0;
  let faceAlpha = 0;
  let gather = 0;
  let burst = 0;
  let current: SectionId | null = null;
  let bright: SectionId | null = null;
  const glow: Record<SectionId, number> = { experience: 1, projects: 1, skills: 1, about: 1 };

  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let still = motionQuery.matches;
  let disposed = false;
  const tweens = new Map<string, Tween>();

  /** A new tween with the same key replaces the old one, whose promise still resolves. */
  function tween(key: string, length: number, update: (t: number) => void, delay = 0): Promise<void> {
    tweens.get(key)?.resolve();
    return new Promise((resolve) => {
      tweens.set(key, { start: performance.now() + (still ? 0 : delay), length: still ? 0 : length, update, resolve });
      run();
    });
  }
  const to = (key: string, length: number, from: number, target: number, set: (v: number) => void, delay = 0) =>
    tween(key, length, (t) => set(lerp(from, target, t)), delay);

  function step(now: number) {
    for (const [key, item] of [...tweens]) {
      const t = document.hidden ? 1 : item.length ? clamp((now - item.start) / item.length, 0, 1) : now >= item.start ? 1 : 0;
      if (now < item.start && !document.hidden) continue;
      item.update(t);
      if (t < 1) continue;
      if (tweens.get(key) === item) tweens.delete(key);
      item.resolve();
    }
  }

  const eye = new Vector3();
  const inverse = new Matrix4();
  const sway = new Euler();
  const swayTurn = new Quaternion();

  function draw(now: number) {
    step(now);
    const time = still ? 2 : now / 1000;
    sway.set(
      Math.sin(time * 0.83) * 0.085 * wobble,
      Math.sin(time * 0.61 + 1) * 0.15 * wobble,
      Math.sin(time * 0.97 + 0.5) * 0.088 * wobble,
    );
    swayTurn.setFromEuler(sway);
    cube.quaternion.copy(swayTurn).multiply(rotation);
    cube.scale.setScalar(zoom);
    blocks.quaternion.copy(swayTurn);
    blocks.scale.setScalar(zoom);
    scene.updateMatrixWorld();

    body.visible = cubeAlpha > 0;
    glass.uniforms.fade.value = cubeAlpha;
    glass.uniforms.time.value = time;
    glass.uniforms.eye.value.copy(eye.copy(camera.position).applyMatrix4(inverse.copy(body.matrixWorld).invert()));
    glass.uniforms.toWorld.value.setFromMatrix4(inverse.makeRotationFromQuaternion(cube.quaternion));
    // The blocks do not turn with the cube, so the shader needs the way from one to the other.
    glass.uniforms.toBlocks.value.setFromMatrix4(inverse.makeRotationFromQuaternion(rotation));
    tiles.update(still ? 0 : now, gather, burst, glass.uniforms.blocks.value, glass.uniforms.tint.value);
    for (const id of IDS) {
      glow[id] = lerp(glow[id], bright && bright !== id ? 0.45 : 1, still ? 1 : 0.2);
      labels[id].material.opacity = labelAlpha * cubeAlpha * glow[id];
      labels[id].visible = labels[id].material.opacity > 0;
      faces[id].material.opacity = id === current ? faceAlpha * cubeAlpha : 0;
      faces[id].visible = faces[id].material.opacity > 0;
    }
    renderer.render(scene, camera);
    if (asleep()) renderer.setAnimationLoop(null);
  }

  // Continuous loop on a visible page; single frames when motion is reduced or the page is hidden.
  let timer = 0;
  const asleep = () => !cubeAlpha && !mark.group.visible && !tweens.size;
  function run() {
    if (disposed) return;
    if (document.hidden || still) {
      renderer.setAnimationLoop(null);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        draw(performance.now());
        if (tweens.size) run();
      });
    } else renderer.setAnimationLoop(draw);
  }

  function resize() {
    const width = canvas.clientWidth || innerWidth;
    const height = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    // The front face, in CSS pixels. The page places its hidden buttons and the legend with these values.
    const half = Math.min(height * 0.285, width * 0.385, 330);
    const middle = height * (width < height ? 0.45 : 0.465);
    document.documentElement.style.setProperty('--half', `${half}px`);
    document.documentElement.style.setProperty('--middle', `${middle}px`);
    const perPixel = (2 * DISTANCE * Math.tan((FOV * Math.PI) / 360)) / height;
    const units = half * perPixel;
    root.scale.setScalar((DISTANCE * units) / (DISTANCE + units)); // the front face is nearer than the centre
    root.position.y = (height / 2 - middle) * perPixel;
    draw(performance.now());
  }

  const onMotionChange = () => {
    still = motionQuery.matches;
    run();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  addEventListener('resize', resize); // also catches devicePixelRatio changes
  document.addEventListener('visibilitychange', run);
  motionQuery.addEventListener('change', onMotionChange);
  // The face text needs the web font.
  void Promise.all(['800 60px "M PLUS 1p"'].map((font) => document.fonts.load(font))).then(() => {
    if (disposed) return;
    paint();
    draw(performance.now());
  });
  resize();

  function turnTo(target: Quaternion, length: number, delay = 0) {
    const from = rotation.clone();
    return tween('turn', length, (t) => rotation.slerpQuaternions(from, target, ease(t)), delay);
  }

  function menu() {
    cubeAlpha = zoom = wobble = labelAlpha = 1;
    faceAlpha = gather = burst = 0;
    current = null;
    rotation.copy(FRONT);
    mark.fade(0);
  }

  return {
    boot(onBeat) {
      // Moments after the mark is complete, in ms.
      const TO_D = COMPLETE + 620;
      const TO_C = TO_D + 760;
      const TO_GLASS = TO_C + 860;
      const LENGTH = TO_GLASS + 1250;
      const beats: [number, BootBeat][] = [
        [COMPLETE, 'name'],
        [TO_D + 300, 'd'],
        [TO_C + 330, 'c'],
        [TO_GLASS + 80, 'glass'],
      ];
      const beat = (time: number) => {
        while (beats.length && time >= beats[0][0]) onBeat(beats.shift()![1]);
      };
      let over = false;
      mark.fade(1);
      cubeAlpha = labelAlpha = wobble = 0;
      const done = tween('boot', LENGTH, (progress) => {
        if (over) return;
        const time = progress * LENGTH;
        beat(time);
        mark.place(time);
        const part = (from: number, length: number) => clamp((time - from) / length, 0, 1);
        const m = part(TO_GLASS, LENGTH - TO_GLASS);
        const steps = [ease(part(TO_D, 600)), ease(part(TO_C, 700)), ease(clamp(m / 0.8, 0, 1))];
        const [pitch, yaw] = [0, 1].map((i) =>
          [VIEWS.d, VIEWS.c, VIEWS.menu].reduce((value, view, k) => lerp(value, view[i], steps[k]), VIEWS.corner[i] as number),
        );
        rotation.setFromEuler(new Euler(pitch, yaw, 0));
        // The mark sinks a little when the top plate lands.
        const hit = time - COMPLETE;
        const shake = hit > 0 && hit < 420 ? Math.sin(hit / 34) * Math.exp(-hit / 95) * 0.09 : 0;
        const size = lerp(0.56, 1, steps[2]);
        mark.group.quaternion.copy(rotation);
        mark.group.scale.setScalar(size);
        mark.group.position.y = lerp(0.14, 0, steps[2]) - shake;
        mark.fade(1 - clamp((m - 0.1) / 0.35, 0, 1));
        cubeAlpha = clamp(m / 0.4, 0, 1);
        zoom = size;
        if (m >= 0.8) rotation.copy(FRONT);
        wobble = ease(clamp((m - 0.3) / 0.7, 0, 1));
        labelAlpha = clamp((m - 0.82) / 0.18, 0, 1);
        if (progress === 1) menu();
      });
      return {
        done,
        skip() {
          over = true;
          beats.length = 0;
          onBeat('glass');
          menu();
          tweens.get('boot')?.resolve();
          tweens.delete('boot');
          run();
        },
      };
    },
    async show(section) {
      if (disposed) return;
      burst = 0;
      mark.fade(0);
      void to('cube', 200, cubeAlpha, 1, (v) => (cubeAlpha = v));
      void to('zoom', 200, zoom, 1, (v) => (zoom = v));
      void to('wobble', 400, wobble, 1, (v) => (wobble = v));
      if (section) {
        void to('labels', 160, labelAlpha, 0, (v) => (labelAlpha = v));
        faceAlpha = 0;
        current = section;
        tiles.use(section);
        void to('tiles', 620, gather, 1, (v) => (gather = v));
        void to('face', 220, 0, 1, (v) => (faceAlpha = v), 620);
        await turnTo(TURNS[section], 720, 60);
      } else {
        void to('face', 160, faceAlpha, 0, (v) => (faceAlpha = v));
        void to('tiles', 450, gather, 0, (v) => (gather = v));
        void to('labels', 220, labelAlpha, 1, (v) => (labelAlpha = v), 560);
        await turnTo(FRONT, 660, 60);
      }
    },
    async open() {
      if (disposed) return;
      void to('burst', 460, 0, 1, (v) => (burst = v));
      void to('zoom', 420, zoom, 1.22, (v) => (zoom = v));
      await to('cube', 420, cubeAlpha, 0, (v) => (cubeAlpha = v));
    },
    rest(section) {
      tweens.forEach((item) => item.resolve());
      tweens.clear();
      current = section;
      tiles.use(section);
      rotation.copy(TURNS[section]);
      faceAlpha = gather = burst = 1;
      cubeAlpha = labelAlpha = 0;
      run();
    },
    async close() {
      if (disposed) return;
      burst = 0;
      gather = 0;
      wobble = 1;
      void to('tiles', 800, 0, 1, (v) => (gather = v), 100);
      void to('zoom', 380, 1.15, 1, (v) => (zoom = v));
      await to('cube', 380, 0, 1, (v) => (cubeAlpha = v));
    },
    highlight(section) {
      bright = section;
      run();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      renderer.setAnimationLoop(null);
      clearTimeout(timer);
      observer.disconnect();
      removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', run);
      motionQuery.removeEventListener('change', onMotionChange);
      tweens.forEach((item) => item.resolve());
      tweens.clear();
      for (const mesh of [...Object.values(labels), ...Object.values(faces)]) {
        mesh.material.map?.dispose();
        mesh.material.dispose();
      }
      [shell, square, strip].forEach((g) => g.dispose());
      glass.dispose();
      tiles.dispose();
      mark.dispose();
      renderer.dispose();
    },
  };
}
