// Small original pictures, 12 x 12 dots, and their short animations. Runs in Node, at build time.
export const PALETTE: Record<string, string> = {
  w: '#ffffff', s: '#aeb4d6', k: '#0b0d2b', y: '#ffd84a', o: '#ff9a3d', r: '#ff4d5e', g: '#3fd07a', c: '#5fe0ff', b: '#2f55ff', n: '#1d3fb4', m: '#e02f44',
};
/** The first word is the colour behind the picture. A point is a transparent dot. */
export const PICTURES: Record<string, string> = {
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

type Rows = string[];
const SIZE = 12;

const paint = (rows: Rows, dot: (color: string, x: number, y: number) => string): Rows =>
  rows.map((row, y) => [...row].map((color, x) => dot(color, x, y)).join(''));
const swap = (rows: Rows, colors: Record<string, string>) => paint(rows, (c) => colors[c] ?? c);
/** The colour of a dot, also outside the picture. */
const at = (rows: Rows, x: number, y: number) => rows[y]?.[x] ?? '.';
const move = (rows: Rows, dx: number, dy: number) => paint(rows, (_, x, y) => at(rows, x - dx, y - dy));
/** Move the dots of one colour, over the others. */
const moveColor = (rows: Rows, color: string, dx: number, dy: number) =>
  paint(rows, (c, x, y) => (at(rows, x - dx, y - dy) === color ? color : c === color ? '.' : c));
const put = (rows: Rows, color: string, dots: [x: number, y: number][]) =>
  paint(rows, (c, x, y) => (dots.some(([dx, dy]) => dx === x && dy === y) ? color : c));
const times = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));
/** Make one frame for each value. */
const each = <T>(values: T[], make: (value: T) => Rows) => values.map(make);
/** A band of light that goes over some colours. */
const shine = (rows: Rows, colors: string, light = 'w') =>
  times(12, (i) => paint(rows, (c, x, y) => (colors.includes(c) && Math.abs(x + y - i * 3) < 2 ? light : c)));
/** A flag in the wind: half of it is one dot lower, and this half moves. */
const wave = (rows: Rows) =>
  times(8, (i) => paint(rows, (_, x, y) => at(rows, x, y - (Math.sin((x / 16 - i / 8) * Math.PI * 2) > 0 ? 1 : 0))));
/** The dots of one colour appear from left to right. Then the complete picture stays for more than one second. */
const draw = (rows: Rows, color: string, behind = '.') =>
  each([3, 5, 7, 9, ...times(10, () => 12)], (end) => paint(rows, (c, x) => (c === color && x >= end ? behind : c)));

const PIPS: [number, number][][] = [
  [[5, 5]],
  [[2, 2], [8, 8]],
  [[2, 2], [5, 5], [8, 8]],
  [[2, 2], [8, 2], [2, 8], [8, 8]],
  [[2, 2], [8, 2], [5, 5], [2, 8], [8, 8]],
  [[2, 2], [8, 2], [2, 5], [8, 5], [2, 8], [8, 8]],
];
const RING: [number, number][] = [[5, 3], [6, 3], [8, 5], [8, 6], [6, 9], [5, 9], [3, 6], [3, 5]];

const MOTION: Record<string, (rows: Rows) => Rows[]> = {
  headset: (r) =>
    each([[2, 4, 3, 1], [4, 1, 2, 3], [1, 3, 4, 2], [3, 2, 1, 4]], (bars) =>
      paint(r, (c, x, y) => ([3, 5, 6, 8].some((bar, i) => bar === x && y > 8 - bars[i] && y <= 8) ? 'g' : c))),
  payment: (r) => shine(r, 'c'),
  car: (r) =>
    times(4, (i) => paint(r, (c, x, y) => (y === 11 ? ((x + i) % 4 < 2 ? 's' : '.') : y === 9 && i % 2 ? ({ k: 's', s: 'k' }[c] ?? c) : c))),
  bell: (r) =>
    each([0, 1, 0, -1, 0, 1, 0, -1, 0, 0, 0, 0], (tilt) => paint(r, (_, x, y) => at(r, x - (y > 9 ? -2 * tilt : y > 4 ? tilt : 0), y))),
  coins: (r) => each([2, 3, 4, ...times(9, () => 5)], (n) => paint(r, (c, _, y) => (y > 10 - 2 * n ? c : '.'))),
  monitor: (r) =>
    times(10, (i) =>
      paint(r, (c, x, y) => (x < 2 || x > 9 || y < 2 || y > 7 ? c : (x - 2 + i) % 10 < 8 ? at(r, 2 + ((x - 2 + i) % 10), y) : 'k'))),
  upload: (r) =>
    each([3, 2, 1, 0, -1, -2], (dy) =>
      paint(r, (c, x, y) => {
        const arrow = 'bc'.includes(at(r, x, y - dy));
        const cloud = c === 'w' || c === 'b';
        return cloud ? (arrow ? 'b' : 'w') : arrow && y > 7 ? 'c' : '.';
      })),
  warning: (r) => each([0, 0, 0, 1, 0, 1], (on) => (on ? swap(r, { y: 'r', k: 'w' }) : r)),
  book: (r) => each([0, 0, 0, 9, 8, 7, 6, 5, 4, 3], (page) => paint(r, (c, x, y) => (page && x === page && y > 1 && y < 10 ? 'y' : c))),
  degree: (r) =>
    each([0, 2, 5, 8, 0, 0], (column) => paint(r, (c, x, y) => (column && y > 4 && y < 9 && c === 'w' && x - column >= 0 && x - column < 2 ? 'y' : c))),
  thesis: (r) => shine(r, 'r', 'o'),
  paper: (r) =>
    each([0, 3, 6, 10, 14, 18, 22, 22, 22, 22], (end) => {
      let count = 0;
      return paint(r, (c) => (c === 'k' && count++ >= end ? 'w' : c));
    }),
  'medal-1': (r) => shine(r, 'yo'),
  'medal-2': (r) => shine(r, 'yo'),
  'medal-code': (r) => shine(r, 'yo'),
  portuguese: wave,
  english: wave,
  camera: (r) => [r, r, r, r, r, r, put(swap(r, { c: 'w', k: 'w' }), 'y', [[1, 0], [0, 1], [3, 0], [0, 3]]), swap(r, { s: 'w', k: 'w', c: 'w' })],
  dice: (r) =>
    each([1, 5, 0, 3, 2, 4, 4, 4, 4, 4], (face) => {
      const blank = swap(r, { k: 'w' });
      const one = put(blank, 'k', PIPS[face].flatMap(([x, y]): [number, number][] => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]]));
      return face === 4 ? one : move(one, face % 2 ? 1 : -1, face > 2 ? -1 : 1);
    }),
  brush: (r) => each([-1, 0, 1, 2, 3, 4, 4], (dx) => paint(move(r, dx, 0), (c, x, y) => (y === 11 && x <= dx + 1 ? 'c' : c))),
  stream: (r) => times(6, (i) => paint(r, (_, x, y) => at(r, (x + (y > 4 && y < 8 ? 12 - i : i)) % 12, y))),
  sql: (r) => draw(r, 'c'),
  key: (r) => {
    const none = paint(r, (c, x, y) => (y > 6 && x > 7 ? '.' : c));
    const up = paint(none, (c, x, y) => (y > 2 && y < 5 && x > 7 ? at(r, x, y + 4) : c));
    return [r, r, r, none, up, up, up, none];
  },
  database: (r) => times(6, (i) => put(put(r, 'b', [[9, 4], [9, 7], [9, 9]]), 'g', [[9, [4, 7, 9][i % 3]]])),
  tasks: (r) => each([0, 1, 2, 3, 3, 3], (done) => paint(r, (c, x, y) => (x < 3 && c !== '.' ? (y < 1 + done * 3 ? 'g' : 's') : c))),
  aws: (r) => draw(r, 'o'),
  cloud: (r) => each([0, 0, 1, 1, 0, 0, -1, -1], (dx) => move(r, dx, 0)),
  plant: (r) => each([6, 5, 4, 3, 2, ...times(10, () => 1)], (top) => paint(r, (c, _, y) => (c === 'g' && y < top ? '.' : c))),
  cocktail: (r) => times(4, (i) => paint(r, (c, x, y) => (c === 'g' && ((x === 5 && y === 6 - i) || (x === 7 && y === 6 - ((i + 2) % 4))) ? 'w' : c))),
  check: (r) => draw(r, 'w'),
  shield: (r) => shine(r, 'cb'),
  plug: (r) => [move(r, 0, 1), r, put(move(r, 0, -1), 'y', [[1, 0], [10, 0], [6, 1]]), put(move(r, 0, -1), 'y', [[2, 1], [9, 1], [5, 0]]), r, move(r, 0, 1)],
  mask: (r) => {
    const sad = [...r];
    sad.splice(5, 4, '.yyyykkyyyy.', '.yykkkkkkyy.', '..kkyyyykk..', '..kyyyyyyk..');
    return times(12, (i) => (i < 6 ? r : sad));
  },
  services: (r) => times(8, (i) => put(put(r, 'o', [RING[(i + 7) % 8]]), 'y', [RING[i]])),
  bolt: (r) => each([0, 0, 0, 1, 0, 1, 0, 0], (on) => (on ? swap(r, { y: 'w' }) : r)),
  exchange: (r) => times(10, (i) => put(r, 'w', [[1 + i, 3], [2 + i, 3], [10 - i, 9], [9 - i, 9]].filter(([x]) => x > 0 && x < 11) as [number, number][])),
  shop: (r) => each([0, 0, 0, 1, 1, 1], (on) => (on ? paint(r, (c, _, y) => (y < 4 ? ({ r: 'w', w: 'r' }[c] ?? c) : c)) : r)),
  bricks: (r) => {
    const place = (x: number, y: number) => (y > 7 ? (x < 6 ? 0 : 1) : y > 4 ? (x < 3 ? 2 : x < 9 ? 3 : 4) : x < 6 ? 5 : 6);
    return each([2, 3, 4, 5, 6, ...times(10, () => 7)], (n) => paint(r, (c, x, y) => (place(x, y) < n ? c : '.')));
  },
  // The edge between the two sides goes from left to right: the cube turns.
  cube: (r) =>
    times(12, (i) => paint(r, (c, x, y) => (y > 3 && c !== '.' && c !== 'w' ? (x < (i % 6) * 2 === i < 6 ? 'c' : 'b') : c))),
  lips: (r) => each([0, 0, 1, 1, 0, 0, 1, 0], (closed) => (closed ? swap(r, { k: 'r', w: 'r' }) : r)),
  'red-green': (r) => each([1, 1, 1, 2, 2, 2, 2, 2], (n) => swap(r, { g: n > 1 ? 'g' : '.' })),
  agreed: (r) => draw(r, 'g', 'w'),
  loop: (r) => {
    const turn = (rows: Rows) => paint(rows, (_, x, y) => rows[SIZE - 1 - x][y]);
    const turns = [r, turn(r), turn(turn(r)), turn(turn(turn(r)))];
    return times(8, (i) => turns[i >> 1]);
  },
  team: (r) => each(['c', '', 'y', '', 'g', ''], (color) => (color ? moveColor(r, color, 0, -1) : r)),
};

/** All frames of a picture, 8 for each second. The complete picture is the first frame, for people who want no motion. */
export function frames(name: string): { tile: string; frames: Rows[] } {
  const [tile, dots] = PICTURES[name].split(' ');
  const rows = dots.split('/');
  const all = MOTION[name]?.(rows) ?? [rows];
  const full = all.map((frame) => frame.join('/') === dots);
  const start = Math.max(0, full.findIndex((yes, i) => yes && !full.at(i - 1)));
  return { tile, frames: [...all.slice(start), ...all.slice(0, start)] };
}
