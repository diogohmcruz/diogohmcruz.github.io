import { FrontSide, Matrix3, ShaderMaterial, Vector3 } from 'three';

/** Width of the bevels, for a cube with a half side of 1. */
export const RADIUS = 0.12;

/**
 * Dark bevelled glass. Each fragment follows the view ray into the box, finds the wall where the ray
 * leaves, and colours that wall with a soft light that stays fixed in the room. Red, green and blue
 * bend by different amounts, which gives the coloured fringes on the bevels.
 */
export function glassMaterial() {
  return new ShaderMaterial({
    side: FrontSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      eye: { value: new Vector3() },
      toWorld: { value: new Matrix3() },
      time: { value: 0 },
      fade: { value: 1 },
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
      uniform float time;
      uniform float fade;
      const float RADIUS = ${RADIUS.toFixed(3)};
      varying vec3 vPoint;
      varying vec3 vNormalLocal;

      // Soft coloured light. It drifts slowly, so the glass never looks the same for long.
      vec3 room(vec3 d) {
        float a = sin(time * 0.35) * 0.5;
        d.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * d.xy;
        float left = smoothstep(-0.1, 1.0, -d.x);
        float right = smoothstep(-0.1, 1.0, d.x);
        float up = smoothstep(-0.25, 0.9, d.y);
        float down = smoothstep(-0.2, 0.8, -d.y);
        float middle = smoothstep(0.70, 1.0, -d.z);
        return vec3(0.030, 0.032, 0.050)
          + vec3(0.045, 0.060, 0.30) * left * 0.60
          + vec3(0.080, 0.095, 0.27) * down * 0.75
          + vec3(0.30, 0.35, 0.33) * right * 0.45
          + vec3(0.17, 0.30, 0.26) * up * 0.75
          + vec3(0.17, 0.11, 0.05) * middle * (0.55 + 0.45 * sin(time * 0.5));
      }

      // The light at the point where a ray leaves the box.
      vec3 inside(vec3 p, vec3 r) {
        const float B = 0.985;
        vec3 far = (sign(r) * B - p) / r;
        float t = min(far.x, min(far.y, far.z));
        vec3 q = p + r * t;
        vec3 a = abs(q);
        vec3 wall = step(vec3(B - 0.0015), a) * sign(q);
        float second = a.x + a.y + a.z - max(a.x, max(a.y, a.z)) - min(a.x, min(a.y, a.z));
        float edge = 1.0 - second / B;
        // The side walls are darker than the wall at the back.
        float back = smoothstep(0.5, 1.0, dot(wall, -normalize(eye)));
        vec3 c = room(normalize(toWorld * (wall * 0.8 + q * 0.8))) * mix(0.62, 1.0, back);
        // The bevel of the far side: a darker band between two thin lines.
        c *= mix(0.55, 1.0, smoothstep(0.055, 0.12, edge));
        c += vec3(0.17, 0.20, 0.27) * smoothstep(0.016, 0.0, abs(edge - 0.075));
        c += vec3(0.10, 0.12, 0.24) * smoothstep(0.022, 0.0, edge);
        return c;
      }

      void main() {
        vec3 n = normalize(vNormalLocal);
        vec3 v = normalize(vPoint - eye);
        vec3 c = vec3(
          inside(vPoint, refract(v, n, 0.80)).r,
          inside(vPoint, refract(v, n, 0.77)).g,
          inside(vPoint, refract(v, n, 0.74)).b);

        vec3 m = abs(n);
        float bevel = step(max(m.x, max(m.y, m.z)), 0.99);
        // A thin mist on the flat faces softens what is behind.
        vec3 mist = room(normalize(toWorld * (vPoint * 0.75 + n * 0.15) - vec3(0.0, 0.0, 0.55)));
        c = mix(mix(c, mist, 0.42) * 1.25, c * 0.8, bevel);

        float fresnel = pow(1.0 - max(dot(-v, n), 0.0), 3.0);
        vec3 bounce = normalize(toWorld * reflect(v, n));
        c += room(bounce) * (0.05 + 0.8 * fresnel);
        // Lamps, seen in the bevels only: white above and on the right, blue on the left and below.
        float white = pow(max(dot(bounce, normalize(vec3(0.85, 0.45, -0.1))), 0.0), 3.0);
        float sky = pow(max(dot(bounce, normalize(vec3(0.15, 0.95, -0.1))), 0.0), 4.0);
        float blue = pow(max(dot(bounce, normalize(vec3(-0.9, -0.1, -0.1))), 0.0), 4.0);
        float floor_ = pow(max(dot(bounce, normalize(vec3(0.2, -0.95, -0.1))), 0.0), 4.0);
        // Each bevel is brighter at one end, with a thin line on its limit and a soft one on its ridge.
        float run = 0.5 + 0.5 * sin((vPoint.x + vPoint.y + vPoint.z) * 1.7 + time * 0.4 + 0.6);
        vec3 p = abs(vPoint);
        float first = max(p.x, max(p.y, p.z));
        float second = p.x + p.y + p.z - first - min(p.x, min(p.y, p.z));
        float w = clamp((first - second) / RADIUS, 0.0, 1.0);
        float lines = 0.38 + 1.1 * smoothstep(0.14, 0.0, abs(w - 0.9)) + 0.6 * smoothstep(0.4, 0.0, w);
        c += bevel * mix(0.3, 1.0, run) * lines
          * (vec3(0.88, 0.92, 0.94) * white + vec3(0.55, 0.66, 0.63) * sky + vec3(0.12, 0.17, 0.72) * blue + vec3(0.18, 0.30, 0.42) * floor_);
        gl_FragColor = vec4(c, fade);
      }`,
  });
}
