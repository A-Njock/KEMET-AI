import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isFigure, isGroup, tableAt, textAndTables } from '../src/lib/tables.ts';

test('a law without a table is given as it stands', () => {
  const text = '(1) Le taux est de 25 %.\n\n(2) Voir a | b.';
  assert.deepEqual(textAndTables(text), [text]);
});

test('a table comes between the sentences around it', () => {
  const parts = textAndTables('Tarifs :\n\n| Cl. | Montant |\n|---|---|\n| 1 | 20 000 |\n| 2 |  |\n\n(4) Suite.');
  assert.equal(parts.length, 3);
  assert.deepEqual((parts[1] as { rows: string[][] }).rows, [['1', '20 000'], ['2', '']]);
});

test('headings printed under one title are grouped again', () => {
  const found = tableAt(['| N° | SECTION | SECTION | TOTAL / 2026 | TOTAL / 2027 | AE / an |', '|---|---|---|---|---|---|', '| 1 | 2 | 3 | 4 | 5 | 6 |'], 0);
  assert.deepEqual(found?.table.head, [
    [{ text: 'N°', cols: 1, rows: 2 }, { text: 'SECTION', cols: 2, rows: 2 }, { text: 'TOTAL', cols: 2, rows: 1 }, { text: 'AE / an', cols: 1, rows: 2 }],
    [{ text: '2026', cols: 1, rows: 1 }, { text: '2027', cols: 1, rows: 1 }],
  ]);
});

test('three levels of headings', () => {
  const head = tableAt(['| P / CODE | I / REF / Année | I / REF / Valeur | I / Résultat |', '|---|---|---|---|'], 0)?.table.head;
  assert.deepEqual(head?.map((row) => row.map((cell) => [cell.text, cell.cols, cell.rows])), [
    [['P / CODE', 1, 3], ['I', 3, 1]], [['REF', 2, 1], ['Résultat', 1, 2]], [['Année', 1, 1], ['Valeur', 1, 1]]]);
});

test('figures and the rows that name a group are recognised', () => {
  for (const cell of ['12,5%', '- 113 300 000 000', '100 000 FCFA', '0']) assert.ok(isFigure(cell), cell);
  for (const cell of ['Article 5', '', 'Inférieur à 500 000', '3209.90 et 3210']) assert.ok(!isFigure(cell), cell);
  assert.ok(isGroup(['', 'SECTION 08 - JUSTICE', '91 930 632']) && isGroup(['FONDS DE LA FAUNE', '900']));
  assert.ok(!isGroup(['711', 'IMPOTS', '3', '4']) && !isGroup(['Reports (solde)', '5']));
});
