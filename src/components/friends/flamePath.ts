type Curve = number[][];
const FRAMES = 14;
const TURN = 2 * Math.PI;

/** Moves a point the way fire does: still at the base, a wave that grows towards the tip. */
function sway([x, y]: number[], turn: number, power: number) {
  const h = Math.max(0, (114 - y) / 108);
  const dx = power * (6.5 * Math.sin(turn - h * 2.6) + 2 * Math.sin(2 * turn - h * 4)) * h ** 1.4;
  return `${(x + dx).toFixed(1)} ${(114 - (114 - y) * (1 + 0.035 * Math.sin(turn + 0.6) * h)).toFixed(1)}`;
}
function path(curve: Curve, turn: number, power: number) {
  const [start, ...rest] = curve.map((point) => sway(point, turn, power));
  return `M${start}C${rest.join(" ")}Z`;
}
const outer = (turn: number): Curve => {
  const lick = 3 * Math.sin(turn + 2);
  return [[50, 9], [57, 29], [87, 42], [87, 74], [87, 98], [71, 112], [50, 112], [29, 112], [13, 97], [13, 74], [13, 60], [20, 51], [23, 39 + lick], [25, 35 + lick], [29, 36 + lick], [31, 40 + lick], [33, 45], [35, 48], [38, 49], [46, 41], [46, 24], [47, 10], [47, 6], [49, 6], [50, 9]];
};
const inner = (turn: number): Curve => {
  const tip = 2.5 * Math.sin(turn + 1);
  return [[53, 59 + tip], [56, 71], [71, 77], [71, 92], [71, 104], [62, 110], [50, 110], [38, 110], [30, 103], [30, 91], [30, 80], [46, 75], [50, 59 + tip], [51, 56 + tip], [52, 56 + tip], [53, 59 + tip]];
};
const loop = (shape: (turn: number) => Curve, power: number) => Array.from({ length: FRAMES + 1 }, (_, i) => path(shape(i / FRAMES * TURN), i / FRAMES * TURN, power));

/** One closed loop, the same for every colour and size. */
export const OUTER = loop(outer, 1);
export const INNER = loop(inner, 1.7);
/** Top and bottom of the outer flame, then of the inner one; index 0 is out. */
export const COLORS = [
  ["#c9ced3", "#aab1b8", "#eef0f2", "#dfe3e6"], ["#ff4d1f", "#ff9d1c", "#ffc928", "#fff0a0"], ["#f5145f", "#ff5a4a", "#ff9d7a", "#ffe3cf"],
  ["#00a884", "#1fd6a0", "#8df5c4", "#eafff4"], ["#2457ff", "#2fa4ff", "#86dcff", "#eafaff"], ["#7a2cff", "#c558ff", "#f2a3ff", "#fff0ff"],
];
