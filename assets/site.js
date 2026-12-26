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

  // Something that happens once, the first time it is seen. It is armed only here, so without
  // this script, or with reduced motion, the page shows how it ends.
  const once = (el, act, share = 0.45) => {
    const watch = new IntersectionObserver((seen) => {
      if (!seen.some((s) => s.isIntersecting)) return;
      watch.disconnect();
      act();
    }, { threshold: share });
    watch.observe(el);
  };
  if (!reduce.matches) {
    all('[data-seen]').forEach((el) => {
      el.classList.add('is-armed');
      once(el, () => el.classList.add('is-seen'));
    });
    // A tour whose first picture is a moment holds it until someone is looking.
    all('[data-tour]').filter((tour) => tour.querySelector('.moment')).forEach((tour) => {
      tour.classList.add('is-waiting');
      once(tour.querySelector('.shots'), () => tour.classList.remove('is-waiting'), 0.6);
    });
  }

  // Teach: a page to write on, and the room's screen beside it. The drawing on it is made
  // stroke by stroke the first time it is seen. Nothing written here leaves the page.
  all('[data-pen]').forEach((root) => {
    const page = root.querySelector('[data-pen-page]');
    const room = root.querySelector('[data-pen-room]');
    const hold = root.querySelector('[data-pen-hold]');
    const status = root.querySelector('[data-pen-status]');
    const holdText = root.querySelector('[data-pen-hold-text]');
    const liveText = holdText.innerHTML;
    const tools = all('[data-pen-tool]', root);
    // A stroke is its ink's place in the list of inks, its width at each end, then x, y, x, y…
    const sample = JSON.parse(root.dataset.pen);
    const inks = JSON.parse(root.dataset.penInks);
    const board = '#121417';
    let tool = 'pen';
    let active = null;
    let point = null;
    let drawing = 0;
    // Strokes that are done are kept as a picture, so a long page costs no more than a short one.
    const done = document.createElement('canvas');
    done.width = 1280;
    done.height = 720;
    const kept = done.getContext('2d');
    const wipe = () => { kept.fillStyle = board; kept.fillRect(0, 0, 1280, 720); };
    const stroke = (c, [ink, from, to, ...xy], share = 1) => {
      const marker = ink === 'marker';
      c.strokeStyle = marker ? 'rgb(255 204 26 / 0.4)' : ink === 'pen' ? '#fff' : inks[ink];
      c.lineCap = c.lineJoin = 'round';
      const last = Math.max(2, Math.ceil((xy.length / 2) * share)) * 2;
      const n = Math.min(xy.length, last);
      if (from === to) {
        c.lineWidth = from;
        c.beginPath();
        c.moveTo(xy[0], xy[1]);
        for (let i = 2; i + 3 < n; i += 2) c.quadraticCurveTo(xy[i], xy[i + 1], (xy[i] + xy[i + 2]) / 2, (xy[i + 1] + xy[i + 3]) / 2);
        c.lineTo(xy[n - 2], xy[n - 1]);
        c.stroke();
        return;
      }
      for (let i = 2; i < n; i += 2) {
        c.lineWidth = from + ((to - from) * i) / xy.length;
        c.beginPath();
        c.moveTo(xy[i - 2], xy[i - 1]);
        c.lineTo(xy[i], xy[i + 1]);
        c.stroke();
      }
    };
    const draw = (canvas, share) => {
      const c = canvas.getContext('2d');
      c.drawImage(done, 0, 0);
      if (active) stroke(c, active, share);
      if (point) {
        c.fillStyle = 'rgb(173 116 255 / 0.9)';
        c.beginPath();
        c.arc(point[0], point[1], 16, 0, Math.PI * 2);
        c.fill();
      }
    };
    const held = () => hold.dataset.held === 'true';
    const paint = (share) => { draw(page, share); if (!held()) draw(room, share); };
    const finish = () => {
      if (!drawing) return;
      cancelAnimationFrame(drawing);
      drawing = 0;
      active = null;
      wipe();
      sample.forEach((s) => stroke(kept, s));
      paint();
    };
    const replay = (length) => {
      const total = sample.reduce((sum, s) => sum + s.length + 6, 0);
      let next = 0;
      let past = 0;
      let start = 0;
      const step = (now) => {
        start ||= now;
        const reached = Math.min(1, (now - start) / length) * total;
        while (next < sample.length && past + sample[next].length + 6 <= reached) {
          stroke(kept, sample[next]);
          past += sample[next].length + 6;
          next += 1;
        }
        active = sample[next] || null;
        paint(active ? (reached - past) / (active.length + 6) : 1);
        drawing = active ? requestAnimationFrame(step) : 0;
      };
      drawing = requestAnimationFrame(step);
    };
    const at = (e) => {
      const r = page.getBoundingClientRect();
      return [Math.round((e.clientX - r.left) * 1280 / r.width), Math.round((e.clientY - r.top) * 720 / r.height)];
    };
    page.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      finish();
      if (active) return;
      e.preventDefault();
      page.setPointerCapture(e.pointerId);
      const xy = at(e);
      if (tool === 'point') point = xy;
      else active = [tool, tool === 'marker' ? 34 : 7, tool === 'marker' ? 34 : 7, ...xy, ...xy];
      paint();
    });
    page.addEventListener('pointermove', (e) => {
      if (drawing) return;
      // A mouse points by hovering; a finger or a pencil has to touch.
      if (tool === 'point' && (e.pointerType === 'mouse' || page.hasPointerCapture(e.pointerId))) point = at(e);
      else if (active && page.hasPointerCapture(e.pointerId)) active.push(...at(e));
      else return;
      paint();
    });
    page.addEventListener('pointerleave', () => { if (point) { point = null; paint(); } });
    page.addEventListener('lostpointercapture', () => {
      if (active) stroke(kept, active);
      active = point = null;
      paint();
    });
    tools.forEach((t) => t.addEventListener('click', () => {
      finish();
      tool = t.dataset.penTool;
      tools.forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
    }));
    root.querySelector('[data-pen-clear]').addEventListener('click', () => { finish(); wipe(); paint(); });
    hold.addEventListener('click', () => {
      hold.dataset.held = String(!held());
      root.dataset.held = hold.dataset.held;
      if (held()) holdText.textContent = 'Held'; else holdText.innerHTML = liveText;
      hold.setAttribute('aria-label', held() ? 'Held. Touch to let the room follow.' : 'Live in the room. Touch to hold it here.');
      status.textContent = held() ? 'Held where it was. Touch “Held” to let it follow.' : 'Following your page.';
      if (!drawing) paint();
    });
    wipe();
    if (reduce.matches) sample.forEach((s) => stroke(kept, s));
    else once(page, () => replay(6500), 0.5);
    paint();
  });
})();
