// The simulations on the landing pages: a small copy of the app that shows what it does by
// itself, and hands over to the reader at the first press. No dependencies, nothing stored,
// nothing sent anywhere. The markup is in src/partials/playground.html and play-*.html.
(() => {
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// A small view: the page's template is bound once, and after each change only what differs
// is written to it, so fields keep their focus and canvases keep their pictures.
const HOLE = /\[\[([\w.]+)\]\]/g;
const look = (scope, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), scope);
const fill = (text, scope) => text.replace(HOLE, (_, path) => look(scope, path) ?? '');
const bindAll = (nodes) => { const jobs = [...nodes].flatMap(bind); return (scope) => jobs.forEach((job) => job(scope)); };
const copy = (tpl, before) => {
  const part = tpl.content.cloneNode(true), nodes = [...part.childNodes], update = bindAll(nodes);
  // Children may add nodes of their own beside these, so the ends are marked.
  const start = document.createComment(''), end = document.createComment('');
  part.prepend(start); part.append(end);
  return {
    update, show: () => before.before(part),
    remove: () => { while (start.nextSibling !== end) start.nextSibling.remove(); start.remove(); end.remove(); },
  };
};
function bind(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.data;
    if (!text.includes('[[')) return [];
    return [(scope) => { const now = fill(text, scope); if (node.data !== now) node.data = now; }];
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return [];
  if (node.localName === 'template') {
    const mark = document.createComment(''), { if: test, each, as } = node.dataset;
    node.replaceWith(mark);
    const parts = [];
    return [(scope) => {
      const items = each ? look(scope, each) || [] : look(scope, test) ? [null] : [];
      while (parts.length > items.length) parts.pop().remove();
      items.forEach((item, i) => {
        const isNew = !parts[i];
        if (isNew) parts.push(copy(node, mark));
        parts[i].update(each ? { ...scope, [as]: item } : scope);
        if (isNew) parts[i].show();
      });
    }];
  }
  const jobs = [];
  [...node.attributes].forEach(({ name, value }) => {
    if (name.startsWith('data-on-')) {
      let act;
      node.addEventListener(name.slice(8), (e) => act && act(e));
      node.removeAttribute(name);
      jobs.push((scope) => { act = look(scope, value); });
    } else if (value.includes('[[')) {
      const only = value.match(/^\[\[([\w.]+)\]\]$/);
      let was;
      node.removeAttribute(name);
      jobs.push((scope) => {
        let now = only ? look(scope, only[1]) : fill(value, scope);
        if (name.startsWith('aria-')) now = String(now ?? '');
        if (name === 'value') { if (node.value !== String(now)) node.value = now; return; }
        if (now === was) return;
        was = now;
        if (typeof now === 'boolean') node.toggleAttribute(name, now); else node.setAttribute(name, now ?? '');
      });
    }
  });
  return [...jobs, ...[...node.childNodes].flatMap(bind)];
}
class View {
  start(root, tpl) {
    this.root = root;
    const body = tpl.content.cloneNode(true);
    this.write = bindAll(body.childNodes);
    this.write(this.view());
    root.replaceChildren(body);
    this.mounted();
  }
  setState(change, then) {
    this.state = { ...this.state, ...(typeof change === 'function' ? change(this.state) : change) };
    if (then) then();
    if (this.waiting) return;
    this.waiting = true;
    queueMicrotask(() => { this.waiting = false; this.write(this.view()); this.updated(); });
  }
}

const W = 1280, H = 720;
// Teach's pens and its notebook, from assets/ink.js and assets/psalm.js. Only its page has them.
const PEN = window.LUMORA_INK;
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = '"Iowan Old Style", "Palatino Linotype", Georgia, serif';
const PLAN = [
  { id: 'welcome', name: 'Welcome', lines: ['Good morning.', 'We’re glad you’re here.'] },
  { id: 'ag1', name: 'Amazing Grace, 1', lines: ['Amazing grace! how sweet the sound,', 'That saved a wretch like me!'] },
  { id: 'ag2', name: 'Amazing Grace, 2', lines: ['I once was lost, but now am found,', 'Was blind, but now I see.'] },
  { id: 'ag3', name: 'Amazing Grace, 3', lines: ['’Twas grace that taught my heart to fear,', 'And grace my fears relieved;'] },
  { id: 'ag4', name: 'Amazing Grace, 4', lines: ['How precious did that grace appear', 'The hour I first believed!'] },
  { id: 'jn1', name: 'John 15:5, part 1', ref: 'John 15:5 · KJV', lines: ['I am the vine, ye are the branches:', 'He that abideth in me, and I in him,'] },
  { id: 'jn2', name: 'John 15:5, part 2', ref: 'John 15:5 · KJV', lines: ['the same bringeth forth much fruit:', 'for without me ye can do nothing.'] },
  { id: 'bless', name: 'Blessing', ref: 'Numbers 6:24 · KJV', lines: ['The LORD bless thee,', 'and keep thee.'] },
];
const LIBRARY = [
  { id: 'ps23', name: 'Psalm 23', ref: 'Psalm 23:1 · KJV', lines: ['The LORD is my shepherd;', 'I shall not want.'] },
  { id: 'jn316', name: 'John 3:16', ref: 'John 3:16 · KJV', lines: ['For God so loved the world, that he gave', 'his only begotten Son…'] },
  { id: 'is9', name: 'Isaiah 9:2', ref: 'Isaiah 9:2 · KJV', lines: ['The people that walked in darkness', 'have seen a great light.'] },
  { id: 'holy', name: 'Holy, Holy, Holy', lines: ['Holy, holy, holy! Lord God Almighty!', 'Early in the morning our song shall rise to Thee;'] },
  { id: 'joy', name: 'Joy to the World', lines: ['Let every heart prepare Him room,', 'And heaven and nature sing.'] },
];
const SCENES = [
  { id: 'wide', name: 'Wide' }, { id: 'words', name: 'Band + words' }, { id: 'pulpit', name: 'Pulpit' },
  { id: 'both', name: 'Slides + pulpit' }, { id: 'slides', name: 'Slides' }, { id: 'roam', name: 'Roaming' },
];
const POSTERS = [
  { name: 'Waiting Well', by: 'Advent', cam: 'wide', tint: '#24349a', serif: true },
  { name: 'Rooted', by: 'Ephesians 3', cam: 'pulpit', tint: '#1d6b45' },
  { name: 'Night of Worship', by: 'November', cam: 'keys', tint: '#6b35b8' },
  { name: 'Ordinary Days', by: 'Psalms', cam: 'roam', tint: '#a85a1e', serif: true },
];
const LOOKS = [
  { id: 'dawn', name: 'Dawn', css: 'linear-gradient(35deg,#f09a4a,#ad416c 48%,#2b2160)' },
  { id: 'deep', name: 'Deep blue', css: 'linear-gradient(150deg,#3558d4,#25187a)' },
  { id: 'plain', name: 'Plain', css: '#0d1016' },
];
const INKS = [{ name: 'Black', hex: '#1a1f2b' }, { name: 'Violet', hex: '#8040db' }, { name: 'Blue', hex: '#2166cc' }, { name: 'Red', hex: '#e03d3d' }, { name: 'Green', hex: '#338c54' }];
const TOOLS = ['pen', 'marker', 'erase', 'select', 'point', 'focus'], MOST_PAGES = 5;
const COLOURS = [{ name: 'Navy', hex: '#24406f' }, { name: 'Green', hex: '#1f6b4a' }, { name: 'Wine', hex: '#8c2f45' }, { name: 'Purple', hex: '#6a3fb5' }, { name: 'Ochre', hex: '#96631a' }];
const CHANNELS = [{ id: 'mic', name: 'Pulpit mic' }, { id: 'band', name: 'Band' }, { id: 'amb', name: 'Room mics' }, { id: 'main', name: 'Master' }];
// Display: a made-up church's screens, in its colours, and what is on them at three moments of the week.
const SIGNS = [
  { id: 'front', name: 'Front doors', w: 1920, h: 1080, at: 0 }, { id: 'desk', name: 'Welcome desk', w: 1080, h: 1920, at: 1 },
  { id: 'hall', name: 'East hallway', w: 1920, h: 1080, at: 2 }, { id: 'over', name: 'Overflow room', w: 1920, h: 1080, at: 3 },
];
const MOMENTS = [
  { id: 'week', name: 'A weekday', time: 'Wed 14:10', items: ['notice', 'times', 'water', 'beams'] },
  { id: 'before', name: 'Before church', time: 'Sun 8:52', items: ['countdown'] },
  { id: 'service', name: 'In the service', time: 'Sun 9:15', items: ['notice', 'welcome', 'paper'] },
];
const SIGN_NAMES = { times: 'Sunday times', countdown: 'Next service', welcome: 'Welcome' };
const BRANDS = [
  { name: 'Harbor blue', ground: '#0f2430', text: '#f7f4ec', muted: '#b5c4c9', accent: '#f2b84b', mid: '#d55d59' },
  { name: 'Wine', ground: '#3a1220', text: '#fbf1ea', muted: '#dcbcc0', accent: '#ff9d7a', mid: '#da5468' },
  { name: 'Forest', ground: '#12301f', text: '#f3f6ea', muted: '#b9cdb8', accent: '#c9e265', mid: '#3f9a6b' },
];
// Comms: the director's channels, who is on them, and what the volunteer at camera 2 may hear.
const LINES = [
  { id: 'production', name: 'Production', ink: '#c3a0ff', ground: '#35235a', who: 'With the whole crew', heard: true },
  { id: 'cameras', name: 'Cameras', ink: '#8fbcff', ground: '#17335f', who: 'With Marcus, Priya and Tom', heard: true },
  { id: 'stage', name: 'Stage', ink: '#ffb27a', ground: '#55290c', who: 'With Priya, Sam and Elena', heard: true },
  { id: 'audio', name: 'Audio', ink: '#5fe0c8', ground: '#073f37', who: 'With Sam and Elena' },
  { id: 'lighting', name: 'Lighting', ink: '#e4d45c', ground: '#3d3706', who: 'With Noah' },
  { id: 'front', name: 'Front of House', ink: '#ff9fce', ground: '#50203b', who: 'With Joy' },
];
const CUES = ['Stand by', 'Go', 'Wrap up'];
const TALK_ICONS = {
  mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7',
  wave: 'M4 10v4M8 7v10M12 3.5v17M16 7v10M20 10v4',
  off: 'M4 4l16 16M9 9v2a3 3 0 0 0 4.6 2.5M15 10.5V6a3 3 0 0 0-5.7-1.3M5.5 11a6.5 6.5 0 0 0 10 5.5M18.5 11a6.5 6.5 0 0 1-.8 3.1M12 17.5V21M8.5 21h7',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  open: 'M6 11h12v9H6zM8.5 11V7a3.5 3.5 0 0 1 6.8-1.2',
};
const list = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
// Example designs: a picture, and where the words and the sign-up code go on the layout's grid, 48 by 27.
const DESIGNS = [
  { id: 'waves', name: 'Harbor picnic', eyebrow: 'Everyone welcome', title: 'Picnic by the harbor', when: 'Saturday at noon, on the green', words: [3, 14], qr: [37, 15], face: '' },
  { id: 'harbor', name: 'Sunset walk', eyebrow: 'This Friday', title: 'Sunset walk', when: 'Meet at the lighthouse, 7:30', words: [3, 14], qr: [20, 2], face: '' },
  { id: 'water', name: 'Baptism Sunday', eyebrow: 'Come and see', title: 'Baptism Sunday', when: 'After the second service', words: [3, 14], qr: [37, 15], face: 'italic' },
  { id: 'beams', name: 'Night of worship', eyebrow: 'Friday 7 pm', title: 'Night of worship', when: 'Doors open at half past six', words: [3, 14], qr: [37, 15], face: 'loud' },
  { id: 'paper', name: 'New series', eyebrow: 'A new series', title: 'Abide', when: 'Six weeks in John 15', words: [3, 14], qr: [37, 15], face: 'huge' },
];
const LAYOUT = { ...DESIGNS[0], brand: 0 };
// How much of the grid each part takes.
const PARTS = { words: [31, 11], qr: [8, 10] };
// The address of Display's page as a QR code: 29 rows of 29 modules, each row a number.
const QR = '8u1k73 4igx1d 6he4pp 6hh0m5 6gh1zx 4jcta9 8tz2pr 152io 31rvfx 5a6v9p 1go6la 5c4lpi 48e25k 6uyc2w 403if7 46gqar 3qbern r8dbf 5n74j3 20b8k9 6cv8qm mxhv 8u8uak 4jj66s 6gfrp5 6h0a1h 6gfbbp 4jdxgq 8tfcgq'.split(' ').map((n) => parseInt(n, 36));
const VERSES = {
  welcome: ['*Good morning.', 'We’re glad you’re here.'], ag1: ['*Amazing grace!', 'how sweet the sound,', 'That saved a wretch like me!'],
  ag2: ['I once was lost, but now am', '*found,', 'Was blind, but now I see.'], ag3: ['’Twas grace that taught my heart to fear,', '*And grace', 'my fears relieved;'],
  ag4: ['How precious did that', '*grace appear', 'The hour I first believed!'], jn1: ['*I am the vine,', 'ye are the branches: He that abideth in me,', 'and I in him,'],
  jn2: ['the same bringeth forth', '*much fruit:', 'for without me ye can do nothing.'], bless: ['The LORD', '*bless thee,', 'and keep thee.'],
};
// Chance that falls the same way every time, so that a picture is the same picture.
const dice = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mix = (a, b, t) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;
const LEAD = '#0a0713';
// Panes of glass in rings round a point; `tint` colours one by its middle: its place, and how far out it is.
const panes = (c, x, y, seed, tint, n = 26) => {
  const chance = dice(seed), rings = [70, 140, 215, 300, 395, 500, 620, 760, 920, 1110, 1340];
  const at = rings.map((r, i) => Array.from({ length: n }, (_, j) => { const a = ((j + (i % 2) / 2 + (chance() - 0.5) * 0.45) / n) * Math.PI * 2, far = r * (1 + (chance() - 0.5) * 0.09); return [x + Math.cos(a) * far, y + Math.sin(a) * far]; }));
  c.strokeStyle = LEAD; c.lineWidth = 6; c.lineJoin = 'round';
  const pane = (p) => { const mx = (p[0][0] + p[1][0] + p[2][0]) / 3, my = (p[0][1] + p[1][1] + p[2][1]) / 3; c.fillStyle = tint(mx, my, Math.hypot(mx - x, my - y), chance); c.beginPath(); p.forEach((q) => c.lineTo(...q)); c.closePath(); c.fill(); c.stroke(); };
  c.fillStyle = tint(x, y, 0, chance); c.beginPath(); c.arc(x, y, 80, 0, 7); c.fill();
  for (let i = 0; i + 1 < rings.length; i += 1) for (let j = 0; j < n; j += 1) {
    const a = at[i][j], b = at[i][(j + 1) % n], m = at[i + 1][(j + (i % 2)) % n], o = at[i + 1][(j + (i % 2) + n - 1) % n];
    pane([a, b, m]); pane([a, m, o]);
  }
};
const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`;
// A part of the window with an edge of its own: hills, or the sea.
const piece = (c, edge, x, y, seed, tint) => {
  const path = () => { c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= W; i += 16) c.lineTo(i, edge(i)); c.lineTo(W, H); c.closePath(); };
  c.save(); path(); c.clip(); panes(c, x, y, seed, tint, 22); c.restore();
  c.strokeStyle = LEAD; c.lineWidth = 11; path(); c.stroke();
};
const disc = (c, x, y, r, from, to) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, from); g.addColorStop(1, to); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.strokeStyle = LEAD; c.lineWidth = 9; c.stroke(); };
const glow = (c, x, y, r, color, w = W, h = H) => { c.globalCompositeOperation = 'screen'; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; };
const dawn = (k) => (x, y, d, chance) => { const t = Math.min(1, (d / 1000) * (1.25 - 0.4 * k)); return hsl(44 - 155 * t ** 0.85 + (chance() - 0.5) * 24, 80 - 14 * t, 62 - 42 * t + (chance() - 0.5) * 16); };
const land = (h, l) => (x, y, d, chance) => hsl(h + (chance() - 0.5) * 34, 52, l + (chance() - 0.5) * 14);
const GLASS = [
  // Good morning: the sun at the edge of the hills.
  (c) => { panes(c, 640, 640, 7, dawn(0.2)); disc(c, 640, 610, 120, '#fff6dc', '#ffb84f'); piece(c, (x) => 590 + Math.sin(x / 210) * 36, 300, 800, 31, land(265, 24)); glow(c, 640, 610, 560, 'rgb(255 170 80 / 0.45)'); },
  // Amazing grace: a rose window.
  (c) => {
    panes(c, 640, 350, 5, (x, y, d, chance) => (d < 300 ? hsl(330 + d / 6 + (chance() - 0.5) * 20, 70, 34 + chance() * 14) : dawn(0)(x, y, d, chance)), 24);
    for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2; c.save(); c.translate(640 + Math.cos(a) * 420, 350 + Math.sin(a) * 420); c.rotate(a); c.scale(1.5, 1); disc(c, 0, 0, 62, i % 2 ? '#ffe09a' : '#ff9fb2', i % 2 ? '#e8862e' : '#a3245f'); c.restore(); }
    glow(c, 640, 350, 700, 'rgb(190 70 190 / 0.3)');
  },
  // Lost, and found: one star over the sea, and its light on the water.
  (c) => {
    panes(c, 1010, 130, 11, (x, y, d, chance) => hsl(228 - d / 18 + (chance() - 0.5) * 26, 62, Math.max(12, 52 - d / 17) + (chance() - 0.5) * 9));
    c.save(); c.translate(1010, 130); c.fillStyle = '#fff3cf'; c.strokeStyle = LEAD; c.lineWidth = 7; c.beginPath(); for (let i = 0; i < 16; i += 1) { const a = (i / 16) * Math.PI * 2, d = i % 2 ? 26 : i % 4 ? 62 : 118; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); c.fill(); c.stroke(); c.restore();
    piece(c, (x) => 545 + Math.sin(x / 95) * 13, 1010, 420, 17, (x, y, d, chance) => (Math.abs(x - 1010) < 40 + (y - 540) * 0.7 ? hsl(44, 80, 52 + chance() * 20) : hsl(196 + chance() * 26, 66, 18 + chance() * 17)));
    glow(c, 1010, 130, 620, 'rgb(150 180 255 / 0.4)');
  },
  // Fears relieved: day comes over the mountains.
  (c) => {
    panes(c, 170, 130, 13, dawn(0.7)); disc(c, 170, 130, 104, '#fffbe6', '#ffcb5e');
    const peak = (a, b) => (x) => 700 - Math.max(...a.map(([m, h]) => h - Math.abs(x - m) * b));
    piece(c, peak([[900, 330], [1180, 260], [560, 170]], 0.62), 900, 380, 23, land(288, 34)); piece(c, peak([[180, 150], [700, 190], [1090, 160]], 0.4), 640, 900, 29, land(222, 24));
    glow(c, 170, 130, 760, 'rgb(255 180 90 / 0.5)');
  },
  // The first hour: high sun, green hills and a path home.
  (c) => {
    panes(c, 640, 90, 19, (x, y, d, chance) => hsl(46 + Math.min(160, d / 3.6) + (chance() - 0.5) * 20, 76, 64 - d / 32 + (chance() - 0.5) * 12)); disc(c, 640, 60, 118, '#fffdf0', '#ffd873');
    piece(c, (x) => 520 + Math.sin(x / 190 + 1) * 46, 900, 700, 37, land(150, 30)); piece(c, (x) => 610 + Math.sin(x / 250 + 3.4) * 36, 200, 860, 41, (x, y, d, chance) => (Math.abs(x - 640 - Math.sin(y / 40) * 40) < (y - 560) * 0.62 ? hsl(42, 78, 56 + chance() * 14) : hsl(112 + chance() * 30, 50, 24 + chance() * 14)));
    glow(c, 640, 60, 640, 'rgb(255 220 130 / 0.45)');
  },
  // The vine, twice: in leaf, then in fruit.
  ...[0, 1].map((fruit) => (c) => {
    const chance = dice(43 + fruit);
    panes(c, 640, 360, 47 + fruit, (x, y, d, roll) => (fruit ? hsl(34 - d / 14 + roll() * 18, 70, 42 - d / 45 + roll() * 12) : hsl(170 + roll() * 50, 52, 20 + roll() * 16)));
    [[(t) => 90 + Math.sin(t * 7) * 34, 1], [(t) => 625 + Math.sin(t * 6 + 2) * 30, -1]].forEach(([line, way]) => {
      const stem = () => { c.beginPath(); for (let t = 0; t <= 1.001; t += 0.02) c.lineTo(t * W, line(t)); }; c.lineCap = 'round'; c.strokeStyle = LEAD; c.lineWidth = 30; stem(); c.stroke(); c.strokeStyle = '#a4693a'; c.lineWidth = 17; stem(); c.stroke();
      for (let i = 0; i < 13; i += 1) {
        const t = (i + 0.5) / 13, x = t * W, y = line(t), up = i % 2 ? 1 : -1;
        if (fruit && i % 3 === 1) { [[-30, 34], [2, 30], [34, 34], [-15, 64], [18, 64], [2, 94]].forEach(([dx, dy]) => disc(c, x + dx, y + dy * (way > 0 ? 1 : -1), 21, '#d79bff', '#6a2399')); continue; }
        c.save(); c.translate(x, y); c.rotate(up * 0.9 + chance() * 0.7 + (up < 0 ? Math.PI : 0)); c.fillStyle = hsl(84 + chance() * 56, 60, 36 + chance() * 18); c.strokeStyle = LEAD; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(28, -58, 92, -52, 116, 0); c.bezierCurveTo(92, 52, 28, 58, 0, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(94, 0); c.lineWidth = 4; c.stroke(); c.restore();
      }
    });
  }),
  // The blessing: light from above.
  (c) => { panes(c, 640, -40, 53, (x, y, d, chance) => { const ray = Math.floor((Math.atan2(y + 40, x - 640) / Math.PI) * 13) % 2; return hsl((ray ? 44 : 270) + (chance() - 0.5) * 24, 70, (ray ? 66 : 40) - d / 34 + (chance() - 0.5) * 10); }); glow(c, 640, 0, 760, 'rgb(255 214 130 / 0.55)'); },
];
// The pictures behind Display's own layouts, in a church's colours.
const soft = (c, w, h, from, to, color) => { const g = c.createLinearGradient(0, h * from, 0, h * to); g.addColorStop(0, `${color}00`); g.addColorStop(1, `${color}d9`); c.fillStyle = g; c.fillRect(0, 0, w, h); };
// Between the ground and the accent the light goes by way of a colour of its own (`mid`): mixed straight, blue and gold make mud.
const PAINT = {
  // A low sun over layers of sea.
  waves(c, w, h, b) {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.6), x = w * (h > w ? 0.5 : 0.66), y = h * 0.44, r = Math.min(w, h) * 0.2;
    sky.addColorStop(0, mix(b.ground, '#000000', 0.25)); sky.addColorStop(0.5, mix(b.ground, b.mid, 0.5)); sky.addColorStop(0.8, mix(b.mid, b.accent, 0.45)); sky.addColorStop(1, mix(b.accent, b.text, 0.25)); c.fillStyle = sky; c.fillRect(0, 0, w, h);
    for (let i = 5; i > 0; i -= 1) { c.fillStyle = `${b.text}12`; c.beginPath(); c.arc(x, y, r * (1 + i * 0.42), 0, 7); c.fill(); }
    c.fillStyle = mix(b.accent, '#ffffff', 0.62); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8, top = h * (0.46 + t * 0.44), swell = 14 + i * 7, long = 150 + i * 46;
      const line = () => { c.beginPath(); for (let q = -20; q <= w + 20; q += 14) c.lineTo(q, top + Math.sin(q / long + i * 1.9) * swell + Math.sin(q / (long * 0.43) + i) * swell * 0.35); };
      line(); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fillStyle = mix(mix(b.mid, b.ground, 0.4), mix(b.ground, '#000000', 0.32), t ** 0.6); c.fill();
      line(); c.strokeStyle = `${b.text}${['66', '55', '44', '38', '2c', '22', '1a', '14', '10'][i]}`; c.lineWidth = 4; c.stroke();
    }
    const chance = dice(3); c.fillStyle = `${mix(b.accent, '#ffffff', 0.6)}b0`;
    for (let i = 0; i < 34; i += 1) { const t = chance(), wide = r * (0.25 + t * 0.9) * (0.4 + chance()); c.beginPath(); c.roundRect(x - wide / 2 + (chance() - 0.5) * r * 0.9, h * (0.49 + t * 0.26), wide, 5, 3); c.fill(); }
    soft(c, w, h, 0.5, 1, mix(b.ground, '#000000', 0.3));
  },
  // Rings on still water, with the light broken in it.
  water(c, w, h, b) {
    const x = w * (h > w ? 0.5 : 0.68), y = h * 0.36, g = c.createRadialGradient(x, y, 0, x, y, Math.max(w, h) * 0.8), lit = mix(b.ground, '#7fe3ee', 0.62);
    g.addColorStop(0, mix(lit, '#ffffff', 0.35)); g.addColorStop(0.35, lit); g.addColorStop(1, mix(b.ground, '#000000', 0.2)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const chance = dice(9); c.globalCompositeOperation = 'screen'; c.lineCap = 'round';
    for (let i = 0; i < 150; i += 1) { const px = chance() * w, py = chance() * h, d = 40 + chance() * 130; c.strokeStyle = `rgb(200 250 255 / ${0.04 + chance() * 0.13})`; c.lineWidth = 3 + chance() * 9; c.beginPath(); c.moveTo(px, py); c.bezierCurveTo(px + d * 0.3, py - d * 0.35, px + d * 0.7, py + d * 0.35, px + d, py - d * 0.1); c.stroke(); }
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 15; i += 1) { const r = 34 + i ** 1.45 * 26; c.lineWidth = Math.max(3, 17 - i); c.strokeStyle = `rgb(255 255 255 / ${0.8 - i * 0.05})`; c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, 7); c.stroke(); c.strokeStyle = `${mix(b.ground, '#000000', 0.3)}55`; c.beginPath(); c.ellipse(x, y + 13, r, r * 0.42, 0, 0, 7); c.stroke(); }
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x, y - 210); c.bezierCurveTo(x + 14, y - 150, x + 44, y - 130, x + 44, y - 92); c.arc(x, y - 92, 44, 0, Math.PI); c.bezierCurveTo(x - 44, y - 130, x - 14, y - 150, x, y - 210); c.fill();
    soft(c, w, h, 0.42, 1, mix(b.ground, '#000000', 0.35));
  },
  // Stage lights in haze, and the people in front of them.
  beams(c, w, h, b) {
    c.fillStyle = mix(b.ground, '#05030c', 0.72); c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'screen';
    const hues = [b.accent, '#b04cff', '#ff4f8b', '#3fa9ff', b.accent, '#b04cff', '#ff7a45'];
    hues.forEach((hue, i) => { const x = w * ((i + 0.5) / hues.length), lean = (0.5 - (i + 0.5) / hues.length) * w * 0.95 + (i % 2 ? 150 : -150), far = h * 0.86, g = c.createLinearGradient(x, 0, x + lean, far); g.addColorStop(0, `${hue}e0`); g.addColorStop(0.5, `${hue}58`); g.addColorStop(1, `${hue}00`); c.fillStyle = g; c.beginPath(); c.moveTo(x - 9, -10); c.lineTo(x + 9, -10); c.lineTo(x + lean + 170, far); c.lineTo(x + lean - 170, far); c.fill(); });
    hues.forEach((hue, i) => glow(c, w * ((i + 0.5) / hues.length), 0, 170, '#ffffff', w, h)); c.globalCompositeOperation = 'screen';
    const chance = dice(15); for (let i = 0; i < 170; i += 1) { c.fillStyle = `rgb(255 255 255 / ${chance() * 0.4})`; c.beginPath(); c.arc(chance() * w, chance() * h * 0.8, 1 + chance() * 4, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#04030a'; c.strokeStyle = '#04030a'; c.lineCap = 'round';
    for (let row = 0; row < 2; row += 1) for (let x = -20 + row * 50; x < w + 60; x += 112) { const y = h * (0.83 + row * 0.07) + chance() * 40; c.beginPath(); c.arc(x, y, 33, 0, 7); c.fill(); c.beginPath(); c.ellipse(x, y + 118, 66, 92, 0, 0, 7); c.fill(); if (chance() > 0.45) { c.lineWidth = 21; [-1, 1].forEach((k) => { c.beginPath(); c.moveTo(x + k * 44, y + 70); c.quadraticCurveTo(x + k * 74, y - 20, x + k * (50 + chance() * 22), y - 95 - chance() * 45); c.stroke(); }); } }
    soft(c, w, h, 0.34, 0.95, '#04030a');
  },
  // Cut paper, one sheet under another.
  paper(c, w, h, b) {
    const x = w * (h > w ? 0.56 : 0.7), y = h * (h > w ? 0.3 : 0.42), big = Math.max(w, h);
    c.fillStyle = mix(b.ground, '#000000', 0.2); c.fillRect(0, 0, w, h);
    for (let i = 9; i >= 0; i -= 1) {
      const r = big * (0.055 + i * 0.062), t = i / 9; c.save(); c.shadowColor = 'rgb(0 0 0 / 0.5)'; c.shadowBlur = 34; c.shadowOffsetY = 14;
      c.fillStyle = i === 0 ? mix(b.accent, '#ffffff', 0.75) : i < 5 ? mix(mix(b.accent, '#ffffff', 0.22), mix(b.accent, '#d2356b', 0.72), (i - 1) / 4) : mix(mix(b.accent, '#d2356b', 0.72), b.ground, ((i - 4) / 5) ** 0.7);
      c.beginPath(); for (let a = 0; a < Math.PI * 2; a += 0.05) { const d = r * (1 + 0.13 * Math.sin(a * 3 + i * 0.55) + 0.07 * Math.sin(a * 5 - i * 0.8) + 0.03 * Math.sin(a * 9 + i)); c.lineTo(x + Math.cos(a) * d * 1.12, y + Math.sin(a) * d); } c.closePath(); c.fill(); c.restore();
    }
    const g = c.createLinearGradient(0, 0, w * 0.75, 0); g.addColorStop(0, `${mix(b.ground, '#000000', 0.25)}cc`); g.addColorStop(1, `${b.ground}00`); c.fillStyle = g; c.fillRect(0, 0, w, h); soft(c, w, h, 0.45, 1, mix(b.ground, '#000000', 0.3));
  },
  // Light through an arched window, arch within arch.
  arch(c, w, h, b) {
    const tall = h > w, x = tall ? w / 2 : w * 0.79, foot = tall ? h * 0.45 : h * 1.02, wide = tall ? w * 0.4 : w * 0.17, up = tall ? h * 0.24 : h * 0.52;
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, mix(b.ground, '#000000', 0.3)); g.addColorStop(1, mix(b.ground, b.mid, 0.16)); c.fillStyle = g; c.fillRect(0, 0, w, h);
    glow(c, x, foot - up * 0.6, wide * 3.6, `${b.accent}66`, w, h);
    for (let i = 0; i < 8; i += 1) { const r = wide * (1 - i * 0.12), top = foot - up; c.save(); c.shadowColor = 'rgb(0 0 0 / 0.35)'; c.shadowBlur = 24; c.fillStyle = i === 7 ? mix(b.accent, '#ffffff', 0.82) : (i < 4 ? mix(mix(b.ground, b.mid, 0.35), b.mid, i / 3) : mix(b.mid, mix(b.accent, '#ffffff', 0.45), (i - 3) / 3)); c.beginPath(); c.moveTo(x - r, foot); c.lineTo(x - r, top); c.arc(x, top, r, Math.PI, 0); c.lineTo(x + r, foot); c.fill(); c.restore(); }
    if (tall) { c.fillStyle = mix(b.accent, b.ground, 0.4); c.fillRect(x - wide * 1.12, foot, wide * 2.24, 14); }
  },
  // The sun coming up, ray by ray.
  burst(c, w, h, b) {
    const x = w / 2, y = h * 1.02, far = Math.hypot(w, h);
    for (let i = 0; i < 36; i += 1) { const a = Math.PI + (i / 36) * Math.PI, g = c.createRadialGradient(x, y, 0, x, y, far * 0.95); g.addColorStop(0, mix(b.accent, b.mid, i % 2 ? 0.15 : 0.6)); g.addColorStop(0.45, mix(b.ground, b.mid, i % 2 ? 0.55 : 0.28)); g.addColorStop(1, mix(b.ground, '#000000', i % 2 ? 0.1 : 0.32)); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, far, a, a + Math.PI / 36 + 0.002); c.fill(); }
    for (let i = 5; i >= 0; i -= 1) { const r = Math.min(w, h) * (0.13 + i * 0.055); c.fillStyle = i ? `${mix(b.accent, '#ffffff', 0.5 - i * 0.07)}${['ff', 'd0', 'a0', '70', '48', '28'][i]}` : mix(b.accent, '#ffffff', 0.8); c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.fill(); }
  },
};
const fresh = (app) => ({
  tool: 'pen', ink: 0, page: 0, held: false, slip: '', adding: false, covering: false, focus: '', count: 3, undos: 0,
  slides: PLAN, live: 'ag1', next: null, black: false, clear: false, look: 'dawn', query: '',
  prev: 'pulpit', prog: 'wide', progBlack: false, air: true, nameUp: false, bugUp: app === 'live',
  level: { mic: 78, band: 30, amb: 45, main: 80 }, muted: {},
  view: 'home', row: 0, col: 0, info: true, msg: 0, pct: 34,
  church: '', colour: '#24406f',
  draft: LAYOUT, sent: LAYOUT, shown: LAYOUT, grab: '', moment: 'week', turn: 0, left: 482, say: 'Use the side doors', saying: '', net: true,
  talk: {}, mute: false, camLive: 1, camNext: 3, cue: '', lost: false,
});

// What a simulation can do. Time stands still while it is paused or off the screen.
const STOP = Symbol('stop');
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const hands = (play, run) => {
  const wait = (ms, each) => {
    if (run.dry) { run.all += ms; return Promise.resolve(); }
    if (each && play.still()) { each(1); each = null; }
    return new Promise((done, stop) => {
      let t = 0, last = 0;
      const tick = (now) => {
        if (run.over) { stop(STOP); return; }
        const d = last ? Math.min(now - last, 250) : 0;
        last = now;
        if (play.state.mode === 'playing' && play.onScreen && !document.hidden) {
          t += d; run.spent += d;
          if (each) each(Math.min(1, t / ms));
          const bar = play.root.querySelector(`[data-bar="${play.state.step}"]`);
          if (bar) bar.style.transform = `scaleX(${Math.min(1, run.spent / run.all)})`;
          if (t >= ms) { done(); return; }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  };
  const put = (x, y) => { play.spot = [x, y]; play.cursor.style.transform = `translate(${x}px, ${y}px)`; play.cursor.classList.add('is-shown'); };
  const find = (at) => play.root.querySelector(`[data-at="${at}"]`);
  const middle = (el, fx = 0.5, fy = 0.5) => { const r = el.getBoundingClientRect(), o = play.root.getBoundingClientRect(); return r.width ? [r.left - o.left + r.width * fx, r.top - o.top + r.height * fy] : null; };
  const onPage = ([x, y]) => middle(play.root.querySelector('canvas[data-paint="page"]'), x / W, y / H);
  const glide = (to, ms = 600) => {
    if (run.dry) return wait(ms);
    const end = to(); if (!end) return wait(ms);
    const from = play.spot || [end[0] + 90, end[1] + 70];
    return wait(ms, (t) => put(from[0] + (end[0] - from[0]) * ease(t), from[1] + (end[1] - from[1]) * ease(t)));
  };
  const press = (down) => play.cursor.classList.toggle('is-down', down);
  return {
    wait,
    swap: () => { if (!run.dry) play.swap(true); },
    set: (change) => { if (!run.dry) play.setState(change); },
    async tap(at, then = 450) {
      await glide(() => { const el = find(at); return el && middle(el); });
      if (!run.dry) press(true);
      await wait(130);
      if (!run.dry) { const el = find(at); if (el) el.click(); press(false); }
      await wait(then);
    },
    // A talk key, held for as long as somebody would speak.
    async hold(id, ms, then = 500) {
      await glide(() => { const el = find(`talk:${id}`); return el && middle(el, 0.5, 0.6); });
      if (!run.dry) { press(true); play.talk(id, 'held'); }
      await wait(ms);
      if (!run.dry) { press(false); play.hush(id); }
      await wait(then);
    },
    async type(at, key, text) {
      await glide(() => { const el = find(at); return el && middle(el, 0.2); });
      for (let i = 1; i <= text.length; i += 1) { if (!run.dry) play.setState({ [key]: text.slice(0, i) }); await wait(95); }
      await wait(400);
    },
    // Along points on the page, with the tool that is picked.
    async draw(points, ms) {
      await glide(() => onPage(points[0]), 450);
      const far = [0];
      points.slice(1).forEach(([x, y], i) => far.push(far[i] + Math.hypot(x - points[i][0], y - points[i][1])));
      const at = (t) => { const d = t * far[far.length - 1]; let i = 1; while (i < far.length - 1 && far[i] < d) i += 1; const f = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return points[i].map((v, k) => points[i - 1][k] + (v - points[i - 1][k]) * f); };
      if (!run.dry) { play.touch(points[0]); if (play.still()) points.forEach((p) => play.drag(p)); }
      await wait(ms, (t) => { const xy = at(t); play.drag(xy); const spot = onPage(xy); if (spot) put(...spot); });
      if (!run.dry) { play.lift(); if (play.dot) { play.dot = null; play.repaint(); } }
      await wait(250);
    },
    // A part of Display's layout, to another place on its grid.
    async carry(id, to, ms) {
      await glide(() => { const el = find(`part:${id}`); return el && middle(el); });
      if (!run.dry) { press(true); play.setState({ grab: id }); }
      const from = play.state.draft[id];
      await wait(ms, (t) => {
        play.place(id, from.map((v, k) => v + (to[k] - v) * ease(t)));
        const el = play.root.querySelector('.play-canvas'), part = PARTS[id], spot = el && middle(el, (from[0] + (to[0] - from[0]) * ease(t) + part[0] / 2) / 48, (from[1] + (to[1] - from[1]) * ease(t) + part[1] / 2) / 27);
        if (spot) put(...spot);
      });
      if (!run.dry) { press(false); play.setState({ grab: '' }); }
      await wait(350);
    },
    // A touch on the page itself, as lifts a cover.
    async touch(xy, then) {
      await glide(() => onPage(xy));
      if (!run.dry) { press(true); play.touch(xy); play.lift(); }
      await wait(130);
      if (!run.dry) press(false);
      await wait(then);
    },
    async grow(ms) {
      await wait(ms, (t) => {
        const xy = play.grow(t), spot = xy && onPage(xy), was = play.spot || spot;
        if (spot) put(was[0] + (spot[0] - was[0]) * 0.22, was[1] + (spot[1] - was[1]) * 0.22);
      });
    },
    async fade(id, to, ms) {
      const thumb = (v) => { const el = find(`fader:${id}`); return el && middle(el, 0.5, 1 - (0.08 + 0.84 * (v / 100))); };
      const from = play.state.level[id];
      await glide(() => thumb(from));
      if (!run.dry) press(true);
      await wait(ms, (t) => { const v = Math.round(from + (to - from) * ease(t)); play.setState((s) => ({ level: { ...s.level, [id]: v } })); const spot = thumb(v); if (spot) put(...spot); });
      if (!run.dry) press(false);
      await wait(350);
    },
  };
};
const ring = (x, y, rx, ry, turns = 1.08) => Array.from({ length: 41 }, (_, i) => { const a = -2.2 + (i / 40) * turns * Math.PI * 2; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });

const WALK = { ...LAYOUT, ...DESIGNS[1], qr: [37, 15] };
const DONE = { draft: WALK, sent: WALK, shown: WALK };

// What each simulation shows: a name, a line about it, and what happens. Each starts afresh.
const SHOWS = {
  teach: [
    ['Write, and the room follows', 'Every stroke is on the room’s screen as you make it. The red edge says so.', async (h) => { await h.grow(9000); await h.wait(1300); }],
    ['Highlight and point', 'Mark a line, or point with a dot that leaves nothing behind.', async (h) => {
      await h.wait(400); await h.tap('marker'); await h.draw([[134, 394], [270, 391], [408, 392]], 1000);
      await h.tap('point'); await h.draw(ring(1106, 252, 70, 62, 2), 2400); await h.wait(500);
    }],
    ['Cover the answer', 'You can read it. The room can’t, until you touch it.', async (h) => {
      await h.wait(400); await h.tap('add'); await h.tap('addcover'); await h.draw([[128, 482], [430, 590]], 900);
      await h.wait(1500); await h.touch([280, 530], 1500);
    }],
    ['Hold the room', 'Look ahead and draw what comes next, then let the room catch up.', async (h) => {
      await h.wait(400); await h.tap('hold', 700); await h.tap('page:1', 600); await h.tap('ink:3', 250); await h.draw([[98, 340], [240, 334], [420, 338]], 900);
      await h.wait(1100); await h.tap('hold', 1700);
    }],
    ['Focus on one part', 'Dim the rest of the page, or show that part large.', async (h) => {
      await h.wait(400); await h.tap('focus'); await h.draw([[84, 476], [440, 596]], 900); await h.wait(1500);
      await h.tap('focusswap', 2000); await h.tap('focusend', 900);
    }],
    ['Hear from the booth', 'A message from Lumora Present reaches your page. The room never sees it.', async (h) => { await h.wait(900); h.set({ slip: '5 minutes left' }); await h.wait(2600); await h.tap('seen', 900); }],
  ],
  present: [
    ['Take the next slide', 'Red is what the room sees now. Dashed blue is what comes next.', async (h) => { await h.wait(700); await h.tap('next', 1100); await h.tap('next', 1100); await h.tap('slide:jn1', 1200); }],
    ['Find a song or passage', 'Type part of it, and it joins the service as the next slide.', async (h) => { await h.wait(400); await h.type('find', 'query', 'shepherd'); await h.tap('found', 900); await h.tap('next', 1500); }],
    ['Change the look', 'One choice restyles every slide in the service.', async (h) => { await h.wait(500); await h.tap('look:deep', 1100); await h.tap('look:plain', 1100); await h.tap('look:dawn', 900); }],
    ['Go black, or clear the words', 'For a prayer, or a moment to listen. Press again and it’s back.', async (h) => { await h.wait(500); await h.tap('clear', 1100); await h.tap('clear', 600); await h.tap('black', 1100); await h.tap('black', 900); }],
    ['Message the speaker', 'Private words to the iPad, while the room keeps its slide.', async (h) => { await h.wait(500); await h.tap('tell', 2400); }],
  ],
  live: [
    ['Go live', 'One button puts the programme on the air.', async (h) => { h.set({ air: false }); await h.wait(1300); await h.tap('air', 1800); }],
    ['Preview, then take', 'Line up the next shot in the dashed frame, then take it to the red one.', async (h) => { await h.wait(400); await h.tap('scene:roam', 700); await h.tap('take', 1300); await h.tap('scene:pulpit', 700); await h.tap('take', 1200); }],
    ['Words over the band', 'Lyrics from Lumora Present ride over the cameras, and move on with the song.', async (h) => { await h.wait(400); await h.tap('scene:words', 700); await h.tap('take', 1500); h.set({ live: 'ag2' }); await h.wait(1500); h.set({ live: 'ag3' }); await h.wait(1300); }],
    ['Say who is speaking', 'A name over the picture, up and down with one press.', async (h) => { h.set({ prog: 'pulpit', prev: 'wide' }); await h.wait(600); await h.tap('name', 2000); await h.tap('name', 800); }],
    ['Mix the sound', 'Bring the band up, take the room down, and watch the levels.', async (h) => { h.set({ prog: 'words', prev: 'wide' }); await h.wait(400); await h.fade('band', 82, 1200); await h.tap('mute:amb', 700); await h.fade('mic', 20, 900); await h.wait(700); }],
  ],
  watch: [
    ['Watch the service live', 'One press from the home screen. When the desk changes the shot, so does the TV.', async (h) => {
      h.set({ prog: 'pulpit', prev: 'words' }); await h.wait(1100); await h.tap('ok', 1800);
      h.swap(); await h.wait(1700); h.set({ live: 'ag2' }); await h.wait(1500);
    }],
    ['Carry on with a message', 'Older messages keep your place, a few presses down.', async (h) => { await h.wait(400); await h.tap('down', 350); await h.tap('right', 250); await h.tap('right', 350); await h.tap('ok', 1000); await h.tap('right', 250); await h.tap('right', 700); await h.tap('back', 700); }],
    ['Make it your church’s own', 'Its name, its icon and its colours. The app on the TV is yours.', async (h) => { await h.wait(400); await h.type('church', 'church', 'Grace Chapel'); await h.tap('colour:2', 700); await h.tap('colour:1', 1500); }],
  ],
  display: [
    ['Make it, then publish', 'Try a design, change its words and colours, and put each part where you want it. The screens change when you publish, not before.', async (h) => {
      await h.wait(700); await h.tap('design:paper', 1100); await h.tap('design:beams', 1100); await h.tap('design:harbor', 900);
      await h.carry('qr', [37, 15], 1200); await h.tap('publish', 2600);
    }],
    ['The right thing at the right time', 'Playlists follow a schedule: what’s on this week on a weekday, a countdown on Sunday.', async (h) => {
      h.set({ ...DONE }); await h.wait(900); await h.tap('moment:before', 3200); await h.tap('moment:service', 1800);
    }],
    ['Follow Lumora Present', 'Press next in Present, and the slide changes at the front doors and in the overflow room too. The other screens keep their own playlist.', async (h) => {
      h.set({ ...DONE, moment: 'service' }); await h.wait(1200); await h.tap('next', 1500); await h.tap('next', 1500); await h.tap('next', 1600);
    }],
    ['Say something at once', 'A message goes over everything. In the app each one has an end, so it can’t be left up by mistake.', async (h) => {
      h.set({ ...DONE }); await h.wait(700); await h.tap('send', 2800); await h.tap('send', 1200);
    }],
    ['Lose the network', 'Each screen keeps what it needs and plays on. What you publish meanwhile waits for it.', async (h) => {
      h.set({ ...DONE }); await h.wait(600); await h.tap('net', 1500); await h.tap('brand:1', 500); await h.tap('publish', 2000); await h.tap('net', 2400);
    }],
  ],
  comms: [
    ['Hold a key to talk', 'Only the people on that channel hear you. Priya, at camera 2, is on Cameras but not on Audio.', async (h) => { await h.wait(700); await h.hold('cameras', 2400, 700); await h.hold('audio', 1900, 700); }],
    ['Keep one open', 'Lock a key and it stays on, so your hands are free. Then hold another, and talk to both.', async (h) => { await h.wait(500); await h.tap('lock:stage', 1500); await h.hold('production', 2200, 700); await h.tap('talk:stage', 900); }],
    ['Say which camera is live', 'Priya sees red while her camera is live, and a dashed edge when it’s next.', async (h) => { await h.wait(500); await h.tap('next:2', 1800); await h.tap('live:2', 2400); await h.tap('live:3', 1300); }],
    ['Send a cue', 'For when nobody should speak. It shows on the phone, shakes it, and goes away by itself.', async (h) => { await h.wait(500); await h.tap('cue:0', 2600); await h.tap('cue:1', 2600); }],
    ['Lose the Wi-Fi', 'The phone says so at once, and doesn’t go on showing an old light. Then it joins again by itself.', async (h) => { h.set({ camLive: 2, camNext: 1 }); await h.wait(1200); await h.tap('wifi', 3000); await h.tap('wifi', 1900); }],
  ],
};

class Playground extends View {
  constructor(app) {
    super();
    this.app = app;
    // ready (not seen yet), playing, paused, yours (the reader has it) or done
    this.state = { mode: 'ready', step: 0, ...fresh(app) };
  }
  sheet() { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; }
  repaint = () => {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => { this.frame = 0; this.paint(); });
  };
  still() { return reduce.matches; }
  mounted() {
    this.main = this.root.querySelector('[data-main]');
    this.cursor = this.root.querySelector('[data-cursor]');
    this.make();
    this.repaint();
    setInterval(() => this.meter(), 140);
    // A press, a key or a stroke by the reader ends the simulation and does what it would do.
    // A finger may only be scrolling past, so a touch counts once it is a tap.
    const mine = (e) => { if (e.isTrusted) this.own(); };
    this.main.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') mine(e); }, true);
    this.main.addEventListener('click', mine, true);
    this.main.addEventListener('input', mine, true);
    const remote = this.root.querySelector('.play-remote');
    if (remote) remote.addEventListener('click', mine, true);
    [this.main, remote].forEach((el) => {
      if (!el) return;
      el.addEventListener('keydown', (e) => { if (!['Tab', 'Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) mine(e); }, true);
      el.addEventListener('keydown', this.keys);
    });
    new IntersectionObserver((seen) => {
      const { intersectionRect: r, boundingClientRect: b } = seen[seen.length - 1];
      this.onScreen = r.height > Math.min(b.height, innerHeight) * 0.4;
      if (this.onScreen && this.state.mode === 'ready' && !this.still()) this.play(0);
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8] }).observe(this.main.querySelector('.play-wall, .play-pad, .play-win, .play-set'));
    if (this.app === 'display') setInterval(() => this.second(), 1000);
    if (this.app === 'comms') {
      const line = (e) => LINES[Number(e.key) - 1];
      this.main.addEventListener('keyup', (e) => { if (line(e)) this.hush(line(e).id); });
      // A key can't come up in a window that has lost it, so every held talk ends here.
      const all = () => LINES.forEach((l) => this.hush(l.id));
      window.addEventListener('blur', all);
      document.addEventListener('visibilitychange', all);
      this.main.addEventListener('focusout', (e) => { if (!this.main.contains(e.relatedTarget)) all(); });
    }
  }
  updated() {
    this.root.dataset.mode = this.state.mode;
    this.root.style.setProperty('--church', this.state.colour); this.repaint(); this.ring(); }
  make() {
    this.roomCv = this.sheet(); this.progCv = this.sheet(); this.mixCv = this.sheet();
    this.signs = {};
    if (this.app !== 'teach') return;
    this.pageCv = this.sheet(); this.sentCv = this.sheet();
    this.baseCv = this.sheet(); this.zoomCv = this.sheet();
    this.pages = PEN.pages().map((strokes) => ({ strokes, covers: [], cv: this.sheet() }));
    this.pages.forEach((p) => this.redraw(p));
    this.past = []; this.active = null; this.dot = null; this.growing = null; this.touching = false;
    this.box = null; this.part = null; this.chosen = null; this.moving = null;
  }
  // Teach. A page is its strokes and its covers. `box` is being dragged out, `part` is the part in
  // focus, `chosen` the strokes that Select has hold of, and `past` what Undo goes back to.
  redraw(p) { const c = p.cv.getContext('2d'); PEN.paper(c); p.strokes.forEach((s) => PEN.stroke(c, s)); }
  keep() { const no = this.state.page, p = this.pages[no]; this.past.push({ no, strokes: p.strokes, covers: p.covers }); }
  undo = () => {
    this.settle(); this.letGo();
    const was = this.past.pop();
    if (!was) return;
    const p = this.pages[was.no];
    p.strokes = was.strokes; p.covers = was.covers;
    this.redraw(p);
    this.setState({ page: was.no, undos: this.past.length });
  };
  // The first page, written again as far as `share` of it.
  grow(share) {
    if (!this.growing) this.growing = { write: PEN.writer(this.pages[0].strokes) };
    this.growing.share = share;
    const tip = this.growing.write(share, this.baseCv.getContext('2d'));
    if (!tip) this.growing = null;
    this.repaint();
    return tip;
  }
  settle() { this.growing = null; }
  letGo() { this.box = null; this.chosen = null; this.moving = null; }
  // The page as the speaker has it, and the same page as the room gets it.
  send() {
    const s = this.state, p = this.pages[s.page], c = this.pageCv.getContext('2d'), base = this.baseCv.getContext('2d');
    if (!this.growing || s.page) base.drawImage(p.cv, 0, 0);
    if (this.active) PEN.stroke(base, this.active);
    c.drawImage(this.baseCv, 0, 0);
    if (!s.held) this.toRoom(p);
    p.covers.forEach((k) => {
      c.strokeStyle = '#6f7f9f'; c.lineWidth = 2; c.setLineDash(k.up ? [8, 6] : []);
      if (!k.up) { c.fillStyle = 'rgb(150 166 198 / 0.66)'; c.fillRect(k.x, k.y, k.w, k.h); }
      c.strokeRect(k.x, k.y, k.w, k.h);
    });
    c.setLineDash([]); c.strokeStyle = '#904be4';
    if (s.focus && this.part) {
      const r = this.part;
      c.fillStyle = 'rgb(0 0 0 / 0.16)'; c.beginPath(); c.rect(0, 0, W, H); c.roundRect(r.x, r.y, r.w, r.h, 8); c.fill('evenodd');
      c.lineWidth = 4; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 8); c.stroke();
    }
    if (this.box) { c.lineWidth = 3; c.setLineDash([10, 7]); c.strokeRect(this.box.x, this.box.y, this.box.w, this.box.h); c.setLineDash([]); }
    this.pointAt(c);
  }
  toRoom(p) {
    const o = this.sentCv.getContext('2d'), r = this.part, { focus } = this.state;
    o.drawImage(this.baseCv, 0, 0);
    o.fillStyle = '#b8c3d9'; p.covers.forEach((k) => { if (!k.up) o.fillRect(k.x, k.y, k.w, k.h); });
    this.pointAt(o);
    if (!focus || !r) return;
    if (focus === 'spot') { o.fillStyle = 'rgb(0 0 0 / 0.82)'; o.beginPath(); o.rect(0, 0, W, H); o.roundRect(r.x, r.y, r.w, r.h, 8); o.fill('evenodd'); return; }
    const by = Math.min(W / r.w, H / r.h), w = W / by, h = H / by, inside = (v, most) => Math.max(0, Math.min(most, v));
    this.zoomCv.getContext('2d').drawImage(this.sentCv, 0, 0);
    o.drawImage(this.zoomCv, inside(r.x + (r.w - w) / 2, W - w), inside(r.y + (r.h - h) / 2, H - h), w, h, 0, 0, W, H);
  }
  pointAt(c) {
    if (!this.dot) return;
    c.fillStyle = 'rgb(26 199 82 / 0.28)'; c.beginPath(); c.arc(...this.dot, 26, 0, 7); c.fill();
    c.fillStyle = '#1ac752'; c.beginPath(); c.arc(...this.dot, 12, 0, 7); c.fill();
  }
  at(e) { const r = e.currentTarget.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height]; }
  down = (e) => {
    if (e.button || this.state.mode !== 'yours') return;
    e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId);
    this.touch(this.at(e));
  };
  move = (e) => {
    if (this.state.mode === 'yours' && (this.touching || (this.state.tool === 'point' && e.pointerType === 'mouse'))) this.drag(this.at(e));
  };
  up = () => { if (this.state.mode === 'yours' && this.touching) this.lift(); };
  leave = () => { if (this.state.mode === 'yours' && this.dot && !this.touching) { this.dot = null; this.repaint(); } };
  touch([x, y]) {
    const { tool, ink, covering, page } = this.state, p = this.pages[page], within = (r) => r && x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h;
    this.settle(); this.touching = true; this.from = [x, y];
    const cover = !covering && p.covers.find(within);
    if (this.state.adding) this.setState({ adding: false });
    if (cover) { this.keep(); p.covers = p.covers.map((k) => (k === cover ? { ...k, up: !k.up } : k)); this.touching = false; this.setState({ undos: this.past.length }); }
    else if (covering || tool === 'focus') this.box = { x, y, w: 1, h: 1 };
    else if (tool === 'select') { if (this.chosen && within(this.box)) { this.keep(); this.moving = [x, y]; } else { this.chosen = null; this.box = { x, y, w: 1, h: 1 }; } }
    else if (tool === 'point') this.dot = [x, y];
    else if (tool === 'erase') { this.keep(); this.rub(x, y); }
    else {
      const mark = tool === 'marker';
      this.keep();
      this.active = { t: mark ? 1 : 0, hex: mark ? 'ffd61a' : INKS[ink].hex.slice(1), al: mark ? 0.5 : 1, w: mark ? 36 : 6, flat: true, xy: [x, y, x + 0.6, y + 0.6] };
    }
    this.repaint();
  }
  drag([x, y]) {
    const { tool, page } = this.state, p = this.pages[page];
    if (this.moving) {
      const dx = x - this.moving[0], dy = y - this.moving[1], chosen = new Set();
      p.strokes = p.strokes.map((s) => { if (!this.chosen.has(s)) return s; const to = { ...s, xy: s.xy.map((v, i) => v + (i % 2 ? dy : dx)) }; chosen.add(to); return to; });
      this.chosen = chosen; this.moving = [x, y]; this.box = { ...this.box, x: this.box.x + dx, y: this.box.y + dy };
      this.redraw(p);
    }
    else if (this.active) this.active.xy.push(x, y);
    else if (this.touching && this.box) { const [a, b] = this.from; this.box = { x: Math.min(x, a), y: Math.min(y, b), w: Math.abs(x - a), h: Math.abs(y - b) }; }
    else if (tool === 'point') this.dot = [x, y];
    else if (this.touching && tool === 'erase') this.rub(x, y);
    this.repaint();
  }
  lift() {
    const { tool, page, covering } = this.state, p = this.pages[page], b = this.box, change = {};
    this.touching = false;
    if (this.moving) this.moving = null;
    else if (this.active) { p.strokes = [...p.strokes, this.active]; PEN.stroke(p.cv.getContext('2d'), this.active); this.active = null; }
    else if (b && covering) { this.box = null; if (b.w > 14 && b.h > 14) { this.keep(); p.covers = [...p.covers, b]; } change.covering = false; }
    else if (b && tool === 'focus') { this.box = null; if (b.w > 30 && b.h > 20) { this.part = b; Object.assign(change, { focus: 'spot', tool: 'pen' }); } }
    else if (b && tool === 'select') {
      this.chosen = new Set(p.strokes.filter(({ xy }) => { let inside = 0; for (let i = 0; i < xy.length; i += 2) if (xy[i] > b.x && xy[i] < b.x + b.w && xy[i + 1] > b.y && xy[i + 1] < b.y + b.h) inside += 2; return inside > xy.length * 0.7; }));
      if (!this.chosen.size) this.letGo();
    }
    // Nothing was under the eraser, so there is nothing to take back.
    if (tool === 'erase' && this.past.length && this.past[this.past.length - 1].strokes === p.strokes && this.past[this.past.length - 1].covers === p.covers) this.past.pop();
    this.setState({ ...change, undos: this.past.length });
  }
  rub(x, y) {
    const p = this.pages[this.state.page];
    const left = p.strokes.filter(({ w, xy }) => { for (let i = 0; i < xy.length; i += 2) if (Math.hypot(xy[i] - x, xy[i + 1] - y) < 14 + w / 2) return false; return true; });
    if (left.length !== p.strokes.length) { p.strokes = left; this.redraw(p); }
  }
  turn(page) { this.settle(); this.letGo(); this.part = null; this.setState({ page, focus: '', covering: false, adding: false }); }
  choose(tool, more) { this.settle(); this.letGo(); this.dot = null; this.setState({ tool, adding: false, covering: false, ...more }); }
  addPage = () => {
    if (this.pages.length >= MOST_PAGES) return;
    const p = { strokes: [], covers: [], cv: this.sheet() };
    this.redraw(p); this.pages.push(p);
    this.setState({ count: this.pages.length, tool: 'pen' });
    this.turn(this.pages.length - 1);
  };
  // Display
  // One second of the building's time: the countdown, and for a reader the playlists' next turn.
  second() {
    const s = this.state;
    if (!this.onScreen || document.hidden || s.mode === 'paused' || s.mode === 'ready') return;
    this.beat = (this.beat || 0) + 1;
    const turns = s.mode === 'yours' && !this.still() && !s.grab && this.beat % 8 === 0;
    if (s.moment === 'before' || turns) this.setState({ left: Math.max(0, s.left - (s.moment === 'before' ? 1 : 0)), turn: s.turn + (turns ? 1 : 0) });
  }
  place(id, [x, y]) {
    const [w, h] = PARTS[id], at = [Math.max(0, Math.min(48 - w, Math.round(x))), Math.max(0, Math.min(27 - h, Math.round(y)))];
    this.setState((s) => ({ draft: { ...s.draft, [id]: at } }));
  }
  cell(e) { const r = e.currentTarget.parentElement.getBoundingClientRect(); return [((e.clientX - r.left) * 48) / r.width, ((e.clientY - r.top) * 27) / r.height]; }
  part(id) {
    return {
      grab: (e) => { if (e.button) return; if (e.isTrusted) this.own(); e.currentTarget.setPointerCapture(e.pointerId); const [x, y] = this.cell(e), at = this.state.draft[id]; this.hold = [x - at[0], y - at[1]]; this.setState({ grab: id }); },
      drag: (e) => { if (this.state.grab !== id || !this.hold) return; const [x, y] = this.cell(e); this.place(id, [x - this.hold[0], y - this.hold[1]]); },
      drop: () => { this.hold = null; if (this.state.grab) this.setState({ grab: '' }); },
      nudge: (e) => { const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!by) return; e.preventDefault(); this.place(id, this.state.draft[id].map((v, k) => v + by[k])); },
    };
  }
  publish = () => this.setState((s) => ({ sent: s.draft, turn: 0, ...(s.net ? { shown: s.draft } : {}) }));
  unplug = () => this.setState((s) => (s.net ? { net: false } : { net: true, shown: s.sent }));
  // What a screen has on: a message, the live slide, or its playlist's turn. A screen without the
  // network hears no more of the service, and goes back to its schedule.
  on(sign) {
    const s = this.state;
    if (s.saying) return 'message';
    if ((sign.id === 'over' || sign.id === 'front') && s.moment === 'service' && s.net) return 'slide';
    const { items } = MOMENTS.find((m) => m.id === s.moment);
    return items[(s.turn + sign.at) % items.length];
  }
  // Words in a box of the layout, as large as fit it.
  text(c, words, x, y, w, size, { weight = 700, serif = true, slant = '', color, align = 'left', lines = 2, high = 1e4, bottom } = {}) {
    const face = serif ? SERIF : SANS;
    let rows;
    for (;; size *= 0.94) {
      c.font = `${slant}${weight} ${size}px ${face}`; rows = [''];
      words.split(' ').forEach((word) => { const now = rows[rows.length - 1], next = now ? `${now} ${word}` : word; if (!now || c.measureText(next).width <= w) rows[rows.length - 1] = next; else rows.push(word); });
      if (size < 20 || (rows.length <= lines && rows.length * size * 1.12 <= high && rows.every((r) => c.measureText(r).width <= w))) break;
    }
    c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic';
    const step = size * 1.12, top = bottom ? y - step * (rows.length - 1) - size * 0.24 : y + size * 0.86;
    rows.forEach((r, i) => c.fillText(r, align === 'center' ? x + w / 2 : x, top + i * step));
    return rows.length * step;
  }
  code(c, x, y, w, h) {
    c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x, y, w, h, 24); c.fill();
    const m = (w * 0.86) / 29; c.fillStyle = '#0a0d13';
    QR.forEach((row, j) => { for (let i = 0; i < 29; i += 1) if ((row >> (28 - i)) & 1) c.fillRect(x + w * 0.07 + i * m, y + w * 0.07 + j * m, m + 0.4, m + 0.4); });
    c.font = `600 ${w * 0.125}px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Sign up', x + w / 2, y + (h + w * 0.93) / 2);
  }
  // The pictures behind the words, painted once in the church's colours for each shape of screen.
  art(id, w, h, brand) {
    this.arts = this.arts || {};
    const key = [id, w, h, brand].join(), b = BRANDS[brand];
    if (this.arts[key]) return this.arts[key];
    const cv = document.createElement('canvas'); cv.width = w / 1.5; cv.height = h / 1.5;
    const c = cv.getContext('2d'); c.scale(1 / 1.5, 1 / 1.5);
    c.fillStyle = b.ground; c.fillRect(0, 0, w, h);
    PAINT[id](c, w, h, b);
    this.arts[key] = cv;
    return cv;
  }
  ground(c, id, w, h, brand) {
    if (id !== 'harbor') { c.drawImage(this.art(id, w, h, brand), 0, 0, w, h); return; }
    // Cover the screen, whichever way up it is.
    const wide = Math.max(w, (h * 16) / 9); this.cam(c, id, (w - wide) / 2, (h - (wide * 9) / 16) / 2, wide, (wide * 9) / 16);
    const g = c.createLinearGradient(0, h * 0.35, 0, h); g.addColorStop(0, 'rgb(3 4 8 / 0)'); g.addColorStop(1, 'rgb(3 4 8 / 0.78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  // One line in spaced capitals.
  eyebrow(c, words, x, y, color, size = 38) {
    c.font = `700 ${size}px ${SANS}`; c.letterSpacing = `${size * 0.14}px`; c.fillStyle = color; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(words.toUpperCase(), x, y); c.letterSpacing = '0px';
  }
  notice(c, l, w, h) {
    const b = BRANDS[l.brand], tall = h > w, u = 40;
    this.ground(c, l.id, w, h, l.brand);
    const x = 3 * u, [cx, cy] = tall ? [3, 22] : l.words, box = (tall ? 21 : PARTS.words[0]) * u, foot = (cy + PARTS.words[1]) * u, left = tall ? x : cx * u;
    this.text(c, l.when || ' ', left, foot, box, 54, { weight: 600, serif: false, color: b.text, bottom: true, lines: 1 });
    const [size, style] = { huge: [330, {}], loud: [150, { serif: false, weight: 900 }], italic: [170, { slant: 'italic ', weight: 400 }] }[l.face] || [140, {}];
    const high = this.text(c, (l.face === 'loud' ? l.title.toUpperCase() : l.title) || ' ', left, foot - 82, box, size, { color: b.text, bottom: true, lines: l.face === 'huge' ? 1 : 2, high: 270, ...style });
    this.eyebrow(c, l.eyebrow, left, foot - 82 - high - 22, b.accent);
    const [qx, qy] = tall ? [3, 34.5] : l.qr; this.code(c, qx * u, qy * u, (tall ? 9 : 8) * u, (tall ? 11 : 10) * u);
  }
  sign(c, what, w, h, l) {
    const s = this.state, b = BRANDS[l.brand], tall = h > w, u = 40, pad = 3 * u, wide = w - pad * 2;
    if (what === 'slide') { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.drawImage(this.roomCv, 0, 0, w, h); return; }
    if (what === 'notice') { this.notice(c, l, w, h); return; }
    const design = DESIGNS.find((d) => d.id === what);
    if (design) { this.notice(c, { ...design, brand: l.brand }, w, h); return; }
    if (what === 'message') {
      // As the app draws it: nothing behind the words, so that they are read at once.
      const top = tall ? 560 : 260;
      c.fillStyle = b.ground; c.fillRect(0, 0, w, h);
      this.text(c, this.churchName(), pad, top, wide, 44, { serif: false, weight: 500, color: b.muted });
      c.fillStyle = b.accent; c.beginPath(); c.roundRect(pad, top + 96, 120, 12, 6); c.fill();
      this.text(c, s.saying, pad, top + 160, wide, 148, { color: b.text, lines: tall ? 5 : 3 });
    } else if (what === 'times') {
      this.ground(c, 'arch', w, h, l.brand);
      const from = tall ? 960 : 170, room = tall ? wide : 23 * u;
      this.eyebrow(c, this.churchName(), pad, from + 30, b.accent, tall ? 42 : 38);
      this.text(c, 'This Sunday', pad, from + 60, room, tall ? 170 : 150, { slant: 'italic ', weight: 400, color: b.text, lines: 1 });
      [['9:00', 'First service', 'Children’s groups upstairs'], ['11:00', 'Second service', 'Coffee in the garden after']].forEach(([a, z, more], i) => {
        const y = from + (tall ? 290 : 290) + i * 230;
        c.fillStyle = `${b.muted}66`; c.fillRect(pad, y - 24, room, 3);
        this.text(c, a, pad, y, 330, 130, { color: b.accent, lines: 1 });
        this.text(c, z, pad + 370, y + 16, room - 370, 62, { serif: false, color: b.text, lines: 1 }); this.text(c, more, pad + 370, y + 90, room - 370, 42, { serif: false, weight: 400, color: b.muted, lines: 1 });
      });
    } else if (what === 'countdown') {
      this.ground(c, 'burst', w, h, l.brand);
      const mid = tall ? h * 0.36 : h * 0.4, clock = `${Math.floor(s.left / 60)}:${String(s.left % 60).padStart(2, '0')}`;
      if (!s.left) { this.text(c, 'Welcome. Come on in.', pad, mid - 120, wide, 148, { color: b.text, align: 'center' }); return; }
      this.text(c, 'The service begins in', pad, mid - (tall ? 270 : 300), wide, tall ? 84 : 78, { slant: 'italic ', weight: 400, color: b.text, align: 'center', lines: 1 });
      this.text(c, clock, pad, mid - (tall ? 140 : 180), wide, 430, { color: b.text, align: 'center', lines: 1 });
    } else {
      this.ground(c, 'waves', w, h, l.brand);
      this.eyebrow(c, this.churchName(), pad, h - 420, b.accent);
      this.text(c, 'Welcome', pad, h - 170, wide, 280, { slant: 'italic ', weight: 400, color: b.text, bottom: true, lines: 1 });
      this.text(c, 'Bienvenidos · Karibu · Bem-vindos', pad, h - 90, wide, 54, { serif: false, weight: 600, color: b.text, bottom: true, lines: 1 });
    }
  }
  // A screen, fading from what it had to what it has.
  signOn(cv, id) {
    const s = this.state, sign = SIGNS.find((x) => x.id === id), what = this.on(sign), c = cv.getContext('2d');
    const key = [what, what === 'slide' ? s.live : what === 'message' ? s.saying : what === 'notice' ? JSON.stringify(s.shown) : '', s.shown.brand].join();
    const was = this.signs[id], now = performance.now();
    if (!was || was.cv !== cv) this.signs[id] = { cv, key, at: -1e4 };
    else if (was.key !== key) {
      const old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height; old.getContext('2d').drawImage(cv, 0, 0);
      this.signs[id] = { cv, key, old, at: this.still() ? -1e4 : now };
    }
    const { old, at } = this.signs[id], t = Math.min(1, (now - at) / (what === 'slide' ? 250 : 700));
    c.setTransform(cv.width / sign.w, 0, 0, cv.height / sign.h, 0, 0);
    this.sign(c, what, sign.w, sign.h, s.shown);
    if (t < 1 && old) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 - t; c.drawImage(old, 0, 0); c.globalAlpha = 1; this.repaint(); }
  }
  editOn(cv) {
    const c = cv.getContext('2d'), s = this.state;
    c.setTransform(cv.width / 1920, 0, 0, cv.height / 1080, 0, 0);
    this.sign(c, 'notice', 1920, 1080, s.draft);
    if (!s.grab) return;
    c.fillStyle = 'rgb(255 255 255 / 0.34)';
    for (let x = 1; x < 48; x += 1) for (let y = 1; y < 27; y += 1) c.fillRect(x * 40 - 1.5, y * 40 - 1.5, 3, 3);
  }
  // Pictures
  cam(c, id, x = 0, y = 0, w = W, h = H) {
    const img = this.root && this.root.querySelector(`[data-cam="${id}"]`);
    if (img && img.complete && img.naturalWidth) c.drawImage(img, x, y, w, h); else { c.fillStyle = '#1c1f25'; c.fillRect(x, y, w, h); }
  }
  words(c, lines, y, size, max = 1130) {
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
    c.font = `700 ${size}px ${SANS}`;
    const wide = Math.max(...lines.map((l) => c.measureText(l).width));
    if (wide > max) { size = Math.floor((size * max) / wide); c.font = `700 ${size}px ${SANS}`; }
    lines.forEach((l, i) => c.fillText(l, W / 2, y + (i - (lines.length - 1) / 2) * size * 1.32));
  }
  // Display's slides: stained glass, with a scene of its own for each slide.
  glass(k) {
    this.panes = this.panes || {};
    if (this.panes[k]) return this.panes[k];
    const cv = this.panes[k] = this.sheet(), c = cv.getContext('2d');
    GLASS[k % GLASS.length](c);
    // Shade where the words go.
    c.save(); c.translate(W / 2, 350); c.scale(1, 0.42); const g = c.createRadialGradient(0, 0, 160, 0, 0, 740); g.addColorStop(0, 'rgb(9 6 18 / 0.8)'); g.addColorStop(0.55, 'rgb(9 6 18 / 0.62)'); g.addColorStop(1, 'rgb(9 6 18 / 0)'); c.fillStyle = g; c.fillRect(-W, -H * 2, W * 2, H * 4); c.restore();
    return cv;
  }
  // The words of a slide, with one phrase of it large.
  verse(c, id) {
    const rows = VERSES[id].map((words) => (words[0] === '*' ? [words.slice(1), 132, `italic 400 132px ${SERIF}`, '#ffdf9a'] : [words, 50, `600 50px ${SANS}`, '#fff']));
    let y = 350 - rows.reduce((n, [, size]) => n + size * 1.3, 0) / 2;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    rows.forEach(([words, size, font, color]) => { c.font = font; c.fillStyle = color; c.fillText(words, W / 2, y + size * 0.65, 1160); y += size * 1.3; });
  }
  slide(c, s, empty) {
    if (this.app === 'display') { c.drawImage(this.glass(this.state.slides.indexOf(s)), 0, 0); this.verse(c, s.id); return; }
    let g;
    if (this.state.look === 'dawn') { g = c.createLinearGradient(120, H, 1100, 0); g.addColorStop(0, '#f09a4a'); g.addColorStop(0.45, '#ad416c'); g.addColorStop(1, '#2b2160'); }
    else if (this.state.look === 'deep') { g = c.createLinearGradient(100, 0, 1000, H); g.addColorStop(0, '#3558d4'); g.addColorStop(1, '#25187a'); }
    else g = '#0d1016';
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (empty) return;
    this.words(c, s.lines, H / 2, 64);
    c.font = `600 26px ${SANS}`; c.fillText(s.ref || (s.id === 'welcome' ? this.churchName() : s.name.replace(/, \d$/, '')), W / 2, H - 70);
  }
  room() {
    const s = this.state, c = this.roomCv.getContext('2d');
    if (this.app === 'teach') { c.drawImage(this.sentCv, 0, 0); return; }
    if (s.black) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); } else this.slide(c, this.liveSlide(), s.clear);
  }
  scene(c, id) {
    const s = this.state, live = this.liveSlide();
    if (id === 'wide' || id === 'pulpit' || id === 'roam') this.cam(c, id);
    else if (id === 'slides') c.drawImage(this.roomCv, 0, 0);
    else if (id === 'both') {
      this.cam(c, 'wide'); c.fillStyle = 'rgb(10 13 19 / 0.88)'; c.fillRect(0, 0, W, H);
      c.save(); c.beginPath(); c.roundRect(40, 104, 920, 517, 10); c.clip(); c.drawImage(this.roomCv, 40, 104, 920, 517); c.restore();
      c.save(); c.beginPath(); c.roundRect(984, 104, 256, 517, 10); c.clip(); this.cam(c, 'pulpit', 640, 104, 919, 517); c.restore();
      c.strokeStyle = 'rgb(255 255 255 / 0.2)'; c.lineWidth = 2; c.beginPath(); c.roundRect(40, 104, 920, 517, 10); c.stroke(); c.beginPath(); c.roundRect(984, 104, 256, 517, 10); c.stroke();
    }
    else {
      this.cam(c, 'keys');
      if (!s.black && !s.clear && live.lines) { const g = c.createLinearGradient(0, 400, 0, H); g.addColorStop(0, 'rgb(3 4 8 / 0)'); g.addColorStop(1, 'rgb(3 4 8 / 0.92)'); c.fillStyle = g; c.fillRect(0, 400, W, 320); this.words(c, live.lines, 600, 50, 1100); }
    }
  }
  program() {
    const s = this.state, c = this.progCv.getContext('2d');
    if (s.progBlack) { c.fillStyle = '#000'; c.fillRect(0, 0, W, H); return; }
    const t = this.fade ? Math.min(1, (performance.now() - this.fade.at) / 500) : 1;
    if (t < 1) { this.scene(c, this.fade.from); this.scene(this.mixCv.getContext('2d'), s.prog); c.globalAlpha = t; c.drawImage(this.mixCv, 0, 0); c.globalAlpha = 1; this.repaint(); }
    else { this.fade = null; this.scene(c, s.prog); }
    if (s.nameUp) {
      c.fillStyle = s.colour; c.fillRect(40, 590, 12, 100); c.fillStyle = 'rgb(10 13 19 / 0.92)'; c.fillRect(52, 590, 400, 100);
      c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = `700 38px ${SANS}`; c.fillText('Dana Okafor', 78, 626); c.font = `400 25px ${SANS}`; c.fillStyle = '#c2c4c8'; c.fillText('Abide in Me · John 15', 78, 664);
    }
    if (s.bugUp && s.prog !== 'slides') {
      const name = this.churchName(); c.font = `600 25px ${SANS}`; const w = c.measureText(name).width + 74;
      c.fillStyle = 'rgb(10 13 19 / 0.8)'; c.beginPath(); c.roundRect(40, 32, w, 50, 10); c.fill();
      c.fillStyle = s.colour; c.beginPath(); c.roundRect(47, 39, 36, 36, 7); c.fill();
      c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(name[0].toUpperCase(), 65, 58); c.textAlign = 'left'; c.fillText(name, 96, 58);
    }
  }
  poster(c, i, title) {
    const p = POSTERS[i];
    this.cam(c, p.cam); c.globalCompositeOperation = 'multiply'; c.fillStyle = p.tint; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgb(3 4 8 / 0.75)'); g.addColorStop(0.7, 'rgb(3 4 8 / 0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!title) return;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fbecd0';
    c.font = p.serif ? `italic 400 170px ${SERIF}` : `800 140px ${SANS}`;
    const size = Math.min(1, 1120 / c.measureText(p.name).width);
    c.save(); c.translate(80, 220); c.scale(size, size); c.fillText(p.name, 0, 0); c.restore();
  }
  offCard(c) {
    this.cam(c, 'wide'); c.fillStyle = 'rgb(10 13 19 / 0.86)'; c.fillRect(0, 0, W, H);
    this.words(c, ['We’ll be back soon'], H / 2 - 20, 60); c.font = `400 30px ${SANS}`; c.fillStyle = '#c2c4c8'; c.fillText('The live service is off the air', W / 2, H / 2 + 54);
  }
  paint() {
    if (!this.roomCv) return;
    if (this.app === 'teach') this.send();
    this.room();
    if (this.app === 'live' || this.app === 'watch') this.program();
    const { slides, prev, air, msg } = this.state, next = this.nextSlide();
    this.root.querySelectorAll('canvas[data-paint]').forEach((cv) => {
      const [kind, key] = cv.dataset.paint.split(':'), c = cv.getContext('2d');
      if (kind === 'sign') { this.signOn(cv, key); return; }
      if (kind === 'edit') { this.editOn(cv); return; }
      if (kind === 'art') { c.setTransform(cv.width / 1920, 0, 0, cv.height / 1080, 0, 0); this.ground(c, key, 1920, 1080, this.state.draft.brand); return; }
      c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      if (kind === 'page') c.drawImage(!key ? this.pageCv : Number(key) === this.state.page ? this.baseCv : this.pages[key].cv, 0, 0);
      else if (kind === 'room') c.drawImage(this.roomCv, 0, 0);
      else if (kind === 'prog') c.drawImage(this.progCv, 0, 0);
      else if (kind === 'home') { if (air) c.drawImage(this.progCv, 0, 0); else this.offCard(c); }
      else if (kind === 'hero') {
        c.fillStyle = '#05070c'; c.fillRect(0, 0, W, H);
        if (air) c.drawImage(this.progCv, 380, 0, 900, 506); else this.cam(c, 'wide', 380, 0, 900, 506);
        const g = c.createLinearGradient(380, 0, 760, 0); g.addColorStop(0, '#05070c'); g.addColorStop(1, 'rgb(5 7 12 / 0)'); c.fillStyle = g; c.fillRect(379, 0, 400, H);
        const d = c.createLinearGradient(0, 300, 0, 507); d.addColorStop(0, 'rgb(5 7 12 / 0)'); d.addColorStop(1, '#05070c'); c.fillStyle = d; c.fillRect(370, 300, 910, 210);
      }
      else if (kind === 'prev') this.scene(c, prev);
      else if (kind === 'scene') this.scene(c, key);
      else if (kind === 'slide') this.slide(c, slides.find((s) => s.id === key) || slides[0]);
      else if (kind === 'next') { if (next) this.slide(c, next); else { c.fillStyle = '#030408'; c.fillRect(0, 0, W, H); } }
      else if (kind === 'poster') this.poster(c, Number(key), true);
      else if (kind === 'msg') this.poster(c, msg, false);
    });
  }
  meter() {
    if (!this.root) return;
    const s = this.state, gain = (id) => (s.muted[id] ? 0 : s.level[id] / 100);
    const base = { mic: 0.95, band: 0.7, amb: 0.6 }, live = {};
    const n = this.still() ? () => 0.8 : () => 0.6 + Math.random() * 0.4;
    ['mic', 'band', 'amb'].forEach((id) => { live[id] = base[id] * gain(id) * n(); });
    live.main = Math.max(live.mic, live.band, live.amb) * gain('main') * 1.15;
    this.root.querySelectorAll('[data-meter]').forEach((el) => el.style.setProperty('--l', Math.min(1, live[el.dataset.meter]).toFixed(3)));
  }
  // A thin light round each screen that has just changed, in the order the picture travels.
  ring() {
    const s = this.state, room = [s.live, s.black, s.clear, s.look, s.held, s.page].join(), usesRoom = ['both', 'slides', 'words'].includes(s.prog);
    const prog = [s.prog, s.progBlack, s.nameUp, s.bugUp, usesRoom ? room : ''].join(), now = { room, prog, home: [s.air, prog].join() }, was = this.was;
    this.was = now;
    if (!was || this.still() || !this.root) return;
    ['room', 'prog', 'home'].forEach((k, i) => {
      const el = now[k] !== was[k] && this.root.querySelector(`[data-out="${k}"] .play-out__pic`);
      if (el && el.animate) el.animate([{ boxShadow: '0 0 0 3px rgb(206 181 255 / 0.95)' }, { boxShadow: '0 0 0 3px rgb(206 181 255 / 0)' }], { duration: 900, delay: i * 130, easing: 'ease-out' });
    });
  }
  // The simulation
  own() {
    if (this.state.mode === 'yours') return;
    if (this.run) this.run.over = true;
    this.run = null;
    this.settle();
    if (this.touching) this.lift();
    this.dot = null;
    this.cursor.classList.remove('is-shown');
    this.setState((s) => ({ mode: 'yours', grab: '', talk: Object.fromEntries(Object.entries(s.talk).filter(([, how]) => how === 'locked')) }));
    this.repaint();
  }
  // Teach's list is below the app, so the app comes back into view if the reader has gone past it.
  bring() { if (this.app === 'teach') this.main.querySelector('.play-pad').scrollIntoView({ block: 'nearest', behavior: this.still() ? 'auto' : 'smooth' }); }
  toggle = () => {
    const { mode, step } = this.state;
    if (mode === 'playing') this.setState({ mode: 'paused' });
    else if (mode === 'paused') this.setState({ mode: 'playing' });
    else this.play(mode === 'yours' ? step : 0);
  };
  async play(from) {
    if (this.run) this.run.over = true;
    const run = this.run = { over: false };
    try {
      for (let i = from; i < SHOWS[this.app].length; i += 1) {
        const show = SHOWS[this.app][i][2];
        // Once without doing anything, to know how long it takes.
        const dry = { dry: true, all: 0 };
        await show(hands(this, dry));
        if (run.over) return;
        Object.assign(run, { all: dry.all, spent: 0 });
        this.make();
        this.setState({ ...fresh(this.app), mode: 'playing', step: i });
        await show(hands(this, run));
      }
    } catch (e) { if (e !== STOP) throw e; return; }
    this.run = null;
    this.cursor.classList.remove('is-shown');
    this.setState({ mode: 'done' });
  }
  // What is on
  churchName() { return this.state.church.trim() || 'Harbor Light'; }
  liveSlide() { const s = this.state; return s.slides.find((x) => x.id === s.live); }
  nextSlide() { const s = this.state; return s.slides.find((x) => x.id === s.next) || s.slides[s.slides.findIndex((x) => x.id === s.live) + 1]; }
  takeSlide(id) { this.setState((s) => ({ live: id, next: null, black: false, clear: false })); }
  nextUp = () => { const n = this.nextSlide(); if (n) this.takeSlide(n.id); };
  add(item) {
    this.setState((s) => {
      const has = s.slides.some((x) => x.id === item.id), i = s.slides.findIndex((x) => x.id === s.live) + 1;
      return { query: '', next: item.id === s.live ? null : item.id, slides: has ? s.slides : [...s.slides.slice(0, i), item, ...s.slides.slice(i)] };
    });
  }
  arm(id) { this.setState((s) => ({ prev: id })); }
  swap(fade) {
    const { prog, prev } = this.state;
    this.fade = fade && !this.still() && prog !== prev ? { from: prog, at: performance.now() } : null;
    this.setState((s) => ({ prog: s.prev, prev: s.prog, progBlack: false }));
  }
  press(k) {
    const s = this.state, clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    if (k === 'back') return this.setState({ view: 'home' });
    if (s.view === 'live') return this.setState({ info: k === 'ok' ? !s.info : true });
    if (s.view === 'msg') { if (k === 'left' || k === 'right') this.setState({ pct: clamp(s.pct + (k === 'left' ? -4 : 4), 0, 100) }); return; }
    if (k === 'up') this.setState({ row: 0 });
    if (k === 'down') this.setState({ row: 1 });
    if (k === 'left' && s.row) this.setState({ col: clamp(s.col - 1, 0, 3) });
    if (k === 'right' && s.row) this.setState({ col: clamp(s.col + 1, 0, 3) });
    if (k === 'ok') { if (s.row) this.openMsg(s.col); else this.playLive(); }
  }
  playLive = () => { if (this.state.air) this.setState((s) => ({ view: 'live', info: true, row: 0 })); };
  openMsg(i) { this.setState((s) => ({ view: 'msg', msg: i, row: 1, col: i, pct: [34, 62, 80, 15][i] })); }
  keys = (e) => {
    if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    const act = {
      present: { ArrowRight: this.nextUp, b: () => this.setState((s) => ({ black: !s.black })), c: () => this.setState((s) => ({ clear: !s.clear })) },
      live: Object.fromEntries(SCENES.map((s, i) => [String(i + 1), () => this.arm(s.id)])),
      comms: { ...Object.fromEntries(LINES.map((l, i) => [String(i + 1), () => { if (!e.repeat) this.hold(l.id); }])), m: () => this.setState((s) => ({ mute: !s.mute })), Escape: () => this.setState({ talk: {} }) },
      watch: { ArrowUp: () => this.press('up'), ArrowDown: () => this.press('down'), ArrowLeft: () => this.press('left'), ArrowRight: () => this.press('right'), Escape: () => this.press('back') },
    }[this.app]?.[k];
    if (act) { e.preventDefault(); act(); }
  };
  // Comms. A channel is held, locked open, or not in here at all.
  talk(id, how) { this.setState((s) => ({ talk: { ...s.talk, [id]: how } })); }
  hush(id, locked) {
    clearTimeout(this.finger);
    if (this.state.talk[id] !== 'held' && !(locked && this.state.talk[id])) return;
    this.setState((s) => { const talk = { ...s.talk }; delete talk[id]; return { talk }; });
  }
  hold(id) { if (this.state.talk[id] === 'locked') this.hush(id, true); else this.talk(id, 'held'); }
  cueOut(text) {
    clearTimeout(this.cueEnds);
    this.setState({ cue: text });
    this.cueEnds = setTimeout(() => this.setState({ cue: '' }), 5000);
  }
  // The camera that was live or next makes room, as on a desk: the two change places.
  camera(which, no) {
    const other = which === 'camLive' ? 'camNext' : 'camLive';
    this.setState((s) => ({ [which]: no, [other]: s[other] === no ? s[which] : s[other] }));
  }
  linesView() {
    const s = this.state, on = LINES.filter((l) => s.talk[l.id]), heard = s.mute ? [] : on, square = (l) => `color:${l.ink};background:${l.ground}`;
    const tally = s.lost ? 'unknown' : s.camLive === 2 ? 'live' : s.camNext === 2 ? 'next' : 'off';
    const voice = { cameras: 'Marcus', stage: 'Sam' };
    return {
      camLive: s.camLive, camNext: s.camNext, lost: s.lost, mute: s.mute,
      lines: LINES.map((l, i) => {
        const how = s.talk[l.id], face = !how ? 'mic' : s.mute ? 'off' : 'wave';
        const word = !how ? 'Hold to talk' : s.mute ? 'You are muted' : 'TALKING';
        const more = !how ? '' : s.mute ? 'Nobody hears you' : how === 'locked' ? 'Press to stop' : 'Let go to stop';
        return {
          ...l, no: i + 1, ink: square(l), on: !!how, word, more, icon: TALK_ICONS[face], says: `${l.name}: ${word}`,
          who: voice[l.id] ? `${voice[l.id]} is talking` : l.who,
          cls: `play-line${voice[l.id] ? ' has-voice' : ''}${how ? (s.mute ? ' is-muted' : ' is-on') : ''}`,
          locked: how === 'locked', lockIcon: TALK_ICONS[how === 'locked' ? 'lock' : 'open'], lockWord: how === 'locked' ? 'Stays on' : 'Keep on', lockSays: `Keep ${l.name} on`,
          lock: () => (how === 'locked' ? this.hush(l.id, true) : this.talk(l.id, 'locked')),
          // A finger may only be scrolling past, so its hold begins a moment later.
          down: (e) => {
            if (e.button) return;
            if (e.pointerType === 'touch') { this.finger = setTimeout(() => { this.own(); this.hold(l.id); }, 140); return; }
            e.currentTarget.setPointerCapture(e.pointerId);
            this.hold(l.id);
          },
          up: () => this.hush(l.id),
          // A press with no pointer or key, as from a screen reader, begins a talk, and the next one ends it.
          press: (e) => { if (!e.detail) { if (how) this.hush(l.id, true); else this.talk(l.id, 'locked'); } },
          menu: (e) => e.preventDefault(),
          key: (e) => { if (e.key !== ' ' && e.key !== 'Enter') return; e.preventDefault(); if (!e.repeat) this.hold(l.id); },
          keyUp: (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.hush(l.id); } },
        };
      }),
      cams: [1, 2, 3].map((no) => ({
        no,
        live: { on: s.camLive === no, says: `Camera ${no} is live`, pick: () => this.camera('camLive', no) },
        next: { on: s.camNext === no, says: `Camera ${no} is next`, pick: () => this.camera('camNext', no) },
      })),
      cues: CUES.map((name, no) => ({ name, no, off: s.lost, send: () => this.cueOut(name) })),
      wifiWord: s.lost ? 'Bring it back' : 'Drop Priya’s Wi-Fi', wifi: () => this.setState((x) => ({ lost: !x.lost, cue: '' })),
      toggleMute: () => this.setState((x) => ({ mute: !x.mute })), muteWord: s.mute ? 'Muted' : 'Mute',
      station: s.mute ? 'You are muted' : on.length ? `TALKING to ${list(on.map((l) => l.name))}` : 'Not talking',
      stationMore: s.mute ? 'Nobody hears you.' : on.length ? 'They hear you now.' : 'Hold a key, or 1 to 6 on the keyboard.',
      stationCls: `play-station__say${s.mute ? ' is-muted' : on.length ? ' is-on' : ''}`,
      // Priya's iPhone
      phoneSays: s.lost ? 'Out of touch' : 'On the intercom',
      tallyCls: `play-tally play-tally--${tally}`,
      tally: { live: 'LIVE', next: 'NEXT', off: 'Off', unknown: 'Not known' }[tally],
      tallyMore: { live: 'Hold your picture', next: 'About to be live', off: 'Not in use', unknown: 'It may be live' }[tally],
      hears: LINES.filter((l) => l.heard).map((l) => {
        const names = s.lost ? [] : [...(heard.includes(l) ? ['Ruth'] : []), ...(voice[l.id] ? [voice[l.id]] : [])];
        return { name: l.name, no: LINES.indexOf(l) + 1, ink: square(l), who: s.lost ? '' : list(names) || 'Nobody is talking', cls: `play-hear${names.length ? ' has-voice' : ''}${names[0] === 'Ruth' ? ' is-on' : ''}` };
      }),
      cue: s.cue || 'No cue', cueFrom: s.cue ? 'From Ruth' : '', cueCls: `play-cue${s.cue ? ' is-on' : ''}`,
    };
  }
  signsView() {
    const s = this.state, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), draft = (o) => this.setState((x) => ({ draft: { ...x.draft, ...o } }));
    const live = this.liveSlide().name, published = same(s.draft, s.sent);
    const now = { slide: `Present: ${live}`, message: 'Your message', notice: s.shown.name };
    return {
      signs: SIGNS.map((g) => { const what = this.on(g), name = now[what] || SIGN_NAMES[what] || DESIGNS.find((d) => d.id === what).name; return { ...g, w: g.w / 2, h: g.h / 2, cls: `play-sign play-sign--${g.id}${s.net ? '' : ' is-off'}`, now: s.net ? name : 'No network, playing on', says: `${g.name}: ${name}` }; }),
      draft: s.draft, published, publish: this.publish, pubSays: !published ? 'Not on the screens yet' : same(s.sent, s.shown) ? 'On the screens' : 'Waiting for the network',
      editCls: `play-canvas${s.grab ? ' is-grabbing' : ''}`,
      parts: Object.entries(PARTS).map(([id, [w, h]]) => ({ id, label: `${id === 'qr' ? 'The sign-up code' : 'The words'}. Drag it, or move it with the arrow keys.`, cls: `play-part${s.grab === id ? ' is-on' : ''}`, box: `left:${(s.draft[id][0] / 48) * 100}%;top:${(s.draft[id][1] / 27) * 100}%;width:${(w / 48) * 100}%;height:${(h / 27) * 100}%`, ...this.part(id) })),
      write: { title: (e) => draft({ title: e.target.value }), when: (e) => draft({ when: e.target.value }), say: (e) => this.setState({ say: e.target.value }) },
      designs: DESIGNS.map((d) => ({ id: d.id, name: d.name, on: d.id === s.draft.id, paint: `art:${d.id}`, pick: () => draft(d) })),
      brands: BRANDS.map((b, i) => ({ name: b.name, no: i, on: i === s.draft.brand, css: `linear-gradient(115deg, ${b.ground} 62%, ${b.accent} 62%)`, pick: () => draft({ brand: i }) })),
      moments: MOMENTS.map((m) => ({ id: m.id, name: m.name, time: m.time, on: m.id === s.moment, pick: () => this.setState({ moment: m.id, turn: 0, left: 482 }) })),
      noSlides: s.moment !== 'service' || !this.nextSlide(),
      say: s.say, saying: !!s.saying, sayWord: s.saying ? 'Take it down' : 'Show it now', cannotSay: !s.net || (!s.saying && !s.say.trim()), send: () => this.setState((x) => ({ saying: x.saying ? '' : x.say.trim() })),
      unplugged: !s.net, netWord: s.net ? 'Unplug the network' : 'Plug it back in', unplug: this.unplug,
    };
  }
  view() {
    const s = this.state, live = this.liveSlide(), next = this.nextSlide();
    const flags = (keys, v) => Object.fromEntries(keys.map((k) => [k, k === v]));
    const set = (o) => () => this.setState(o);
    const flip = (k) => () => this.setState((x) => ({ [k]: !x[k] }));
    const sceneName = (id) => SCENES.find((x) => x.id === id).name;
    const quiet = s.muted.main || !s.level.main || ((s.muted.mic || !s.level.mic) && (s.muted.band || !s.level.band) && (s.muted.amb || !s.level.amb));
    const q = s.query.trim().toLowerCase(), found = LIBRARY.filter((l) => `${l.name} ${l.lines.join(' ')}`.toLowerCase().includes(q));
    const sceneCls = (id) => `play-sl${id === s.prog ? ' is-live' : ''}${id === s.prev && id !== s.prog ? ' is-next' : ''}`;
    return {
      repaint: this.repaint, 
      // Teach
      tool: flags(TOOLS, s.covering ? '' : s.tool), pick: Object.fromEntries(TOOLS.map((k) => [k, () => this.choose(k)])),
      inks: INKS.map((k, i) => ({ ...k, no: i, on: i === s.ink, pick: () => this.choose('pen', { ink: i }) })),
      pageNo: s.page + 1, pageCount: s.count, moreRoom: s.count < MOST_PAGES, noUndo: !s.undos,
      pages: Array.from({ length: s.count }, (_, i) => ({ name: `Page ${i + 1}`, on: i === s.page, paint: `page:${i}`, pick: () => this.turn(i) })),
      add: flip('adding'), adding: s.adding, addCover: () => this.choose(s.tool, { covering: true }), addPage: this.addPage,
      hint: s.covering ? 'Drag over the words to cover' : s.tool === 'focus' ? 'Drag over the part to spotlight' : '',
      focusing: !!s.focus, focusOther: s.focus === 'spot' ? 'Magnify' : 'Spotlight', focusSwap: () => this.setState({ focus: s.focus === 'spot' ? 'large' : 'spot' }), focusEnd: () => { this.part = null; this.setState({ focus: '' }); },
      roomCls: `play-room${s.held ? ' is-held' : ''}`, roomText: s.held ? 'Held' : 'Live',
      sheetCls: `play-sheet${s.held ? ' is-held' : ''}`, held: s.held, hold: flip('held'), undo: this.undo, slip: s.slip, ipadCls: s.slip ? 'is-on' : '', ipadSays: s.slip || 'No message', seen: set({ slip: '' }),
      down: this.down, move: this.move, up: this.up, leave: this.leave,
      // Present
      liveNo: s.slides.indexOf(live) + 1, slideCount: s.slides.length, query: s.query, search: (e) => this.setState({ query: e.target.value }),
      found: found.map((f) => ({ name: f.name, first: f.lines[0], add: () => this.add(f) })), nothing: !!q && !found.length,
      slides: s.slides.map((x) => ({ name: x.name, label: `Show ${x.name}`, paint: `slide:${x.id}`, live: x === live, next: x === next, cls: `play-sl${x === live ? ' is-live' : x === next ? ' is-next' : ''}`, take: () => this.takeSlide(x.id) })),
      nextName: next ? next.name : 'End of the plan', next: this.nextUp, atEnd: !next, black: s.black, clear: s.clear, toggleBlack: flip('black'), toggleClear: flip('clear'),
      looks: LOOKS.map((l) => ({ ...l, on: l.id === s.look, pick: set({ look: l.id }) })),
      tell: { five: () => this.setState((x) => ({ slip: '5 minutes left' })), band: () => this.setState((x) => ({ slip: 'The band is ready' })) },
      // Live
      airCls: s.air ? 'play-pill play-pill--live' : 'play-pill play-pill--off', airText: s.air ? 'ON AIR' : 'OFF AIR', airDo: s.air ? 'End stream' : 'Go live', toggleAir: flip('air'),
      prevName: sceneName(s.prev), progName: s.progBlack ? 'Black' : sceneName(s.prog), take: () => this.swap(true), cut: () => this.swap(false), progBlack: s.progBlack, toggleProgBlack: flip('progBlack'),
      scenes: SCENES.map((x, i) => ({ name: x.name, no: i + 1, paint: `scene:${x.id}`, cls: sceneCls(x.id), arm: () => this.arm(x.id) })),
      channels: CHANNELS.map((c) => ({ ...c, fader: `${c.name} level`, level: s.level[c.id], muted: !!s.muted[c.id], word: s.muted[c.id] ? 'Muted' : 'Mute', set: (e) => { const v = Number(e.target.value); this.setState((x) => ({ level: { ...x.level, [c.id]: v } })); }, mute: () => this.setState((x) => ({ muted: { ...x.muted, [c.id]: !x.muted[c.id] } })) })),
      nameUp: s.nameUp, toggleName: flip('nameUp'), bugUp: s.bugUp, toggleBug: flip('bugUp'),
      // Watch
      airTvCls: s.air ? 'play-pill play-pill--live' : 'play-pill play-pill--off', airTvText: s.air ? 'LIVE' : 'OFF AIR', tvNow: s.air ? 'The message, now' : 'Back at the next service', soundText: quiet ? 'No sound from the desk' : 'Sound on',
      tv: { home: s.view === 'home', live: s.view === 'live', msg: s.view === 'msg', info: s.info, watch: this.playLive, watchCls: `play-tvb${s.row === 0 ? ' is-on' : ''}`, watchText: s.air ? 'Watch live' : 'Not live yet', name: POSTERS[s.msg].name, at: `${POSTERS[s.msg].by} · ${Math.round(42 * (1 - s.pct / 100))} min left`, pct: `${s.pct}%` },
      posters: POSTERS.map((p, i) => ({ name: p.name, left: `${p.by} · ${[28, 16, 8, 36][i]} min left`, paint: `poster:${i}`, cls: `play-poster${s.row === 1 && s.col === i ? ' is-on' : ''}`, open: () => this.openMsg(i) })),
      press: Object.fromEntries(['up', 'down', 'left', 'right', 'ok', 'back'].map((k) => [k, () => this.press(k)])),
      church: { name: this.churchName(), initial: this.churchName()[0].toUpperCase(), typed: s.church, colour: s.colour, write: (e) => { const v = e.target.value; this.setState((x) => ({ church: v })); } },
      colours: COLOURS.map((c, i) => ({ ...c, no: i, on: c.hex === s.colour, pick: set({ colour: c.hex }) })),
      roomNow: this.app === 'teach' ? (s.held ? 'Held where it was' : s.focus === 'spot' ? 'Spotlight on one part' : s.focus ? 'One part, large' : 'Following the page') : s.black ? 'Black' : s.clear ? 'Words cleared' : live.name,
      homeNow: !s.air ? 'Off air' : quiet ? 'Live, no sound' : 'Live',
      // Display
      ...(this.app === 'display' ? this.signsView() : {}),
      // Comms
      ...(this.app === 'comms' ? this.linesView() : {}),
      // The simulation
      toggle: this.toggle,
      playWord: { ready: 'Play', playing: 'Pause', paused: 'Play', yours: 'Show me again', done: 'Play again' }[s.mode],
      playIcon: s.mode === 'playing' ? 'M4 2h3v12H4zM9 2h3v12H9z' : 'M4 2v12l9-6z',
      playSays: { ready: 'Press play, or try it yourself.', playing: 'Playing by itself. Press anything in it to take over.', paused: 'Paused. Press anything in it to take over.', yours: 'It’s yours. Try anything.', done: 'Your turn. Try anything.' }[s.mode],
      about: SHOWS[this.app][s.step][0], aboutSays: SHOWS[this.app][s.step][1],
      steps: SHOWS[this.app].map(([name, says], i) => ({ name, says, no: i, now: i === s.step, cls: `play-step${i === s.step ? ' is-now' : ''}`, go: () => { this.play(i); this.bring(); } })),
    };
  }
}

document.querySelectorAll('[data-play]').forEach((root) => {
  new Playground(root.dataset.play).start(root, root.querySelector('template'));
});
})();
