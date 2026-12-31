// Builds the site: each file in src/pages becomes a page at the repository root,
// wrapped in the shared head, nav and footer from src/partials. The blog's pages come from blog.mjs,
// and each app's changelog from changelog.mjs.
//   node tools/build.mjs          write the pages
//   node tools/build.mjs --check  fail if a written page is stale; write nothing
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { blog } from './blog.mjs';
import { changelogs } from './changelog.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const site = JSON.parse(read('src/site.json'));
const partial = Object.fromEntries(fs.readdirSync(path.join(root, 'src/partials')).map((f) => [path.basename(f, '.html'), read(`src/partials/${f}`).trim()]));
// The stylesheet's and the script's addresses carry a hash of what is in them. Browsers keep
// both for a while, and without this a page that has changed could be shown with old ones.
const versioned = (p) => `/${p}?v=${crypto.createHash('sha256').update(read(p)).digest('hex').slice(0, 10)}`;
site.css = versioned('assets/site.css');
site.js = versioned('assets/site.js');
const check = process.argv.includes('--check');
let stale = 0;

const write = (name, text) => {
  const out = path.join(root, name);
  if (check) {
    if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== text) { console.error(`stale: ${name}`); stale += 1; }
  } else {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, text);
    console.log(`wrote ${name}`);
  }
};

const plain = fs.readdirSync(path.join(root, 'src/pages')).filter((f) => f.endsWith('.html')).sort().map((name) => {
  const file = `src/pages/${name}`;
  const source = read(file);
  const front = source.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n?/);
  if (!front) throw new Error(`${file}: the first line must be a comment holding the page's JSON (out, title, description)`);
  return { file, body: source.slice(front[0].length).trim(), ...JSON.parse(front[1]) };
});
const { pages: posts, feed, ...written } = blog(root, site);
const logs = changelogs(root, site, written);
// What a link preview shows of a page without a picture of its own: its app's card, or Lumora's.
// They are drawn by tools/cards.mjs in the docs repository.
const card = (nav) => `/assets/cards/${fs.existsSync(path.join(root, `assets/cards/${nav}.png`)) ? nav : 'lumora'}.png`;
const listed = [];
const used = new Map();
const feedLink = '\n<link rel="alternate" type="application/rss+xml" title="Lumora blog" href="/blog/feed.xml">';

for (const { file, body, ...own } of [...plain, ...posts.map(({ source, image, ...p }) => ({
  file: source, nav: 'blog', styles: ['assets/blog.css'], more: feedLink, ...(image && { image }), ...p,
})), ...logs.pages]) {
  const page = { nav: '', favicon: '/assets/favicon.svg', type: 'website', more: '', image: card(own.nav), ...own };
  const values = { ...site, stores: partial.stores, ...logs.landing[page.nav], ...page, canonical: site.url + '/' + page.out.replace(/index\.html$/, '') };
  const fill = (text) => text.replace(/\{\{\s*([\w]+)\s*\}\}/g, (m, key) => {
    if (!(key in values)) throw new Error(`${file}: nothing is called {{${key}}}`);
    return values[key];
  });
  // "play" in a page's first line names the app whose simulation {{playground}} puts on it.
  if (page.play) {
    page.styles = ['assets/play.css'];
    page.scripts = [...(page.play === 'teach' ? ['assets/psalm.js', 'assets/ink.js'] : []), 'assets/play.js'];
    const [app, rail] = partial[`play-${page.play}`].split('<!-- rail -->');
    Object.assign(values, { play_app: app.trim(), play_rail: rail.trim(), play_note: page.play === 'comms' ? ' There is no sound, and it doesn’t use your microphone.' : ['teach', 'present', 'display'].includes(page.play) ? '' : ' The cameras are still pictures, and there is no sound.' });
    values.playground = fill(partial.playground);
  }
  const styles = (page.styles || []).map((p) => `\n<link rel="stylesheet" href="${versioned(p)}">`).join('');
  const scripts = (page.scripts || []).map((p) => `\n<script src="${versioned(p)}" defer></script>`).join('');
  const nav = partial.nav.replace(new RegExp(`data-nav="${page.nav}"`), `data-nav="${page.nav}" aria-current="page"`);
  const html = fill(`<!doctype html>
<html lang="en">
<head>
${partial.head}${page.more}${styles}
</head>
<body>
<!-- Built by tools/build.mjs from ${file}. Edit that file, then run: node tools/build.mjs -->
${nav}
<main>
${body}
</main>
${partial.footer}
<script src="{{js}}" defer></script>${scripts}
</body>
</html>
`);
  write(page.out, html);
  // Two pages with one title or description look the same in a list of results.
  for (const key of ['title', 'description']) {
    if (!page[key]) throw new Error(`${file}: "${key}" is missing`);
    const words = `${key}: ${page[key]}`;
    if (used.has(words)) throw new Error(`${file}: the same ${key} as ${used.get(words)}`);
    used.set(words, file);
  }
  if (!fs.existsSync(path.join(root, page.image))) throw new Error(`${file}: the picture ${page.image} isn’t there`);
  listed.push({ url: values.canonical, date: page.date });
}
write('blog/feed.xml', feed);
for (const { out, text } of logs.feeds) write(out, text);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${listed.map(({ url, date }) => `<url><loc>${url}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
if (stale) process.exit(1);
