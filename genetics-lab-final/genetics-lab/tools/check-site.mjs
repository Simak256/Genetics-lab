// Project self-check. Run with:  node tools/check-site.mjs
// 1. Every local href / src / import in the site points to an existing file.
// 2. Every HTML page has lang="bg" and a data-page that exists in config.js.
// 3. No Latin-letter words appear in user-facing text strings (allowed
//    abbreviations and proper names are listed below).
// Exit code 1 means a problem was found.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const problems = [];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const files = walk(root);
const htmlFiles = files.filter((f) => extname(f) === '.html');
const jsFiles = files.filter((f) => extname(f) === '.js');
const cssFiles = files.filter((f) => extname(f) === '.css');

const isRemote = (ref) => /^(https?:)?\/\//.test(ref) || ref.startsWith('data:') || ref.startsWith('#') || ref.startsWith('mailto:');

function checkRef(from, ref) {
  if (isRemote(ref)) return;
  const clean = ref.split('#')[0].split('?')[0];
  if (!clean) return;
  const target = resolve(dirname(from), clean);
  if (!existsSync(target)) problems.push(`Липсващ файл: ${ref}  (от ${from.replace(root, '')})`);
}

// --- 1. References -----------------------------------------------------------
for (const file of htmlFiles) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/(?:href|src)="([^"]+)"/g)) checkRef(file, m[1]);
}
for (const file of jsFiles) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/from\s+'(\.[^']+)'/g)) checkRef(file, m[1]);
  for (const m of text.matchAll(/import\(\s*'(\.[^']+)'\s*\)/g)) checkRef(file, m[1]);
}
for (const file of cssFiles) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) checkRef(file, m[1]);
}

// --- 2. HTML structure + page registry ---------------------------------------
const { PAGES, UI, SITE } = await import(pathToFileURL(join(root, 'js/core/config.js')).href);
for (const file of htmlFiles) {
  const text = readFileSync(file, 'utf8');
  const rel = file.replace(root + '/', '');
  if (!/<html lang="bg"/.test(text)) problems.push(`Липсва lang="bg": ${rel}`);
  const m = text.match(/data-page="([^"]*)"/);
  if (m && m[1] && !PAGES.some((p) => p.id === m[1])) problems.push(`Непознат data-page "${m[1]}": ${rel}`);
}
for (const page of PAGES) {
  if (!existsSync(join(root, page.href))) problems.push(`Страница от менюто липсва: ${page.href}`);
}

// --- 3. Bulgarian-only check -------------------------------------------------
const allowedLatin = new Set([
  'DNA', 'RNA', 'PCR', 'mRNA', 'tRNA', 'rRNA', 'WebGL', 'Three', 'js', 'JavaScript', 'GLB', 'GLTF', 'OrbitControls',
  'r', 'GENETICS', 'LAB', 'Unbounded', 'Golos', 'Text', 'JetBrains', 'Mono', 'NGS', 'FISH', 'HTML', 'CSS',
]);

function latinWords(text) {
  return (text.match(/[A-Za-z]{2,}/g) || []).filter((w) => !allowedLatin.has(w));
}

// 3a. strings in config.js
const configStrings = [...Object.values(SITE), ...Object.values(UI), ...PAGES.flatMap((p) => [p.title, p.navLabel, p.description])];
for (const s of configStrings) {
  const bad = latinWords(s);
  if (bad.length) problems.push(`Латиница в текст от config.js: "${s}" → ${bad.join(', ')}`);
}

// 3b. visible text and attributes in HTML (outside <script>/<style>/<head> technical bits)
for (const file of htmlFiles) {
  const rel = file.replace(root + '/', '');
  let text = readFileSync(file, 'utf8');
  const title = text.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  const descr = text.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
  for (const s of [title, descr]) {
    const bad = latinWords(s);
    if (bad.length) problems.push(`Латиница в ${rel}: "${s}" → ${bad.join(', ')}`);
  }
  // <code> holds technical identifiers (hex colours, class names) on developer pages only.
  text = text.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<code>[\s\S]*?<\/code>/g, '').replace(/<head>[\s\S]*?<\/head>/, '');
  const visible = text.replace(/<[^>]+>/g, ' ');
  const bad = latinWords(visible);
  if (bad.length) problems.push(`Латиница във видим текст на ${rel}: ${[...new Set(bad)].join(', ')}`);
}

// 3d. every string in js/data/*.js (all visitor-facing wording lives there).
//     A string is suspicious when it mixes Cyrillic with Latin words, or when it is an
//     English-looking sentence (Latin words AND a space). Pure identifiers such as
//     'base-A' or 'var(--base-a)' have no space and are ignored.
for (const file of jsFiles.filter((f) => f.includes('/js/data/'))) {
  const rel = file.replace(root + '/', '');
  const text = readFileSync(file, 'utf8');
  const literal = /'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  for (const m of text.matchAll(literal)) {
    const value = (m[1] ?? m[2] ?? '').replace(/\$\{[^}]*\}/g, '');
    const bad = latinWords(value);
    if (!bad.length) continue;
    const hasCyrillic = /[Ѐ-ӿ]/.test(value);
    if (hasCyrillic || /\s/.test(value)) problems.push(`Латиница в данни ${rel}: "${value}" → ${bad.join(', ')}`);
  }
}

// 3c. string literals in page/dev JS that are assigned to textContent / innerHTML / placeholder
for (const file of jsFiles) {
  const rel = file.replace(root + '/', '');
  const text = readFileSync(file, 'utf8');
  const literalPatterns = [
    /(?:textContent|innerHTML|placeholder)\s*=\s*(?:'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`)/g,
    /alert\(\s*(?:'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`)/g,
    /\btext:\s*(?:'([^'\n]*)'|"([^"\n]*)"|`([^`]*)`)/g,
  ];
  const found = literalPatterns.flatMap((re) => [...text.matchAll(re)]);
  for (const m of found) {
    m[1] = m[1] ?? m[2] ?? m[3] ?? '';
    const literal = m[1].replace(/\$\{[^}]*\}/g, '');
    const bad = latinWords(literal);
    if (bad.length) problems.push(`Латиница в текст от ${rel}: "${m[1]}" → ${bad.join(', ')}`);
  }
}

// --- Report ------------------------------------------------------------------
console.log(`Проверени файлове: ${htmlFiles.length} HTML, ${jsFiles.length} JS, ${cssFiles.length} CSS`);
if (problems.length) {
  console.error(`\nНамерени проблеми (${problems.length}):`);
  for (const p of problems) console.error(' - ' + p);
  process.exit(1);
}
console.log('Всичко е наред: няма липсващи файлове и няма английски текст за посетителите.');
