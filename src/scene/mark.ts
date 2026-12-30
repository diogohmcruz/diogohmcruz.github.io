import { BoxGeometry, Color, Group, Mesh, Quaternion, ShaderMaterial, Vector3 } from 'three';

/**
 * The DC mark: a small cube rolls over a large, invisible cube. It leaves a "D" on the left face and
 * a "C" on the right face, then lands on the top face.
 */
const CELL = 0.4;
const THICK = 0.05;

interface Face {
  out: Vector3;
  right: Vector3;
  down: Vector3;
}
const LEFT: Face = { out: new Vector3(0, 0, 1), right: new Vector3(1, 0, 0), down: new Vector3(0, -1, 0) };
const RIGHT: Face = { out: new Vector3(1, 0, 0), right: new Vector3(0, 0, -1), down: new Vector3(0, -1, 0) };
const TOP: Face = { out: new Vector3(0, 1, 0), right: new Vector3(1, 0, 0), down: new Vector3(0, 0, 1) };

interface Stop {
  face: Face;
  column: number;
  row: number;
  tile: boolean;
  /** Length of the way to this stop, in steps. */
  steps: number;
}

// "x" marks a cell that the cube crosses and leaves empty: these are the cut corners of the letters.
const stops = (face: Face, path: string, hop: number): Stop[] =>
  path.split(' ').map((cell, i) => ({
    face,
    column: Number(cell[0]),
    row: Number(cell[1]),
    tile: cell[2] !== 'x',
    steps: i === 0 ? hop : 1,
  }));

const PATH: Stop[] = [
  ...stops(LEFT, '33 34x 24 14 04 03 02 01 00 10 20 30x 31 32', 0),
  ...stops(RIGHT, '40 30 20 10x 11 12 13 14x 24 34 44', 2.5),
  ...stops(TOP, '22x', 3.5),
];
const TOTAL = PATH.reduce((sum, stop) => sum + stop.steps, 0);

const centre = ({ face, column, row }: Stop, height: number) =>
  new Vector3()
    .addScaledVector(face.out, 1 + height)
    .addScaledVector(face.right, (column - 2) * CELL)
    .addScaledVector(face.down, (row - 2) * CELL);

function material() {
  return new ShaderMaterial({
    transparent: true,
    uniforms: { tint: { value: new Color() }, fade: { value: 1 }, glow: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 tint;
      uniform float fade;
      uniform float glow;
      varying vec3 vN;
      varying vec2 vUv;
      void main() {
        float top = max(dot(vN, normalize(vec3(-0.1, 0.9, 0.5))), 0.0);
        float left = max(dot(vN, normalize(vec3(-0.8, 0.1, 0.6))), 0.0);
        float right = max(dot(vN, normalize(vec3(0.8, 0.0, 0.6))), 0.0);
        vec3 c = tint * (0.32 + 0.75 * top + 0.52 * left + 0.40 * right);
        c += vec3(0.55, 0.52, 0.7) * pow(top, 3.0) * 0.35 * vUv.y + glow * vec3(0.35, 0.33, 0.5);
        gl_FragColor = vec4(c, fade);
      }`,
  });
}

export function createMark() {
  const group = new Group();
  const flat = new BoxGeometry(CELL * 0.965, CELL * 0.965, THICK);
  const solid = new BoxGeometry(CELL * 0.98, CELL * 0.98, CELL * 0.98);
  const tint = new Color('#6a58dc').convertLinearToSRGB();

  const tiles = PATH.filter((stop) => stop.tile).map((stop) => {
    const tile = new Mesh(flat, material());
    tile.material.uniforms.tint.value.copy(tint);
    tile.position.copy(centre(stop, THICK / 2));
    tile.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), stop.face.out);
    tile.visible = false;
    group.add(tile);
    return tile;
  });
  const roller = new Mesh(solid, material());
  roller.material.uniforms.tint.value.set('#8273ec').convertLinearToSRGB();
  group.add(roller);

  const height = THICK + CELL / 2;
  const turn = new Quaternion();

  function place(progress: number) {
    let left = progress * TOTAL;
    let index = 1;
    while (index < PATH.length - 1 && left > PATH[index].steps) left -= PATH[index++].steps;
    const from = PATH[index - 1];
    const to = PATH[index];
    const t = Math.min(1, left / to.steps);
    const a = centre(from, height);
    const b = centre(to, height);
    if (to.steps === 1) {
      // Roll about the bottom edge between the two cells.
      const ahead = b.clone().sub(a).normalize();
      const pivot = a.clone().add(b).multiplyScalar(0.5).addScaledVector(from.face.out, -CELL / 2);
      turn.setFromAxisAngle(from.face.out.clone().cross(ahead), (t * Math.PI) / 2);
      roller.position.copy(a.sub(pivot).applyQuaternion(turn).add(pivot));
      roller.quaternion.copy(turn);
    } else {
      // Jump from face to face.
      const away = from.face.out.clone().add(to.face.out).normalize();
      roller.position.lerpVectors(a, b, t).addScaledVector(away, Math.sin(t * Math.PI) * 0.75);
      roller.quaternion.setFromAxisAngle(away.set(0, 1, 0), t * Math.PI);
    }
    // Tiles appear when the cube leaves their cell.
    let seen = 0;
    PATH.forEach((stop, i) => {
      if (!stop.tile) return;
      const tile = tiles[seen++];
      const visible = i < index || progress >= 1;
      const { glow } = tile.material.uniforms;
      glow.value = visible && !tile.visible ? 1 : glow.value * 0.86;
      tile.visible = visible;
    });
  }

  const placed = PATH.filter((stop) => stop.tile);
  return {
    group,
    place,
    /** The flat tiles grow inwards, so that the mark is solid when it turns. */
    solid(amount: number) {
      const depth = THICK + amount * (CELL - THICK);
      tiles.forEach((tile, i) => {
        tile.scale.z = depth / THICK;
        tile.position.copy(centre(placed[i], THICK - depth / 2));
      });
    },
    fade(value: number) {
      group.visible = value > 0;
      for (const mesh of [...tiles, roller]) mesh.material.uniforms.fade.value = value;
    },
    dispose() {
      flat.dispose();
      solid.dispose();
      for (const mesh of [...tiles, roller]) mesh.material.dispose();
    },
  };
}
