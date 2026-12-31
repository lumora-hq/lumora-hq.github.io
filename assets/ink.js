// Handwriting on the web, for Teach's page: how Teach's pens look, a page that writes itself
// again stroke by stroke, and the picture at the top of the page. The strokes are in
// assets/psalm.js. assets/play.js draws the simulation with the same pens.
(() => {
const W = 1280, H = 720;
const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
const paper = (c) => {
  c.globalAlpha = 1; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#dbe0ea'; c.beginPath();
  for (let y = 32; y < H; y += 32) for (let x = 32; x < W; x += 32) { c.moveTo(x + 1.5, y); c.arc(x, y, 1.5, 0, 7); }
  c.fill();
};
const line = (c, xy, n) => { c.beginPath(); c.moveTo(xy[0], xy[1]); for (let i = 2; i < n; i += 2) c.lineTo(xy[i], xy[i + 1]); c.stroke(); };
// Watercolour is laid on a sheet of its own first, so a stroke does not darken where it crosses itself.
let wash;
const watercolour = (c, s, n) => {
  wash = wash || sheet();
  const k = wash.getContext('2d'), { xy } = s;
  k.clearRect(0, 0, W, H); k.strokeStyle = k.fillStyle = `#${s.hex}`; k.lineCap = k.lineJoin = 'round'; k.lineWidth = s.w * 1.85; line(k, xy, n);
  // A rough edge, the same each time it is drawn.
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 2; i < n; i += 2) {
    const x = xy[i - 2], y = xy[i - 1], dx = xy[i] - x, dy = xy[i + 1] - y, long = Math.hypot(dx, dy) || 1;
    for (let q = 0; q < long * 1.6; q += 1) {
      const along = chance(), side = chance() < 0.5 ? -1 : 1, far = s.w * (0.86 + chance() * chance() * 0.24) * side;
      k.fillRect(x + dx * along - (dy / long) * far, y + dy * along + (dx / long) * far, 2.4, 2.4);
    }
  }
  c.globalAlpha = s.al; c.drawImage(wash, 0, 0);
};
// A stroke: t is 0 for a pen, 1 for the highlighter and 2 for watercolour; w is its width, al how
// strong it is, and xy its points. `share` is how much of it to draw.
const stroke = (c, s, share = 1) => {
  const { xy } = s, n = Math.max(2, Math.ceil((xy.length / 2) * share)) * 2;
  c.save(); c.strokeStyle = `#${s.hex}`; c.lineCap = c.lineJoin = 'round'; c.lineWidth = s.w;
  if (s.t === 1) { c.globalCompositeOperation = 'multiply'; c.globalAlpha = s.al; c.lineCap = 'butt'; line(c, xy, n); }
  else if (s.t === 2) watercolour(c, s, n);
  else if (s.al < 1 || s.flat) { c.globalAlpha = s.al; line(c, xy, n); }
  else for (let i = 2; i < n; i += 2) {
    c.lineWidth = s.w * (0.7 + 0.3 * Math.sin(Math.PI * Math.min(1, (i / xy.length) * 0.9 + 0.08)));
    c.beginPath(); c.moveTo(xy[i - 2], xy[i - 1]); c.lineTo(xy[i], xy[i + 1]); c.stroke();
  }
  c.restore();
};
// Writes a page onto `c`, as far as `share` of it, and says where the pencil is. `share` only grows.
const writer = (strokes) => {
  const done = sheet(), d = done.getContext('2d'); paper(d);
  const cost = strokes.map(({ xy }) => { let long = 0; for (let i = 2; i < xy.length; i += 2) long += Math.hypot(xy[i] - xy[i - 2], xy[i + 1] - xy[i - 1]); return long ** 0.8 + 10; });
  const total = cost.reduce((a, b) => a + b, 0);
  let k = 0, past = 0;
  return (share, c) => {
    const at = share * total;
    while (k < strokes.length && past + cost[k] <= at + 0.01) { stroke(d, strokes[k]); past += cost[k]; k += 1; }
    c.drawImage(done, 0, 0);
    if (k >= strokes.length) return null;
    const s = strokes[k], part = (at - past) / cost[k], i = Math.max(1, Math.ceil((s.xy.length / 2) * part)) * 2 - 2;
    stroke(c, s, part);
    return [s.xy[i], s.xy[i + 1]];
  };
};
const pages = () => (window.LUMORA_PSALM || []).map((page) => page.map(([t, hex, al, w, ...xy]) => ({ t, hex, al, w, xy })));
window.LUMORA_INK = { sheet, paper, stroke, writer, pages };

// The picture at the top: the app's own capture, and over its page the same page being written.
// When it is done the drawing goes, and the capture is what stays. Without this script, or with
// reduced motion, the capture is all there is until the button is pressed.
const top = document.querySelector('[data-writes]');
if (!top || !window.LUMORA_PSALM) return;
const button = top.querySelector('button'), all = (at) => [...top.querySelectorAll(`canvas[data-write="${at}"]`)];
const pads = all('page'), smalls = all('small'), rooms = all('room'), LASTS = 15000, BEHIND = 220;
const pencil = (c, [x, y]) => {
  c.save(); c.translate(x, y); c.rotate(0.72);
  c.fillStyle = 'rgb(20 22 30 / 0.14)'; c.beginPath(); c.roundRect(26, 4, 330, 24, 12); c.fill();
  c.fillStyle = '#c9ccd4'; c.beginPath(); c.moveTo(0, 0); c.lineTo(34, -11); c.lineTo(34, 11); c.fill();
  c.fillStyle = '#fff'; c.strokeStyle = '#aeb2bd'; c.lineWidth = 2; c.beginPath(); c.roundRect(32, -12, 330, 24, [3, 12, 12, 3]); c.fill(); c.stroke();
  c.restore();
};
const view = sheet(), roomView = sheet();
let mode = 'done', seen = false, t = 0, last = 0, frame = 0, pad, room;
const say = (now) => { mode = now; top.dataset.mode = now; button.textContent = { writing: 'Pause', paused: 'Carry on', done: 'Write it again' }[now]; };
const show = (from, to) => to.forEach((cv) => { if (cv.offsetParent) cv.getContext('2d').drawImage(from, 0, 0, cv.width, cv.height); });
const draw = () => {
  const c = view.getContext('2d'), tip = pad(Math.min(1, t / LASTS), c);
  show(view, smalls);
  if (tip) pencil(c, tip);
  show(view, pads);
  room(Math.min(1, Math.max(0, (t - BEHIND) / LASTS)), roomView.getContext('2d'));
  show(roomView, rooms);
};
const tick = (now) => {
  frame = 0;
  if (mode !== 'writing' || !seen) { last = 0; return; }
  if (last) t += Math.min(60, now - last);
  last = now;
  draw();
  if (t > LASTS + 700) { last = 0; say('done'); return; }
  frame = requestAnimationFrame(tick);
};
const go = () => { if (!frame) frame = requestAnimationFrame(tick); };
const begin = () => { const page = pages()[0]; pad = writer(page); room = writer(page); t = 0; last = 0; draw(); say('writing'); go(); };
button.hidden = false;
button.addEventListener('click', () => { if (mode === 'writing') say('paused'); else if (mode === 'paused') { say('writing'); go(); } else begin(); });
say('done');
let first = !matchMedia('(prefers-reduced-motion: reduce)').matches;
new IntersectionObserver((is) => {
  seen = is[is.length - 1].isIntersecting;
  if (seen && first) { first = false; begin(); } else if (seen) go();
}, { threshold: 0.25 }).observe(top);
})();
