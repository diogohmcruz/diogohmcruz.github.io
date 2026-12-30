import { BoxGeometry, Color, type DataTexture, InstancedMesh, Matrix4, Quaternion, ShaderMaterial, Vector3 } from 'three';
import type { SectionId } from '../types';

/** Two shapes for each section. The blocks travel from one to the other. All shapes are original. */
const SHAPES: Record<SectionId, [string, string]> = {
  // stairs, arrow up
  experience: [
    '........#/........#/......###/......#../....###../....#..../..###..../..#....../###......',
    '....#..../...###.../..#.#.#../.#..#..#./....#..../....#..../....#..../....#..../....#....',
  ],
  // code, box
  projects: [
    '........./........./..#...#../.#...#.#./#....#..#/.#..#..#./..#.#.#../........./.........',
    '..#######/.#.....##/#######.#/#.....#.#/#.....#.#/#.....#.#/#.....#.#/#.....##./#######..',
  ],
  // command prompt, sliders
  skills: [
    '#......../.#......./..#....../...#...../..#....../.#......./#...#####/........./.........',
    '........./.##....../#########/........./.....##../#########/........./..##...../#########',
  ],
  // person, speech
  about: [
    '...###.../..#...#../..#...#../...###.../........./..#####../.#.....#./#.......#/#########',
    '........./.#######./#.......#/#.#.#.#.#/#.......#/.#######./..##...../..#....../.........',
  ],
};

const COLORS: Record<SectionId, string> = {
  experience: '#d23be0',
  projects: '#f0a01c',
  skills: '#3ddc5a',
  about: '#4d6bff',
};

const COUNT = 44;
const PITCH = 0.135;
const HOLD = 3600; // ms for one shape, with its change
const CHANGE = 900;

const points = (shape: string) => {
  const cells: Vector3[] = [];
  shape.split('/').forEach((row, y) =>
    [...row].forEach((c, x) => c === '#' && cells.push(new Vector3((x - 4) * PITCH, (4 - y) * PITCH, 0))),
  );
  // Blocks without a cell share one with another block.
  return Array.from({ length: COUNT }, (_, i) => cells[i % cells.length]);
};

const ease = (t: number) => t * t * (3 - 2 * t);
const clamp = (t: number) => Math.min(1, Math.max(0, t));

export function createTiles() {
  const geometry = new BoxGeometry(0.118, 0.118, 0.118);
  const material = new ShaderMaterial({
    transparent: true,
    uniforms: { tint: { value: new Color() }, fade: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vN = normalize(mat3(modelViewMatrix * instanceMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint;
      uniform float fade;
      varying vec3 vN;
      varying vec2 vUv;
      void main() {
        float light = 0.5 + 0.5 * max(dot(vN, normalize(vec3(-0.3, 0.6, 0.75))), 0.0);
        vec2 b = min(vUv, 1.0 - vUv);
        float rim = 1.0 - smoothstep(0.04, 0.16, min(b.x, b.y));
        float shine = smoothstep(1.5, 0.4, distance(vUv, vec2(0.2, 0.9)));
        vec3 c = tint * (light * 0.75 + shine * 0.35) + vec3(0.22) * rim * light + 0.12 * shine;
        gl_FragColor = vec4(c, fade * 0.92);
      }`,
  });
  const mesh = new InstancedMesh(geometry, material, COUNT);
  mesh.frustumCulled = false;
  mesh.visible = false;

  const shapes = Object.fromEntries(
    Object.entries(SHAPES).map(([id, pair]) => [id, pair.map(points)]),
  ) as Record<SectionId, [Vector3[], Vector3[]]>;
  const seeds = Array.from({ length: COUNT }, (_, i) => {
    const angle = i * 2.399963; // golden angle: an even spread
    return new Vector3(Math.cos(angle), Math.sin(angle), Math.sin(i * 1.7)).multiplyScalar(0.55 + (i % 5) * 0.12);
  });

  const matrix = new Matrix4();
  const position = new Vector3();
  const turn = new Quaternion();
  const size = new Vector3();
  const axis = new Vector3(0.3, 1, 0.2).normalize();
  let section: SectionId = 'experience';

  return {
    mesh,
    use(id: SectionId) {
      section = id;
      material.uniforms.tint.value.set(COLORS[id]).convertLinearToSRGB();
    },
    /** gather: 0 is a loose cloud, 1 is the shape. burst: 0 to 1 when the blocks fly apart. */
    update(clock: number, gather: number, burst: number, picture: DataTexture, tint: Color) {
      mesh.visible = gather > 0.01 && burst < 1;
      tint.copy(material.uniforms.tint.value).multiplyScalar(mesh.visible ? gather * (1 - burst) : 0);
      if (!mesh.visible) return;
      const dots = picture.image.data as Uint8Array;
      const side = picture.image.width;
      dots.fill(0);
      material.uniforms.fade.value = Math.min(1, gather * 1.6) * (1 - burst);
      const [first, second] = shapes[section];
      const phase = (clock / HOLD) % 2;
      const flip = phase >= 1;
      const into = (phase % 1) * HOLD;
      for (let i = 0; i < COUNT; i++) {
        const own = ease(clamp((into - (i / COUNT) * 350) / (CHANGE - 350)));
        const from = (flip ? first : second)[i];
        const to = (flip ? second : first)[i];
        position.lerpVectors(from, to, own);
        const lift = Math.sin(own * Math.PI);
        position.z += lift * 0.3 * (i % 2 ? 1 : -1);
        const g = ease(clamp(gather * 1.5 - (i / COUNT) * 0.5));
        position.lerpVectors(seeds[i], position.clone(), g);
        position.addScaledVector(seeds[i], burst * 2.4);
        turn.setFromAxisAngle(axis, (1 - g) * 4 + lift * Math.PI + burst * 3);
        size.setScalar(0.4 + 0.6 * g);
        mesh.setMatrixAt(i, matrix.compose(position, turn, size));
        // The same block in the small picture that the glass mirrors: 2 x 2 dots.
        const x = Math.round((position.x * 0.5 + 0.5) * side - 1);
        const y = Math.round((position.y * 0.5 + 0.5) * side - 1);
        if (x < 0 || y < 0 || x > side - 2 || y > side - 2) continue;
        for (const at of [y * side + x, y * side + x + 1, (y + 1) * side + x, (y + 1) * side + x + 1]) dots[at] = 255;
      }
      mesh.instanceMatrix.needsUpdate = true;
      picture.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
