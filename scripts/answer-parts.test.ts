// Tests of the rule that shares a long answer between what stays on screen and what opens on a tap.
// Run: npm test. The sample answers are invented and state no real law. Author: A.Njock
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mend, splitAnswer, asksBack } from '../src/lib/answerParts.ts';

/** A sentence of n words that says nothing, to give an answer its length. */
const filler = (n: number, word = 'mot') => Array.from({ length: n }, (_, i) => `${word}${i + 1}`).join(' ') + '.';
const titles = (split: ReturnType<typeof splitAnswer>) => split!.parts.map((p) => p.title);
const marked = (text: string) => [...text.matchAll(/\b[a-z]+\d+\b/g)].map((m) => m[0]);

test('a short answer is shown whole', () => {
  assert.equal(splitAnswer(`Oui, sous conditions [1].\n\n**Le délai**\n\n${filler(90)}`, true), null);
});

test('an answer with titles keeps its direct answer and folds the rest', () => {
  const split = splitAnswer(
    `Oui, le loueur doit rendre la caution [1].\n\n**Le délai**\n\n${filler(80, 'delai')}\n\n**Les retenues possibles :**\n${filler(80, 'retenue')}`, true);
  assert.equal(split!.essential, 'Oui, le loueur doit rendre la caution [1].');
  assert.deepEqual(titles(split), ['Le délai', 'Les retenues possibles']);
  assert.match(split!.parts[1].text, /^retenue1 /);
});

test('"À retenir" at the end sums up the answer, so it comes first', () => {
  const split = splitAnswer(
    `La caution est une somme gardée par le loueur.\n\n**Le délai**\n\n${filler(160)}\n\n**À retenir :** la caution est rendue sous dix jours [2].`, true);
  assert.match(split!.essential, /^\*\*À retenir :\*\* la caution est rendue sous dix jours \[2\]\.\n\nLa caution est/);
  assert.doesNotMatch(split!.parts[0].text, /À retenir/);
});

test('"À retenir" inside a part shows on screen and stays with its rule', () => {
  const split = splitAnswer(
    `La caution est une somme gardée par le loueur.\n\n**Le délai**\n\n${filler(60)}\n\n**À retenir :** la caution est rendue sous dix jours [2].\n\n**Les retenues**\n\n${filler(90)}`, true);
  assert.match(split!.essential, /par le loueur\.\n\n\*\*À retenir :\*\* la caution est rendue sous dix jours/);
  assert.match(split!.parts[0].text, /\*\*À retenir :\*\* la caution/);
});

test('when nothing on screen rests on an article, the first part stays open', () => {
  const split = splitAnswer(
    `La caution est une somme gardée par le loueur.\n\n**Le délai**\n\nElle est rendue sous dix jours [2]. ${filler(40)}\n\n**Les retenues**\n\n${filler(110)}`, true);
  assert.match(split!.essential, /## Le délai\n\nElle est rendue sous dix jours \[2\]/);
  assert.deepEqual(titles(split), ['Les retenues']);
});

test('a first part that is long stays behind its title', () => {
  const split = splitAnswer(`La caution est une somme gardée par le loueur.\n\n**Le délai**\n\n${filler(130)} [2]\n\n**Les retenues**\n\n${filler(80)}`, true);
  assert.deepEqual(titles(split), ['Le délai', 'Les retenues']);
});

test('a label written twice by the model is mended', () => {
  assert.equal(mend('Oui.\n\n**Key**Key point:** ten days [1].'), 'Oui.\n\n**Key point:** ten days [1].');
  assert.equal(mend('**À retenir :** dix jours. **Key** words.'), '**À retenir :** dix jours. **Key** words.');
});

test('a procedure shows its path and numbers its stages', () => {
  const split = splitAnswer(
    `Ouvrir un étal, c'est vendre au marché.\n\nIl faut trois étapes.\n\n## 1. Demander la place\n\n${filler(60)} [1]\n\n## Étape 2 : Payer le droit\n\n${filler(60)} [2]\n\n**Documents à réunir :** ${filler(20, 'piece')}\n\nLes textes ne donnent pas les frais.`, true);
  assert.equal(split!.essential, "Ouvrir un étal, c'est vendre au marché.\n\nIl faut trois étapes.");
  assert.deepEqual(split!.parts.map((p) => [p.step, p.title]), [[1, 'Demander la place'], [2, 'Payer le droit'], [undefined, 'Documents à réunir']]);
});

test('a told situation opens on what to do first, and ends on "Avant d\'agir"', () => {
  const split = splitAnswer(
    `## Votre situation\n\n${filler(40, 'fait')}\n\n## Ce qu’il faut faire d’abord\n\n**Délais :** ${filler(20, 'urgent')}\n\n**Preuves.** ${filler(20, 'preuve')}\n\n## Vos droits\n\n${filler(90, 'droit')} [3]\n\n## Avant d’agir\n\n${filler(15, 'avis')}`, true);
  assert.match(split!.essential, /^## Ce qu’il faut faire d’abord\n\n\*\*Délais :\*\* urgent1 /);
  assert.match(split!.essential, /preuve20\.$/);
  assert.deepEqual(titles(split), ['Votre situation', 'Vos droits']);
  assert.match(split!.closing, /^## Avant d’agir\n\navis1 /);
});

test('someone in danger sees it even when the answer says so while restating the facts', () => {
  const split = splitAnswer(
    `## Votre situation\n\nVous êtes en danger : appelez les secours. ${filler(20, 'fait')}\n\n## Vos droits\n\n${filler(150, 'droit')} [3]\n\n## Les recours\n\n${filler(80)}`, true);
  assert.match(split!.essential, /Vous êtes en danger/);
});

test('warnings and the missing fact are never folded, wherever they are', () => {
  const split = splitAnswer(
    `Oui [1].\n\n**Le tarif**\n\n${filler(80)}\n\n**À vérifier auprès de la mairie :** un nouveau tarif existe.\n\n**La suite**\n\n${filler(80)}\n\n**Attention :** ne payez rien sans reçu.\n\n${filler(20)}\n\n**Ce qui changerait la réponse :** la commune.\n\n⚠ À vérifier : Article 9 cité(s) dans la réponse.`, true);
  for (const kept of [/À vérifier auprès de la mairie/, /ne payez rien sans reçu/, /la commune\./, /⚠ À vérifier : Article 9/]) assert.match(split!.essential, kept);
  assert.deepEqual(titles(split), ['Le tarif', 'La suite']);
});

test('the missing facts under their own title stay on screen', () => {
  const split = splitAnswer(
    `Oui [1].\n\n## Le tarif\n\n${filler(90)}\n\n## La saison\n\n${filler(90)}\n\n## Ce qui changerait la réponse\n\n- la commune\n- la saison`, true);
  assert.match(split!.essential, /## Ce qui changerait la réponse\n\n- la commune\n- la saison$/);
});

test('a long answer without titles keeps its first paragraphs and folds what follows', () => {
  const split = splitAnswer([filler(30, 'intro'), `${filler(50, 'regle')} [1]`, filler(90, 'suite')].join('\n\n'), true);
  assert.match(split!.essential, /regle50\. \[1\]$/);
  assert.deepEqual(titles(split), ['La suite de la réponse']);
  assert.equal(splitAnswer([filler(30), `${filler(50)} [1]`, filler(90)].join('\n\n'), false)!.parts[0].title, 'The rest of the answer');
});

test('labelled paragraphs serve as titles only when the answer has no others', () => {
  const labelled = splitAnswer(
    `${filler(30)}\n\nOui [1].\n\n**Le vélo est prêté.** ${filler(60)}\n\n**Cas de la panne :** ${filler(60)}`, true);
  assert.deepEqual(titles(labelled), ['Le vélo est prêté', 'Cas de la panne']);
  const under = splitAnswer(
    `${filler(30)}\n\n**Réponse directe :** oui, dans la limite de deux jours, et seulement si le vélo est rendu propre [1].\n\n## Le prêt\n\n${filler(60)}\n\n**Exception :** ${filler(60)}`, true);
  assert.match(under!.essential, /\*\*Réponse directe :\*\* oui/);
  assert.deepEqual(titles(under), ['Le prêt']);
});

test('bold words that start a sentence, or a bold first answer, are not titles', () => {
  const split = splitAnswer(`**Non, le vélo ne peut pas être gardé.** ${filler(20)} [1]\n\n**Le loueur** ${filler(70)}\n\n${filler(80)}`, true);
  assert.match(split!.essential, /^\*\*Non, le vélo ne peut pas être gardé\.\*\*/);
  assert.deepEqual(titles(split), ['La suite de la réponse']);
});

test('a sentence that announces a list keeps its list', () => {
  const list = `- ${filler(40, 'point')}\n- ${filler(40, 'autre')}`;
  const split = splitAnswer(`${filler(60)} [1] Il faut réunir :\n\n${list}\n\n${filler(90, 'suite')}`, true);
  assert.match(split!.essential, /Il faut réunir :\n\n- point1/);
  assert.match(split!.essential, /autre40\.$/);
});

test('an English situation is read the same way', () => {
  const split = splitAnswer(
    `## Your situation\n\n${filler(30)}\n\n## What to do first\n\n${filler(30, 'first')}\n\n## The deposit\n\n${filler(100)} [2]\n\n## Before you act\n\nAsk for advice.`, false);
  assert.match(split!.essential, /^## What to do first\n\nfirst1 /);
  assert.deepEqual(titles(split), ['Your situation', 'The deposit']);
  assert.equal(split!.closing, '## Before you act\n\nAsk for advice.');
});

test('folding a few words is not worth a tap', () => {
  assert.equal(splitAnswer(`${filler(120)} [1]\n\n**Le délai**\n\n${filler(35)}`, true), null);
});

test('no word is lost, whatever the shape', () => {
  const pieces = ['# Titre général', filler(20, 'a'), '## Un', filler(40, 'b'), '### Détail', filler(30, 'c'), '---', '**Gras seul**', `1. ${filler(9, 'd')}\n2. ${filler(9, 'e')}`,
    '## Deux', `**Label :** ${filler(80, 'f')}`, '**À retenir :**', filler(8, 'g'), '## Avant d\'agir', filler(9, 'h')];
  const answer = pieces.join('\n\n');
  const split = splitAnswer(answer, true)!;
  assert.match(split.essential, /^# Titre général/);
  const shown = [split.essential, ...split.parts.flatMap((p) => [p.title, p.text]), split.closing].join('\n');
  assert.deepEqual([...new Set(marked(shown))].sort(), [...new Set(marked(answer))].sort());
  for (const title of ['Titre général', 'Un', 'Détail', 'Gras seul', 'Deux', 'Label', 'À retenir', "Avant d'agir"]) assert.ok(shown.includes(title), title);
});

test('a question to the reader is not offered for rating; an answer is', () => {
  assert.ok(asksBack('Voulez-vous savoir si ce goût peut être puni, ou si Alida risque la prison pour une autre raison ?', 0));
  assert.ok(asksBack('De quel délai parlez-vous ?\n', 0));
  assert.ok(!asksBack('Non. Aucun texte ne punit ce goût.', 0));
  assert.ok(!asksBack('Le vol est puni [1]. Voulez-vous porter plainte ?', 1));
});
