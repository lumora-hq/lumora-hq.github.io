// The blog: each file in src/blog becomes a post, and src/blog/blog.json says what the front
// page shows. build.mjs puts what this returns in the site's shared head, nav and footer.
import fs from 'node:fs';
import path from 'node:path';

export const APPS = { present: 'Present', live: 'Live', watch: 'Watch', teach: 'Teach', display: 'Display', comms: 'Comms', project: 'Project' };
const MARK = '<svg class="app-mark" width="20" height="20" viewBox="0 0 96 96" aria-hidden="true"><path d="M19 12H24a5 5 0 0 1 5 5V69H79a5 5 0 0 1 5 5V79a5 5 0 0 1 -5 5H19a5 5 0 0 1 -5 -5V17a5 5 0 0 1 5 -5Z" fill="#f2f3f6"/><path d="M38.21 63H80.79A3 3 0 0 0 83.76 59.581A24.5 24.5 0 0 0 35.24 59.581A3 3 0 0 0 38.21 63Z" fill="url(#sun)"/></svg>';

export const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Straight quotes are easier to type; the page shows curly ones.
export const curl = (s) => s.replace(/(^|[\s(\[])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s(\[])'/g, '$1‘').replace(/'/g, '’');
const idOf = (s) => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// The little Markdown a post needs: **bold**, `code` and [links](/somewhere/) in a line.
export const inline = (text) => text.split(/(`[^`]+`)/).map((part) => (part.startsWith('`')
  ? `<code>${escape(part.slice(1, -1))}</code>`
  : escape(curl(part)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>'))).join('');

// Blocks are kept apart by an empty line: paragraphs, "## " headings, "- " lists, tables,
// ``` code, and HTML, which is a block that starts with a tag and is left as it is.
const markdown = (source, file) => {
  const contents = [];
  const blocks = source.trim().match(/```[\s\S]*?\n```|[^\n](?:.|\n(?!\s*\n))*/g) || [];
  const html = blocks.map((block) => {
    if (block.startsWith('```')) return `<pre tabindex="0">${escape(block.replace(/^```.*\n|\n```$/g, ''))}</pre>`;
    if (block.startsWith('<')) return block;
    if (block.startsWith('## ')) {
      const title = inline(block.slice(3));
      const id = idOf(block.slice(3));
      if (contents.some((c) => c.id === id)) throw new Error(`${file}: two headings are called "${block.slice(3)}"`);
      contents.push({ id, title });
      return `<h2 id="${id}">${title}</h2>`;
    }
    if (block.startsWith('- ')) return `<ul>\n${block.split(/\n(?=- )/).map((l) => `<li>${inline(l.slice(2).replace(/\n\s*/g, ' '))}</li>`).join('\n')}\n</ul>`;
    if (block.startsWith('|')) {
      const [head, , ...rows] = block.split('\n').map((l) => l.replace(/^\||\|$/g, '').split('|').map((c) => inline(c.trim())));
      return `<div class="table" tabindex="0"><table>\n<thead><tr>${head.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead>\n<tbody>\n${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('\n')}\n</tbody></table></div>`;
    }
    if (block.startsWith('#')) throw new Error(`${file}: only "## " headings are used in a post`);
    return `<p>${inline(block.replace(/\n/g, ' '))}</p>`;
  });
  return { html: html.join('\n'), contents };
};

export const day = (iso, options) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', ...options }).format(new Date(iso));
export const mark = (app) => (app === 'project' ? MARK : `<img class="app-mark" src="/assets/img/icon-${app}.png" width="20" height="20" alt="">`);
const meta = (app, date, year) => `<span class="post-meta">${mark(app)}<span>${APPS[app]}</span><time class="mono" datetime="${date}">${day(date, year ? { year: 'numeric' } : {})}</time></span>`;
const picture = (post, { small, eager, alt = '' } = {}) => {
  if (post.cover === 'icons') return `<span class="five">${['present', 'live', 'watch', 'teach', 'display'].map((a) => `<img src="/assets/img/icon-${a}.png" width="256" height="256" alt=""${eager ? '' : ' loading="lazy"'}>`).join('')}</span>`;
  return `<img src="${(small && post.small) || post.cover}" alt="${escape(alt)}"${eager ? '' : ' loading="lazy"'}${post.position ? ` style="object-position: ${post.position}"` : ''}>`;
};
const beside = (post) => `<a class="post-row" href="${post.url}"><span class="post-row__pic">${picture(post, { small: true })}</span><span class="post-row__text">${meta(post.app, post.date)}<strong class="post-row__title">${inline(post.title)}</strong><span class="post-row__sum">${inline(post.summary)}</span></span></a>`;
const wide = (post) => `<a class="post-wide" href="${post.url}"><span class="post-wide__text">${meta(post.app, post.date)}<strong class="post-wide__title">${inline(post.title)}</strong><span>${inline(post.summary)}</span></span><span class="post-wide__pic">${picture(post)}</span></a>`;
const follow = `<section class="sec sec--tight blog-end"><div class="wrap follow">
<div><h2>Read along without signing up.</h2><p>There is no newsletter and nothing to track you.</p></div>
<div class="btns"><a class="btn btn--primary" href="/blog/feed.xml">Get the RSS feed</a><a class="btn btn--ghost" href="{{github}}">Follow on GitHub <span class="arrow">→</span></a></div>
</div></section>`;

export const blog = (root, site) => {
  const folder = path.join(root, 'src/blog');
  const front = JSON.parse(fs.readFileSync(path.join(folder, 'blog.json'), 'utf8'));
  const posts = fs.readdirSync(folder).filter((f) => f.endsWith('.md')).map((file) => {
    const source = fs.readFileSync(path.join(folder, file), 'utf8');
    const first = source.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n/);
    if (!first) throw new Error(`${file}: the first line must be a comment holding the post's JSON`);
    const post = { slug: path.basename(file, '.md'), file, ...JSON.parse(first[1]) };
    for (const key of ['app', 'date', 'title', 'summary', 'cover']) if (!post[key]) throw new Error(`${file}: "${key}" is missing`);
    if (!APPS[post.app]) throw new Error(`${file}: there is no app called "${post.app}"`);
    return { ...post, url: `/blog/${post.slug}/`, ...markdown(source.slice(first[0].length), file) };
  }).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  const named = (slug) => posts.find((p) => p.slug === slug) || (() => { throw new Error(`blog.json: there is no post called "${slug}"`); })();
  const lead = named(front.lead);
  const near = front.beside.map(named);
  const across = front.wide.map(named);
  const older = posts.filter((p) => ![lead, ...near, ...across].includes(p));

  const pages = [{
    source: 'src/blog/blog.json', out: 'blog/index.html', title: 'Blog – Lumora', description: 'What we are building for church services, why it works the way it does, and what changed.',
    body: `<section class="blog-top"><div class="wrap">
<h1 class="blog-name">Blog</h1>
<div class="front">
<a class="post-lead" href="${lead.url}"><span class="post-lead__pic">${picture(lead, { eager: true })}</span>${meta(lead.app, lead.date)}<strong class="post-lead__title">${inline(lead.title)}</strong><span class="post-lead__sum">${inline(lead.summary)}</span></a>
<div class="front__side">
${near.map(beside).join('\n')}
</div>
</div>
</div></section>

<section class="sec sec--tight"><div class="wrap">
<h2 class="blog-h2">Small changes, as they land.</h2>
<ol class="changes">
${front.changes.map((c) => `<li><time class="mono" datetime="${c.date}">${day(c.date)}</time><b>${mark(c.app)}${APPS[c.app]}</b><span>${inline(c.text)}</span></li>`).join('\n')}
</ol>
</div></section>

<section class="sec sec--tight"><div class="wrap post-wides">
${across.map(wide).join('\n')}
</div></section>
${older.length ? `
<section class="sec sec--tight"><div class="wrap">
<h2 class="blog-h2">Older posts</h2>
<div class="next">
${older.map(beside).join('\n')}
</div>
</div></section>
` : ''}
${follow}`,
  }];

  for (const post of posts) {
    const next = [lead, ...near, ...across, ...older].filter((p) => p !== post).slice(0, 3);
    pages.push({
      source: `src/blog/${post.file}`, out: `blog/${post.slug}/index.html`, title: `${post.title} – Lumora`, description: post.standfirst || post.summary, type: 'article', date: post.date,
      image: post.cover === 'icons' ? '' : post.cover,
      body: `<article>
<div class="post-top"><div class="wrap">
<a class="lk post-back" href="/blog/"><span aria-hidden="true">←</span> All posts</a>
<div class="post-cover">${picture(post, { eager: true, alt: post.alt })}</div>
</div></div>
<div class="wrap post">
<nav class="post-toc" aria-label="In this post"><span>In this post</span>
${post.contents.map((c) => `<a class="lk" href="#${c.id}">${c.title}</a>`).join('\n')}
</nav>
<div class="post-body">
<header class="post-head">${meta(post.app, post.date, true)}
<h1>${inline(post.title)}</h1>
<p>${inline(post.standfirst || post.summary)}</p></header>
${post.html}
</div>
</div>
</article>

<section class="sec sec--tight"><div class="wrap">
<div class="next-head"><h2 class="blog-h2">Read next</h2><a class="card__more" href="/blog/">All posts <span class="arrow">→</span></a></div>
<div class="next">
${next.map(beside).join('\n')}
</div>
</div></section>
${follow}`,
    });
  }

  // Readers have no stylesheet or script of ours, so the buttons are left out, and addresses are whole.
  const whole = (html) => html.replace(/<div class="stages__tabs"[\s\S]*?<\/div>/g, '').replace(/(href|src)="\//g, `$1="${site.url}/`).replace(/href="#[^"]*"/g, '');
  const stamp = (date) => new Date(`${date}T12:00:00Z`).toUTCString();
  const feed = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
<channel>
<title>Lumora</title>
<link>${site.url}/blog/</link>
<description>What we are building for church services, why it works the way it does, and what changed.</description>
<language>en</language>
<atom:link href="${site.url}/blog/feed.xml" rel="self" type="application/rss+xml"/>
<lastBuildDate>${stamp(posts[0].date)}</lastBuildDate>
${posts.map((p) => `<item>
<title>${escape(curl(p.title))}</title>
<link>${site.url}${p.url}</link>
<guid>${site.url}${p.url}</guid>
<pubDate>${stamp(p.date)}</pubDate>
<description>${escape(curl(p.standfirst || p.summary))}</description>
<content:encoded><![CDATA[${whole(p.html)}]]></content:encoded>
</item>`).join('\n')}
</channel>
</rss>
`;
  return { pages, feed, posts, changes: front.changes };
};
