import { useLayoutEffect, useRef } from "react";

// All artwork here is drawn on integer pixel grids, including the small app sprites.
function paint(c: HTMLCanvasElement) {
  const ctx = c.getContext("2d")!;
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  };
  const oval = (x: number, y: number, a: number, b: number, color: string) => {
    for (let i = -b; i <= b; i++) {
      const n = Math.round(a * Math.sqrt(1 - (i / (b + 0.3)) ** 2));
      r(x - n, y + i, n * 2 + 1, 1, color);
    }
  };
  const frame = (
    x: number,
    y: number,
    w: number,
    h: number,
    fill: string,
    border = ink,
  ) => {
    r(x, y, w, h, border);
    r(x + 1, y + 1, w - 2, h - 2, fill);
  };
  const spark = (x: number, y: number, color: string) => {
    r(x - 1, y, 3, 1, color);
    r(x, y - 2, 1, 5, color);
  };
  let seed = 612;
  const rnd = (a: number) => {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed * a) / 2147483647);
  };
  return { r, oval, frame, spark, rnd };
}
const ink = "#253049",
  cream = "#fff5cb",
  white = "#fffefa",
  red = "#ee6550",
  gold = "#ffbc39",
  blue = "#4d91db",
  green = "#399976";
export function Scenery() {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const draw = () => {
      const c = ref.current!,
        mobile = c.clientWidth < 720;
      const w = (c.width = Math.round(c.clientWidth / (mobile ? 2 : 2.65))),
        h = (c.height = mobile ? 142 : 102);
      const { r, oval, frame, rnd } = paint(c);
      const mid = Math.round(
        mobile ? w * 0.68 : w / 2 + Math.min(w * 0.284, 128),
      );
      r(0, 0, w, h, "#a4dffc");
      for (let i = 0; i < 8; i++)
        r(
          0,
          h - 71 + i * 8,
          w,
          8,
          [
            "#ace3fc",
            "#b2e7ff",
            "#baeaff",
            "#c2eeff",
            "#ccf1fe",
            "#d5f4ff",
            "#dbf6ff",
            "#e8f9f8",
          ][i],
        );
      function cloud(x: number, y: number, s = 1) {
        for (const dy of [2, 0]) {
          const col = dy ? "#d3f3ff" : white;
          [
            [0, 0, 34, 3],
            [4, -3, 25, 4],
            [9, -7, 13, 6],
            [12, -9, 7, 3],
            [24, -5, 4, 4],
            [37, 1, 4, 2],
          ].forEach(([a, b, d, e]) =>
            r(x + a * s, y + b * s, d * s, e * s, col),
          );
        }
      }
      for (let i = -20; i < w + 60; i += 84 + rnd(35)) {
        cloud(i, 8 + rnd(9));
        if (i + 41 > mid - 90 || mobile) cloud(i + 41, h - 46 + rnd(8));
      }
      cloud(mid - 91, h - 58);
      cloud(mid + 50, h - 76);
      for (let i = 0; i < 2; i++)
        for (let x = -15; x < w + 100; x += 15 + rnd(24)) {
          const y = h - 16 - rnd(i ? 8 : 15);
          oval(x, y + 12, 32, 18, i ? "#80cda2" : "#87c9c4");
          oval(x + 5, y + 13, 28, 17, i ? "#a0de8f" : "#9adbc6");
        }
      for (let i = 0; i < w; i += 3 + rnd(4))
        oval(i, h - 15 - rnd(6), 4, 6, "#57ae82");
      r(0, h - 15, w, 15, "#9eda56");
      r(0, h - 14, w, 2, "#c2ea6e");
      for (let x = 0; x < w; x += rnd(11) + 2) {
        r(x, h - 10 + rnd(10), 3, 1, "#73bf47");
        r(x + 1, h - 12 + rnd(11), 2, 1, "#d6f37c");
      }
      const tree = (x: number, y: number, s: number) => {
        oval(x, y, s, 2, "#69af48");
        frame(x - 2, y - s, 6, s, "#925739", "#374849");
        r(x - 1, y - s, 1, s - 1, "#efac57");
        for (const [a, b, d] of [
          [0, -0.85, 0.77],
          [-0.5, -0.2, 0.72],
          [0.56, -0.25, 0.69],
          [0, 0, 0.84],
        ]) {
          const xx = x + Math.round(s * a),
            yy = y - s + Math.round(s * b) - 3,
            n = Math.round(s * d);
          oval(xx, yy, n, n, "#25695b");
          oval(xx, yy - 2, n - 1, n - 1, "#289561");
          oval(xx - 1, yy - 4, n - 2, n - 2, "#64bd48");
          oval(xx - 2, yy - 6, n - 4, n - 5, "#a2db47");
          for (let k = 0; k < 12; k++)
            r(
              xx + rnd(n) - n / 2,
              yy - rnd(n),
              2,
              1,
              k % 2 ? "#bde84e" : "#58b349",
            );
        }
      };
      function fence(x: number, n: number) {
        for (let j = 0; j < 2; j++) {
          r(x, h - 19 + j * 4, n, 3, "#a36846");
          r(x, h - 19 + j * 4, n, 2, "#ffda90");
        }
        for (let j = x; j < x + n; j += 8) {
          frame(j, h - 21, 4, 12, "#ffd489", "#905237");
          r(j + 1, h - 22, 2, 2, "#ffedb2");
          r(j + 1, h - 20, 1, 10, "#fff0ad");
        }
      }
      if (mobile) {
        tree(4, h - 9, 14);
        fence(0, 34);
      } else {
        tree(0, h - 11, 18);
        tree(26, h - 13, 12);
        fence(7, 62);
        tree(mid + 84, h - 13, 16);
        tree(mid - 66, h - 14, 12);
      }
      const y = h - 51;
      // Windows, tiled hip roofs and a clock tower
      function roof(x: number, y: number, width: number, depth: number) {
        for (let i = 0; i < depth; i++) {
          r(x - i, y + i, width + 2 * i, 1, ink);
          r(
            x - i + 2,
            y + i,
            width + 2 * i - 4,
            1,
            i % 3 == 0 ? "#d44d42" : "#fa7852",
          );
          for (let j = x + 3; j < x + width; j += 7)
            r(j, y + i, 1, 1, "#f05b41");
        }
        r(x - depth, y + depth, width + depth * 2, 2, ink);
        r(x + 1, y + 1, width - 2, 1, "#ffb05f");
      }
      function win(x: number, y: number) {
        frame(x, y, 8, 9, "#60b9e2", "#564153");
        r(x + 1, y + 1, 6, 2, "#4883ad");
        r(x + 2, y + 4, 1, 2, "#b7f4fc");
        r(x + 4, y + 1, 1, 7, cream);
        r(x - 1, y + 9, 10, 1, "#d87944");
      }
      const x = mid - 41;
      frame(x, y + 8, 83, 31, "#ffe6a3");
      r(x + 1, y + 10, 81, 3, "#d98545");
      r(x + 1, y + 24, 81, 2, "#ef9f55");
      r(x + 1, y + 36, 81, 2, "#a35941");
      for (let a = 0; a < 7; a++)
        for (let b = 0; b < 2; b++) win(x + 4 + a * 11, y + 14 + b * 12);
      roof(x + 5, y, 73, 9);
      frame(mid - 13, y + 1, 27, 39, "#ffcf79");
      r(mid - 10, y + 3, 21, 34, cream);
      r(mid - 1, y - 20, 2, 11, ink);
      r(mid + 1, y - 19, 10, 5, "#f45045");
      r(mid + 8, y - 18, 6, 5, "#d84340");
      r(mid + 1, y - 19, 8, 1, "#ff9364");
      for (let i = 0; i < 14; i++) {
        r(mid - 2 - i, y - 12 + i, 5 + i * 2, 1, ink);
        if (i > 1) r(mid - i, y - 12 + i, 1 + i * 2, 1, "#f86441");
        if (i > 5) r(mid - i + 5, y - 12 + i, 2 * i - 9, 1, cream);
      }
      oval(mid, y + 6, 8, 8, "#953e39");
      oval(mid, y + 6, 7, 7, ink);
      oval(mid, y + 6, 6, 6, white);
      r(mid, y + 2, 1, 5, ink);
      r(mid, y + 6, 4, 1, ink);
      r(mid - 1, y + 5, 2, 2, ink);
      frame(mid - 9, y + 19, 19, 20, "#874433");
      frame(mid - 7, y + 22, 15, 16, "#50a2c5");
      r(mid, y + 23, 1, 14, ink);
      r(mid - 6, y + 32, 13, 5, "#37678a");
      roof(mid - 10, y + 15, 21, 4);
      for (let i = 0; i < 3; i++)
        frame(
          mid - 10 - 2 * i,
          h - 13 + i * 2,
          21 + i * 4,
          3,
          "#fff4c7",
          "#936649",
        );
      for (let i = 0; i < 7; i++)
        r(
          mid - 14 - i,
          h - 7 + i,
          29 + 2 * i,
          1,
          i % 2 ? "#ffdc8b" : "#ffe6a6",
        );
      tree(mid - 46, h - 9, 13);
      tree(mid + 47, h - 11, 15);
      fence(mid - 90, 49);
      fence(mid + 42, 64);
      for (let i = 0; i < w; i += 3 + rnd(5)) {
        if (Math.abs(i - mid) < 19) continue;
        if (i < 38 || Math.abs(i - mid) < 62 || i > w - 22) {
          let ny = h - 7 - rnd(4);
          oval(i, ny, 6, 5, "#2e8951");
          oval(i, ny - 2, 5, 3, "#58b940");
          r(i - 2, ny - 5, 3, 1, "#b5dd47");
        }
        const b = h - 2 - rnd(6);
        r(i, b, 1, 3, "#418c43");
        r(i - 1, b, 3, 1, white);
        r(i, b - 1, 1, 3, white);
        r(i, b, 1, 1, gold);
        if (rnd(2)) r(i + 2, b + 1, 2, 2, "#ff8051");
      }
    };
    const resize = new ResizeObserver(draw);
    resize.observe(ref.current!);
    draw();
    return () => resize.disconnect();
  }, []);
  return <canvas className="sky" aria-hidden ref={ref} />;
}

function sprite(c: HTMLCanvasElement, id: string) {
  const { r, oval, frame: f, spark } = paint(c);
  const d = "#955033",
    milk = "#fff7dc",
    sky = "#85dbff";
  const book = (x: number, y: number, col: string) => {
    f(x, y, 28, 8, col);
    r(x + 2, y + 2, 25, 4, cream);
    r(x + 3, y + 4, 22, 1, "#eba758");
    r(x + 1, y + 1, 2, 6, col);
  };
  function card(x: number, y: number, col: string) {
    f(x, y, 18, 25, col);
    f(x + 2, y + 2, 14, 21, milk, d);
    f(x + 4, y + 5, 10, 9, col);
    r(x + 6, y + 7, 2, 3, white);
    r(x + 6, y + 16, 6, 2, d);
    r(x + 4, y + 19, 10, 1, d);
  }
  function bottle(x: number, y: number, col: string, shade: string) {
    oval(x, y, 12, 11, ink);
    oval(x, y, 10, 10, "#d7f7ff");
    f(x - 5, y - 17, 11, 10, "#d7f7ff");
    r(x - 4, y - 10, 9, 4, "#d7f7ff");
    f(x - 4, y - 22, 9, 7, "#b06c43");
    r(x - 2, y - 21, 3, 3, "#ffbc66");
    f(x - 7, y - 17, 15, 4, sky);
    for (let i = -3; i < 10; i++) {
      let a = Math.round(9 * Math.sqrt(1 - (i * i) / 100));
      r(x - a, y + i, a * 2 + 1, 1, i >= 6 ? shade : col);
    }
    r(x - 8, y - 3, 17, 1, "#ffabde");
    r(x - 7, y - 4, 3, 6, white);
    r(x - 5, y + 2, 2, 2, white);
    r(x + 2, y + 4, 3, 2, milk);
    r(x + 4, y - 1, 2, 2, white);
  }
  switch (id) {
    case "logo":
      f(3, 19, 38, 21, "#ffd077");
      f(1, 15, 42, 6, red);
      f(14, 12, 16, 28, cream);
      r(21, 1, 2, 10, ink);
      r(23, 1, 9, 5, red);
      for (let i = 0; i < 11; i++) {
        r(20 - i, 7 + i, 4 + i * 2, 2, ink);
        if (i > 1) r(22 - i, 7 + i, i * 2, 1, red);
      }
      for (let x of [6, 32]) for (let y of [23, 31]) f(x, y, 6, 6, sky);
      oval(22, 21, 6, 6, ink);
      oval(22, 21, 4, 4, white);
      r(21, 18, 2, 4, ink);
      r(22, 21, 3, 1, ink);
      f(18, 30, 9, 10, "#a5603f");
      r(1, 39, 42, 2, ink);
      break;
    case "nopim":
      // A board viewed from above, with a red pawn and a die.
      f(2, 18, 40, 19, "#289677");
      f(2, 15, 40, 19, "#9fe5ad");
      for (let i = 0; i < 5; i++)
        for (let y of [15, 28])
          f(2 + i * 8, y, 8, 6, [gold, white, red, sky, milk][i]);
      f(2, 21, 8, 7, sky);
      f(34, 21, 8, 7, gold);
      oval(14, 26, 9, 3, ink);
      oval(14, 25, 8, 3, "#bb3843");
      for (let i = 0; i < 9; i++) {
        let a = 3 + Math.floor(i / 3);
        r(14 - a, 16 + i, a * 2 + 1, 2, ink);
        r(15 - a, 16 + i, a * 2 - 1, 2, red);
      }
      oval(14, 12, 7, 7, ink);
      oval(14, 12, 6, 6, "#c6353b");
      oval(13, 11, 5, 5, "#ff6349");
      r(10, 8, 4, 2, white);
      r(10, 10, 2, 2, white);
      f(22, 11, 16, 16, "#b2bfde");
      f(20, 9, 16, 16, white);
      r(21, 22, 14, 2, "#e8e0d9");
      for (let [x, y] of [
        [23, 12],
        [30, 12],
        [23, 19],
        [30, 19],
        [27, 16],
      ])
        r(x, y, 2, 2, ink);
      break;
    case "nopimgame":
      card(4, 12, blue);
      card(22, 6, red);
      r(8, 16, 10, 11, sky);
      r(10, 18, 6, 2, ink);
      r(14, 19, 2, 6, ink);
      r(26, 11, 10, 9, "#ff9280");
      r(27, 13, 3, 5, "#ab3443");
      r(32, 13, 3, 5, "#ab3443");
      r(29, 15, 4, 4, "#ab3443");
      r(30, 18, 2, 2, "#ab3443");
      break;
    case "math":
      bottle(22, 26, "#ee55a6", "#ad408f");
      spark(6, 16, white);
      spark(36, 9, white);
      break;
    case "tamhum":
      book(6, 30, red);
      book(9, 23, green);
      book(4, 16, gold);
      oval(25, 15, 11, 11, ink);
      oval(25, 15, 9, 9, gold);
      oval(25, 15, 7, 7, ink);
      oval(25, 15, 6, 6, sky);
      r(21, 12, 5, 2, white);
      r(21, 14, 2, 2, white);
      for (let i = 0; i < 10; i++) {
        r(30 + i, 21 + i, 5, 5, ink);
        r(31 + i, 22 + i, 3, 3, d);
      }
      break;
    case "tradition1":
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 27; i++) {
          let x = 4 + 9 * j + Math.round(((2 - j) * i) / 4);
          r(x, 8 + i, 8, 4, ink);
          r(x + 1, 8 + i, 6, 3, "#e18b39");
          r(x + 2, 8 + i, 3, 3, "#ffd677");
          if (i % 7 == 3) r(x + 2, 8 + i, 4, 1, d);
        }
      }
      oval(9, 32, 6, 5, ink);
      oval(9, 31, 5, 4, red);
      r(6, 29, 4, 2, white);
      break;
    case "grimpan":
      oval(21, 23, 17, 15, ink);
      oval(21, 23, 16, 14, "#ffcf7a");
      oval(25, 29, 5, 4, ink);
      oval(25, 29, 4, 3, milk);
      [red, gold, green, blue, "#9661d7"].forEach((col, i) =>
        oval([16, 10, 10, 17, 25][i], [15, 21, 28, 32, 15][i], 3, 3, col),
      );
      for (let i = 0; i < 18; i++) {
        r(21 + i, 23 - i, 4, 4, ink);
        r(22 + i, 24 - i, 2, 2, red);
      }
      oval(21, 24, 4, 4, ink);
      oval(21, 24, 3, 3, "#55b4ee");
      break;
    case "wordmon":
      oval(21, 24, 17, 13, ink);
      oval(21, 24, 16, 12, "#68c96a");
      oval(21, 28, 10, 7, cream);
      for (let x of [13, 29]) {
        oval(x, 14, 7, 7, ink);
        oval(x, 14, 6, 6, "#9ee764");
        oval(x, 14, 4, 4, white);
        oval(x, 14, 2, 3, ink);
      }
      r(17, 23, 9, 2, ink);
      r(20, 25, 4, 2, red);
      break;
    case "class-item":
      f(2, 7, 40, 29, "#d68c50");
      f(5, 10, 34, 23, "#2b8464");
      r(8, 16, 13, 2, white);
      r(8, 21, 8, 2, white);
      oval(31, 29, 11, 11, ink);
      oval(31, 29, 9, 9, white);
      r(30, 22, 2, 8, ink);
      r(31, 29, 6, 2, red);
      break;
    case "class-mate":
      for (let x of [10, 33, 22]) {
        let y = x == 22 ? 21 : 13;
        oval(x, y + 10, 9, 8, ink);
        oval(x, y + 10, 8, 7, x == 22 ? gold : green);
        oval(x, y, 7, 7, ink);
        oval(x, y + 1, 6, 5, "#ffce91");
        r(x - 3, y, 2, 2, ink);
        r(x + 2, y, 2, 2, ink);
      }
      break;
    case "YTcutter":
      f(3, 10, 38, 25, red);
      for (let i = 0; i < 7; i++) r(17 + i, 15 + i, 2, 15 - 2 * i, white);
      break;
    case "school-save":
      f(9, 5, 26, 35, d);
      f(11, 7, 22, 31, white);
      f(16, 3, 12, 7, gold);
      for (let y of [15, 22, 29]) {
        r(14, y, 4, 3, green);
        r(20, y, 10, 2, ink);
      }
      break;
    default:
      book(8, 29, green);
      book(4, 21, red);
      book(9, 13, gold);
      break;
  }
}
export function Pixel({ id, size = 44 }: { id: string; size?: number }) {
  const el = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    el.current!.width = 44;
    sprite(el.current!, id);
  }, [id]);
  return (
    <canvas
      aria-hidden
      ref={el}
      width="44"
      height="44"
      style={{ width: size, height: size }}
    />
  );
}
