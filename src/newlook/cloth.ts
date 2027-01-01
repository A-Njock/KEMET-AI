// The geometry of the woven number: digits cut into rows of bricks, exactly as many bricks as we announce, shared between the
// languages from left to right. No page and no colour here, so the tests can count the bricks.
// Author: A.Njock

// Digits of the site's font (Onest, weight 900): outline, bounds, width. 1000 units per em
const GLYPHS: Record<string, [string, [number, number, number, number], number]> = {
  "0": ["M327 -8Q246 -8 190 20Q135 48 101 98Q67 148 52 213Q37 278 37 351Q37 427 53 494Q69 560 104 610Q139 660 195 688Q251 717 330 717Q410 717 466 688Q521 660 556 610Q590 559 606 494Q621 428 621 354Q621 279 605 214Q589 148 554 98Q520 48 464 20Q408 -8 327 -8ZM327 159Q368 159 392 180Q415 201 426 232Q436 264 439 297Q442 330 442 354Q442 377 440 410Q437 442 427 473Q417 504 394 525Q372 546 331 546Q291 546 268 526Q244 505 233 474Q222 443 218 410Q215 378 215 354Q215 331 218 298Q220 265 230 233Q240 201 263 180Q286 159 327 159Z", [37, -8, 621, 717], 657],
  "1": ["M140 0V494H5V634Q47 634 81 641Q115 648 142 666Q169 684 189 715H321V0Z", [5, 0, 321, 715], 408],
  "2": ["M15 0V148L224 317Q243 332 264 350Q286 369 306 390Q325 410 337 432Q349 453 349 474Q349 504 330 525Q311 546 268 546Q222 546 202 524Q181 503 178 474H10Q10 557 48 610Q86 664 146 690Q207 717 274 717Q342 717 400 692Q457 666 492 616Q527 567 527 495Q527 439 506 390Q484 342 445 300Q406 257 355 218L287 167H520V0Z", [10, 0, 527, 717], 557],
  "3": ["M309 -7Q253 -7 202 8Q152 22 112 52Q71 83 45 130Q19 176 13 240H189Q193 215 209 198Q225 180 251 171Q277 162 310 162Q332 162 350 166Q367 170 379 178Q391 186 397 198Q403 209 403 225Q403 238 398 248Q394 259 386 267Q377 275 364 280Q350 284 332 284H240V435H305Q325 435 339 440Q353 445 362 453Q370 461 374 472Q378 482 378 493Q378 510 370 522Q362 535 345 542Q328 550 302 550Q274 550 253 542Q232 533 220 518Q208 504 206 486H32Q38 546 62 590Q86 633 124 662Q162 690 210 704Q258 717 311 717Q357 717 401 706Q445 696 480 672Q516 649 538 611Q559 573 559 519Q559 491 550 465Q540 439 524 418Q507 398 487 385Q521 371 542 346Q564 320 574 286Q585 253 585 216Q585 155 562 112Q539 69 500 43Q460 17 411 5Q362 -7 309 -7Z", [13, -7, 585, 717], 622],
  "4": ["M365 0V123H22V261L339 708H544V287H622V123H544V0ZM225 287H365V498Z", [22, 0, 622, 708], 639],
  "5": ["M304 -7Q251 -7 206 7Q162 21 128 50Q93 80 71 126Q49 171 42 233H218Q221 219 232 202Q242 185 262 174Q283 162 315 162Q346 162 364 174Q381 186 389 204Q397 222 397 241Q397 276 374 300Q351 325 303 325Q276 325 252 316Q228 307 204 291H61V708H555V543H233V452Q266 472 306 478Q345 483 373 481Q442 478 488 450Q534 421 557 372Q580 322 580 256Q580 170 544 111Q507 52 444 22Q382 -7 304 -7Z", [42, -7, 580, 708], 614],
  "6": ["M325 -8Q248 -8 194 20Q139 49 104 98Q70 148 54 212Q38 276 38 346Q38 420 56 486Q74 553 112 605Q149 657 206 687Q263 717 341 717Q407 717 460 694Q514 670 548 622Q582 574 588 498H423Q415 522 392 538Q369 553 333 553Q305 553 284 544Q262 534 246 518Q230 502 220 481Q209 460 204 438Q199 415 199 392Q224 425 256 442Q288 458 318 464Q347 469 365 469Q437 469 487 442Q537 414 564 364Q590 313 590 242Q590 165 556 109Q522 53 462 22Q403 -8 325 -8ZM327 157Q357 158 375 170Q393 181 402 200Q410 218 410 238Q410 259 401 277Q392 295 374 306Q356 318 328 318Q300 318 280 306Q259 295 248 276Q238 258 238 237Q238 218 248 200Q258 181 278 169Q297 157 327 157Z", [38, -8, 590, 717], 624],
  "7": ["M46 0 306 540H-8V708H513V579L248 0Z", [-8, 0, 513, 708], 516],
  "8": ["M311 -8Q260 -8 212 4Q163 16 124 43Q84 70 60 113Q37 156 37 217Q37 255 47 286Q57 317 77 342Q97 366 125 382Q107 398 92 418Q78 438 70 464Q62 490 62 522Q62 576 84 614Q105 651 142 674Q178 696 223 706Q268 717 314 717Q361 717 406 706Q450 696 486 672Q522 648 544 609Q565 570 565 514Q565 487 556 462Q547 436 532 416Q517 396 499 382Q527 367 548 344Q568 320 579 288Q590 256 590 214Q590 154 566 112Q542 69 502 43Q461 17 412 4Q362 -8 311 -8ZM312 154Q334 154 352 159Q369 164 382 174Q395 184 402 198Q409 211 409 228Q409 250 398 266Q386 283 365 292Q344 302 313 302Q282 302 260 292Q238 283 227 266Q216 250 216 228Q216 211 223 198Q230 184 242 174Q255 164 272 159Q290 154 312 154ZM314 432Q342 432 358 442Q374 451 382 466Q389 481 389 496Q389 514 380 529Q371 544 354 553Q336 562 310 562Q285 562 268 554Q252 545 244 531Q237 517 237 500Q237 483 245 467Q253 451 270 442Q288 432 314 432Z", [37, -8, 590, 717], 627],
  "9": ["M295 -8Q228 -8 172 15Q116 38 80 86Q43 135 35 209H204Q211 185 237 172Q263 158 297 158Q330 158 354 170Q377 183 392 203Q407 223 414 246Q421 270 422 293Q422 297 422 300Q422 304 422 307Q398 279 368 265Q338 251 309 246Q280 241 257 241Q193 241 142 268Q92 295 63 346Q34 397 34 468Q34 552 73 608Q112 663 174 690Q237 717 307 717Q385 717 438 687Q492 657 524 606Q557 554 572 490Q586 425 586 355Q586 282 570 216Q554 151 520 100Q486 50 430 21Q375 -8 295 -8ZM302 388Q337 388 356 402Q376 417 384 437Q392 457 391 473Q391 499 379 516Q367 534 347 544Q327 553 302 553Q272 553 252 541Q232 529 222 510Q212 491 212 471Q212 440 234 414Q256 388 302 388Z", [34, -8, 586, 717], 622],
};
const TOP = 717, FOOT = -8; // highest and lowest point of the digits

type Point = [number, number];
type Span = [number, number];
/** What one brick is worth: `step` units each, or `many` bricks for one unit when there is little data. */
export type Worth = { step: number; many: number; exact: boolean };
type Piece = { r: number; h: number; top: number; end: [boolean, boolean]; e: [number, number, number][]; lo: number[]; hi: number[]; in: [boolean, boolean]; area: number; n: number };
type Cloth = { rows: number; each: Piece[][]; score: number };
export type Brick = { pts: Point[]; cx: number; cy: number; w: number; h: number; g: number; col: number; lang: number; k: number; of: number };
export type Placed = { c: string; x: number; cloth: Piece[] };
export type Layout = { bricks: Brick[]; placed: Placed[]; f: number; height: number; width: number; digits: string[] };

const MOST = 380, LEAST = 80; // bricks in one number: more are too small to count, fewer cannot fill the digits
const STEPS = Array.from({ length: 10 }, (_, p) => [1, 2, 5].map((n) => n * 10 ** p)).flat();

const added = (amounts: number[]) => amounts.reduce((a, b) => a + b, 0);
// A long total has more digits to fill
const fits = (sum: number, step: number) => sum / step <= MOST && sum / step >= Math.max(LEAST, 13 * String(sum).length);

/** The smallest round amount that gives every language a whole number of bricks and keeps them large enough to count.
 *  Two kinds counted in the same unit take the same step when both can, so that their rows compare. */
export function worthOf(amounts: number[], alike: number[] = []): Worth {
  const sum = added(amounts);
  if (sum < LEAST) return { step: 1, many: [2, 4, 5, 10, 20, 50, 100].find((m) => sum * m >= LEAST) ?? 100, exact: true };
  const own = STEPS.filter((s) => fits(sum, s)), both = own.filter((s) => fits(added(alike), s)), all = both.length ? [...amounts, ...alike] : amounts;
  const steps = both.length ? both : own, step = steps.find((s) => all.every((v) => v % s === 0)) ?? steps[0];
  return { step, many: 1, exact: amounts.every((v) => v % step === 0) };
}
export const bricksOf = (amount: number, { step, many }: Worth) => (amount ? Math.max(1, Math.round((amount * many) / step)) : 0);

/* ---------- A digit cut into rows, each row into bricks ---------- */
const tokens = (ch: string) => GLYPHS[ch][0].match(/[MLHVQZ]|-?\d+/g) ?? [];
const outlines: Record<string, [number, number, number, number][]> = {};
function outline(ch: string) {
  if (outlines[ch]) return outlines[ch];
  const t = tokens(ch), edges: [number, number, number, number][] = [];
  let i = 0, x = 0, y = 0, sx = 0, sy = 0, cmd = '';
  const to = (nx: number, ny: number) => { if (ny !== y) edges.push([x, y, nx, ny]); x = nx; y = ny; };
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) cmd = t[i++];
    if (cmd === 'Z') { to(sx, sy); continue; }
    if (cmd === 'M') { x = sx = +t[i++]; y = sy = +t[i++]; cmd = 'L'; }
    else if (cmd === 'L') { const nx = +t[i++]; to(nx, +t[i++]); }
    else if (cmd === 'H') x = +t[i++];
    else if (cmd === 'V') to(x, +t[i++]);
    else { // Q
      const [cx, cy, ex, ey] = t.slice(i, i + 4).map(Number), ox = x, oy = y;
      i += 4;
      for (let s = 1; s <= 8; s++) { const u = s / 8, v = 1 - u; to(v * v * ox + 2 * u * v * cx + u * u * ex, v * v * oy + 2 * u * v * cy + u * u * ey); }
    }
  }
  return (outlines[ch] = edges);
}
function spansAt(ch: string, y: number): Span[] {
  const hits: Point[] = [];
  for (const [x0, y0, x1, y1] of outline(ch)) if ((y0 <= y) !== (y1 <= y)) hits.push([x0 + ((x1 - x0) * (y - y0)) / (y1 - y0), y1 > y0 ? 1 : -1]);
  hits.sort((a, b) => a[0] - b[0]);
  const out: Span[] = [];
  let w = 0, from = 0;
  for (const [x, d] of hits) { if (!w) from = x; w += d; if (!w && x - from > 0.5) out.push([from, x]); }
  return out;
}
// Rows are even, but one of their edges always falls on each straight horizontal edge of the digit (the bar of the 4, the foot of the 2)
function rowEdges(ch: string, rows: number): number[] {
  const h = (TOP - FOOT) / rows, t = tokens(ch), fixed = [TOP], flat: number[] = [];
  let x = 0, y = 0;
  for (let i = 0, cmd = ''; i < t.length;) {
    if (/[A-Z]/.test(t[i])) { cmd = t[i++]; continue; }
    if (cmd === 'H') { const nx = +t[i++]; if (Math.abs(nx - x) > 60) flat.push(y); x = nx; }
    else if (cmd === 'V') y = +t[i++];
    else { if (cmd === 'Q') i += 2; x = +t[i++]; y = +t[i++]; }
  }
  [...new Set(flat)].sort((a, b) => b - a).forEach((v) => { if (fixed[fixed.length - 1] - v > h * 0.62 && v - FOOT > h * 0.62) fixed.push(v); });
  fixed.push(FOOT);
  const out = [TOP];
  for (let i = 1; i < fixed.length; i++) { const a = fixed[i - 1], b = fixed[i], n = Math.max(1, Math.round((a - b) / h)); for (let j = 1; j <= n; j++) out.push(a + ((b - a) * j) / n); }
  return out;
}
const LINES = 27; // each row is measured along this many lines
const OVER = 16;  // the outer bricks run past the outline by this much; the exact outline then cuts them
const nearest = (list: (number | null)[]) => list.map((v, i) => { for (let d = 0; v == null && d < list.length; d++) v = list[i - d] ?? list[i + d] ?? null; return v ?? 0; });

// The pieces of cloth of one digit: for each row, spans whose left and right edges follow the outline
const cuts: Record<string, Piece[]> = {};
function pieces(ch: string, rows: number): Piece[] {
  return (cuts[`${ch}|${rows}`] ??= cutInRows(ch, rows)).map((p) => ({ ...p }));
}
function cutInRows(ch: string, rows: number): Piece[] {
  const out: Piece[] = [], ys = rowEdges(ch, rows);
  for (let r = 0; r < ys.length - 1; r++) {
    const h = ys[r] - ys[r + 1], lines = Array.from({ length: LINES }, (_, k) => { const u = (k + 0.5) / LINES; return { u, spans: spansAt(ch, ys[r] - u * h) }; });
    const tally: Record<number, number> = {};
    lines.forEach((l) => { tally[l.spans.length] = (tally[l.spans.length] ?? 0) + 1; });
    const count = Math.max(0, ...Object.keys(tally).map(Number).filter((n) => tally[n] >= LINES * 0.22));
    if (!count) continue;
    const same = lines.filter((l) => l.spans.length === count), ref = same[same.length >> 1].spans;
    const edge: [number, number, number][][] = ref.map(() => []), wall: (number | null)[][] = [...ref, 0].map(() => []); // wall: where the ground of one piece ends and the next begins
    lines.forEach((l, li) => {
      const got: ([number, number, number] | null)[] = ref.map(() => null);
      for (const [a, b] of l.spans) {
        let under = ref.map((_, i) => i).filter((i) => Math.min(b, ref[i][1]) - Math.max(a, ref[i][0]) > 4);
        if (!under.length) { const far = (i: number) => Math.max(ref[i][0] - b, a - ref[i][1]); under = [ref.map((_, i) => i).sort((p, q) => far(p) - far(q))[0]]; }
        under.forEach((i, n) => {
          const x0 = n ? (ref[under[n - 1]][1] + ref[i][0]) / 2 : a, x1 = n < under.length - 1 ? (ref[i][1] + ref[under[n + 1]][0]) / 2 : b, had = got[i];
          if (x1 > x0) got[i] = had ? [Math.min(had[0], x0), Math.max(had[1], x1), 0] : [x0, x1, +(n > 0)];
        });
      }
      got.forEach((g, i) => {
        if (g) edge[i].push([l.u, g[0], g[1]]);
        const before = i ? got[i - 1] : null;
        wall[i][li] = i ? (g && before && !g[2] ? (before[1] + g[0]) / 2 : null) : g ? g[0] - OVER : null;
      });
      const last = got[count - 1];
      wall[count][li] = last ? last[1] + OVER : null;
    });
    const walls = wall.map(nearest);
    edge.forEach((e, i) => { if (e.length > 1) out.push({ r, h, top: ys[r], end: [!r, r === ys.length - 2], e, lo: walls[i], hi: walls[i + 1], in: [i > 0, i < count - 1], area: (e.reduce((s, p) => s + p[2] - p[1], 0) / LINES) * h, n: 1 }); });
  }
  return out;
}
// Share exactly `total` bricks among the pieces so that their widths differ as little as possible
function share(list: Piece[], total: number) {
  list.forEach((p) => { p.n = 1; });
  for (let left = total - list.length; left > 0; left--) {
    let best = list[0], top = -1;
    for (const p of list) { const v = (p.area * p.area) / (p.n * (p.n + 1)); if (v > top) { top = v; best = p; } }
    best.n++;
  }
}
const cache: Record<string, Cloth> = {};
function weave(text: string, total: number): Cloth {
  const id = `${text}|${total}`;
  if (cache[id]) return cache[id];
  const chars = text.replace(/\D/g, '').split('');
  // Bricks look best about one and a half times as wide as high. We try the rows around that, and fewer when they do not all fit
  const surface = chars.flatMap((c) => pieces(c, 12)).reduce((s, p) => s + p.area, 0), ideal = Math.round((TOP - FOOT) / Math.sqrt(surface / total / 1.55));
  const most = Math.max(7, Math.min(24, ideal + 3));
  let best: Cloth | null = null;
  for (let rows = Math.max(7, Math.min(24, ideal) - 3); rows <= most; rows++) {
    const each = chars.map((c) => pieces(c, rows)), list = each.flat();
    if (list.length > total && best) continue;
    if (list.length > total) break;
    share(list, total);
    const area = list.reduce((s, p) => s + p.area, 0) / total, h = (TOP - FOOT) / rows;
    const spread = Math.sqrt(list.reduce((s, p) => s + p.n * Math.log(p.area / p.n / area) ** 2, 0) / total);
    const score = spread + 0.45 * Math.abs(Math.log(area / h / h / 1.55));
    if (!best || score < best.score) best = { score, rows, each: each.map((l) => l.map((p) => ({ ...p }))) };
  }
  if (!best) throw new Error(`${total} bricks cannot fill ${text}`);
  return (cache[id] = best);
}

const P = 9; // points on each side of a brick
/** The number, `total`, made of `counts` bricks per language. `cap`: greatest height of the digits. `side`: room kept at the right for the unit. */
export function layout(total: number, counts: number[], width: number, cap: number, side = 0, seam?: number): Layout {
  const text = String(total).replace(/\B(?=(\d{3})+(?!\d))/g, ' '), cloth = weave(text, counts.reduce((a, b) => a + b, 0));
  const placed: Placed[] = [];
  let di = 0, pen = 0, wide = 0; // the digits, in font units
  text.split('').forEach((c, i) => {
    if (c === ' ') { pen += 105; return; }
    const [, box, adv] = GLYPHS[c];
    if (!i) pen = -box[0];
    placed.push({ c, x: pen, cloth: cloth.each[di++] });
    wide = pen + box[2];
    pen += adv - 22;
  });
  const f = Math.min((width - side) / wide, cap / (TOP - FOOT)), height = (TOP - FOOT) * f;
  const gap = seam ?? Math.max(0.7, Math.min(2.4, (height / cloth.rows) * 0.085)), Y = (y: number) => (TOP - y) * f;
  const bricks: Brick[] = [];
  placed.forEach((g, gi) => {
    const X = (x: number) => (g.x + x) * f;
    for (const p of g.cloth) {
      const lean = (p.r % 2 ? 1 : -1) * 0.42 * (p.h / (p.area / p.h / p.n)) * 0.9, y0 = Y(p.top), tall = p.h * f;
      // the seams between bricks are straight: they follow the general slope of the piece, and only the exact outline of the digit cuts the outer bricks
      const mean = (k: number) => p.e.reduce((t, q) => t + q[k], 0) / p.e.length, um = mean(0), uu = p.e.reduce((t, q) => t + (q[0] - um) ** 2, 0) || 1;
      const line = (k: number) => { const m = mean(k), slope = p.e.reduce((t, q) => t + (q[0] - um) * (q[k] - m), 0) / uu; return (u: number) => m + slope * (u - um); };
      const side0 = line(1), side1 = line(2), cut = (k: number, u: number) => { const a = side0(u); return X(a + ((side1(u) - a) * (k + lean * (u - 0.5))) / p.n); };
      const wall = (list: number[], u: number) => { const q = Math.max(0, Math.min(LINES - 1, u * LINES - 0.5)), i = Math.min(LINES - 2, Math.floor(q)); return X(list[i] + (list[i + 1] - list[i]) * (q - i)); };
      const from = y0 + (p.end[0] ? -2 : gap / 2), to = y0 + tall + (p.end[1] ? 2 : -gap / 2);
      for (let j = 0; j < p.n; j++) {
        const L: Point[] = [], R: Point[] = [];
        for (let s = 0; s < P; s++) {
          const u = s / (P - 1), y = from + (to - from) * u, lo = wall(p.lo, u) + (p.in[0] ? gap / 2 : 0), hi = wall(p.hi, u) - (p.in[1] ? gap / 2 : 0);
          const a = j ? Math.min(hi, Math.max(lo, cut(j, u) + gap / 2)) : lo, b = Math.max(a, j < p.n - 1 ? Math.min(hi, cut(j + 1, u) - gap / 2) : hi);
          L.push([a, y]);
          R.push([b, y]);
        }
        let sx = 0, sy = 0, sw = 0; // centre of the part that shows
        for (const [u, x0, x1] of p.e) {
          const a = Math.max(X(x0), j ? cut(j, u) : -1e9), b = Math.min(X(x1), j < p.n - 1 ? cut(j + 1, u) : 1e9), w = Math.max(0, b - a) + 1e-4;
          sx += (w * (a + b)) / 2; sy += w * (y0 + u * tall); sw += w;
        }
        bricks.push({ pts: [...L, ...R.reverse()], cx: sx / sw, cy: sy / sw, w: (p.area / p.h / p.n) * f, h: (tall * p.e.length) / LINES, g: gi, col: 0, lang: 0, k: 0, of: 0 });
      }
    }
  });
  // the languages follow one another from left to right, each one a strip of the cloth
  const unit = Math.sqrt(bricks.reduce((t, b) => t + b.w * b.w, 0) / bricks.length), left: Record<number, number> = {};
  bricks.forEach((b) => { left[b.g] = Math.min(left[b.g] ?? 1e9, b.cx); });
  bricks.forEach((b) => { b.col = Math.round((b.cx - left[b.g]) / unit); });
  bricks.sort((a, b) => a.g - b.g || a.col - b.col || a.cy - b.cy);
  let n = 0;
  counts.forEach((count, lang) => bricks.slice(n, (n += count)).forEach((b, k) => { b.lang = lang; b.k = k; b.of = count; }));
  return { bricks, placed, f, height, width: wide * f, digits: placed.map((g) => `translate(${(g.x * f).toFixed(3)} ${(TOP * f).toFixed(3)}) scale(${f} ${-f})`) };
}

/** Where the threads of each language leave the cloth: the lowest edge of the number, wherever the lowest brick is its own. */
export function hems(next: Layout, languages: number): Point[][] {
  const out: Point[][] = Array.from({ length: languages }, () => []);
  next.placed.forEach((g, gi) => {
    const scan = Array.from({ length: 182 }, (_, i): [number, Span[]] => [FOOT + 2 + i * 4, spansAt(g.c, FOOT + 2 + i * 4)]), own = next.bricks.filter((b) => b.g === gi), [x0, , x1] = GLYPHS[g.c][1];
    for (let x = x0 + 6; x < x1 - 6; x += 4) {
      const hit = scan.find(([, s]) => s.some(([a, b]) => x > a && x < b));
      if (!hit) continue;
      const X = (g.x + x) * next.f, y = (TOP - hit[0]) * next.f, up = y - 4;
      const b = own.find(({ pts }) => {
        if (up < pts[0][1] - 2 || up > pts[P - 1][1] + 2) return false;
        const s = Math.max(0, Math.min(P - 1, Math.round(((up - pts[0][1]) / (pts[P - 1][1] - pts[0][1])) * (P - 1))));
        return X >= pts[s][0] - 1.5 && X <= pts[2 * P - 1 - s][0] + 1.5;
      });
      if (b) out[b.lang].push([X, y]);
    }
  });
  out.forEach((list, i) => {
    const low = list.length ? null : next.bricks.filter((b) => b.lang === i).sort((a, b) => b.cy - a.cy)[0];
    if (low) list.push([low.cx - low.w * 0.3, low.cy], [low.cx, low.cy], [low.cx + low.w * 0.3, low.cy]);
  });
  return out;
}
export const shape = (pts: Point[]) => `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}Z`;
export const outlineOf = (digit: string) => GLYPHS[digit][0];

/* ---------- The signs of the languages, as the Ndop cloth leaves them white. Drawn around 0,0 in a box w x h ---------- */
export const MOTIFS = 8;
export function motif(kind: number, w: number, h: number): string {
  const a = w / 2, b = h / 2, r = Math.min(a, b), n = (v: number) => v.toFixed(2);
  const box = (x: number, y: number, p: number, q: number) => `M${n(x - p)} ${n(y - q)}H${n(x + p)}V${n(y + q)}H${n(x - p)}Z`;
  const diamond = (x: number, y: number, p: number, q: number) => `M${n(x - p)} ${n(y)}L${n(x)} ${n(y - q)}L${n(x + p)} ${n(y)}L${n(x)} ${n(y + q)}Z`;
  const slash = (x: number) => `M${n(x - r * 0.75)} ${n(b)}L${n(x + r * 0.15)} ${n(-b)}H${n(x + r * 0.75)}L${n(x - r * 0.15)} ${n(b)}Z`;
  return [
    () => `M${n(-a)} 0Q0 ${n(-b * 1.6)} ${n(a)} 0Q0 ${n(b * 1.6)} ${n(-a)} 0Z`,               // eye
    () => diamond(0, 0, r * 1.15, r * 1.05),                                                   // lozenge
    () => box(0, 0, r * 1.05, r * 0.28) + box(0, -r * 0.64, r * 0.28, r * 0.36) + box(0, r * 0.64, r * 0.28, r * 0.36), // cross
    () => box(0, -b * 0.55, a * 0.9, b * 0.27) + box(0, b * 0.55, a * 0.9, b * 0.27),          // two threads
    () => slash(-a * 0.45) + slash(a * 0.45),                                                  // slanted stripes
    () => `M${n(-r * 1.3)} ${n(-r)}L${n(r * 1.3)} ${n(r)}V${n(-r)}L${n(-r * 1.3)} ${n(r)}Z`,   // two triangles, tip to tip
    () => box(0, 0, r * 0.62, r * 0.62),                                                       // square
    () => diamond(-a * 0.55, 0, r * 0.62, r * 0.7) + diamond(a * 0.55, 0, r * 0.62, r * 0.7),  // two lozenges
  ][kind % MOTIFS]();
}
