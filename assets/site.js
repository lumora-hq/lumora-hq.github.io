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
      once(tour.querySelector('.shots, .boards'), () => tour.classList.remove('is-waiting'), 0.6);
    });
  }
})();
