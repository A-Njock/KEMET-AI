// The woven number of the AI labs page. The total is drawn as a cloth: one brick is a stated amount, one colour and one Ndop
// sign a language. The threads of each language run down to its name; the chosen one opens its sheet.
// The amounts come from admin/donnees/catalogue.ini, through src/lib/catalogue.ts.
// Author: A.Njock
import type { Drawing } from '../lib/catalogue';
import { EMAIL } from '../lib/contact';
import { bricksOf, hems, layout, motif, outlineOf, shape, worthOf, type Brick, type Layout } from './cloth';

// One colour per language, in the order of the file. Neighbours are kept far apart in tone
const DYES = ['#19404d', '#cf6f78', '#5f4864', '#386676', '#d3a57d', '#7a657e', '#5b6f86', '#a3414f'];
const DARK = '#0d2630', WHITE = '#ffffff';
const WORDS = {
  fr: { kinds: 'Type de données', languages: 'Langues', order: 'Sur commande', ask: 'Demander un échantillon', buy: 'Commander ces données', askFor: 'Demande d’échantillon', buyFor: 'Commande de données', colon: '\u00a0:', about: 'environ ', brick: 'brique', bricks: 'briques', in: 'en', drawn: 'dessinées avec', by: 'briques colorées par langue', thousand: '\u00a0k', million: '\u00a0M', point: ',' },
  en: { kinds: 'Type of data', languages: 'Languages', order: 'On request', ask: 'Ask for a sample', buy: 'Order this data', askFor: 'Sample request', buyFor: 'Data order', colon: ':', about: 'about ', brick: 'brick', bricks: 'bricks', in: 'in', drawn: 'drawn with', by: 'bricks coloured by language', thousand: 'k', million: 'M', point: '.' },
};

const luminance = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const onWhite = (hex: string) => 1.05 / (luminance(hex) + 0.05);
const INKS = DYES.map((dye, motif) => ({
  dye, motif,
  on: onWhite(dye) >= 4.5 ? WHITE : DARK,   // words on the dye
  sign: onWhite(dye) >= 3 ? WHITE : DARK,   // sign on the dye: white, dark on the sand cloth, as on the band of the site
}));
type Ink = (typeof INKS)[number];

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag: string, attrs: Record<string, string | number> = {}) => { const e = document.createElementNS(NS, tag) as SVGElement; for (const k in attrs) e.setAttribute(k, String(attrs[k])); return e; };
const box = (name: string, attrs: Record<string, string> = {}) => { const e = document.createElement('div'); e.className = name; for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const text = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// Room for each part of the drawing: seam between languages, labels at the left, height of the digits and of the threads, and room for the unit.
// Same limits as in styles.css
const narrow = () => matchMedia('(max-width: 859px)').matches;
const room = () => matchMedia('(max-width: 719px)').matches ? { seam: 3, labels: 0, high: 170, warp: 62, side: 0 }
  : narrow() ? { seam: 5, labels: 0, high: 200, warp: 66, side: 0 }
  : matchMedia('(max-width: 1079px)').matches ? { seam: 6, labels: 96, high: 268, warp: 70, side: 168 }
  : { seam: 8, labels: 124, high: 268, warp: 74, side: 178 };

/** Draws the cloth in a section written by catalogueHtml. Returns what to call when the page goes away. */
export function drawCatalogue(section: HTMLElement): () => void {
  const data = JSON.parse(section.dataset.catalogue ?? '') as Drawing, root = section.querySelector<HTMLElement>('.wv-drawing');
  if (!root || !data.kinds.length) return () => {};
  const w = WORDS[data.lang], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const langs = data.languages.map((l, i) => ({ ...l, i, ink: INKS[i % INKS.length] as Ink }));
  const kinds = data.kinds.map((k, i) => {
    const amounts = langs.map((l) => l.amounts[i]), twin = data.kinds.findIndex((o, j) => j !== i && o.many === k.many), worth = worthOf(amounts, langs.map((l) => l.amounts[twin] ?? 0));
    return { ...k, i, worth, total: amounts.reduce((a, b) => a + b, 0), most: Math.max(...amounts), counts: amounts.map((a) => bricksOf(a, worth)) };
  });
  type Kind = (typeof kinds)[number];
  type Language = (typeof langs)[number];
  let kind = kinds[0], open = langs.find((l) => l.amounts[0]) ?? langs[0];

  /* ---------- Numbers in words ---------- */
  const grouped = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, data.lang === 'fr' ? '\u00a0' : ',');
  const amount = (n: number, k: Kind) => (k.id === 'voix' ? `${grouped(n)}\u00a0h` : `${grouped(n)}\u00a0${n > 1 ? k.many : k.one}`);
  // Under a name there is room for four digits on a phone, six on a computer
  const tight = (n: number, k: Kind) => {
    const cut = (by: number, sign: string) => `${String(Math.round((n / by) * (n < by * 10 ? 10 : 1)) / (n < by * 10 ? 10 : 1)).replace('.', w.point)}${sign}`;
    if (k.id === 'voix' && n >= 1e3 && n < 1e4 && narrow()) return grouped(n);
    return n >= 1e6 ? cut(1e6, w.million) : n >= 1e4 && narrow() ? cut(1e3, w.thousand) : k.id === 'voix' ? amount(n, k) : grouped(n);
  };
  const worth = (k: Kind) => (k.worth.many > 1 ? `${k.worth.many}\u00a0${w.bricks} = 1\u00a0${k.one}` : `1\u00a0${w.brick} = ${k.worth.exact ? '' : w.about}${grouped(k.worth.step)}\u00a0${k.worth.step > 1 ? k.many : k.one}`);
  const mail = (subject: string) => text(`mailto:${EMAIL}?subject=${encodeURIComponent(subject)}`);

  /* ---------- The places of the drawing ---------- */
  const tabs = box('wv-kinds', { role: 'group', 'aria-label': w.kinds }), stage = box('wv-stage'), cat = box('wv-cat'), heads = box('wv-heads', { 'aria-hidden': 'true' });
  const names = box('wv-names', { role: 'group', 'aria-label': w.languages }), sheet = box('wv-sheet'), said = box('wv-said', { 'aria-live': 'polite' });
  cat.append(heads, names);
  // one column for each kind, two when four stand on a phone; in the sheet both halves keep the same lines
  const columns = () => (narrow() && kinds.length === 4 ? 2 : kinds.length);
  root.toggleAttribute('data-three', kinds.length === 3);
  root.style.setProperty('--kinds', String(kinds.length));
  root.style.setProperty('--few', String(kinds.length === 4 ? 2 : kinds.length));
  root.style.setProperty('--rows', String(Math.max(kinds.length, ...langs.map((l) => l.promises.length))));
  root.replaceChildren(tabs, stage, cat, sheet, said);

  const brickIcon = (wide: number, high: number, { dye, sign, motif: m }: Ink) => `<svg width="${wide}" height="${high}" viewBox="0 0 ${wide} ${high}" aria-hidden="true"><path fill="${dye}" d="M0 0H${wide - 5}L${wide} ${high}H5Z"/><path fill="${sign}" transform="translate(${wide / 2} ${high / 2})" d="${motif(m, wide * 0.5, high * 0.5)}"/></svg>`;
  const cloth = (m: number, ink: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" width="18" height="13"><path fill="${ink}" transform="translate(9 6.5)" d="${motif(m, 12, 7)}"/></svg>`)}")`;
  // One clip per digit: its exact outline
  const cutter = (into: SVGElement, next: Layout, id: string) => {
    const defs = svg('defs');
    into.append(defs);
    return next.digits.map((place, i) => {
      const clip = svg('clipPath', { id: `${id}${i}` });
      clip.append(svg('path', { d: outlineOf(next.placed[i].c), transform: place }));
      defs.append(clip);
      return svg('g', { 'clip-path': `url(#${id}${i})` });
    });
  };

  /* ---------- The large number and its threads ---------- */
  type Drawn = Brick & { path: SVGElement; sign: SVGElement; from: Brick['pts'] };
  let bricks: Drawn[] = [], shown: Kind | null = null, frame = 0, settle = 0;

  function draw() {
    const width = stage.clientWidth, first = !shown, { seam, labels, high, warp, side } = room();
    if (!width) return;
    const tall = Math.min(high, (width - side) / 2.44), next = layout(kind.total, kind.counts, width, tall, side);
    // the names stay where they are when the number changes: a shorter number gets longer threads
    const height = Math.round(tall + warp), pic = svg('svg', { viewBox: `0 0 ${width} ${height}`, height, role: 'img', 'aria-label': `${amount(kind.total, kind)}, ${w.drawn} ${next.bricks.length} ${w.by}` });
    cat.style.setProperty('--labels', `${labels}px`);
    cat.style.setProperty('--seam', `${seam}px`);
    if (first) pic.classList.add('wv-first');

    // threads from each language's strip of the number down to its name, one for every four bricks
    const col = (width - labels + seam) / langs.length, foot = height + 1, bend = next.height - 4, m1 = bend + (foot - bend) * 0.42, m2 = foot - (foot - bend) * 0.42;
    hems(next, langs.length).forEach((hem, i) => {
      if (!hem.length) return;
      const g = svg('g', { class: 'wv-warp', 'data-l': i }), count = Math.max(2, Math.round(kind.counts[i] / 4));
      for (let t = 0; t < count; t++) {
        const u = (t + 0.5) / count, q = u * (hem.length - 1), a = hem[Math.floor(q)], b = hem[Math.ceil(q)], x = (a[0] + (b[0] - a[0]) * (q % 1)).toFixed(1), z = (labels + col * i + (col - seam) * u).toFixed(1);
        g.append(svg('path', { d: `M${x} ${Math.min(Math.max(a[1], b[1]) - 5, bend).toFixed(1)}V${bend.toFixed(1)}C${x} ${m1.toFixed(1)} ${z} ${m2.toFixed(1)} ${z} ${foot}`, stroke: langs[i].ink.dye }));
      }
      pic.append(g);
    });

    // each new brick starts from a brick of the same language, so the same threads make the next number
    const old: Record<number, Drawn[]> = {};
    bricks.forEach((b) => (old[b.lang] ??= []).push(b));
    const digits = cutter(pic, next, 'wv-digit');
    bricks = next.bricks.map((b) => {
      const was = old[b.lang], g = svg('g', { class: 'wv-brick', 'data-l': b.lang }), { dye, sign: ink, motif: m } = langs[b.lang].ink;
      const path = svg('path', { d: shape(b.pts), fill: dye }), sign = svg('path', { class: 'wv-motif', fill: ink, d: motif(m, b.w * 0.56, b.h * 0.46), transform: `translate(${b.cx.toFixed(1)} ${b.cy.toFixed(1)})` });
      g.append(path, sign);
      g.style.setProperty('--d', `${((b.cx / width) * 0.75).toFixed(3)}s`);
      digits[b.g].append(g);
      return { ...b, path, sign, from: was ? was[Math.floor((b.k * was.length) / b.of)].pts : b.pts.map((): [number, number] => [b.cx, b.cy]) };
    });
    pic.append(...digits);

    const tell = box('wv-tell');
    tell.style.left = `${Math.round(next.width + 28)}px`;
    tell.style.height = `${next.height}px`;
    // the words grow with the room beside a short number, and their longest one always fits beside a long number
    const beside = width - next.width - 28, counted = kind.total > 1 ? kind.counted : kind.one, longest = Math.max(...counted.split(/\s/).map((word) => word.length));
    tell.style.setProperty('--big', `${Math.min(54, Math.max(beside / 7.4, Math.min(32, beside / (longest * 0.52))))}px`);
    tell.innerHTML = `<p class="wv-unit">${counted}</p><p class="wv-key">${brickIcon(38, 22, open.ink)}<b>${worth(kind)}</b></p>`;
    stage.replaceChildren(...(narrow() ? [tell, pic] : [pic, tell]));

    cancelAnimationFrame(frame);
    clearTimeout(settle);
    if (shown && shown !== kind && !calm) move(digits, width);
    else light();
    shown = kind;
  }
  function move(digits: SVGElement[], width: number) {
    const mine = bricks, start = performance.now(), time = 620;
    const end = () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
      mine.forEach((b) => b.path.setAttribute('d', shape(b.pts)));
      digits.forEach((g, i) => g.setAttribute('clip-path', `url(#wv-digit${i})`));
      light();
    };
    const step = (now: number) => {
      let busy = false;
      for (const b of mine) {
        const t = Math.max(0, Math.min(1, (now - start - (b.cx / width) * 220) / time)), e = 1 - (1 - t) ** 3;
        if (t < 1) busy = true;
        b.path.setAttribute('d', shape(b.pts.map((p, i) => [b.from[i][0] + (p[0] - b.from[i][0]) * e, b.from[i][1] + (p[1] - b.from[i][1]) * e])));
      }
      if (busy) frame = requestAnimationFrame(step);
      else end();
    };
    light();
    digits.forEach((g) => g.removeAttribute('clip-path'));
    mine.forEach((b) => { b.sign.style.opacity = '0'; });
    frame = requestAnimationFrame(step);
    settle = window.setTimeout(end, 1000); // a slow or hidden page still ends on the true picture
  }
  // Every language keeps its full dye. The chosen one shows its sign and its threads at full strength
  function light(near = -1) {
    const any = open.amounts[kind.i] > 0, on = (l: number) => l === open.i || l === near;
    for (const b of bricks) b.sign.style.opacity = String(on(b.lang) ? (b.h > 7 ? 1 : 0) : b.h > 11 ? (any ? 0.3 : 0.5) : 0);
    stage.querySelectorAll<SVGElement>('.wv-warp').forEach((g) => { const lit = on(Number(g.dataset.l)); g.style.opacity = lit ? '1' : '.7'; g.style.strokeWidth = lit ? '2.2' : '1.5'; });
  }

  /* ---------- The catalogue and the sheet ---------- */
  kinds.forEach((k) => {
    const b = document.createElement('button'), small = layout(k.total, k.counts, 999, 42, 0, 0.28), pic = svg('svg', { viewBox: `0 0 ${small.width.toFixed(1)} 42`, preserveAspectRatio: 'xMinYMax meet', 'aria-hidden': 'true' });
    const digits = cutter(pic, small, `wv-mini${k.i}-`);
    digits.forEach((g, gi) => langs.forEach((l) => { const own = small.bricks.filter((x) => x.g === gi && x.lang === l.i); if (own.length) g.append(svg('path', { fill: l.ink.dye, d: own.map((x) => shape(x.pts)).join('') })); }));
    pic.append(...digits);
    b.type = 'button';
    b.className = 'wv-kind';
    b.setAttribute('aria-label', `${k.name}${w.colon} ${grouped(k.total)}\u00a0${k.total > 1 ? k.many : k.one}`);
    b.innerHTML = `<span><span class="wv-full">${k.name}</span><span class="wv-brief">${k.short}</span></span>`;
    b.prepend(pic);
    tabs.append(b);
  });
  heads.innerHTML = kinds.map((k) => `<span data-k="${k.i}" style="--k:${k.i}">${k.short}<small>${w.in} ${k.many}</small></span>`).join('');
  names.style.setProperty('--n', String(langs.length));
  names.toggleAttribute('data-gaps', kinds.some((k) => k.counts.includes(0)));
  langs.forEach((l) => {
    const b = document.createElement('button'), { dye, on, sign, motif: m } = l.ink;
    b.type = 'button';
    b.className = 'wv-name';
    for (const [k, v] of Object.entries({ '--c': dye, '--on': on, '--rule': on === WHITE ? 'rgb(255 255 255 / .32)' : 'rgb(13 38 48 / .3)', '--cloth': cloth(m, sign), '--cloth-on': cloth(m, dye) })) b.style.setProperty(k, v);
    b.setAttribute('aria-label', `${l.name}${w.colon} ${kinds.map((k) => `${k.name} ${l.amounts[k.i] ? amount(l.amounts[k.i], k) : w.order.toLowerCase()}`).join(', ')}`);
    names.append(b);
  });
  // Written again when the window changes width: a phone shortens the large amounts
  const fillNames = () => langs.forEach((l) => {
    names.children[l.i].innerHTML = `<b>${text(l.name)}</b>${kinds.map((k) => { const n = l.amounts[k.i]; return `<span class="wv-slot" data-k="${k.i}"${n ? `><em>${tight(n, k)}</em><u style="width:${((n / k.most) * 100).toFixed(2)}%"></u>` : ` data-empty><u>${w.order}</u>`}</span>`; }).join('')}`;
  });
  // A long name is written smaller rather than cut. On a phone it stands upright, in a row 98 px high
  const fitNames = () => names.querySelectorAll<HTMLElement>('.wv-name > b').forEach((b) => {
    b.style.removeProperty('--fit');
    const upright = getComputedStyle(b).writingMode !== 'horizontal-tb', fit = upright ? 94 / b.offsetHeight : b.parentElement!.clientWidth / b.scrollWidth;
    if (fit < 1) b.style.setProperty('--fit', (fit * 0.98).toFixed(3));
  });

  // The same bricks again, laid in four courses, left white on the dyed cloth: for each kind one brick is worth the same as in its number
  const longest = Math.max(...kinds.flatMap((k) => k.counts));
  sheet.style.setProperty('--chars', String(Math.max(...kinds.flatMap((k) => langs.map((l) => amount(l.amounts[k.i], k).length)))));
  function strip(l: Language, k: Kind) {
    const wide = 18, high = 11.5, rows = 4, full = Math.ceil(longest / rows) * wide + wide / 2 + 2;
    let d = '', signs = '';
    for (let i = 0; i < k.counts[l.i]; i++) {
      const r = i % rows, x = Math.floor(i / rows) * wide + (r % 2 ? wide / 2 : 0), y = r * high, q = r % 2 ? 2 : -2;
      d += `M${x + (q < 0 ? 2 : 0)} ${y}h${wide - 1.4}l${q} ${high - 1.4}h${-(wide - 1.4)}Z`;
      signs += `<use href="#wv-sign${k.i}" x="${x + wide / 2 + 0.3}" y="${y + high / 2 - 0.7}"/>`;
    }
    return `<svg viewBox="0 0 ${full} ${rows * high - 1.4}" aria-hidden="true"><defs><path id="wv-sign${k.i}" d="${motif(l.ink.motif, 10, 5.6)}"/></defs><path fill="${l.ink.on}" d="${d}"/><g fill="${l.ink.dye}">${signs}</g></svg>`;
  }
  const mark = () => cat.querySelectorAll<HTMLElement>('[data-k]').forEach((e) => e.toggleAttribute('data-on', Number(e.dataset.k) === kind.i));
  function words() {
    const l = open, { dye, on } = l.ink, held = sheet.contains(document.activeElement);
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === kind.i)));
    [...names.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === l.i)));
    cat.style.setProperty('--tall', kinds.map((k) => (k === kind ? '52px' : '24px')).join(' '));
    mark();
    for (const [k, v] of Object.entries({ '--c': dye, '--on': on, '--c-text': on === WHITE ? dye : WHITE, '--rule': on === WHITE ? 'rgb(255 255 255 / .38)' : 'rgb(13 38 48 / .42)' })) sheet.style.setProperty(k, v);
    const has = kinds.filter((k) => l.amounts[k.i]), wanted = l.amounts[kind.i] ? [kind] : has;
    const ask = has.length ? `<a class="wv-ask" href="${mail(`${w.askFor}${w.colon} ${l.name}, ${wanted.map((k) => k.low).join(', ')}`)}">${w.ask}</a>` : '';
    sheet.innerHTML = `<div class="wv-sheet-head"><h3 class="wv-sheet-name">${text(l.name)} <small>${text(l.region)}</small></h3>${ask}</div>
      <div class="wv-sheet-body"><ul class="wv-lots" role="list">${kinds.map((k) => {
        const n = l.amounts[k.i], on = k === kind;
        return `<li class="wv-lot"${on ? ' data-on' : ''}><button type="button" data-k="${k.i}" aria-pressed="${on}"><span class="wv-lot-name">${k.short}${n ? ` <b>${amount(n, k)}</b> <small>${worth(k)}</small>` : ''}</span> ${n ? strip(l, k) : `<span class="wv-none">${w.order}</span>`}</button>${on && !n ? `<a class="wv-order" href="${mail(`${w.buyFor}${w.colon} ${l.name}, ${k.low}`)}">${w.buy}</a>` : ''}</li>`;
      }).join('')}</ul>
      ${l.promises.length ? `<dl class="wv-promises">${l.promises.map(([name, v]) => `<div class="wv-promise"><dt>${name}</dt><dd>${text(v)}</dd></div>`).join('')}</dl>` : ''}</div>`;
    if (held) sheet.querySelectorAll<HTMLElement>('.wv-lot button')[kind.i]?.focus({ preventScroll: true });
    return held;
  }

  /* ---------- Choosing ---------- */
  // `moved`: the keyboard is already on a button that says the amount, so we do not say it twice
  function choose(l: Language, k: Kind = kind, moved = false) {
    const other = k !== kind;
    open = l;
    kind = k;
    const held = words();
    if (other) draw();
    else { light(); const icon = stage.querySelector('.wv-key svg'); if (icon) icon.outerHTML = brickIcon(38, 22, l.ink); }
    said.textContent = moved || held ? '' : `${l.name}, ${kind.name}${w.colon} ${l.amounts[kind.i] ? amount(l.amounts[kind.i], kind) : w.order.toLowerCase()}`;
  }
  const at = (e: Event, selector: string) => (e.target as Element).closest<HTMLElement>(selector);
  const kindOf = (e: Event) => kinds[Number(at(e, '[data-k]')?.dataset.k)] as Kind | undefined;
  tabs.onclick = (e) => { const b = at(e, '.wv-kind'); if (b) choose(open, kinds[[...tabs.children].indexOf(b)]); };
  heads.onclick = (e) => { const k = kindOf(e); if (k) choose(open, k); };
  names.onclick = (e) => { const b = at(e, '.wv-name'); if (b) choose(langs[[...names.children].indexOf(b)], kindOf(e)); }; // a click on a strip opens that very dataset
  sheet.onclick = (e) => { const k = at(e, '.wv-lot button') && kindOf(e); if (k) choose(open, k); };
  stage.onclick = (e) => { const g = at(e, '.wv-brick'); if (g) choose(langs[Number(g.dataset.l)]); };
  names.onpointerover = (e) => { if (e.pointerType === 'mouse') { const b = at(e, '.wv-name'); light(b ? [...names.children].indexOf(b) : -1); } };
  names.onpointerleave = () => light();
  const turn = <T,>(all: T[], from: number, by: number) => all[(from + by + all.length) % all.length];
  const focus = (list: HTMLElement, i: number) => (list.children[i] as HTMLElement).focus();
  const shortcut = (e: KeyboardEvent) => e.altKey || e.ctrlKey || e.metaKey; // Alt and left arrow is "Back" in a browser
  tabs.onkeydown = (e) => {
    const from = [...tabs.children].indexOf(document.activeElement as Element), row = columns();
    const by = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: row, ArrowUp: -row, Home: -from, End: kinds.length - 1 - from } as Record<string, number>)[e.key];
    if (shortcut(e) || from < 0 || by === undefined || (/Up|Down/.test(e.key) && by % kinds.length === 0)) return; // in a single row, up and down scroll the page
    e.preventDefault();
    const k = turn(kinds, from, by % kinds.length);
    focus(tabs, k.i);
    if (k !== kind) choose(open, k, true);
  };
  // In the catalogue left and right walk the languages, up and down the kinds
  names.onkeydown = (e) => {
    const from = [...names.children].indexOf(document.activeElement as Element), by = ({ ArrowRight: 1, ArrowLeft: -1, Home: -from, End: langs.length - 1 - from } as Record<string, number>)[e.key], other = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (shortcut(e) || from < 0 || (by === undefined && !other)) return;
    e.preventDefault();
    if (other) return choose(langs[from], turn(kinds, kind.i, other));
    const l = turn(langs, from, by);
    focus(names, l.i);
    choose(l, kind, true);
  };

  fillNames();
  words();
  draw();
  fitNames();
  void document.fonts.ready.then(fitNames);
  // A new width, or the stylesheet arriving late: drawn again at the next frame, so that we never resize what is being measured
  let last = stage.clientWidth, asked = 0;
  const again = () => { if (stage.clientWidth === last) return; last = stage.clientWidth; fillNames(); mark(); draw(); fitNames(); };
  const watch = new ResizeObserver(() => { cancelAnimationFrame(asked); asked = requestAnimationFrame(again); });
  watch.observe(stage);
  return () => { watch.disconnect(); cancelAnimationFrame(asked); cancelAnimationFrame(frame); clearTimeout(settle); };
}
