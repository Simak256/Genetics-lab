// Honest "section under construction" notice for pages that are not built yet.
// It is removed from a page as soon as that page's real content is implemented.

import { UI, PAGES } from './config.js';

const main = document.getElementById('main');
const page = PAGES.find((p) => p.id === document.body.dataset.page);

if (main && page) {
  main.innerHTML = '';

  const container = document.createElement('div');
  container.className = 'container page-intro';

  const title = document.createElement('h1');
  title.textContent = page.title;

  const lead = document.createElement('p');
  lead.className = 'lead';
  lead.textContent = page.description;

  const notice = document.createElement('div');
  notice.className = 'notice';
  const noticeTitle = document.createElement('h2');
  noticeTitle.textContent = UI.comingSoonTitle;
  const noticeText = document.createElement('p');
  noticeText.textContent = UI.comingSoonText;
  notice.append(noticeTitle, noticeText);

  const back = document.createElement('a');
  back.className = 'button';
  back.href = 'index.html';
  back.textContent = UI.backHome;

  container.append(title, lead, notice, back);
  main.append(container);
}
