import {
  Color,
  DataTexture,
  DataUtils,
  FrontSide,
  HalfFloatType,
  LinearFilter,
  Matrix3,
  RGBAFormat,
  RedFormat,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';

/** Width of the round bevels, for a cube with a half side of 1. */
export const RADIUS = 0.17;

/** Half the width of the picture of the room. */
const ROOM = 2.6;
/** The coloured light of the room, as large soft patches: place, size and colour. */
const PATCHES: [x: number, y: number, size: number, colour: [number, number, number]][] = [
  [0.8, 0.85, 0.62, [0.42, 0.65, 0.57]],
  [-0.15, 0.8, 0.42, [0.3, 0.4, 0.34]],
  [-0.72, 0.28, 0.5, [0.33, 0.25, 0.21]],
  [0.1, 0.02, 0.42, [0.13, 0.19, 0.2]],
  [0.78, -0.22, 0.5, [0.09, 0.22, 0.32]],
  [-0.18, -0.85, 0.52, [0.27, 0.26, 0.49]],
  [-0.98, -0.72, 0.52, [0.02, 0.05, 0.3]],
  [0.92, -1, 0.5, [0.1, 0.06, 0.2]],
  [-1.45, 0.9, 0.55, [0.02, 0.03, 0.06]],
];
/** Paint the patches once. At each place the nearest one counts most, so there are no dark holes between them. */
function roomLight() {
  const size = 96;
  const data = new Uint16Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [u, v] = [i % size, Math.floor(i / size)].map((k) => ((k + 0.5) / size - 0.5) * ROOM * 2);
    let total = 0.05;
    const sum = [0.0015, 0.002, 0.0035];
    for (const [x, y, width, colour] of PATCHES) {
      const weight = Math.exp(-((u - x) ** 2 + (v - y) ** 2) / width ** 2);
      total += weight;
      colour.forEach((c, k) => (sum[k] += c * weight));
    }
    sum.forEach((c, k) => (data[i * 4 + k] = DataUtils.toHalfFloat(c / total)));
  }
  const map = new DataTexture(data, size, size, RGBAFormat, HalfFloatType);
  map.magFilter = map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

/**
 * Solid glass with round bevels, in a dark studio.
 *
 * Each view ray bends into the block. At each wall a part of it leaves and picks up the light of the studio, and the
 * rest is reflected and goes on: at flat angles the walls are perfect mirrors. The studio has large patches of coloured
 * light and a few lamps. A round bevel turns through many directions, so it shows each lamp as a line along the edge.
 * Red, green and blue bend by different amounts, which gives those lines coloured sides.
 *
 * `lean` tells how much the cube leans. It moves the whole room, so the reflections slide over the glass.
 *
 * `blocks` is a small picture of the coloured blocks inside the cube, so that the walls can mirror them.
 */
export function glassMaterial() {
  const size = 32;
  const picture = new DataTexture(new Uint8Array(size * size), size, size, RedFormat);
  picture.magFilter = picture.minFilter = LinearFilter;
  picture.unpackAlignment = 1;

  return new ShaderMaterial({
    side: FrontSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      eye: { value: new Vector3() },
      toWorld: { value: new Matrix3() },
      toBlocks: { value: new Matrix3() },
      fade: { value: 1 },
      lean: { value: new Vector2() },
      light: { value: roomLight() },
      blocks: { value: picture },
      tint: { value: new Color(0, 0, 0) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPoint;
      varying vec3 vNormalLocal;
      void main() {
        vPoint = position;
        vNormalLocal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 eye;
      uniform mat3 toWorld;
      uniform mat3 toBlocks;
      uniform float fade;
      uniform vec2 lean;
      uniform sampler2D light;
      uniform sampler2D blocks;
      uniform vec3 tint;
      varying vec3 vPoint;
      varying vec3 vNormalLocal;

      const float R = ${RADIUS.toFixed(3)};
      // A bevel plane between two faces: |a| + |b| = 2 - R (with the middle of the round part a little outside).
      const float CHAMFER = 2.0 - R * 0.75;

      vec3 room(vec2 u) { return texture2D(light, u / ${(ROOM * 2).toFixed(1)} + 0.5).rgb; }
      vec3 ambient(vec3 d) {
        return room(d.xy * 1.55 + lean) * mix(1.0, 0.35, smoothstep(0.0, 0.8, d.z));
      }

      // One thin lamp. Glass bends each colour by a different amount, so its two sides have different colours.
      vec3 streak(float x, float at, float width) {
        vec3 d = (x - at - vec3(-0.018, 0.0, 0.018)) / width;
        return exp(-d * d);
      }
      // The lamps around the cube, as few wide lines with black between them. d.z tells how far to the front or to the
      // back a lamp is.
      vec3 outside(float z) {
        return streak(z, 0.70, 0.070) * vec3(0.75, 0.90, 0.95) + streak(z, 0.36, 0.045) * vec3(0.28, 0.62, 0.38)
          + streak(z, -0.04, 0.130) * vec3(1.00, 0.96, 1.10) + streak(z, -0.62, 0.085) * vec3(0.72, 0.95, 0.85);
      }
      vec3 behind(float z) {
        return streak(z, -0.92, 0.030) * vec3(0.95, 0.88, 0.84) + streak(z, -0.60, 0.075) * vec3(0.80, 0.76, 0.76);
      }
      const vec3 BLUE = vec3(0.06, 0.07, 0.20);
      // The light of these lines in one direction. 'at' is the place on the cube. 'base' is their colour in a dark room.
      vec3 lamps(vec3 d, vec3 at, vec3 lines, vec3 base, float white) {
        float side = length(d.xy);
        vec2 s = d.xy / max(side, 1e-3);
        vec3 tone = room(s * 1.05 + lean * 0.6);
        // A large white window at the right, a little above the middle.
        float window = pow(max(dot(s, vec2(0.90, 0.436)), 0.0), 4.0) * white;
        // Each lamp is bright on one part of the edge only, and this part moves when the cube leans.
        float place = dot(at.xy, vec2(-s.y, s.x)) - (s.x - s.y) * 0.40 + dot(lean, vec2(-s.y, s.x)) * 1.1;
        float along = 0.34 + 0.86 * exp(-place * place * 1.5);
        vec3 c = lines * (tone * 1.35 + base + window * 0.55) * along;
        c += window * vec3(0.66, 0.68, 0.67) * along * streak(d.z, -0.30, 0.30);
        return c * smoothstep(0.12, 0.5, side);
      }

      vec3 studio(vec3 local, vec3 at) {
        vec3 d = normalize(toWorld * local);
        vec3 place = toWorld * at;
        // The room is not far away: the place on the cube also counts, so a flat wall shows a large part of it.
        return ambient(normalize(d + place * 0.75)) + lamps(d, place, outside(d.z), BLUE, 0.6) * 0.6;
      }

      vec4 four(float a, float b) { return vec4(a + b, a - b, b - a, -a - b); }
      float nearest(vec4 t) { return min(min(t.x, t.y), min(t.z, t.w)); }
      vec4 hits(vec4 p, vec4 r) { return mix(vec4(1e3), (CHAMFER - p) / max(r, 1e-5), step(1e-5, r)); }

      // The way of one ray inside the block, for one refraction value.
      vec3 inside(vec3 p, vec3 n, vec3 v, float ior, bool full) {
        vec3 r = refract(v, n, 1.0 / ior);
        vec3 sum = vec3(0.0);
        float left = 1.0;
        for (int i = 0; i < 5; i++) {
          vec3 far = (1.0 - p * sign(r)) / (abs(r) + 1e-5);
          float flatWall = min(far.x, min(far.y, far.z));
          float bevel = min(nearest(hits(four(p.x, p.y), four(r.x, r.y))),
            min(nearest(hits(four(p.y, p.z), four(r.y, r.z))), nearest(hits(four(p.z, p.x), four(r.z, r.x)))));
          float t = max(min(flatWall, bevel), 0.0);
          vec3 q = p + r * t;

          // Mirrored blocks: where the reflected ray crosses their plane.
          if (i > 0) {
            vec3 a = toBlocks * p, b = toBlocks * q;
            float k = a.z / (a.z - b.z + 1e-5);
            if (k > 0.0 && k < 1.0) sum += tint * left * 0.85 * texture2D(blocks, mix(a.xy, b.xy, k) * 0.5 + 0.5).r;
          }

          // The normal turns smoothly across the round bevels.
          vec3 a = abs(q);
          vec3 wall = normalize(sign(q) * max(a - (1.0 - R), 0.0) + 1e-5);
          float facing = max(dot(r, wall), 0.0);
          // A bevel seen from inside: thin lines of light on a dark band. The ray stops here.
          vec3 w = abs(wall);
          if (max(w.x, max(w.y, w.z)) < 0.9995) {
            vec3 place = toWorld * q;
            w = normalize(toWorld * wall);
            sum += left * (lamps(w, place, behind(w.z), vec3(0.17, 0.14, 0.15), 0.5) * 1.05 + ambient(normalize(w + place * 0.6)) * 0.16);
            return sum;
          }
          vec3 bent = refract(r, -wall, ior);
          float fresnel = dot(bent, bent) < 0.5 ? 1.0 : 0.04 + 0.96 * pow(1.0 - facing, 5.0);
          if (fresnel < 1.0) sum += studio(bent, q) * left * (1.0 - fresnel);
          left *= fresnel * 0.74; // the glass takes some light at each turn, so the walls are darker than the back
          if (left < 0.02 || (!full && i > 2)) break;
          r = reflect(r, wall);
          p = q - wall * 1e-3;
        }
        return sum + ambient(normalize(toWorld * r)) * left * 0.6;
      }

      void main() {
        vec3 n = normalize(vNormalLocal);
        vec3 v = normalize(vPoint - eye);
        vec3 c = inside(vPoint, n, v, 1.45, true);
        c.r = mix(c.r, inside(vPoint, n, v, 1.438, false).r, 0.85);
        c.b = mix(c.b, inside(vPoint, n, v, 1.463, false).b, 0.85);

        vec3 bounce = reflect(v, n);
        float fresnel = 0.045 + 0.955 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
        vec3 a = abs(n);
        float bevel = 1.0 - smoothstep(0.985, 0.9999, max(a.x, max(a.y, a.z)));
        // The outside of the bevels is polished: it shows the lamps more than the flat faces do.
        vec3 place = toWorld * vPoint;
        vec3 mirror = normalize(toWorld * bounce);
        c = c * (1.0 - fresnel) * (1.0 - 0.9 * bevel) + studio(bounce, vPoint) * fresnel
          + (lamps(mirror, place, outside(mirror.z), BLUE, 1.0) * 1.2 + ambient(mirror) * 0.08) * bevel;
        // The flat faces also mirror the room on their outside. This picture moves faster than the one behind the glass.
        vec3 sheen = room(place.xy * 0.62 + (toWorld * n).xy * 2.4 + vec2(0.22, 0.16));
        c += (1.0 - c) * sheen * sheen * 0.62 * (1.0 - bevel);
        gl_FragColor = vec4(c, fade);
      }`,
  });
}
