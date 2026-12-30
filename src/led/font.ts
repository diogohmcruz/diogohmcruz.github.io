// A 5x7 dot font. Each number is one row, and each bit is one dot.
const GLYPHS: Record<string, string> = {
  A: '0E11111F111111', B: '1E11111E11111E', C: '0E11101010110E', D: '1E11111111111E', E: '1F10101E10101F',
  F: '1F10101E101010', G: '0E11101711110E', H: '1111111F111111', I: '0E04040404040E', J: '0702020202120C',
  K: '11121418141211', L: '1010101010101F', M: '111B1515111111', N: '11191513111111', O: '0E11111111110E',
  P: '1E11111E101010', Q: '0E11111115120D', R: '1E11111E141211', S: '0E11100E01110E', T: '1F040404040404',
  U: '1111111111110E', V: '11111111110A04', W: '11111115151B11', X: '11110A040A1111', Y: '11110A04040404',
  Z: '1F01020408101F', 0: '0E11111111110E', 1: '040C040404040E', 2: '0E11010608101F', 3: '0E11010601110E',
  4: '02060A121F0202', 5: '1F101E0101110E', 6: '0608101E11110E', 7: '1F010204040404', 8: '0E11110E11110E',
  9: '0E11110F01020C', '-': '0000000E000000', '.': '00000000000004', ',': '00000000000408', '/': '01010204081010',
  '&': '0C12140815120D', '+': '0004041F040400', '(': '02040808080402', ')': '08040202020408', "'": '04040000000000',
  ':': '00040000000400', '#': '0A0A1F0A1F0A0A', '?': '0E110102040004',
};

export interface Glyph {
  width: number;
  dots: [x: number, y: number][];
}

const cache = new Map<string, Glyph>();

function glyph(char: string): Glyph {
  const known = cache.get(char);
  if (known) return known;
  const code = GLYPHS[char] ?? GLYPHS['?'];
  const dots: [number, number][] = [];
  for (let y = 0; y < 7; y++) {
    const row = parseInt(code.slice(y * 2, y * 2 + 2), 16);
    for (let x = 0; x < 5; x++) if (row & (16 >> x)) dots.push([x, y]);
  }
  // Narrow letters take less space.
  const first = Math.min(...dots.map(([x]) => x));
  const result = {
    width: Math.max(...dots.map(([x]) => x)) - first + 1,
    dots: dots.map(([x, y]): [number, number] => [x - first, y]),
  };
  cache.set(char, result);
  return result;
}

const SPACE = 3;
const LINE = 10;

/** Lay out a text in dots, with a new line when a word does not fit in `limit` dots. */
export function layout(text: string, limit: number): Glyph & { height: number } {
  // The font has capital letters only, with no accents.
  const words = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[–—]/g, '-').toUpperCase().split(/\s+/);
  const dots: [number, number][] = [];
  const widths = [0];
  let x = 0;
  let line = 0;
  for (const word of words.filter(Boolean)) {
    const letters = [...word].map(glyph);
    const length = letters.reduce((sum, g) => sum + g.width + 1, -1);
    if (x > 0 && x + SPACE + length > limit) {
      x = 0;
      line++;
    } else if (x > 0) x += SPACE;
    for (const letter of letters) {
      for (const [dx, dy] of letter.dots) dots.push([x + dx, line * LINE + dy]);
      x += letter.width + 1;
    }
    x -= 1;
    widths[line] = x;
  }
  // Each line is in the centre.
  const width = Math.max(...widths);
  for (const dot of dots) dot[0] += Math.floor((width - widths[Math.floor(dot[1] / LINE)]) / 2);
  return { width, height: line * LINE + 7, dots };
}
