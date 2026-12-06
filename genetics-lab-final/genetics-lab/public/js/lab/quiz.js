// Genetics quiz: one question at a time, immediate feedback with an explanation,
// and a result with the score by topic.
//
// It is a reusable component used by the Interactive Laboratory:
//   mountQuiz(document.getElementById('quiz'));
//
// The logic (round, shuffle, score) is in quiz-logic.js, texts and questions in data/quiz-data.js.

import { QUESTIONS, TOPICS, ROUND_SIZE, QUIZ_TEXT as T } from '../data/quiz-data.js';
import { buildRound, scoreRound, gradeKey } from './quiz-logic.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountQuiz(host) {
  host.classList.add('quiz');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  let round = [];
  let index = 0;
  let answers = [];

  function showStart() {
    host.replaceChildren();
    const box = el('div', 'quiz__start');
    box.append(el('p', 'quiz__intro', T.intro(Math.min(ROUND_SIZE, QUESTIONS.length))));
    const start = el('button', 'button button--primary button--large', T.start);
    start.type = 'button';
    start.addEventListener('click', begin);
    box.append(start);
    host.append(box);
  }

  function begin() {
    round = buildRound(QUESTIONS, ROUND_SIZE);
    index = 0;
    answers = [];
    showQuestion();
  }

  function showQuestion() {
    const item = round[index];
    host.replaceChildren();

    const head = el('div', 'quiz__head');
    head.append(
      el('span', 'quiz__counter', T.question(index + 1, round.length)),
      el('span', 'quiz__score', T.score(answers.filter((a) => a.correct).length)),
    );
    const meter = el('div', 'meter');
    meter.setAttribute('role', 'progressbar');
    meter.setAttribute('aria-label', T.question(index + 1, round.length));
    meter.setAttribute('aria-valuemin', '0');
    meter.setAttribute('aria-valuemax', String(round.length));
    meter.setAttribute('aria-valuenow', String(index));
    const bar = el('div', 'meter__bar');
    bar.style.width = `${(index / round.length) * 100}%`;
    meter.append(bar);

    const question = el('h3', 'quiz__question', item.question);
    question.tabIndex = -1;
    const options = el('div', 'quiz__options');
    const feedback = el('div', 'quiz__feedback');
    feedback.setAttribute('aria-live', 'polite');

    const buttons = item.options.map((option) => {
      const button = el('button', 'quiz__option', option.text);
      button.type = 'button';
      button.addEventListener('click', () => answer(option, button));
      options.append(button);
      return { button, option };
    });

    function answer(chosen, chosenButton) {
      answers.push({ id: item.id, topic: item.topic, correct: chosen.correct });
      for (const { button, option } of buttons) {
        button.disabled = true;
        if (option.correct) button.classList.add('is-correct');
        else if (button === chosenButton) button.classList.add('is-wrong');
      }
      meter.setAttribute('aria-valuenow', String(index + 1));
      bar.style.width = `${((index + 1) / round.length) * 100}%`;

      const topic = TOPICS[item.topic];
      const panel = el('div', `panel panel--${chosen.correct ? 'success' : 'danger'}`);
      panel.append(el('h4', 'panel__title', chosen.correct ? T.correct : T.wrong));
      if (!chosen.correct) {
        const right = item.options.find((o) => o.correct);
        panel.append(el('p', '', T.correctAnswerIs(right.text)));
      }
      panel.append(el('p', '', item.explanation));
      const link = el('a', 'quiz__more', T.readMore(topic.title));
      link.href = topic.href;
      panel.append(link);
      const last = index === round.length - 1;
      const next = el('button', 'button button--primary', last ? T.seeResult : T.next);
      next.type = 'button';
      next.addEventListener('click', () => {
        index += 1;
        if (index < round.length) showQuestion();
        else showResult();
      });
      feedback.append(panel, next);
      next.focus();
    }

    host.append(head, meter, question, options, feedback);
    question.focus({ preventScroll: true });
  }

  function showResult() {
    const score = scoreRound(answers);
    host.replaceChildren();

    const box = el('div', 'quiz__result');
    const title = el('h3', 'quiz__question', T.resultTitle);
    title.tabIndex = -1;
    box.append(title, el('p', 'quiz__big', T.resultLine(score.correct, score.total, score.percent)));
    box.append(el('p', 'lead', T.grades[gradeKey(score.percent)]));

    box.append(el('h4', 'quiz__subtitle', T.byTopic));
    const list = el('ul', 'quiz__topics');
    const weak = [];
    for (const [key, entry] of Object.entries(score.byTopic)) {
      const item = el('li', 'quiz__topic', T.topicLine(TOPICS[key].title, entry.correct, entry.total));
      if (entry.correct < entry.total) {
        item.classList.add('is-weak');
        weak.push(key);
      }
      list.append(item);
    }
    box.append(list);

    if (weak.length) {
      box.append(el('h4', 'quiz__subtitle', T.review));
      const links = el('ul', 'list list--compact');
      for (const key of weak) {
        const li = el('li');
        const a = el('a', '', TOPICS[key].title);
        a.href = TOPICS[key].href;
        li.append(a);
        links.append(li);
      }
      box.append(links);
    }

    const again = el('button', 'button button--primary', T.again);
    again.type = 'button';
    again.addEventListener('click', begin);
    box.append(again);
    host.append(box);
    title.focus({ preventScroll: true });
  }

  showStart();
  return { restart: begin };
}
