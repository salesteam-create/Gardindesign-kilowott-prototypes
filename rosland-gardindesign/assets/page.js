/* Rosland Gardindesign — motion for the inner pages.
   Same language as the homepage (main.js): Lenis smooth scroll, masked line reveals,
   clip-path image wipes, header tone switching, menu slideshow and cursor. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  $$('.js-year').forEach(el => el.textContent = new Date().getFullYear());

  const curtain = $('.ptrans');
  const clearCurtain = () => curtain?.classList.remove('is-covering');
  prefillForm();

  if (!window.gsap) { clearCurtain(); initForm(); initFaqPlain(); return; }
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'expo.out' });

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.25, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
    window.__lenis = lenis;
  }
  const scrollTo = (target) => {
    const el = target === '#top' ? 0 : target;
    const off = el !== 0 && document.querySelector(target)?.closest('.chapter, .prose') ? -110 : 0;
    if (lenis) lenis.scrollTo(el, { duration: 1.6, offset: off });
    else if (el === 0) window.scrollTo(0, 0);
    else document.querySelector(target)?.scrollIntoView();
  };

  /* ---------- text splitting ---------- */
  function splitWords(el) {
    const walk = (node) => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(el);
    return $$('.w', el);
  }
  function maskWords(el) {
    const words = splitWords(el);
    words.forEach(w => {
      const m = document.createElement('span');
      m.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.16em;margin-bottom:-.16em';
      w.style.display = 'inline-block';
      w.replaceWith(m); m.appendChild(w);
    });
    return words;
  }

  function insetTween(el, from, to, vars) {
    const v = { t: from[0], r: from[1], b: from[2], l: from[3] };
    const apply = () => { el.style.clipPath = `inset(${v.t}% ${v.r}% ${v.b}% ${v.l}%)`; };
    apply();
    return gsap.to(v, { t: to[0], r: to[1], b: to[2], l: to[3], ...vars, onUpdate: apply });
  }

  /* ---------- header tone + hide on scroll ---------- */
  const header = $('.header');
  const setTone = (tone) => header.classList.toggle('is-light', tone === 'light');
  function initTone() {
    $$('[data-tone]').forEach(sec => {
      if (sec === header) return;
      ScrollTrigger.create({
        trigger: sec, start: 'top 40px', end: 'bottom 40px',
        onToggle: s => s.isActive && setTone(sec.dataset.tone)
      });
    });
    let lastY = 0;
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: s => {
        const y = s.scroll();
        header.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 1.2 && !document.body.classList.contains('menu-open'));
        lastY = y;
      }
    });
  }

  /* ---------- in-page anchors ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2 || (id !== '#top' && !document.querySelector(id))) return;
    e.preventDefault();
    if (document.body.classList.contains('menu-open')) toggleMenu(false);
    scrollTo(id);
  }));

  /* ---------- menu ---------- */
  const burger = $('.burger'), menu = $('.menu');
  const menuTl = gsap.timeline({ paused: true })
    .set(menu, { visibility: 'visible' })
    .to('.menu__bg', { clipPath: 'inset(0 0 0% 0)', duration: 1, ease: 'expo.inOut' })
    .from('.menu__links a', { yPercent: 110, duration: 1, stagger: .05 }, '-=.45')
    .from('.menu__aside', { autoAlpha: 0, y: 30, duration: 1 }, '<.1');
  const slides = (() => {
    const imgs = $$('.menu__img img'), bar = $('.menu__img-bar i');
    let i = 0, timer = null;
    const runBar = () => { if (!bar) return; bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run'); };
    const next = () => {
      const prev = imgs[i];
      i = (i + 1) % imgs.length;
      imgs.forEach(im => im.classList.remove('is-leaving'));
      prev.classList.remove('is-active'); prev.classList.add('is-leaving');
      imgs[i].classList.add('is-active');
      runBar();
    };
    return {
      start() { if (timer || reduce || imgs.length < 2) return; runBar(); timer = setInterval(next, 3000); },
      stop() { clearInterval(timer); timer = null; bar?.classList.remove('run'); }
    };
  })();
  function toggleMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
    burger.setAttribute('aria-label', open ? 'Lukk meny' : 'Åpne meny');
    if (open) { menuTl.timeScale(1).play(); lenis?.stop(); header.classList.remove('is-hidden'); slides.start(); }
    else { menuTl.timeScale(1.6).reverse(); lenis?.start(); slides.stop(); }
  }
  burger.addEventListener('click', () => toggleMenu(!document.body.classList.contains('menu-open')));
  addEventListener('keydown', e => e.key === 'Escape' && document.body.classList.contains('menu-open') && toggleMenu(false));

  /* ---------- cursor ---------- */
  if (fine && !reduce) {
    const cur = $('.cursor'), dot = $('.cursor__dot'), label = $('.cursor__label');
    const xTo = gsap.quickTo(cur, 'x', { duration: .5, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .5, ease: 'power3' });
    let px = -100, py = -100, state = '';
    const update = () => {
      const el = document.elementFromPoint(px, py);
      if (!el) return;
      const media = el.closest('[data-cursor]');
      const link = el.closest('a, button, summary, label');
      cur.classList.toggle('on-dark', !!el.closest('[data-tone="light"], .menu, .consent'));
      const next = media ? 'media:' + media.dataset.cursor : link ? 'link' : 'idle';
      if (next === state) return;
      state = next;
      if (media) {
        label.textContent = media.dataset.cursor;
        gsap.to(dot, { scale: 8.4, opacity: 1, duration: .7, ease: 'expo.out', overwrite: true });
        gsap.fromTo(label, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: .5, delay: .1, overwrite: true });
      } else {
        gsap.to(label, { opacity: 0, duration: .2, overwrite: true });
        gsap.to(dot, link ? { scale: 3, opacity: .25, duration: .4, overwrite: true } : { scale: 1, opacity: 1, duration: .5, overwrite: true });
      }
    };
    addEventListener('mousemove', e => { px = e.clientX; py = e.clientY; xTo(px); yTo(py); gsap.to(cur, { opacity: 1, duration: .3, overwrite: 'auto' }); update(); }, { passive: true });
    addEventListener('scroll', update, { passive: true });
    document.addEventListener('mouseleave', () => gsap.to(cur, { opacity: 0 }));
  }

  /* ---------- page intro ---------- */
  const heroLines = $$('.phero__title .li, .nf__code .li, .bhero__title .li');
  const heroFade = $$('.crumbs, .phero__aside, .phero__lead, .nf__row, .bhero__mid .kicker, .bhero__lead, .bhero__foot, .bhero__index');
  const heroMedia = $('.phero__media');
  const bMedia = $('.bhero__media');
  if (!reduce) {
    gsap.set(heroLines, { yPercent: 110 });
    gsap.set(heroFade, { autoAlpha: 0, y: 24 });
    if (heroMedia) heroMedia.style.clipPath = 'inset(100% 0% 0% 0%)';
    if (bMedia) bMedia.style.clipPath = 'inset(0% 0% 0% 100%)';
  }
  function intro() {
    if (reduce) return;
    const tl = gsap.timeline();
    tl.to(heroLines, { yPercent: 0, duration: 1.5, stagger: .1 }, 0)
      .to(heroFade, { autoAlpha: 1, y: 0, duration: 1.2, stagger: .08 }, .3)
      .from('.header > *', { y: -30, autoAlpha: 0, duration: 1.2, stagger: .08 }, .1);
    if (heroMedia) {
      tl.add(insetTween(heroMedia, [100, 0, 0, 0], [0, 0, 0, 0], { duration: 1.6, ease: 'expo.inOut' }), .45)
        .fromTo($('img', heroMedia), { scale: 1.4 }, { scale: 1.15, duration: 2.4, ease: 'expo.out' }, .6);
    }
    if (bMedia) {
      // template B: the picture slides open from the right edge
      tl.add(insetTween(bMedia, [0, 0, 0, 100], [0, 0, 0, 0], { duration: 1.6, ease: 'expo.inOut' }), .2)
        .fromTo($('img', bMedia), { scale: 1.45 }, { scale: 1.2, duration: 2.4, ease: 'expo.out' }, .35);
    }
  }
  function lift() {
    if (!curtain || reduce || !curtain.classList.contains('is-covering')) { clearCurtain(); lenis?.start(); intro(); return; }
    const spans = $$('span', curtain);
    gsap.timeline()
      .to(spans, { yPercent: -100, duration: 1.1, stagger: { each: .05, from: 'center' }, ease: 'expo.inOut' })
      .add(() => lenis?.start(), .3)
      .add(intro, .35)
      .add(() => { clearCurtain(); gsap.set(spans, { clearProps: 'transform' }); });
  }

  if (reduce) { initTone(); initForm(); initFaq(); lift(); return; }

  /* hero image drifts as you scroll past it */
  if (heroMedia) {
    gsap.fromTo($('img', heroMedia), { yPercent: -5 }, {
      yPercent: 7, ease: 'none',
      scrollTrigger: { trigger: heroMedia, start: 'top bottom', end: 'bottom top', scrub: true }
    });
  }

  /* ---------- scroll-brightened statement ---------- */
  $$('.js-scrub-words').forEach(el => {
    const words = splitWords(el);
    gsap.to(words, {
      opacity: 1, ease: 'none', stagger: .05,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
  });

  /* ---------- masked headline reveals ---------- */
  $$('.js-lines').forEach(el => {
    const words = maskWords(el);
    gsap.from(words, {
      yPercent: 110, duration: 1.4, stagger: .035,
      scrollTrigger: { trigger: el, start: 'top 85%', once: true }
    });
  });

  /* ---------- image reveals ---------- */
  $$('.reveal').forEach(el => {
    const inner = $('.reveal__inner', el), img = $('img', el);
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } })
      .fromTo(inner, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut' })
      .fromTo(img, { scale: 1.35 }, { scale: 1, duration: 2.2, ease: 'expo.out' }, '<.2');
  });

  /* ---------- parallax ---------- */
  $$('[data-speed]').forEach(el => {
    const sp = parseFloat(el.dataset.speed);
    gsap.fromTo(el, { y: () => -sp * innerHeight * .5 }, {
      y: () => sp * innerHeight * .5, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    });
  });
  $$('.band').forEach(band => {
    gsap.fromTo($('.band__img img', band), { yPercent: -7, scale: 1.12 }, {
      yPercent: 7, scale: 1, ease: 'none',
      scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: true }
    });
    const copy = $('.band__copy', band);
    gsap.timeline({ scrollTrigger: { trigger: band, start: 'top 55%', once: true } })
      .from(copy, { autoAlpha: 0, y: 40, duration: 1.4 })
      .from($$('.mark path', copy), { scaleY: 0, transformOrigin: 'bottom', stagger: .08, duration: 1, ease: 'expo.inOut' }, 0);
  });

  /* ---------- lists ---------- */
  $$('.rows, .arch__list').forEach(list => {
    gsap.from($$(':scope > li', list), { autoAlpha: 0, y: 40, duration: 1.2, stagger: .08, scrollTrigger: { trigger: list, start: 'top 82%', once: true } });
  });
  $$('.studio__facts').forEach(list => {
    gsap.from($$('li', list), { autoAlpha: 0, y: 20, duration: 1, stagger: .08, scrollTrigger: { trigger: list, start: 'top 88%', once: true } });
  });
  $$('.tile').forEach(t => {
    gsap.from($$('h3, p', t), { autoAlpha: 0, y: 16, duration: 1, stagger: .08, scrollTrigger: { trigger: t, start: 'top 70%', once: true } });
  });
  $$('.areas').forEach(list => {
    gsap.from($$('li', list), { autoAlpha: 0, yPercent: 40, duration: 1.4, stagger: .08, scrollTrigger: { trigger: list, start: 'top 85%', once: true } });
  });

  /* ---------- process rail ---------- */
  if ($('.process__steps')) {
    gsap.to('.process__rail i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.process__steps', start: 'top 85%', end: 'bottom 55%', scrub: true } });
    gsap.from('.process__steps li', { autoAlpha: 0, y: 50, duration: 1.4, stagger: .14, scrollTrigger: { trigger: '.process__steps', start: 'top 82%', once: true } });
  }

  /* ---------- marquee with scroll-velocity skew ---------- */
  const mq = $('.marquee__track');
  if (mq) {
    const loop = gsap.to(mq, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
    const skew = gsap.quickTo(mq, 'skewX', { duration: .6, ease: 'power3' });
    ScrollTrigger.create({
      trigger: mq.closest('section'), start: 'top bottom', end: 'bottom top',
      onUpdate: s => {
        const v = s.getVelocity();
        loop.timeScale(1 + Math.min(Math.abs(v) / 400, 5) * (v < 0 ? -1 : 1));
        skew(gsap.utils.clamp(-8, 8, v / -300));
        clearTimeout(loop._t); loop._t = setTimeout(() => { gsap.to(loop, { timeScale: 1, duration: 1 }); skew(0); }, 120);
      }
    });
  }

  /* ---------- next-page link ---------- */
  $$('.next').forEach(n => {
    gsap.from($('.next__t', n), { yPercent: 40, autoAlpha: 0, duration: 1.6, scrollTrigger: { trigger: n, start: 'top 85%', once: true } });
  });

  /* ---------- footer wordmark ---------- */
  if ($('.footer__word')) {
    gsap.from('.footer__word span', {
      yPercent: 100, duration: 1.6, stagger: .06, ease: 'expo.out',
      scrollTrigger: { trigger: '.footer__word', start: 'top 92%', once: true }
    });
  }

  /* ---------- template B ---------- */
  if (bMedia) {
    gsap.to($('img', bMedia), { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.bhero', start: 'top top', end: 'bottom top', scrub: true } });
  }
  // hover list: a picture follows the cursor and changes per row
  $$('.hlist').forEach(sec => {
    const float = $('.hlist__float', sec);
    gsap.from($$('.hlist__items li', sec), { autoAlpha: 0, y: 40, duration: 1.2, stagger: .08, scrollTrigger: { trigger: $('.hlist__items', sec), start: 'top 82%', once: true } });
    if (!float || !fine) return;
    const imgs = $$('img', float);
    gsap.set(float, { scale: .9 });
    const xTo = gsap.quickTo(float, 'x', { duration: .7, ease: 'power3' });
    const yTo = gsap.quickTo(float, 'y', { duration: .7, ease: 'power3' });
    const rTo = gsap.quickTo(float, 'rotation', { duration: .9, ease: 'power3' });
    let lastX = 0;
    $$('.hlist__items li', sec).forEach((li, i) => {
      li.addEventListener('mouseenter', () => {
        imgs.forEach((im, k) => im.classList.toggle('is-on', k === i));
        gsap.to(float, { autoAlpha: 1, scale: 1, duration: .6, ease: 'expo.out', overwrite: 'auto' });
      });
      li.addEventListener('mouseleave', () => gsap.to(float, { autoAlpha: 0, scale: .9, duration: .4, overwrite: 'auto' }));
    });
    sec.addEventListener('mousemove', e => {
      const w = float.offsetWidth, h = float.offsetHeight;
      xTo(e.clientX + 40 + w > innerWidth ? e.clientX - w - 40 : e.clientX + 40);
      yTo(Math.min(Math.max(e.clientY - h / 2, 16), innerHeight - h - 16));
      rTo(gsap.utils.clamp(-6, 6, (e.clientX - lastX) * .4));
      lastX = e.clientX;
    });
    addEventListener('scroll', () => gsap.to(float, { autoAlpha: 0, duration: .3, overwrite: 'auto' }), { passive: true });
  });
  // sticky contents: highlight the chapter in view
  $$('.toc').forEach(toc => {
    const links = $$('a', toc);
    links.forEach(a => {
      const sec = document.querySelector(a.getAttribute('href'));
      if (!sec) return;
      ScrollTrigger.create({ trigger: sec, start: 'top 45%', end: 'bottom 45%', onToggle: st => st.isActive && links.forEach(l => l.classList.toggle('is-active', l === a)) });
    });
  });
  $$('.chapter__n').forEach(n => gsap.from(n, { autoAlpha: 0, y: 30, duration: 1.4, scrollTrigger: { trigger: n, start: 'top 88%', once: true } }));
  $$('.steps').forEach(list => gsap.from($$('li', list), { autoAlpha: 0, y: 24, duration: 1, stagger: .08, scrollTrigger: { trigger: list, start: 'top 85%', once: true } }));
  // full-screen call to action
  $$('.bcta').forEach(sec => {
    gsap.fromTo($('.bcta__img img', sec), { yPercent: -7, scale: 1.12 }, { yPercent: 7, scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from($('.orb', sec), { scale: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: sec, start: 'top 45%', once: true } });
  });
  if (fine) $$('.orb').forEach(orb => {
    const xTo = gsap.quickTo(orb, 'x', { duration: .9, ease: 'elastic.out(1,.45)' });
    const yTo = gsap.quickTo(orb, 'y', { duration: .9, ease: 'elastic.out(1,.45)' });
    orb.addEventListener('mousemove', e => {
      const r = orb.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * .35); yTo((e.clientY - r.top - r.height / 2) * .35);
    });
    orb.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
  });
  $$('.bnext').forEach(n => gsap.from($$('a', n), { autoAlpha: 0, y: 40, duration: 1.4, stagger: .1, scrollTrigger: { trigger: n, start: 'top 85%', once: true } }));

  initFaq();
  initForm();
  initTone();

  /* ---------- go ---------- */
  let started = false;
  const go = () => { if (started) return; started = true; ScrollTrigger.refresh(); lift(); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(go, go);
  setTimeout(go, 1200);
  addEventListener('load', () => ScrollTrigger.refresh());

  /* ---------- helpers (hoisted) ---------- */
  function initFaq() {
    $$('details').forEach(d => {
      const s = $('summary', d), p = $('p', d);
      s.addEventListener('click', e => {
        e.preventDefault();
        if (d.open) {
          gsap.to(p, { height: 0, autoAlpha: 0, duration: .6, ease: 'expo.inOut', onComplete: () => { d.open = false; gsap.set(p, { clearProps: 'all' }); ScrollTrigger.refresh(); } });
        } else {
          d.open = true;
          gsap.fromTo(p, { height: 0, autoAlpha: 0 }, { height: 'auto', autoAlpha: 1, duration: .8, ease: 'expo.out', onComplete: () => ScrollTrigger.refresh() });
        }
      });
    });
  }
  function initFaqPlain() { /* native <details> works without JS */ }

  // Preselect choices from links such as kontakt.html?type=stoffprover&tema=akustikk
  function prefillForm() {
    const form = $('.form'); if (!form) return;
    const q = new URLSearchParams(location.search);
    const pick = (name, val) => {
      if (!val) return;
      const inp = $$(`input[name="${name}"]`, form).find(i => i.value === val);
      if (inp) inp.checked = true;
    };
    pick('henvendelse', q.get('type'));
    pick('type', q.get('tema'));
  }
  function initForm() {
    const form = $('.form'); if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach(inp => {
        const bad = !inp.value.trim() || (inp.type === 'email' && !/^\S+@\S+\.\S+$/.test(inp.value));
        inp.closest('.field').classList.toggle('is-invalid', bad);
        if (bad) ok = false;
      });
      if (!ok) { $('.is-invalid input', form)?.focus(); return; }
      const okMsg = $('.form__ok', form); okMsg.hidden = false;
      if (window.gsap) gsap.from(okMsg, { autoAlpha: 0, y: 14, duration: 1 });
      form.reset();
    });
  }
})();
