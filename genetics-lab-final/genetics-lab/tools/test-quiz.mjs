// Checks the quiz data and logic.
// Run with:  node tools/test-quiz.mjs

import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const data = await import(pathToFileURL(join(root, 'js/data/quiz-data.js')).href);
const logic = await import(pathToFileURL(join(root, 'js/lab/quiz-logic.js')).href);
const { QUESTIONS, TOPICS, ROUND_SIZE, QUIZ_TEXT } = data;
const { shuffle, buildRound, scoreRound, gradeKey } = logic;

let failed = 0;
let passed = 0;
function check(name, condition, details = '') {
  if (condition) passed += 1;
  else {
    failed += 1;
    console.error(`НЕУСПЕХ: ${name} ${details}`);
  }
}

// A repeatable "random" generator, so the tests give the same result every time
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// ---- Data ----
check('достатъчно въпроси', QUESTIONS.length >= ROUND_SIZE * 2, `(${QUESTIONS.length})`);
check('уникални номера на въпросите', new Set(QUESTIONS.map((q) => q.id)).size === QUESTIONS.length);
check('уникални текстове на въпросите', new Set(QUESTIONS.map((q) => q.question)).size === QUESTIONS.length);
for (const q of QUESTIONS) {
  check(`${q.id}: четири различни отговора`, q.options.length === 4 && new Set(q.options).size === 4);
  check(`${q.id}: верният отговор е в границите`, Number.isInteger(q.correct) && q.correct >= 0 && q.correct < q.options.length);
  check(`${q.id}: има обяснение и тема`, q.explanation.length > 20 && TOPICS[q.topic] && TOPICS[q.topic].href && TOPICS[q.topic].title);
  check(`${q.id}: отговорите не са празни`, q.options.every((o) => o.trim().length > 0));
}
check('всяка тема има въпроси', Object.keys(TOPICS).every((t) => QUESTIONS.some((q) => q.topic === t)));
check('няма тема без страница', Object.values(TOPICS).every((t) => /\.html(#[a-z-]+)?$/.test(t.href)));
// An answer must not give itself away by being much longer than all the others
const longest = QUESTIONS.filter((q) => {
  const lens = q.options.map((o) => o.length);
  return lens[q.correct] === Math.max(...lens) && lens[q.correct] > 2.2 * (lens.reduce((a, b) => a + b, 0) - lens[q.correct]) / 3;
});
check('верният отговор не е очевидно най-дългият', longest.length <= 4, `(${longest.map((q) => q.id).join(', ')})`);
check('четирите оценки имат текст', ['excellent', 'good', 'ok', 'review'].every((k) => QUIZ_TEXT.grades[k]));

// ---- Shuffle ----
const sample = [1, 2, 3, 4, 5, 6, 7, 8];
const shuffled = shuffle(sample, seeded(1));
check('разбъркването не променя оригинала', sample.join() === '1,2,3,4,5,6,7,8');
check('разбъркването запазва елементите', [...shuffled].sort().join() === sample.join());
check('разбъркването променя реда', shuffled.join() !== sample.join());
check('разбъркването е повторяемо при същото семе', shuffle(sample, seeded(5)).join() === shuffle(sample, seeded(5)).join());

// ---- Rounds ----
for (let seed = 1; seed <= 40; seed += 1) {
  const round = buildRound(QUESTIONS, ROUND_SIZE, seeded(seed));
  if (seed === 1) check('кръгът има точния брой въпроси', round.length === ROUND_SIZE);
  const ok = round.every((r) => {
    const original = QUESTIONS.find((q) => q.id === r.id);
    const correct = r.options.filter((o) => o.correct);
    return (
      correct.length === 1 &&
      correct[0].text === original.options[original.correct] &&
      [...r.options.map((o) => o.text)].sort().join('|') === [...original.options].sort().join('|')
    );
  });
  check(`кръг ${seed}: един верен отговор и същите отговори след разбъркване`, ok);
  check(`кръг ${seed}: няма повтарящи се въпроси`, new Set(round.map((r) => r.id)).size === round.length);
}
const orders = new Set();
const firsts = new Set();
for (let seed = 1; seed <= 30; seed += 1) {
  const round = buildRound(QUESTIONS, ROUND_SIZE, seeded(seed * 7));
  orders.add(round.map((r) => r.id).join());
  firsts.add(round[0].id);
}
check('различните кръгове са различни', orders.size > 20 && firsts.size > 5);
// the correct answer is not always in the same place
const positions = new Set();
for (let seed = 1; seed <= 60; seed += 1) {
  for (const r of buildRound(QUESTIONS, 3, seeded(seed))) positions.add(r.options.findIndex((o) => o.correct));
}
check('верният отговор е на различни места', positions.size === 4);
check('кръг по-голям от банката', buildRound(QUESTIONS, 999).length === QUESTIONS.length);
check('кръг от малка банка', buildRound(QUESTIONS.slice(0, 3), 10).length === 3);

// ---- Scoring ----
const answers = [
  { topic: 'dna', correct: true },
  { topic: 'dna', correct: false },
  { topic: 'mutations', correct: true },
  { topic: 'diseases', correct: true },
];
const score = scoreRound(answers);
check('резултат: общо и верни', score.total === 4 && score.correct === 3 && score.percent === 75);
check('резултат по теми', score.byTopic.dna.correct === 1 && score.byTopic.dna.total === 2 && score.byTopic.mutations.total === 1 && !score.byTopic.bioprinting);
check('празен кръг', scoreRound([]).percent === 0 && scoreRound([]).total === 0);
check('всички верни = 100 %', scoreRound([{ topic: 'a', correct: true }]).percent === 100);
check('оценки по прагове', gradeKey(100) === 'excellent' && gradeKey(90) === 'excellent' && gradeKey(89) === 'good' && gradeKey(70) === 'good' && gradeKey(60) === 'ok' && gradeKey(50) === 'ok' && gradeKey(49) === 'review' && gradeKey(0) === 'review');

console.log(`Тест на теста по генетика: ${passed} успешни проверки, ${failed} неуспешни.`);
if (failed) process.exit(1);
