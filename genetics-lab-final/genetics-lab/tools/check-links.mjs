// Checks the structure of the HTML pages: links and anchors, unique ids, ARIA references,
// headings, and that every page has what a page needs (language, title, description).
// Run with:  node tools/check-links.mjs

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');

function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

const files = htmlFiles(root);
const problems = [];
const pages = new Map(); // path relative to public → { html, ids, tabs }

for (const file of files) {
  const html = readFileSync(file, 'utf8');
  const rel = relative(root, file).replaceAll('\\', '/');
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const tabs = [...html.matchAll(/data-tab="([^"]+)"/g)].map((m) => m[1]);
  pages.set(rel, { html, ids, tabs, file });
}

for (const [rel, page] of pages) {
  const { html, ids } = page;
  const say = (text) => problems.push(`${rel}: ${text}`);

  // basics
  if (!/<html lang="bg"/.test(html)) say('липсва lang="bg"');
  if (!/<title>[^<]{5,}<\/title>/.test(html)) say('липсва заглавие');
  if (!rel.startsWith('dev/') && !/<meta name="description" content="[^"]{30,}"/.test(html)) say('липсва описание');
  if (!/<meta name="viewport"/.test(html)) say('липсва viewport');
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  // (the developer page with the design system shows a sample h1 on purpose)
  if (h1 !== 1 && !rel.startsWith('dev/')) say(`заглавията h1 са ${h1}, а трябва да е едно`);

  // unique ids
  const seen = new Set();
  for (const id of ids) {
    if (seen.has(id)) say(`повтарящ се id "${id}"`);
    seen.add(id);
  }

  // ARIA references point to existing ids
  for (const m of html.matchAll(/aria-(?:controls|labelledby|describedby)="([^"]+)"/g)) {
    for (const target of m[1].split(/\s+/)) if (!ids.includes(target)) say(`aria сочи към липсващия id "${target}"`);
  }
  // labels: every <label for> points to an id
  for (const m of html.matchAll(/<label[^>]*\sfor="([^"]+)"/g)) if (!ids.includes(m[1])) say(`label сочи към липсващия id "${m[1]}"`);

  // headings are not skipped (h1 → h2 → h3 ...), looking at the static HTML
  let last = 0;
  for (const m of html.matchAll(/<h([1-6])[\s>]/g)) {
    const level = Number(m[1]);
    if (last && level > last + 1) say(`пропуснато ниво на заглавие: h${last} → h${level}`);
    last = level;
  }

  // images need a text alternative
  for (const m of html.matchAll(/<img\b[^>]*>/g)) if (!/\salt="/.test(m[0])) say('изображение без alt');
  // buttons need a type inside forms is not used; links need a target
  for (const m of html.matchAll(/<a\b[^>]*>/g)) if (!/\shref="/.test(m[0])) say('връзка без href');

  // links, scripts and styles: the file exists, and so does the anchor
  const refs = [...html.matchAll(/\s(?:href|src)="([^"]+)"/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(ref)) continue;
    const [pathPart, hash] = ref.split('#');
    let targetRel = rel;
    if (pathPart) {
      const resolved = resolve(dirname(page.file), pathPart);
      targetRel = relative(root, resolved).replaceAll('\\', '/');
      if (!existsSync(resolved)) {
        say(`липсва файл "${ref}"`);
        continue;
      }
    }
    if (hash && targetRel.endsWith('.html')) {
      const target = pages.get(targetRel);
      if (!target) continue;
      // #id of an element, or the name of a tab of the laboratory
      if (!target.ids.includes(hash) && !target.tabs.includes(hash)) say(`връзка към липсваща котва "${ref}"`);
    }
  }
}

// Links written inside JavaScript (data files) must also point to real pages and anchors
const jsLinks = [];
function jsFiles(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) jsFiles(full);
    else if (name.endsWith('.js')) {
      const text = readFileSync(full, 'utf8');
      for (const m of text.matchAll(/['"`]([a-z0-9-]+\.html(?:#[a-z0-9-]+)?)['"`]/g)) jsLinks.push([relative(root, full).replaceAll('\\', '/'), m[1]]);
    }
  }
}
jsFiles(join(root, 'js'));
for (const [from, ref] of jsLinks) {
  const [pathPart, hash] = ref.split('#');
  const target = pages.get(pathPart);
  if (!target) problems.push(`${from}: връзка към липсваща страница "${ref}"`);
  else if (hash && !target.ids.includes(hash) && !target.tabs.includes(hash)) problems.push(`${from}: връзка към липсваща котва "${ref}"`);
}

console.log(`Проверени страници: ${pages.size}, връзки в JavaScript: ${jsLinks.length}`);
if (problems.length) {
  console.error(`\nНамерени проблеми (${problems.length}):`);
  for (const p of problems) console.error(` - ${p}`);
  process.exit(1);
}
console.log('Всичко е наред: връзките, котвите, идентификаторите и заглавията са правилни.');
