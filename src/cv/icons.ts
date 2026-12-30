// Runs in Node, at build time: the pictures go into the HTML as SVG. The technology logos come from the package
// "simple-icons" (CC0). They are trademarks of their owners and only name the technology here.
import * as brands from 'simple-icons';

const PALETTE: Record<string, string> = {
  w: '#ffffff', s: '#aeb4d6', k: '#0b0d2b', y: '#ffd84a', o: '#ff9a3d', r: '#ff4d5e', g: '#3fd07a', c: '#5fe0ff', b: '#2f55ff', n: '#1d3fb4', m: '#e02f44',
};
/** Small original pictures, 12 x 12 dots. The first word is the colour behind them. */
const PICTURES: Record<string, string> = {
  headset: '#1f4a8c ............/...wwwwww.../..ww....ww../.ww......ww./.w........w./cc........cc/cc........cc/cc........cc/.c........c./..........w./......yywww./............',
  payment: '#5a2a86 ............/............/.cccccccccc./.cccccccccc./.kkkkkkkkkk./.kkkkkkkkkk./.cccccccccc./.cyyccccccc./.cyycccwwwc./.cccccccccc./............/............',
  car: '#17375e ............/............/...wwwwww.../..wkkwkkkw../..wkkwkkkkw./.rrrrrrrrrrr/rrrrrrrrrrry/rrrrrrrrrrrr/rrkkrrrrkkrr/.kssk..kssk./..kk....kk../............',
  bell: '#1f4a8c ............/.....yy...../....yyyy..../...yyyyyy.../...yyyyyy.../...yyyyyy.../..yyyyyyyy../..yyyyyyyy../.yyyyyyyyyy./............/.....oo...../............',
  coins: '#1b4a3c ............/.......yyyy./.......oooo./.......yyyy./.......oooo./.yyyy..yyyy./.oooo..oooo./.yyyy..yyyy./.oooo..oooo./.yyyy..yyyy./.oooo..oooo./............',
  monitor: '#3b2a7a ............/.ssssssssss./.skkkkkkkks./.skkrrrkkks./.skrrrrrrks./.skrrrrrrks./.skkwkkwkks./.skkkkkkkks./.ssssssssss./....ssss..../..ssssssss../............',
  upload: '#0a4a8c ............/....wwww..../..wwwwwwww../.wwwwbbwwww./wwwwbbbbwwww/wwwbbbbbbwww/wwwwwbbwwwww/.wwwwbbwwww./.....cc...../.....cc...../.....cc...../............',
  warning: '#7a2430 ............/.....yy...../....yyyy..../....ykky..../...yykkyy.../...yykkyy.../..yyykkyyy../..yyyyyyyy../.yyyykkyyyy./.yyyyyyyyyy./............/............',
  book: '#0e4d48 ............/.gggg..gggg./.gwwwggwwwg./.gwwwggwwwg./.gwssggsswg./.gwwwggwwwg./.gwssggsswg./.gwwwggwwwg./.gwssggsswg./.gwwwggwwwg./.gggggggggg./.....gg.....',
  degree: '#23307c ............/.....ww...../...wwwwww.../.wwwwwwwwww./.ssssssssss./..ww.ww.ww../..ww.ww.ww../..ww.ww.ww../..ww.ww.ww../.ssssssssss./wwwwwwwwwwww/............',
  thesis: '#5b1f3a ............/..rrrrrrrr../.rryyyyyyrr./.rrrrrrrrrr./.rrryyyyrrr./.rrrrrrrrrr./.rrrrrrrrrr./.rrrrrrrrrr./.rwwwwwwwww./.rrrrrrrrrr./............/............',
  paper: '#1d4f63 ............/..wwwwwww.../..wwwwwwsw../..wkkkwwssw./..wwwwwwwww./..wkkkkkkkw./..wwwwwwwww./..wkkkkkkkw./..wwwwwwwww./..wkkkkkwww./..wwwwwwwww./............',
  'medal-1': '#4b1d5e ...yyyyyy.../..yyooooyy../.yyoowwooyy./.yooowwoooy./.yooowwoooy./.yooowwoooy./.yyoowwooyy./..yyooooyy../...yyyyyy.../...rr..rr.../..rrr..rrr../..rr....rr..',
  'medal-2': '#1d3a6e ...yyyyyy.../..yyooooyy../.yyowoowoyy./.yoowoowooy./.yoowoowooy./.yoowoowooy./.yyowoowoyy./..yyooooyy../...yyyyyy.../...cc..cc.../..ccc..ccc../..cc....cc..',
  'medal-code': '#1b4a3c ...yyyyyy.../..yyooooyy../.yyowoowoyy./.yowoooowoy./.ywoooooowy./.yowoooowoy./.yyowoowoyy./..yyooooyy../...yyyyyy.../...gg..gg.../..ggg..ggg../..gg....gg..',
  portuguese: '#123f2a ............/.ggggrrrrrr./ggggyrrrrrrr/gggyyyrrrrrr/gggyyyrrrrrr/ggggyrrrrrrr/ggggrrrrrrrr/.gggrrrrrrr./..ggg......./..gg......../..g........./............',
  english: '#2c6f8c ............/.wnnwmmwnnw./nwwnwmmwnwwn/wwwwwmmwwwww/mmmmmmmmmmmm/mmmmmmmmmmmm/wwwwwmmwwwww/nwwnwmmwnwwn/.wnnwmmwnnw./..www......./..ww......../..w.........',
  camera: '#3a3f5c ............/....wwww..../.yyssssssss./ssssssssssss/sssskkkkssss/ssskccccksss/ssskcwccksss/ssskccccksss/sssskkkkssss/ssssssssssss/............/............',
  dice: '#7a1f2b ............/.wwwwwwwwww./.wwwwwwwwww./.wkkwwwwkkw./.wkkwwwwkkw./.wwwwkkwwww./.wwwwkkwwww./.wkkwwwwkkw./.wkkwwwwkkw./.wwwwwwwwww./.wwwwwwwwww./............',
  brush: '#4a2c10 ..........oo/.........ooo/........ooo./.......ooo../......ooo.../.....sss..../....sss...../...ccc....../..cccc....../.cccc......./.ccc......../.c..........',
  stream: '#2b2f45 ............/.cc....cc.../c..c..c..c../....cc....cc/............/.ww....ww.../w..w..w..w../....ww....ww/............/.cc....cc.../c..c..c..c../....cc....cc',
  sql: '#274b57 ............/............/www.www.w.../w...w.w.w.../www.w.w.w.../..w.www.w.../www...w.www./............/ccccccccccc./ccccccccccc./............/............',
  key: '#3a2a8c ............/............/............/..yyy......./.yy.yy....../.y...yyyyyyy/.y...yyyyyyy/.yy.yy..y.yy/..yyy...y.yy/............/............/............',
  database: '#1f4f8a ............/..wwwwwwww../.wwwwwwwwww./.swwwwwwwws./.ssssssssss./.wwwwwwwwww./.ssssssssss./.ssssssssss./.wwwwwwwwww./.ssssssssss./..ssssssss../............',
  tasks: '#24508f ............/............/.gg.wwwwwww./.gg.wwwwwww./............/.gg.wwwwwww./.gg.wwwwwww./............/.yy.wwwwwww./.yy.wwwwwww./............/............',
  aws: '#232f4e ............/............/.w..w.w.www./w.w.w.w.w.../www.www.www./w.w.www...w./w.w.w.w.www./............/o.........o./.oo.....oo../...ooooo..../............',
  cloud: '#0a4a8c ............/............/.....cccc.../....cccccc../..cccccccc../.cccwccccccc/cccwcccccccc/cccccccccccc/.cccccccccc./............/............/............',
  plant: '#2b2f45 ............/.ggg....ggg./.gggg..gggg./.ggggg.gggg./..gggggggg../...gggggg.../.....gg...../.....gg...../..oooooooo../..oooooooo../...oooooo.../............',
  cocktail: '#5c2a55 ..........y./.........y../.wwwwwwwwww./.wggggggggw./..wggggggw../...wggggw.../....wggw..../.....ww...../.....ww...../.....ww...../...wwwwww.../............',
  check: '#1c5a34 ............/..........ww/.........www/........www./ww.....www../www...www.../.www.www..../..wwwww...../...www....../....w......./............/............',
  shield: '#6b3a12 ............/.wwwwwwwwww./.wccccbbbbw./.wccccbbbbw./.wccccbbbbw./.wbbbbccccw./.wbbbbccccw./..wbbbcccw../...wbbccw.../....wbcw..../.....ww...../............',
  plug: '#203f6b ............/...ww..ww.../...ww..ww.../.cccccccccc./.cccccccccc./.cccccccccc./..cccccccc../...cccccc.../.....ss...../.....ss...../.....sssss../............',
  mask: '#2a5a3a ............/.yyyyyyyyyy./.yyyyyyyyyy./.ykkyyyykky./.yyyyyyyyyy./.ykyyyyyyky./.ykkkkkkkky./..ykkkkkky../..yyykkyyy../...yyyyyy.../....yyyy..../............',
  services: '#0f5a54 ............/.cccc..cccc./.cwwc..cwwc./.cwwcsscwwc./.cccc..cccc./...s....s.../...s....s.../.cccc..cccc./.cwwc..cwwc./.cwwcsscwwc./.cccc..cccc./............',
  bolt: '#4a2b8c ............/.......yyy../......yyy.../.....yyy..../....yyy...../...yyyyyyy../.......yy.../......yy..../.....yy...../....yy....../....y......./............',
  exchange: '#1f3f7a ............/.......cc.../........cc../.cccccccccc./........cc../.......cc.../............/...oo......./..oo......../.oooooooooo./..oo......../...oo.......',
  shop: '#254a6b ............/.rrwwrrwwrr./.rrwwrrwwrr./.rrwwrrwwrr./.ssssssssss./.sccccsyyys./.sccccsyyys./.sccccsyyys./.ssssssyyys./.ssssssyyys./.ssssssyyys./............',
  bricks: '#5a2350 ............/............/.oooo.ooooo./.oooo.ooooo./............/.oo.ooooo.o./.oo.ooooo.o./............/.oooo.ooooo./.oooo.ooooo./............/............',
  cube: '#1a2c5c ............/.....ww...../...wwwwww.../.wwwwwwwwww./.ccwwwwwwbb./.ccccwwbbbb./.cccccbbbbb./.cccccbbbbb./.cccccbbbbb./...cccbbb.../.....cb...../............',
  lips: '#5a1840 ............/............/..rr....rr../.rrrr..rrrr./rrrrrrrrrrrr/rrwwwwwwwwrr/.rrkkkkkkrr./..rrrrrrrr../...rrrrrr.../....rrrr..../............/............',
  'red-green': '#222a55 ............/rr..rr....../.rrrr......./..rr......../.rrrr......./rr..rr....gg/.........gg./........gg../....gg.gg.../.....ggg..../......g...../............',
  agreed: '#164a5a ............/.wwwwwwwwww./wwwwwwwwwwww/wwwwwwwwggww/wwwwwwwggwww/wwggwwggwwww/wwwggggwwwww/wwwwggwwwwww/.wwwwwwwwww./..www......./..ww......../..w.........',
  loop: '#1c5570 ............/....gggg.g../..gggggggg../..gg...ggg../.gg...gggg../.gg........./.gg......gg./.gg......gg./..gg....gg../..gggggggg../....gggg..../............',
  team: '#273a86 ............/.....yy...../.....yy...../.cc......gg./.cc.yyyy.gg./...yyyyyy.../cccyyyyyyggg/ccccyyyygggg/ccccyyyygggg/ccccyyyygggg/............/............',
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
