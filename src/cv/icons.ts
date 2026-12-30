// Runs in Node, at build time: the pictures go into the page as SVG and small PNG strips. The technology logos come from
// the package "simple-icons" (CC0). They are trademarks of their owners and only name the technology here.
import { crc32, deflateSync } from 'node:zlib';
import * as brands from 'simple-icons';
import { PALETTE, PICTURES, frames } from './pictures.ts';

/** How each logo moves. The names are keyframes in src/styles/cards.css. */
const MOTION: Record<string, string> = {
  openjdk: 'sway', quarkus: 'pulse', springboot: 'blink', hibernate: 'pulse', openapiinitiative: 'spin', openid: 'sway',
  typescript: 'hop', javascript: 'hop', angular: 'flip', html5: 'flip', css: 'flip', sass: 'sway',
  apachekafka: 'pulse', postgresql: 'sway', mongodb: 'sway', flyway: 'fly', redis: 'hop', googlebigquery: 'orbit',
  googlecloud: 'drift', kubernetes: 'spin', redhatopenshift: 'spin', docker: 'bob', terraform: 'hop',
  prometheus: 'flicker', grafana: 'spin', kibana: 'flip', opentelemetry: 'sway', datadog: 'ring',
  git: 'flip', bitbucket: 'hop', githubactions: 'pulse', gitlab: 'pulse', jenkins: 'bob', argo: 'bob', gnubash: 'blink',
  jira: 'rise', confluence: 'sway', opsgenie: 'ring',
  junit5: 'flip', cucumber: 'sway', cypress: 'spin', jest: 'ring', gatling: 'fly', sonarqubeserver: 'pulse', uml: 'flip',
};

/** How bright a colour looks, from 0 to 1. */
const light = (hex: string) =>
  [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => sum + k * (parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255) ** 2.2, 0);

/** The moving picture of one file, and the colour behind it. */
export function icon(name: string): { art: string; tile: string } {
  if (PICTURES[name]) return { tile: frames(name).tile, art: `<b class="art dots gif-${name}" aria-hidden="true"></b>` };
  const brand = Object.values(brands).find((item) => item.slug === name);
  if (!brand) throw new Error(`No icon with the name "${name}"`);
  const bright = light(brand.hex);
  return {
    tile: bright < 0.03 ? '#39406e' : `#${brand.hex}`,
    art: `<b class="art" aria-hidden="true"><svg class="${MOTION[name] ?? 'pulse'}" width="24" height="24" viewBox="0 0 24 24" fill="${bright > 0.6 ? '#0b0d2b' : '#fff'}"><path d="${brand.path}"/></svg></b>`,
  };
}

/** A PNG with a palette: one byte for each dot. */
function png(rows: string[]): string {
  const colors = ['.', ...Object.keys(PALETTE)];
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const size = Buffer.alloc(4);
    const sum = Buffer.alloc(4);
    size.writeUInt32BE(data.length);
    sum.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(rows[0].length, 0);
  head.writeUInt32BE(rows.length, 4);
  head.set([8, 3], 8); // 8 bits, palette
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('PLTE', Buffer.from('000000' + Object.values(PALETTE).map((hex) => hex.slice(1)).join(''), 'hex')),
    chunk('tRNS', Buffer.from([0])),
    chunk('IDAT', deflateSync(Buffer.from(rows.flatMap((row) => [0, ...[...row].map((c) => colors.indexOf(c))])), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]).toString('base64');
}

/** One style rule for each small picture: a strip with all frames side by side. */
export const gifStyles = () =>
  Object.keys(PICTURES)
    .map((name) => {
      const all = frames(name).frames;
      const strip = all[0].map((_, y) => all.map((frame) => frame[y]).join(''));
      return `.gif-${name}{--frames:${all.length};background-image:url(data:image/png;base64,${png(strip)})}`;
    })
    .join('\n');
