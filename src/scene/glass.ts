import { Color, DataTexture, FrontSide, LinearFilter, Matrix3, RedFormat, ShaderMaterial, Vector3 } from 'three';

/** Width of the round bevels, for a cube with a half side of 1. */
export const RADIUS = 0.17;

/**
 * Solid glass with round bevels, in a dark studio.
 *
 * Each view ray bends into the block. At each wall a part of it leaves and picks up the light of the studio, and the
 * rest is reflected and goes on: at flat angles the walls are perfect mirrors. The studio has soft coloured light and a
 * few narrow lamps. A round bevel turns through many directions, so it shows each lamp as a thin line along the edge.
 * Red, green and blue bend by different amounts, which splits those lines into colours.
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
      time: { value: 0 },
      fade: { value: 1 },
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
      uniform float time;
      uniform float fade;
      uniform sampler2D blocks;
      uniform vec3 tint;
      varying vec3 vPoint;
      varying vec3 vNormalLocal;

      const float R = ${RADIUS.toFixed(3)};
      // A bevel plane between two faces: |a| + |b| = 2 - R (with the middle of the round part a little outside).
      const float CHAMFER = 2.0 - R * 0.75;

      float lamp(float x, float at, float width) {
        float d = (x - at) / width;
        return exp(-d * d);
      }

      // Soft light. It changes slowly with time, so the glass is never the same for long.
      vec3 ambient(vec3 d) {
        float a = sin(time * 0.35) * 0.5;
        d.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * d.xy;
        float left = smoothstep(-0.1, 1.0, -d.x);
        float right = smoothstep(-0.1, 1.0, d.x);
        float up = smoothstep(-0.25, 0.9, d.y);
        float down = smoothstep(-0.2, 0.8, -d.y);
        float middle = smoothstep(0.70, 1.0, -d.z);
        return vec3(0.020, 0.022, 0.036)
          + vec3(0.040, 0.060, 0.30) * left * 0.62
          + vec3(0.075, 0.095, 0.29) * down * 0.80
          + vec3(0.29, 0.34, 0.33) * right * 0.45
          + vec3(0.16, 0.33, 0.29) * up * 0.95
          + vec3(0.19, 0.13, 0.07) * middle * (0.60 + 0.40 * sin(time * 0.5));
      }

      // Narrow lamps on the four sides. d.z tells how far to the front or to the back a lamp is.
      vec3 lamps(vec3 d) {
        float side = max(abs(d.x), abs(d.y));
        vec2 s = d.xy / max(length(d.xy), 1e-3);
        float right = smoothstep(0.55, 0.95, s.x), left = smoothstep(0.55, 0.95, -s.x);
        float up = smoothstep(0.55, 0.95, s.y), down = smoothstep(0.55, 0.95, -s.y);
        // Each lamp is brighter at one end.
        float along = 0.30 + 0.95 * pow(0.5 + 0.5 * sin(dot(d.xy, vec2(-d.y, d.x)) * 2.0 + (d.x - d.y) * 2.2 + time * 0.3), 1.5);
        vec3 c = vec3(0.0);
        c += right * (vec3(0.80, 0.82, 0.86) * lamp(d.z, 0.02, 0.170) + vec3(0.42, 0.66, 0.52) * lamp(d.z, 0.42, 0.075)
           + vec3(0.62, 0.55, 0.78) * lamp(d.z, 0.66, 0.035) + vec3(0.72, 0.74, 0.80) * lamp(d.z, -0.36, 0.070) + vec3(0.50, 0.46, 0.62) * lamp(d.z, -0.78, 0.05));
        c += left * (vec3(0.10, 0.15, 0.78) * lamp(d.z, 0.10, 0.210) + vec3(0.12, 0.52, 0.40) * lamp(d.z, 0.46, 0.050)
           + vec3(0.46, 0.42, 0.66) * lamp(d.z, 0.68, 0.025) + vec3(0.12, 0.18, 0.70) * lamp(d.z, -0.40, 0.080) + vec3(0.44, 0.38, 0.46) * lamp(d.z, -0.78, 0.05));
        c += up * (vec3(0.36, 0.52, 0.52) * lamp(d.z, 0.02, 0.170) + vec3(0.66, 0.74, 0.76) * lamp(d.z, 0.52, 0.030)
           + vec3(0.30, 0.44, 0.44) * lamp(d.z, -0.42, 0.090) + vec3(0.34, 0.44, 0.46) * lamp(d.z, -0.78, 0.05));
        c += down * (vec3(0.20, 0.44, 0.54) * lamp(d.z, 0.06, 0.190) + vec3(0.34, 0.22, 0.20) * lamp(d.z, 0.42, 0.045)
           + vec3(0.44, 0.52, 0.66) * lamp(d.z, 0.64, 0.028) + vec3(0.16, 0.24, 0.60) * lamp(d.z, -0.38, 0.090) + vec3(0.36, 0.44, 0.62) * lamp(d.z, -0.78, 0.05));
        c += vec3(0.34, 0.36, 0.46) * lamp(abs(s.x) - abs(s.y), 0.0, 0.10) * lamp(d.z, 0.0, 0.5);
        return c * along * smoothstep(0.15, 0.6, side);
      }

      vec3 studio(vec3 local, vec3 at) {
        vec3 d = normalize(toWorld * local);
        // The studio is not far away: the place on the cube also counts, so a flat wall has a gradient.
        return ambient(normalize(d + toWorld * at * 0.62)) + lamps(d);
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
            sum += left * (lamps(normalize(toWorld * wall)) * 0.62 + ambient(normalize(toWorld * (wall + q * 0.6))) * 0.62);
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
        c.r = mix(c.r, inside(vPoint, n, v, 1.42, false).r, 0.85);
        c.b = mix(c.b, inside(vPoint, n, v, 1.49, false).b, 0.85);

        vec3 bounce = reflect(v, n);
        float fresnel = 0.045 + 0.955 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
        vec3 a = abs(n);
        float bevel = 1.0 - smoothstep(0.985, 0.9999, max(a.x, max(a.y, a.z)));
        // The outside of the bevels is polished: it shows the lamps more than the flat faces do.
        c = c * (1.0 - fresnel) * (1.0 - 0.72 * bevel) + studio(bounce, vPoint) * fresnel
          + (lamps(normalize(toWorld * bounce)) * 1.25 + ambient(normalize(toWorld * bounce)) * 0.25) * bevel;
        // A light mist on the flat faces, for the text.
        c = mix(c, ambient(normalize(toWorld * (vPoint * 0.8) - vec3(0.0, 0.0, 0.6))), 0.32 * (1.0 - bevel)) * 1.12;
        gl_FragColor = vec4(c, fade);
      }`,
  });
}
