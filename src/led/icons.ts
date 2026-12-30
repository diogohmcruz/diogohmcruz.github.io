// Small original pictures for the slots of the "About me" screen.
const ICONS: Record<string, string> = {
  download: '....#..../....#..../....#..../.#..#..#./..#.#.#../...###.../#...#...#/#.......#/#########',
  code: '........./..#...#../.#.....#./#.......#/.#.....#./..#...#../........./...###.../.........',
  mail: '........./#########/##.....##/#.#...#.#/#..#.#..#/#...#...#/#.......#/#########/.........',
  globe: '..#####../.#..#..#./#..###..#/#..#.#..#/#########/#..#.#..#/#..###..#/.#..#..#./..#####..',
};

export function drawIcon(canvas: HTMLCanvasElement, name: string) {
  canvas.width = canvas.height = 11 * 8;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#fff';
  (ICONS[name] ?? ICONS.globe).split('/').forEach((row, y) =>
    [...row].forEach((c, x) => c === '#' && g.fillRect((x + 1) * 8, (y + 1) * 8, 7, 7)),
  );
}
