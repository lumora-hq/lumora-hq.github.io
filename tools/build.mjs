// Builds the site: each file in src/pages becomes a page at the repository root,
// wrapped in the shared head, nav and footer from src/partials.
//   node tools/build.mjs          write the pages
//   node tools/build.mjs --check  fail if a written page is stale; write nothing
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const site = JSON.parse(read('src/site.json'));
const partial = Object.fromEntries(fs.readdirSync(path.join(root, 'src/partials')).map((f) => [path.basename(f, '.html'), read(`src/partials/${f}`).trim()]));
const check = process.argv.includes('--check');
let stale = 0;

for (const file of fs.readdirSync(path.join(root, 'src/pages')).filter((f) => f.endsWith('.html')).sort()) {
  const source = read(`src/pages/${file}`);
  const front = source.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n?/);
  if (!front) throw new Error(`${file}: the first line must be a comment holding the page's JSON (out, title, description)`);
  const page = { nav: '', favicon: '/assets/favicon.svg', ...JSON.parse(front[1]) };
  const values = { ...site, ...page, canonical: site.url + '/' + page.out.replace(/index\.html$/, '') };
  const fill = (text) => text.replace(/\{\{\s*([\w]+)\s*\}\}/g, (m, key) => {
    if (!(key in values)) throw new Error(`${file}: nothing is called {{${key}}}`);
    return values[key];
  });
  const nav = partial.nav.replace(new RegExp(`data-nav="${page.nav}"`), `data-nav="${page.nav}" aria-current="page"`);
  const html = fill(`<!doctype html>
<html lang="en">
<head>
${partial.head}
</head>
<body>
<!-- Built by tools/build.mjs from src/pages/${file}. Edit that file, then run: node tools/build.mjs -->
${nav}
<main>
${source.slice(front[0].length).trim()}
</main>
${partial.footer}
<script src="/assets/site.js" defer></script>
</body>
</html>
`);
  const out = path.join(root, page.out);
  if (check) {
    if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== html) { console.error(`stale: ${page.out}`); stale += 1; }
  } else {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
    console.log(`wrote ${page.out}`);
  }
}
if (stale) process.exit(1);
