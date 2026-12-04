// Exercise "Допълни веригата": the visitor builds the complementary strand
// base by base and gets immediate feedback (A–T, G–C).

import { BASE_LETTER } from '../data/dna-info.js';
import { PRACTICE_TEXT as T } from '../data/dna-page.js';
import { COMPLEMENT, HYDROGEN_BONDS } from './dna-geometry.js';

const LENGTH = 8;
const BASES = ['A', 'T', 'G', 'C'];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function randomStrand() {
  return Array.from({ length: LENGTH }, () => BASES[Math.floor(Math.random() * BASES.length)]);
}

export function mountPairingPractice(host) {
  host.classList.add('practice');
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', T.ariaLabel);

  let template = randomStrand();
  let position = 0;
  let mistakes = 0;

  const instruction = el('p', 'practice__instruction', T.instruction);

  const grid = el('div', 'practice__grid');
  const templateRow = el('div', 'practice__row');
  const linkRow = el('div', 'practice__row practice__row--links');
  const answerRow = el('div', 'practice__row');
  templateRow.setAttribute('aria-label', T.templateLabel);
  answerRow.setAttribute('aria-label', T.answerLabel);

  const labelTemplate = el('p', 'practice__label', T.templateLabel);
  const labelAnswer = el('p', 'practice__label', T.answerLabel);
  grid.append(labelTemplate, templateRow, linkRow, answerRow, labelAnswer);

  const message = el('p', 'practice__message');
  message.setAttribute('aria-live', 'polite');

  const choose = el('div', 'practice__choose');
  choose.append(el('span', 'practice__choose-label', T.chooseLabel));
  const buttons = BASES.map((base) => {
    const button = el('button', `practice__button base--${base.toLowerCase()}`, BASE_LETTER[base]);
    button.type = 'button';
    button.addEventListener('click', () => answer(base));
    choose.append(button);
    return button;
  });

  const restart = el('button', 'button button--secondary button--small', T.newStrand);
  restart.type = 'button';
  restart.addEventListener('click', () => reset());

  host.append(instruction, grid, choose, message, restart);

  let templateCells = [];
  let answerCells = [];
  let linkCells = [];

  function buildRows() {
    templateRow.replaceChildren();
    linkRow.replaceChildren();
    answerRow.replaceChildren();
    templateCells = template.map((base) => {
      const cell = el('span', `base-cell base--${base.toLowerCase()}`, BASE_LETTER[base]);
      templateRow.append(cell);
      return cell;
    });
    linkCells = template.map(() => {
      const link = el('span', 'practice__link');
      linkRow.append(link);
      return link;
    });
    answerCells = template.map(() => {
      const slot = el('span', 'base-cell base-cell--empty');
      answerRow.append(slot);
      return slot;
    });
  }

  function highlightCurrent() {
    templateCells.forEach((cell, index) => cell.classList.toggle('is-current', index === position));
    answerCells.forEach((cell, index) => cell.classList.toggle('is-current', index === position));
  }

  function answer(chosen) {
    if (position >= LENGTH) return;
    const given = template[position];
    const expected = COMPLEMENT[given];

    if (chosen === expected) {
      const slot = answerCells[position];
      slot.className = `base-cell base--${chosen.toLowerCase()}`;
      slot.textContent = BASE_LETTER[chosen];
      const link = linkCells[position];
      link.dataset.bonds = String(HYDROGEN_BONDS[given]);
      link.setAttribute('role', 'img');
      link.setAttribute('aria-label', `${HYDROGEN_BONDS[given]} ${T.bondsTitle}`);
      message.textContent = T.correct(BASE_LETTER[given], BASE_LETTER[chosen], HYDROGEN_BONDS[given]);
      message.className = 'practice__message is-correct';
      position += 1;
      if (position === LENGTH) {
        message.textContent = T.done(mistakes);
        setButtonsDisabled(true);
      } else {
        message.textContent += ` ${T.nextHint(BASE_LETTER[template[position]])}`;
      }
    } else {
      mistakes += 1;
      message.textContent = T.wrong(BASE_LETTER[given], BASE_LETTER[expected], BASE_LETTER[chosen]);
      message.className = 'practice__message is-wrong';
      const slot = answerCells[position];
      slot.classList.remove('is-shake');
      void slot.offsetWidth; // restart the animation
      slot.classList.add('is-shake');
    }
    highlightCurrent();
  }

  function setButtonsDisabled(disabled) {
    for (const button of buttons) button.disabled = disabled;
  }

  function reset() {
    template = randomStrand();
    position = 0;
    mistakes = 0;
    buildRows();
    highlightCurrent();
    setButtonsDisabled(false);
    message.textContent = T.waiting;
    message.className = 'practice__message';
  }

  reset();
}
