// The changelogs: each file in src/releases/<app> is a release with a page of its own, and each app
// has a list of its releases and a feed. An app with no release has both too, and says so.
import fs from 'node:fs';
import path from 'node:path';
import { APPS, curl, day, escape, inline } from './blog.mjs';

const SHIELD = '<svg class="shield" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M10 2.2 16.5 4.6V9.4C16.5 13.4 13.9 16.4 10 17.8 6.1 16.4 3.5 13.4 3.5 9.4V4.6Z"/><path d="M7.2 9.9 9.2 11.9 12.9 8.1"/></svg>';
const DOWN = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/></svg>';
const ARROW = '<span class="arrow">→</span>';
// What an app's list says while there is nothing on it.
const NONE = {
  present: 'Present is still being built. Its first release will be here, with what it does and how to get it.',
  live: 'Live is still being built. Its first release will be here, with what it does and how to get it.',
  watch: 'Each church builds its own app from Watch. The first version to build from will be here, and so will what changes in every one after it.',
  teach: 'Teach is being made ready for the App Store. Its first release will be here on the day you can get it.',
  display: 'Display is an early build. Its first release will be here, with what it does and how to get it.',
  comms: 'Comms is an early build. Its first release will be here, with what it does and how to get it.',
};

const long = (date) => day(date, { year: 'numeric' });
const time = (date, text) => `<time class="mono" datetime="${date}">${text}</time>`;
const beta = (r) => (r.channel === 'beta' ? '<span class="mark">Beta</span>' : '');
const safe = (strong) => `<span class="mark${strong ? ' mark--safe' : ''}">${SHIELD}Security update</span>`;
const marks = (r) => beta(r) + (r.security ? safe(true) : '');
const version = (r, tag = 'span') => `<div class="ver"><${tag} class="ver__no">${r.version}</${tag}>${time(r.date, long(r.date))}${marks(r) && `<span class="ver__marks">${marks(r)}</span>`}</div>`;
const picture = (r, name, lazy) => `<img${name ? ` class="${name}"` : ''} src="${r.picture.src}" width="${r.picture.width}" height="${r.picture.height}" alt="${escape(curl(r.picture.alt))}"${lazy ? ' loading="lazy"' : ''}>`;
const back = (href, words) => `<a class="lk post-back" href="${href}"><span aria-hidden="true">←</span> ${words}</a>`;
const download = (r, words, kind) => (r.download ? `<a class="btn btn--${kind}" href="${r.download}">${DOWN}${words}</a>` : '');

// The Markdown of a release: "## " headings, paragraphs and lists. An item whose first line is only
// **what changed**, with more below it, is a change. ![Words](/address width height) after it, on a
// line of its own, puts a picture beside it. A block that starts with a tag is left as it is.
const body = (source, file) => {
  const image = (line) => line.match(/^!\[([^\]]+)\]\((\S+) (\d+) (\d+)\)$/);
  const list = (block) => {
    const items = block.split(/\n(?=- )/).map((item) => item.slice(2).split('\n').map((l) => l.trim()));
    if (!items.every(([first, ...rest]) => /^\*\*[^*]+\*\*$/.test(first) && rest.length)) return `<ul class="plain-list">\n${items.map((l) => `<li>${inline(l.join(' '))}</li>`).join('\n')}\n</ul>`;
    return `<ul class="chg">\n${items.map(([first, ...rest]) => {
      const pic = rest.map(image).find(Boolean);
      const words = `<b>${inline(first.slice(2, -2))}</b>${inline(rest.filter((l) => !image(l)).join(' '))}`;
      return pic ? `<li class="chg--pic"><div>${words}</div><img src="${pic[2]}" width="${pic[3]}" height="${pic[4]}" alt="${escape(curl(pic[1]))}" loading="lazy"></li>` : `<li>${words}</li>`;
    }).join('\n')}\n</ul>`;
  };
  const sections = [];
  for (const block of source.trim().split(/\n\s*\n/).filter(Boolean)) {
    if (block.startsWith('## ')) { sections.push([`<h2>${inline(block.slice(3))}</h2>`]); continue; }
    if (block.startsWith('#')) throw new Error(`${file}: only "## " headings are used in a release`);
    if (!sections.length || block.startsWith('<')) sections.push([]);
    sections.at(-1).push(block.startsWith('<') ? block : block.startsWith('- ') ? list(block) : `<p class="quiet">${inline(block.replace(/\n/g, ' '))}</p>`);
  }
  return sections.map((s) => `<section>\n${s.join('\n')}\n</section>`).join('\n');
};

const newerFirst = (a, b) => {
  const [x, y] = [a, b].map((r) => r.version.split('.').map(Number));
  return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
};

const read = (root, app) => {
  const folder = path.join(root, 'src/releases', app);
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder).filter((f) => f.endsWith('.md')).map((name) => {
    const file = `src/releases/${app}/${name}`;
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const first = source.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n/);
    if (!first) throw new Error(`${file}: the first line must be a comment holding the release's JSON`);
    const release = { channel: 'stable', facts: [], ...JSON.parse(first[1]), version: path.basename(name, '.md'), file };
    if (!/^\d+\.\d+\.\d+$/.test(release.version)) throw new Error(`${file}: the file's name must be the version, such as 0.2.0.md`);
    for (const key of ['date', 'title', 'summary']) if (!release[key]) throw new Error(`${file}: "${key}" is missing`);
    if (!['stable', 'beta'].includes(release.channel)) throw new Error(`${file}: the channel is "stable" or "beta"`);
    if (release.security && !release.security.affects) throw new Error(`${file}: a security release says which versions it "affects"`);
    return { ...release, url: `/${app}/changelog/${release.version}/`, html: body(source.slice(first[0].length), file) };
  }).sort(newerFirst);
};

const releasePage = (app, r, all) => {
  const at = all.indexOf(r);
  const [newer, older] = [all[at - 1], all[at + 1]];
  const newest = all[0];
  const outdated = r.security && newest !== r ? `\n<div class="newer"><span>There is a newer release, and it has this fix too.</span><a href="${newest.url}">See ${newest.version} ${ARROW}</a></div>` : '';
  const affected = r.security ? `<section class="box"><h2>${SHIELD}Am I affected?</h2>
<p>Yes, if your version is ${inline(r.security.affects)}.${r.security.check ? ` ${inline(r.security.check)}` : ''}</p>
<dl class="spec">
<div><dt>Fixed in</dt><dd>${r.version} and everything after it</dd></div>
${(r.security.facts || []).map(([k, v]) => `<div><dt>${inline(k)}</dt><dd>${inline(v)}</dd></div>`).join('\n')}
</dl></section>\n` : '';
  const sum = r.download && r.sha256 ? `\n<section><h2>Check your download</h2>\n<p class="quiet">The SHA-256 of ${escape(r.sha256[0])}:</p>\n<pre class="sum" tabindex="0">${escape(r.sha256[1])}</pre></section>` : '';
  const beside = newer || older ? `<section class="sec sec--tight"><nav class="wrap rel-nav" aria-label="Other releases">${older ? `<a href="${older.url}"><span>← Before this</span>${older.version}</a>` : '<i></i>'}${newer ? `<a href="${newer.url}"><span>After this →</span>${newer.version}</a>` : ''}</nav></section>\n` : '';
  return `<article><div class="cl-top"><div class="wrap">
${back(`/${app}/changelog/`, `All releases of ${APPS[app]}`)}
<div class="rel">
${version(r)}
<header class="rel__head"><h1>${inline(r.title)}</h1>
<p>${inline(r.summary)}</p>
${r.download ? `<div class="btns">${download(r, r.button || 'Download for Mac', 'primary')}</div>` : ''}${outdated}</header>
<dl class="facts">${r.facts.map(([k, v]) => `<div><dt>${inline(k)}</dt><dd>${inline(v)}</dd></div>`).join('')}</dl>
<div class="rel__body">
${affected}${r.picture ? r.html.replace('</section>', `</section>\n<section>${picture(r, 'rel__pic', true)}</section>`) : r.html}${sum}
</div>
</div></div></div></article>
${beside}${follow(app)}`;
};

const follow = (app) => `<section class="sec sec--tight blog-end"><div class="wrap follow">
<div><h2>Hear about the next one.</h2><p>A feed for ${APPS[app]}’s releases alone. No sign-up, and nothing to track you.</p></div>
<div class="btns"><a class="btn btn--primary" href="/${app}/changelog/feed.xml">Get the RSS feed</a><a class="btn btn--ghost" href="/${app}/">About ${APPS[app]} ${ARROW}</a></div>
</div></section>`;

const row = (r) => `<li><a class="rel-row" href="${r.url}"><b>${r.version}</b><span><strong>${inline(r.title)}</strong>${r.short ? `<span>${inline(r.short)}</span>` : ''}${r.security ? safe() : beta(r)}</span>${time(r.date, day(r.date))}</a></li>`;

const listPage = (app, all, { posts, changes }) => {
  const name = `<h1 class="cl-name"><img src="/assets/img/icon-${app}.png" width="192" height="192" alt="">What’s new in ${APPS[app]}</h1>`;
  const top = (more = '') => `<section class="cl-top"><div class="wrap">\n${back(`/${app}/`, `Lumora ${APPS[app]}`)}\n${name}${more}\n</div></section>`;
  if (!all.length) {
    const meanwhile = [
      ...changes.filter((c) => c.app === app).map((c) => ({ date: c.date, html: inline(c.text) })),
      ...posts.filter((p) => p.app === app).map((p) => ({ date: p.date, html: `On the blog: <a href="${p.url}">${inline(p.title)}</a>` })),
    ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    return `${top()}
<section class="none"><div class="cta__arcs" aria-hidden="true"><i></i><i></i></div><div class="none__copy">
<h2>Nothing released yet.</h2><p>${NONE[app]}</p>
<div class="btns"><a class="btn btn--primary" href="/${app}/changelog/feed.xml">Get the RSS feed</a><a class="btn btn--ghost" href="/${app}/">About ${APPS[app]} ${ARROW}</a></div>
</div></section>
${meanwhile.length ? `<section class="cl-body"><div class="wrap cl-grid"><h2 class="blog-h2 mean-h2">Meanwhile</h2><ul class="mean">
${meanwhile.map((m) => `<li>${time(m.date, day(m.date))}<span>${m.html}</span></li>`).join('\n')}
</ul></div></section>\n` : ''}<div class="blog-end"></div>`;
  }
  const [first, ...rest] = all;
  const fix = all.find((r) => r.security);
  const years = [...new Set(rest.map((r) => r.date.slice(0, 4)))];
  return `${top(`
<p class="lead cl-sum">Every release, newest first, with what changed and what to know before you install it.</p>${fix ? `
<div class="cl-safe">${SHIELD}<span>The latest security update is ${fix.version}. If your ${APPS[app]} is older, update before your next service. <a href="${fix.url}">What it fixes ${ARROW}</a></span></div>` : ''}`)}
<section class="cl-body"><div class="wrap">
<div class="cl-grid newest">
${version(first)}
<div class="newest__body">
<h2><a href="${first.url}">${inline(first.title)}</a></h2>
<p>${inline(first.summary)}</p>
<div class="btns"><a class="btn btn--primary" href="${first.url}">Read the release notes</a>${download(first, `Download ${first.version}`, 'ghost')}</div>
${first.picture ? picture(first, 'newest__pic') : ''}
</div>
</div>
${years.map((y) => `<div class="cl-grid year"><h2>${y}</h2><ol class="rels">\n${rest.filter((r) => r.date.startsWith(y)).map(row).join('\n')}\n</ol></div>`).join('\n')}
</div></section>
${follow(app)}`;
};

const feedOf = (app, all, site) => {
  const stamp = (date) => new Date(`${date}T12:00:00Z`).toUTCString();
  const whole = (html) => html.replace(/(href|src)="\//g, `$1="${site.url}/`);
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
<title>Lumora ${APPS[app]} releases</title>
<link>${site.url}/${app}/changelog/</link>
<description>Every release of Lumora ${APPS[app]}, with what changed.</description>
<language>en</language>
<atom:link href="${site.url}/${app}/changelog/feed.xml" rel="self" type="application/rss+xml"/>
${all.map((r) => `<item>
<title>${escape(curl(`${APPS[app]} ${r.version}${r.security ? ' (security update)' : ''}: ${r.title}`))}</title>
<link>${site.url}${r.url}</link>
<guid>${site.url}${r.url}</guid>
<pubDate>${stamp(r.date)}</pubDate>
<description>${escape(curl(r.summary))}</description>
<content:encoded><![CDATA[${r.security ? `<p>Affected: ${inline(r.security.affects)}. Fixed in ${r.version} and everything after it.</p>` : ''}${whole(r.html)}]]></content:encoded>
</item>
`).join('')}</channel>
</rss>
`;
};

// What the app's own page shows: a link under its hero, and its newest release above the questions.
const landingOf = (app, all) => {
  const [first] = all;
  return {
    whats_new_link: `<a class="chip chip--new rise" style="--i: 5" href="/${app}/changelog/">${first ? `<span><b>${first.version}</b> is the newest ${first.download ? 'release' : 'build'}</span><span>What’s new ${ARROW}</span>` : `<span>What’s new in ${APPS[app]} ${ARROW}</span>`}</a>`,
    whats_new: first ? `<section class="sec" id="new">
<div class="wrap">
<div class="new-head reveal"><h2 class="h2">What’s new.</h2><a class="card__more" href="/${app}/changelog/">All releases ${ARROW}</a></div>
<a class="new-card reveal${first.picture ? '' : ' new-card--words'}" href="${first.url}"><span class="new-card__text"><span class="new-card__no"><b>${first.version}</b>${marks(first)}${time(first.date, long(first.date))}</span><strong>${inline(first.title)}</strong><span>${inline(first.short || first.summary)}</span></span>${first.picture ? `<span class="new-card__pic">${picture({ picture: { ...first.picture, alt: '' } }, '', true)}</span>` : ''}</a>
</div>
</section>
` : '',
  };
};

export const changelogs = (root, site, blog) => {
  const [pages, feeds, landing] = [[], [], {}];
  for (const app of Object.keys(NONE)) {
    const all = read(root, app);
    const shared = {
      nav: app, favicon: app === 'present' ? '/assets/favicon.svg' : `/assets/favicon-${app}.svg`, styles: ['assets/blog.css', 'assets/changelog.css'],
      more: `\n<link rel="alternate" type="application/rss+xml" title="Lumora ${APPS[app]} releases" href="/${app}/changelog/feed.xml">`,
    };
    pages.push({ ...shared, file: all.length ? `src/releases/${app}/` : 'tools/changelog.mjs', out: `${app}/changelog/index.html`, title: `What’s new in Lumora ${APPS[app]}`, description: `Every release of Lumora ${APPS[app]}, with what changed and what to know before you install it.`, body: listPage(app, all, blog) });
    for (const r of all) pages.push({ ...shared, file: r.file, out: `${r.url.slice(1)}index.html`, title: `Lumora ${APPS[app]} ${r.version}: ${escape(curl(r.title))}`, description: escape(curl(r.summary)), type: 'article', date: r.date, body: releasePage(app, r, all) });
    feeds.push({ out: `${app}/changelog/feed.xml`, text: feedOf(app, all, site) });
    landing[app] = landingOf(app, all);
  }
  return { pages, feeds, landing };
};
