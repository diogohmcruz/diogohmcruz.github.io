// Runs in Node, at build time: the pictures go into the HTML as SVG. The technology logos come from the package
// "simple-icons" (CC0). They are trademarks of their owners and only name the technology here.
import * as brands from 'simple-icons';

const PALETTE: Record<string, string> = {
  w: '#ffffff', s: '#aeb4d6', k: '#0b0d2b', y: '#ffd84a', o: '#ff9a3d', n: '#a8612c', r: '#ff4d5e', g: '#3fd07a', c: '#5fe0ff', b: '#2f55ff',
};
/** Small original pictures, 12 x 12 dots. The first word is the colour behind them. */
const PICTURES: Record<string, string> = {
  crate: '#3a2470 ............/............/..oooooooo../.oooooooooo./.onnnyynnno./.onnnyynnno./.onyyyyyyno./.onnyyyynno./.onnynnynno./.oooooooooo./............/............',
  fish: '#12306e .......yy.../......wyyy../.....w.yy.../...cccccc.../..cccccccc.c/.ckkcccccccc/.ckkccccccc./.cccccccccc./.cwwwwcccccc/..cccccccc.c/...cccccc.../............',
  cross: '#0f5a54 ............/....rrrr..../....rwwr..../....rwwr..../.rrrrwwrrrr./.rwwwwwwwwr./.rwwwwwwwwr./.rrrrwwrrrr./....rwwr..../....rwwr..../....rrrr..../............',
  screen: '#5a2350 ............/.ssssssssss./.skkkkkkkks./.skykkkkyks./.skykkkkyks./.skkkkkkkks./.skykkkkyks./.skkyyyykks./.skkkkkkkks./.ssssssssss./....ssss..../..ssssssss..',
  Degree: '#23307c ............/.....ww...../...wwwwww.../.wwwwwwwwww./.ssssssssss./..ww.ww.ww../..ww.ww.ww../..ww.ww.ww../..ww.ww.ww../.ssssssssss./wwwwwwwwwwww/............',
  Certificate: '#4b1d5e ...yyyyyy.../..yyooooyy../.yyowwwwoyy./.yowwyywwoy./.yowyyyywoy./.yowwyywwoy./.yyowwwwoyy./..yyooooyy../...yyyyyy.../...rrrrrr.../..rrr..rrr../..rr....rr..',
  Course: '#0e4d48 ............/.gggg..gggg./.gwwwggwwwg./.gwwwggwwwg./.gwssggsswg./.gwwwggwwwg./.gwssggsswg./.gwwwggwwwg./.gwssggsswg./.gwwwggwwwg./.gggggggggg./.....gg.....',
  signpost: '#273a86 .....nn...../.....nn...../.yyyyyyyyy../.yyyyyyyyyy./.yyyyyyyyy../.....nn...../..ccccccccc./.cccccccccc./..ccccccccc./.....nn...../.....nn...../....nnnn....',
  people: '#1c5570 ............/..www......./..www..yyy../..www..yyy../.......yyy../.wwwww....../.wwwwwwyyyy./wwwwwwwyyyyy/wwwwwwwyyyyy/wwwwwwwyyyyy/wwwwwwwyyyyy/............',
  siren: '#4a1836 ............/.y...rr...y./..y.rrrr.y../...rrrrrr.../..rrwwrrrr../..rwwrrrrr../..rwrrrrrr../..rrrrrrrr../..rrrrrrrr../.ssssssssss./.ssssssssss./............',
};

/** How bright a colour looks, from 0 to 1. */
const light = (hex: string) =>
  [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => sum + k * (parseInt(hex.slice(i * 2, i * 2 + 2), 16) / 255) ** 2.2, 0);

/** The picture of one file, and the colour of its tile. */
export function icon(name: string): { svg: string; tile: string } {
  const picture = PICTURES[name];
  if (picture) {
    const [tile, dots] = picture.split(' ');
    const parts = dots.split('/').flatMap((row, y) =>
      [...row.matchAll(/([a-z])\1*/g)].map((m) => `<path fill="${PALETTE[m[1]]}" d="M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z"/>`),
    );
    return { tile, svg: `<svg class="dots" width="24" height="24" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${parts.join('')}</svg>` };
  }
  const brand = Object.values(brands).find((item) => item.slug === name);
  if (!brand) throw new Error(`No icon with the name "${name}"`);
  const bright = light(brand.hex);
  return {
    tile: bright < 0.03 ? '#39406e' : `#${brand.hex}`,
    svg: `<svg width="24" height="24" viewBox="0 0 24 24" fill="${bright > 0.6 ? '#0b0d2b' : '#fff'}" aria-hidden="true"><path d="${brand.path}"/></svg>`,
  };
}
