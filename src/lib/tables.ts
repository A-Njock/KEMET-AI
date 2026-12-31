// The tables of the laws (rates, tariffs, budgets) arrive as text, one line per row, cells between bars. This file reads
// them back with the grouped headings of the printed page; components/LawText.tsx draws them. Author: A.Njock

export interface HeadCell { text: string; cols: number; rows: number }
export interface TextTable { head: HeadCell[][]; rows: string[][] }

const RULE = /^\|(?:\s*:?-{3,}:?\s*\|)+$/;
const cells = (line: string) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim());

/** "TOTAL / 2026" and "TOTAL / 2027" side by side stand under one heading, "TOTAL". */
function headings(titles: string[]): HeadCell[][] {
  const found: (HeadCell & { depth: number; leaf: boolean })[] = [];
  const paths = titles.map((title) => title.split(' / '));
  const read = (from: number, to: number, depth: number) => {
    for (let i = from, end; i < to; i = end) {
      const same = (j: number) => paths[j][depth] !== undefined && paths[j][depth] === paths[i][depth];
      for (end = i + 1; end < to && same(end);) end++;
      const alike = paths.slice(i, end).every((path) => path.join(' / ') === paths[i].join(' / '));
      const leaf = alike || paths.slice(i, end).some((path) => path.length === depth + 1);
      if (leaf && !alike) end = i + 1;
      found.push({ text: leaf ? paths[i].slice(depth).join(' / ') : paths[i][depth], cols: end - i, rows: 1, depth, leaf });
      if (!leaf) read(i, end, depth + 1);
    }
  };
  read(0, titles.length, 0);
  const deep = Math.max(...found.map((cell) => cell.depth)) + 1;
  return Array.from({ length: deep }, (_, depth) => found.filter((cell) => cell.depth === depth)
    .map(({ text, cols, leaf }) => ({ text, cols, rows: leaf ? deep - depth : 1 })));
}

/** The table that starts on line `at`, and the line that follows it; null when there is none. */
export function tableAt(lines: string[], at: number): { table: TextTable; end: number } | null {
  if (!lines[at]?.trim().startsWith('|') || !RULE.test(lines[at + 1]?.trim() ?? '')) return null;
  const titles = cells(lines[at]);
  const rows: string[][] = [];
  let end = at + 2;
  for (; end < lines.length && lines[end].trim().startsWith('|'); end++) rows.push(cells(lines[end]));
  return { table: { head: headings(titles), rows }, end };
}

/** A figure: "12,5%", "- 113 300 000 000", "100 000 FCFA". */
export const isFigure = (cell: string) => /^[-+]?\s*\d[\d\s.,]*(?:%|F ?CFA)?$/.test(cell);

/** A row that names the ones below it: capitals, and no code in front. */
export const isGroup = (row: string[]) => {
  const name = row.find(Boolean) ?? '';
  return (!row[0] || row.length < 4) && /[A-ZÀ-Ý]{4}/.test(name) && name === name.toUpperCase();
};

/** A text cut into paragraphs and tables, in order. */
export function textAndTables(text: string): (string | TextTable)[] {
  const lines = text.split('\n');
  const out: (string | TextTable)[] = [];
  let plain: string[] = [];
  const close = () => {
    const said = plain.join('\n').trim();
    if (said) out.push(said);
    plain = [];
  };
  for (let i = 0; i < lines.length;) {
    const found = tableAt(lines, i);
    if (found) { close(); out.push(found.table); i = found.end; } else plain.push(lines[i++]);
  }
  close();
  return out;
}
