// Lumora website: the few things the pages do. No dependencies, nothing sent anywhere.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const all = (sel, root = document) => [...root.querySelectorAll(sel)];

  // Phones: the menu button opens the nav's links. A link, or Escape, closes them again.
  const nav = document.querySelector('.nav');
  const toggle = nav && nav.querySelector('[data-nav-toggle]');
  if (toggle) {
    const open = (yes) => {
      nav.classList.toggle('is-open', yes);
      toggle.setAttribute('aria-expanded', String(yes));
    };
    toggle.addEventListener('click', () => open(!nav.classList.contains('is-open')));
    all('.nav__links a', nav).forEach((link) => link.addEventListener('click', () => open(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(false); });
  }

  // A faint light that follows the pointer across a card.
  all('[data-spot]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // Tours: tabs beside a picture. Selection is instant; the picture cross-fades.
  all('[data-tour]').forEach((tour) => {
    const tabs = all('[role="tab"]', tour);
    const shots = all('[data-shot]', tour);
    const pick = (i, focus) => {
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      shots.forEach((s, k) => s.classList.toggle('is-on', k === i));
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(i));
      t.addEventListener('keydown', (e) => {
        const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!move) return;
        e.preventDefault();
        pick((i + move + tabs.length) % tabs.length, true);
      });
    });
    pick(Math.max(0, tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true')));
  });

  // Cycles: a take moves "live" and "next" along. Runs by itself only while on
  // screen and only if the reader has not asked for reduced motion; a press
  // always works.
  all('[data-cycle]').forEach((root) => {
    const count = Number(root.dataset.cycle) || 4;
    const period = Number(root.dataset.period) || 3000;
    const names = (root.dataset.names || '').split(',');
    let n = 0;
    let timer = 0;
    let onScreen = false;
    const clock = (s) => `00:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    const paint = () => {
      const live = n % count;
      const next = (n + 1) % count;
      all('[data-i]', root).forEach((el) => {
        const i = Number(el.dataset.i);
        el.classList.toggle('is-live', i === live);
        el.classList.toggle('is-next', i === next);
      });
      const say = { 'live-no': live + 1, 'next-no': next + 1, 'live-name': names[live], 'next-name': names[next], clock: clock(761 + n * 3) };
      all('[data-say]', root).forEach((el) => { el.textContent = say[el.dataset.say]; });
    };
    const take = () => {
      n += 1;
      paint();
      all('[data-glint]', root).forEach((el) => {
        el.classList.remove('run');
        void el.offsetWidth;
        el.classList.add('run');
      });
    };
    const schedule = () => {
      clearInterval(timer);
      if (onScreen && !reduce.matches && !document.hidden) {
        timer = setInterval(() => {
          take();
          all('[data-step]', root).forEach((b) => {
            b.classList.add('is-pressed');
            setTimeout(() => b.classList.remove('is-pressed'), 140);
          });
        }, period);
      }
    };
    all('[data-step]', root).forEach((b) => b.addEventListener('click', () => { take(); schedule(); }));
    new IntersectionObserver((entries) => { onScreen = entries[0].isIntersecting; schedule(); }).observe(root);
    reduce.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    paint();
  });

  // Watch: put your church's name and colour on the TV.
  all('[data-brand]').forEach((root) => {
    const input = root.querySelector('input');
    const name = root.querySelector('[data-brand-name]');
    const initial = root.querySelector('[data-brand-initial]');
    const screen = root.querySelector('[data-brand-screen]');
    const swatches = all('[data-colour]', root);
    const write = () => {
      const shown = input.value.trim() || 'Your church';
      name.textContent = shown;
      initial.textContent = shown[0].toUpperCase();
      screen.setAttribute('aria-label', `A preview of the home screen for ${shown}, with a service live`);
    };
    input.addEventListener('input', write);
    swatches.forEach((s) => s.addEventListener('click', () => {
      swatches.forEach((o) => o.setAttribute('aria-pressed', String(o === s)));
      root.style.setProperty('--church', s.dataset.colour);
    }));
    write();
  });

  // Teach: a page to write on, and the room's screen that follows it unless it is held.
  all('[data-pen]').forEach((root) => {
    const page = root.querySelector('[data-pen-page]');
    const room = root.querySelector('[data-pen-room]');
    const hold = root.querySelector('[data-pen-hold]');
    const status = root.querySelector('[data-pen-status]');
    const dot = root.querySelector('[data-pen-dot]');
    const tools = all('[data-pen-tool]', root);
    // A stroke is a flat list: 0 for the pen or 1 for the highlighter, then x, y, x, y…
    let strokes = JSON.parse(root.dataset.pen);
    let tool = 'pen';
    let active = null;
    let point = null;
    const draw = (canvas) => {
      const c = canvas.getContext('2d');
      c.fillStyle = '#fff';
      c.fillRect(0, 0, 1280, 720);
      c.lineCap = c.lineJoin = 'round';
      const ink = (kind) => strokes.filter((s) => s[0] === kind).forEach((s) => {
        c.strokeStyle = kind ? '#ffd84d' : '#14171f';
        c.lineWidth = kind ? 34 : 8;
        c.beginPath();
        c.moveTo(s[1], s[2]);
        for (let i = 3; i + 3 < s.length; i += 2) c.quadraticCurveTo(s[i], s[i + 1], (s[i] + s[i + 2]) / 2, (s[i + 1] + s[i + 3]) / 2);
        c.lineTo(s[s.length - 2], s[s.length - 1]);
        c.stroke();
      });
      ink(1);
      ink(0);
      if (point) {
        c.fillStyle = 'rgb(144 75 228 / 0.85)';
        c.beginPath();
        c.arc(point[0], point[1], 16, 0, Math.PI * 2);
        c.fill();
      }
    };
    const held = () => hold.dataset.held === 'true';
    const paint = () => { draw(page); if (!held()) draw(room); };
    const at = (e) => {
      const r = page.getBoundingClientRect();
      return [Math.round((e.clientX - r.left) * 1280 / r.width), Math.round((e.clientY - r.top) * 720 / r.height)];
    };
    page.addEventListener('pointerdown', (e) => {
      if (e.button || active) return;
      e.preventDefault();
      page.setPointerCapture(e.pointerId);
      if (tool === 'point') point = at(e);
      else strokes.push(active = [tool === 'marker' ? 1 : 0, ...at(e)]);
      paint();
    });
    page.addEventListener('pointermove', (e) => {
      // A mouse points by hovering; a finger or a pencil has to touch.
      if (tool === 'point' && (e.pointerType === 'mouse' || page.hasPointerCapture(e.pointerId))) point = at(e);
      else if (active && page.hasPointerCapture(e.pointerId)) active.push(...at(e));
      else return;
      paint();
    });
    page.addEventListener('pointerleave', () => { if (point) { point = null; paint(); } });
    page.addEventListener('lostpointercapture', () => { active = point = null; paint(); });
    tools.forEach((t) => t.addEventListener('click', () => {
      tool = t.dataset.penTool;
      tools.forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
    }));
    root.querySelector('[data-pen-clear]').addEventListener('click', () => { strokes = []; paint(); });
    hold.addEventListener('click', () => {
      hold.dataset.held = String(!held());
      hold.textContent = held() ? 'Let it catch up' : 'Hold the screen';
      status.textContent = held() ? 'Held. The room waits.' : 'On screen';
      dot.classList.toggle('dot--live', !held());
      paint();
    });
    paint();
  });
})();
