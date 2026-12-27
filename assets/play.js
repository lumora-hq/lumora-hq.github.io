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
const INKS = [{ name: 'White or black', hex: '#ffffff' }, { name: 'Yellow', hex: '#ffcc1a' }, { name: 'Green', hex: '#80de8f' }, { name: 'Purple', hex: '#ccadff' }];
const COLOURS = [{ name: 'Navy', hex: '#24406f' }, { name: 'Green', hex: '#1f6b4a' }, { name: 'Wine', hex: '#8c2f45' }, { name: 'Purple', hex: '#6a3fb5' }, { name: 'Ochre', hex: '#96631a' }];
const CHANNELS = [{ id: 'mic', name: 'Pulpit mic' }, { id: 'band', name: 'Band' }, { id: 'amb', name: 'Room mics' }, { id: 'main', name: 'Master' }];
// Display: a made-up church's screens, in its colours, and what is on them at three moments of the week.
const SIGNS = [
  { id: 'front', name: 'Front doors', w: 1920, h: 1080, at: 0 }, { id: 'desk', name: 'Welcome desk', w: 1080, h: 1920, at: 1 },
  { id: 'hall', name: 'East hallway', w: 1920, h: 1080, at: 2 }, { id: 'over', name: 'Overflow room', w: 1920, h: 1080, at: 3 },
];
const MOMENTS = [
  { id: 'week', name: 'A weekday', time: 'Wed 14:10', items: ['picnic', 'times', 'picnic', 'music'] },
  { id: 'before', name: 'Before church', time: 'Sun 8:52', items: ['countdown'] },
  { id: 'service', name: 'In the service', time: 'Sun 9:15', items: ['welcome', 'picnic', 'music'] },
];
const SIGN_NAMES = { picnic: 'Harbor picnic', times: 'Sunday times', music: 'Join the music team', countdown: 'Next service', welcome: 'Welcome', home: 'The built-in welcome' };
const BRANDS = [
  { name: 'Harbor blue', ground: '#0f2430', text: '#f7f4ec', muted: '#b5c4c9', accent: '#f2b84b' },
  { name: 'Wine', ground: '#3a1220', text: '#fbf1ea', muted: '#dcbcc0', accent: '#ff9d7a' },
  { name: 'Forest', ground: '#12301f', text: '#f3f6ea', muted: '#b9cdb8', accent: '#c9e265' },
];
const GROUNDS = [{ id: 'harbor', name: 'Lighthouse at sunset', src: 'harbor' }, { id: 'keys', name: 'Hands on the piano', src: 'cam-keys' }, { id: 'plain', name: 'No picture' }];
const LAYOUT = { title: 'Picnic', when: 'Saturday at noon, on the green', ground: 'plain', brand: 0, words: [4, 15], qr: [20, 2] };
// How much of the layout's grid, 48 by 27, each part takes.
const PARTS = { words: [30, 9], qr: [8, 10] };
// The address of Display's page as a QR code: 29 rows of 29 modules, each row a number.
const QR = '8u1k73 4igx1d 6he4pp 6hh0m5 6gh1zx 4jcta9 8tz2pr 152io 31rvfx 5a6v9p 1go6la 5c4lpi 48e25k 6uyc2w 403if7 46gqar 3qbern r8dbf 5n74j3 20b8k9 6cv8qm mxhv 8u8uak 4jj66s 6gfrp5 6h0a1h 6gfbbp 4jdxgq 8tfcgq'.split(' ').map((n) => parseInt(n, 36));
const fresh = (app) => ({
  tool: 'pen', ink: 0, page: 0, held: false, slip: '',
  slides: PLAN, live: 'ag1', next: null, black: false, clear: false, look: 'dawn', query: '',
  prev: 'pulpit', prog: 'wide', progBlack: false, air: true, nameUp: false, bugUp: app === 'live',
  level: { mic: 78, band: 30, amb: 45, main: 80 }, muted: {},
  view: 'home', row: 0, col: 0, info: true, msg: 0, pct: 34,
  church: '', colour: '#24406f',
  draft: LAYOUT, sent: LAYOUT, shown: LAYOUT, grab: '', moment: 'week', turn: 0, left: 482, say: 'Use the side doors', saying: '', net: true,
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
    async type(at, key, text) {
      await glide(() => { const el = find(at); return el && middle(el, 0.2); });
      for (let i = 1; i <= text.length; i += 1) { if (!run.dry) play.setState((s) => (key === 'draft.title' ? { draft: { ...s.draft, title: text.slice(0, i) } } : { [key]: text.slice(0, i) })); await wait(95); }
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

const PICNIC = { ...LAYOUT, title: 'Picnic by the harbor', ground: 'harbor', qr: [37, 14] };
const DONE = { draft: PICNIC, sent: PICNIC, shown: PICNIC };

// What each simulation shows: a name, a line about it, and what happens. Each starts afresh.
const SHOWS = {
  teach: [
    ['Write, and the room follows', 'Every stroke is on the room’s screen as you make it. The red edge says so.', async (h) => { await h.grow(6500); await h.wait(1300); }],
    ['Highlight and point', 'Mark a line, or point with a dot that leaves nothing behind.', async (h) => {
      await h.wait(400); await h.tap('marker'); await h.draw([[120, 112], [505, 106]], 900);
      await h.tap('point'); await h.draw(ring(962, 395, 95, 100, 2), 2200); await h.wait(500);
    }],
    ['Hold the room', 'The page turns amber. Draw what comes next, then let the room catch up.', async (h) => {
      await h.wait(400); await h.tap('hold', 700); await h.tap('ink:1', 250); await h.draw(ring(364, 400, 118, 118), 1300);
      await h.wait(900); await h.tap('hold', 1700);
    }],
    ['Turn to another page', 'Paper or a blackboard, and the room turns with you.', async (h) => {
      await h.wait(400); await h.tap('page:2', 500); await h.draw([[640, 130], [638, 330], [642, 520]], 700); await h.draw([[540, 250], [640, 246], [744, 252]], 550);
      await h.draw(Array.from({ length: 31 }, (_, i) => [250 + i * 26, 560 - Math.sin((i / 30) * Math.PI) * 60]), 1000); await h.wait(900);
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
    ['Make it, then publish', 'Write it, pick a picture, and put each part where you want it. The screens change when you publish, not before.', async (h) => {
      h.set({ draft: { ...LAYOUT, title: '' } }); await h.wait(300); await h.type('title', 'draft.title', 'Picnic by the harbor'); await h.tap('ground:harbor', 500);
      await h.carry('qr', [37, 14], 1200); await h.tap('publish', 2400);
    }],
    ['The right thing at the right time', 'Playlists follow a schedule: the picnic on a weekday, a countdown on Sunday.', async (h) => {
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
  }
  updated() {
    this.root.dataset.mode = this.state.mode;
    this.root.style.setProperty('--church', this.state.colour); this.repaint(); this.ring(); }
  make() {
    this.roomCv = this.sheet(); this.progCv = this.sheet(); this.mixCv = this.sheet();
    this.signs = {};
    if (this.app !== 'teach') return;
    this.pageCv = this.sheet(); this.sentCv = this.sheet();
    const vine = window.LUMORA_VINE || { strokes: [], inks: [] };
    const toStroke = ([ink, a, b, ...xy]) => ({ hex: vine.inks[ink], a, b, xy });
    this.pages = [
      { name: 'Page 1, Abide in me', board: '#121417', strokes: vine.strokes.map(toStroke) },
      { name: 'Page 2, a blank board', board: '#121417', strokes: [] },
      { name: 'Page 3, a blank paper page', board: '#fdfdfb', paper: true, strokes: [] },
    ];
    this.pages.forEach((p) => { p.cv = this.sheet(); this.redraw(p); });
    this.active = null; this.dot = null; this.fade = null; this.growing = null; this.touching = false;
  }
  // Ink
  redraw(p, upTo) {
    const c = p.cv.getContext('2d');
    c.fillStyle = p.board; c.fillRect(0, 0, W, H);
    if (p.paper) { c.strokeStyle = '#dde3ec'; c.lineWidth = 1.5; c.beginPath(); for (let x = 40; x < W; x += 40) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = 40; y < H; y += 40) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); }
    p.strokes.slice(0, upTo ?? p.strokes.length).forEach((s) => this.stroke(c, s, 1, p));
  }
  stroke(c, { hex, a, b, xy, marker }, share, page) {
    c.strokeStyle = marker ? 'rgb(255 204 26 / 0.42)' : page.paper && hex === '#ffffff' ? '#15181d' : hex;
    c.lineCap = c.lineJoin = 'round';
    const n = Math.min(xy.length, Math.max(2, Math.ceil((xy.length / 2) * share)) * 2);
    if (a === b) {
      c.lineWidth = a; c.beginPath(); c.moveTo(xy[0], xy[1]);
      for (let i = 2; i + 3 < n; i += 2) c.quadraticCurveTo(xy[i], xy[i + 1], (xy[i] + xy[i + 2]) / 2, (xy[i + 1] + xy[i + 3]) / 2);
      c.lineTo(xy[n - 2], xy[n - 1]); c.stroke(); return;
    }
    for (let i = 2; i < n; i += 2) { c.lineWidth = a + ((b - a) * i) / xy.length; c.beginPath(); c.moveTo(xy[i - 2], xy[i - 1]); c.lineTo(xy[i], xy[i + 1]); c.stroke(); }
  }
  // The vine on the first page, drawn as far as `share` of it.
  grow(share) {
    const p = this.pages[0], c = p.cv.getContext('2d'), size = (s) => s.xy.length + 9;
    if (!this.growing) { this.redraw(p, 0); this.growing = { k: 0, past: 0, total: p.strokes.reduce((n, s) => n + size(s), 0) }; }
    const g = this.growing, at = share * g.total;
    while (g.k < p.strokes.length && g.past + size(p.strokes[g.k]) <= at + 0.01) { this.stroke(c, p.strokes[g.k], 1, p); g.past += size(p.strokes[g.k]); g.k += 1; }
    g.s = p.strokes[g.k];
    g.share = g.s ? (at - g.past) / size(g.s) : 1;
    if (!g.s) this.growing = null;
    this.repaint();
    if (!g.s) return null;
    const n = Math.min(g.s.xy.length / 2 - 1, Math.floor((g.s.xy.length / 2) * g.share)) * 2;
    return [g.s.xy[n], g.s.xy[n + 1]];
  }
  settle() { if (this.growing) { this.growing = null; this.redraw(this.pages[0]); } }
  send() {
    const p = this.pages[this.state.page], c = this.pageCv.getContext('2d');
    c.drawImage(p.cv, 0, 0);
    if (this.growing && this.growing.s && this.state.page === 0) this.stroke(c, this.growing.s, this.growing.share, p);
    if (this.active) this.stroke(c, this.active, 1, p);
    if (this.dot) { c.fillStyle = 'rgb(173 116 255 / 0.32)'; c.beginPath(); c.arc(...this.dot, 30, 0, 7); c.fill(); c.fillStyle = '#ad74ff'; c.beginPath(); c.arc(...this.dot, 14, 0, 7); c.fill(); }
    if (!this.state.held) this.sentCv.getContext('2d').drawImage(this.pageCv, 0, 0);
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
  up = () => { if (this.state.mode === 'yours') this.lift(); };
  leave = () => { if (this.state.mode === 'yours' && this.dot) { this.dot = null; this.repaint(); } };
  touch(xy) {
    const { tool, ink } = this.state, m = tool === 'marker';
    this.settle(); this.touching = true;
    if (tool === 'point') this.dot = xy;
    else if (tool === 'erase') this.rub(xy);
    else this.active = { hex: INKS[ink].hex, marker: m, a: m ? 34 : 7, b: m ? 34 : 7, xy: [...xy, ...xy] };
    this.repaint();
  }
  drag(xy) {
    const { tool } = this.state;
    if (tool === 'point') this.dot = xy; else if (tool === 'erase') this.rub(xy); else if (this.active) this.active.xy.push(...xy);
    this.repaint();
  }
  lift() {
    this.touching = false;
    if (this.active) { const p = this.pages[this.state.page]; p.strokes.push(this.active); this.stroke(p.cv.getContext('2d'), this.active, 1, p); this.active = null; }
    this.repaint();
  }
  rub([x, y]) {
    const p = this.pages[this.state.page], n = p.strokes.length;
    p.strokes = p.strokes.filter((s) => { const r = 14 + s.a / 2; for (let i = 0; i < s.xy.length; i += 2) if (Math.hypot(s.xy[i] - x, s.xy[i + 1] - y) < r) return false; return true; });
    if (p.strokes.length !== n) this.redraw(p);
  }
  undo = () => { this.settle(); const p = this.pages[this.state.page]; p.strokes.pop(); this.redraw(p); this.repaint(); };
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
    return sign.id === 'over' && s.moment !== 'before' ? 'home' : items[(s.turn + sign.at) % items.length];
  }
  // Words in a box of the layout, as large as fit it.
  text(c, words, x, y, w, size, { weight = 700, serif = true, color, align = 'left', lines = 2, bottom } = {}) {
    const face = serif ? SERIF : SANS;
    let rows;
    for (;; size *= 0.94) {
      c.font = `${weight} ${size}px ${face}`; rows = [''];
      words.split(' ').forEach((word) => { const now = rows[rows.length - 1], next = now ? `${now} ${word}` : word; if (!now || c.measureText(next).width <= w) rows[rows.length - 1] = next; else rows.push(word); });
      if (size < 20 || (rows.length <= lines && rows.every((r) => c.measureText(r).width <= w))) break;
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
  ground(c, id, w, h, b) {
    c.fillStyle = b.ground; c.fillRect(0, 0, w, h);
    if (id === 'plain') return;
    // Cover the screen, whichever way up it is.
    const wide = Math.max(w, (h * 16) / 9); this.cam(c, id, (w - wide) / 2, (h - (wide * 9) / 16) / 2, wide, (wide * 9) / 16);
    const g = c.createLinearGradient(0, h * 0.35, 0, h); g.addColorStop(0, 'rgb(3 4 8 / 0)'); g.addColorStop(1, 'rgb(3 4 8 / 0.78)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  sign(c, what, w, h, l) {
    const s = this.state, b = BRANDS[l.brand], tall = h > w, u = 40, pad = 4 * u, wide = w - pad * 2;
    if (what === 'slide') { c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.drawImage(this.roomCv, 0, 0, w, h); return; }
    if (what === 'picnic') {
      this.ground(c, l.ground, w, h, b);
      const [x, y] = tall ? [3, 23] : l.words, box = (tall ? 21 : PARTS.words[0]) * u;
      this.text(c, l.title || ' ', x * u, (y + 6) * u, box, 96, { color: b.text, bottom: true });
      this.text(c, l.when || ' ', x * u, (y + 6.4) * u, box, 60, { weight: 600, color: b.text });
      const [qx, qy] = tall ? [3, 34.5] : l.qr; this.code(c, qx * u, qy * u, (tall ? 9 : 8) * u, (tall ? 11 : 10) * u);
      return;
    }
    if (what === 'music') { this.ground(c, 'keys', w, h, b); this.text(c, 'Play something? Talk to us.', pad, h - pad, tall ? wide : 34 * u, 96, { color: b.text, bottom: true, lines: tall ? 3 : 2 }); return; }
    c.fillStyle = b.ground; c.fillRect(0, 0, w, h);
    if (what === 'message') {
      const top = tall ? 560 : 260;
      this.text(c, this.churchName(), pad, top, wide, 44, { serif: false, weight: 500, color: b.muted });
      c.fillStyle = b.accent; c.beginPath(); c.roundRect(pad, top + 96, 120, 12, 6); c.fill();
      this.text(c, s.saying, pad, top + 160, wide, 148, { color: b.text, lines: tall ? 5 : 3 });
    } else if (what === 'times') {
      this.text(c, 'This Sunday', pad, tall ? 520 : 150, wide, 96, { color: b.accent });
      [['Sunday 9:00', 'First service'], ['Sunday 11:00', 'Second service']].forEach(([a, z], i) => {
        const y = (tall ? 760 : 370) + i * (tall ? 260 : 230);
        this.text(c, a, pad, y, tall ? wide : 18 * u, 88, { color: b.text, lines: 1 }); this.text(c, z, tall ? pad : 24 * u, y + (tall ? 108 : 22), 20 * u, 60, { weight: 600, color: b.muted, lines: 1 });
      });
      this.text(c, 'The main hall, through the double doors', pad, h - (tall ? 460 : 190), wide, 44, { serif: false, weight: 400, color: b.muted });
    } else if (what === 'countdown') {
      const mid = h / 2, clock = `${Math.floor(s.left / 60)}:${String(s.left % 60).padStart(2, '0')}`;
      if (!s.left) { this.text(c, 'Welcome. Come on in.', pad, mid - 120, wide, 148, { color: b.text, align: 'center' }); return; }
      this.text(c, 'The service begins in', pad, mid - (tall ? 240 : 300), wide, 72, { serif: false, weight: 500, color: b.muted, align: 'center', lines: 1 });
      this.text(c, clock, pad, mid - (tall ? 110 : 150), wide, tall ? 330 : 440, { color: b.text, align: 'center', lines: 1 });
    } else if (what === 'home') {
      const g = c.createRadialGradient(w / 2, h * 1.08, 0, w / 2, h * 1.08, w * 0.62); g.addColorStop(0, `${b.accent}57`); g.addColorStop(1, `${b.accent}00`); c.fillStyle = g; c.fillRect(0, 0, w, h);
      this.text(c, 'Welcome to', pad, h / 2 - 130, wide, 56, { serif: false, weight: 500, color: b.muted, align: 'center' });
      this.text(c, this.churchName(), pad, h / 2 - 50, wide, 156, { color: b.text, align: 'center', lines: 1 });
    } else {
      this.text(c, 'Welcome', pad, h / 2 + 20, wide, 190, { color: b.text, bottom: true, lines: 1 });
      this.text(c, 'We are glad you are here.', pad, h / 2 + 80, wide, 60, { weight: 600, color: b.muted });
    }
  }
  // A screen, fading from what it had to what it has.
  signOn(cv, id) {
    const s = this.state, sign = SIGNS.find((x) => x.id === id), what = this.on(sign), c = cv.getContext('2d');
    const key = [what, what === 'slide' ? s.live : what === 'message' ? s.saying : what === 'picnic' ? JSON.stringify(s.shown) : '', s.shown.brand].join();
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
    this.sign(c, 'picnic', 1920, 1080, s.draft);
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
  // Display's slides: a sunrise in stained glass, a little higher and warmer with each slide.
  glass(k) {
    this.panes = this.panes || {};
    if (this.panes[k]) return this.panes[k];
    const cv = this.panes[k] = this.sheet(), c = cv.getContext('2d'), up = Math.min(1, k / 5), x = W / 2, y = 800 - 150 * up;
    let seed = 7;
    const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const rings = [130, 215, 305, 400, 505, 620, 750, 900, 1080, 1300], n = 26;
    // The corners are shared between panes, so that the lead between them has no gaps.
    const corners = rings.map((r, i) => Array.from({ length: n }, (_, j) => { const a = ((j + (i % 2) / 2 + (chance() - 0.5) * 0.5) / n) * Math.PI * 2, far = r * (1 + (i ? (chance() - 0.5) * 0.09 : 0)); return [x + Math.cos(a) * far, y + Math.sin(a) * far]; }));
    c.fillStyle = '#0b0714'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#0b0714'; c.lineWidth = 7; c.lineJoin = 'round';
    const pane = (points, ring) => {
      const t = Math.min(1, (ring / 8) * (1.2 - 0.45 * up)), light = 60 - 42 * t + (chance() - 0.5) * 16;
      c.fillStyle = `hsl(${42 - 150 * t ** 0.85 + (chance() - 0.5) * 22} ${78 - 14 * t}% ${light}%)`;
      c.beginPath(); points.forEach((p) => c.lineTo(...p)); c.closePath(); c.fill(); c.stroke();
    };
    for (let i = 0; i + 1 < rings.length; i += 1) for (let j = 0; j < n; j += 1) {
      const a = corners[i][j], b = corners[i][(j + 1) % n], m = corners[i + 1][(j + (i % 2)) % n], o = corners[i + 1][(j + (i % 2) + n - 1) % n];
      pane([a, b, m], i + 0.6); pane([a, m, o], i + 1);
    }
    const sun = c.createRadialGradient(x, y, 0, x, y, 130); sun.addColorStop(0, '#fff6dc'); sun.addColorStop(1, '#ffc65c');
    c.fillStyle = sun; c.beginPath(); c.arc(x, y, 128, 0, 7); c.fill(); c.stroke();
    // Light through the glass, then shade where the words go.
    c.globalCompositeOperation = 'screen';
    const glow = c.createRadialGradient(x, y, 60, x, y, 620); glow.addColorStop(0, `rgb(255 190 90 / ${0.4 + 0.25 * up})`); glow.addColorStop(1, 'rgb(255 120 90 / 0)'); c.fillStyle = glow; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    c.save(); c.translate(x, 350); c.scale(1, 0.36); const shade = c.createRadialGradient(0, 0, 200, 0, 0, 760); shade.addColorStop(0, 'rgb(11 7 20 / 0.74)'); shade.addColorStop(0.6, 'rgb(11 7 20 / 0.6)'); shade.addColorStop(1, 'rgb(11 7 20 / 0)'); c.fillStyle = shade; c.fillRect(-W, -H * 2, W * 2, H * 4); c.restore();
    return cv;
  }
  slide(c, s, empty) {
    if (this.app === 'display') { c.drawImage(this.glass(Math.max(0, this.state.slides.indexOf(s) - 1)), 0, 0); this.words(c, s.lines, 350, 64); return; }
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
      c.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
      if (kind === 'page') c.drawImage(key ? (Number(key) === this.state.page ? this.pageCv : this.pages[key].cv) : this.pageCv, 0, 0);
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
    // The hand may have been in the middle of a word, or of moving a part.
    this.setState((s) => ({ mode: 'yours', grab: '', draft: s.draft.title === PICNIC.title.slice(0, s.draft.title.length) ? { ...s.draft, title: PICNIC.title } : s.draft }));
    this.repaint();
  }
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
      watch: { ArrowUp: () => this.press('up'), ArrowDown: () => this.press('down'), ArrowLeft: () => this.press('left'), ArrowRight: () => this.press('right'), Escape: () => this.press('back') },
    }[this.app]?.[k];
    if (act) { e.preventDefault(); act(); }
  };
  signsView() {
    const s = this.state, same = (a, b) => JSON.stringify(a) === JSON.stringify(b), draft = (o) => this.setState((x) => ({ draft: { ...x.draft, ...o } }));
    const live = this.liveSlide().name, published = same(s.draft, s.sent);
    const now = { slide: `Present: ${live}`, message: 'Your message' };
    return {
      signs: SIGNS.map((g) => { const what = this.on(g), name = now[what] || SIGN_NAMES[what]; return { ...g, w: g.w / 2, h: g.h / 2, cls: `play-sign play-sign--${g.id}${s.net ? '' : ' is-off'}`, now: s.net ? name : 'No network, playing on', says: `${g.name}: ${name}` }; }),
      draft: s.draft, published, publish: this.publish, pubSays: !published ? 'Not on the screens yet' : same(s.sent, s.shown) ? 'On the screens' : 'Waiting for the network',
      editCls: `play-canvas${s.grab ? ' is-grabbing' : ''}`,
      parts: Object.entries(PARTS).map(([id, [w, h]]) => ({ id, label: `${id === 'qr' ? 'The sign-up code' : 'The words'}. Drag it, or move it with the arrow keys.`, cls: `play-part${s.grab === id ? ' is-on' : ''}`, box: `left:${(s.draft[id][0] / 48) * 100}%;top:${(s.draft[id][1] / 27) * 100}%;width:${(w / 48) * 100}%;height:${(h / 27) * 100}%`, ...this.part(id) })),
      write: { title: (e) => draft({ title: e.target.value }), when: (e) => draft({ when: e.target.value }), say: (e) => this.setState({ say: e.target.value }) },
      grounds: GROUNDS.map((g) => ({ ...g, on: g.id === s.draft.ground, css: g.src ? `url(/assets/img/${g.src}.jpg) center / cover` : BRANDS[s.draft.brand].ground, pick: () => draft({ ground: g.id }) })),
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
      tool: flags(['pen', 'marker', 'erase', 'point'], s.tool), pick: Object.fromEntries(['pen', 'marker', 'erase', 'point'].map((k) => [k, set({ tool: k })])),
      inks: INKS.map((k, i) => ({ ...k, no: i, on: i === s.ink && s.tool === 'pen', pick: set({ ink: i, tool: 'pen' }) })),
      pageNo: s.page + 1, pages: ['Page 1, Abide in me', 'Page 2, a blank board', 'Page 3, a blank paper page'].map((name, i) => ({ name, on: i === s.page, paint: `page:${i}`, pick: () => { this.settle(); this.setState({ page: i }); } })),
      roomCls: `play-room${s.held ? ' is-held' : ''}`, roomText: s.held ? 'Held' : 'Live', roomMore: s.held ? '' : ' in the Room',
      sheetCls: `play-sheet${s.held ? ' is-held' : ''}`, hold: flip('held'), undo: this.undo, slip: s.slip, ipadCls: s.slip ? 'is-on' : '', ipadSays: s.slip || 'No message', seen: set({ slip: '' }),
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
      roomNow: this.app === 'teach' ? (s.held ? 'Held where it was' : 'Following the page') : s.black ? 'Black' : s.clear ? 'Words cleared' : live.name,
      homeNow: !s.air ? 'Off air' : quiet ? 'Live, no sound' : 'Live',
      // Display
      ...(this.app === 'display' ? this.signsView() : {}),
      // The simulation
      toggle: this.toggle,
      playWord: { ready: 'Play', playing: 'Pause', paused: 'Play', yours: 'Show me again', done: 'Play again' }[s.mode],
      playIcon: s.mode === 'playing' ? 'M4 2h3v12H4zM9 2h3v12H9z' : 'M4 2v12l9-6z',
      playSays: { ready: 'Press play, or try it yourself.', playing: 'Playing by itself. Press anything in it to take over.', paused: 'Paused. Press anything in it to take over.', yours: 'It’s yours. Try anything.', done: 'Your turn. Try anything.' }[s.mode],
      about: SHOWS[this.app][s.step][0], aboutSays: SHOWS[this.app][s.step][1],
      steps: SHOWS[this.app].map(([name, says], i) => ({ name, says, no: i, now: i === s.step, cls: `play-step${i === s.step ? ' is-now' : ''}`, go: () => this.play(i) })),
    };
  }
}

document.querySelectorAll('[data-play]').forEach((root) => {
  new Playground(root.dataset.play).start(root, root.querySelector('template'));
});
})();
