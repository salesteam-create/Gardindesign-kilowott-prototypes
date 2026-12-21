/* Rosland Gardindesign — motion */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  $('.js-year').textContent = new Date().getFullYear();

  if (!window.gsap) { document.body.classList.remove('is-loading'); $('.loader')?.remove(); return; }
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
    if (lenis) lenis.scrollTo(target, { duration: 1.6, offset: 0 });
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
  // Masked line-by-line reveal: wrap each word in a mask so lines rise together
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

  /* ---------- loader ---------- */
  const intro = gsap.timeline({ paused: true });
  const heroLines = $$('.hero__title .li');
  const heroFade = ['.hero__copy .eyebrow', '.hero__lead', '.hero__meta span'];
  gsap.set(heroLines, { yPercent: 110 });
  gsap.set(heroFade, { autoAlpha: 0, y: 20 });

  function runLoader() {
    const loader = $('.loader');
    if (reduce || !loader) {
      loader?.remove(); document.body.classList.remove('is-loading');
      gsap.set(heroLines, { yPercent: 0 });
      gsap.set(heroFade, { autoAlpha: 1, y: 0 });
      lenis?.start(); heroSlides(); return;
    }
    const count = $('.js-count');
    const c = { v: 0 };
    const tl = gsap.timeline();
    tl.from('.loader__mark path', { scaleY: 0, duration: 1.1, stagger: .14, ease: 'expo.inOut' })
      .from('.loader__word span', { yPercent: 110, duration: 1, ease: 'expo.out' }, '-=.5')
      .to(c, { v: 100, duration: 1.6, ease: 'power2.inOut', onUpdate: () => count.textContent = String(Math.round(c.v)).padStart(2, '0') }, 0)
      .to(['.loader__inner', '.loader__count'], { autoAlpha: 0, y: -20, duration: .6, ease: 'power2.in' }, '+=.1')
      .to('.loader__pleats span', { yPercent: -100, duration: 1.2, stagger: { each: .06, from: 'center' }, ease: 'expo.inOut' }, '-=.2')
      .add(() => { document.body.classList.remove('is-loading'); lenis?.start(); }, '-=.6')
      .add(() => { intro.play(); heroSlides(); }, '-=.9')
      .add(() => loader.remove());
  }
  intro.fromTo('.hero__media img', { scale: 1.18 }, { scale: 1.06, duration: 2.6, ease: 'expo.out' }, 0)
       .to(heroLines, { yPercent: 0, duration: 1.6, stagger: .12 }, 0)
       .to(heroFade, { autoAlpha: 1, y: 0, duration: 1.2, stagger: .08 }, .4)
       .from('.header > *', { y: -30, autoAlpha: 0, duration: 1.2, stagger: .08 }, .1);

  /* ---------- hero slideshow: a calm crossfade to the next photo every 4 seconds ----------
     The next photo fades in over the current one (no zoom, no slide), the copy stays put.
     Pauses while the hero is off screen or the tab is hidden. */
  function heroSlides() {
    const imgs = $$('.hero__media img');
    if (imgs.length < 2 || heroSlides.started) return;
    heroSlides.started = true;
    let i = 0, timer = null, visible = true;
    const show = (n) => {
      const prev = imgs[i]; i = n % imgs.length; const next = imgs[i];
      gsap.set(imgs, { zIndex: 0 }); gsap.set(prev, { zIndex: 1 });
      gsap.set(next, { zIndex: 2, opacity: 0 }); next.classList.add('is-active');
      gsap.to(next, { opacity: 1, duration: 1.4, ease: 'power1.inOut', overwrite: 'auto',
        onComplete: () => { prev.classList.remove('is-active'); gsap.set(prev, { opacity: 0 }); } });
    };
    const run = () => { clearInterval(timer); timer = null;
      if (visible && document.visibilityState === 'visible') timer = setInterval(() => show(i + 1), 4000); };
    if ('IntersectionObserver' in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; run(); }).observe($('.hero'));
    document.addEventListener('visibilitychange', run);
    run();
  }

  /* ---------- header tone helpers ---------- */
  const header = $('.header');
  const setTone = (tone) => header.classList.toggle('is-light', tone === 'light');

  function initTone() {
  /* ---------- header tone + hide on scroll (created after pins so positions include pin spacing) ---------- */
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
      header.classList.toggle('is-hidden', y > lastY && y > window.innerHeight * 2.2 && !document.body.classList.contains('menu-open'));
      lastY = y;
    }
  });

  }

  /* ---------- anchor links ---------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2 || !document.querySelector(id)) return;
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
  function toggleMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
    burger.setAttribute('aria-label', open ? 'Lukk meny' : 'Åpne meny');
    if (open) { menuTl.timeScale(1).play(); lenis?.stop(); header.classList.remove('is-hidden'); slides.start(); }
    else { menuTl.timeScale(1.6).reverse(); lenis?.start(); slides.stop(); }
  }

  /* menu image: new picture wipes up every 3s, only while the menu is open */
  const slides = (() => {
    const imgs = $$('.menu__img img'), bar = $('.menu__img-bar i');
    let i = 0, timer = null;
    const runBar = () => { bar.classList.remove('run'); void bar.offsetWidth; bar.classList.add('run'); };
    const next = () => {
      const prev = imgs[i];
      i = (i + 1) % imgs.length;
      imgs.forEach(im => im.classList.remove('is-leaving'));
      prev.classList.remove('is-active'); prev.classList.add('is-leaving');
      imgs[i].classList.add('is-active');
      runBar();
    };
    return {
      start() { if (timer || reduce) return; runBar(); timer = setInterval(next, 3000); },
      stop() { clearInterval(timer); timer = null; bar.classList.remove('run'); }
    };
  })();
  burger.addEventListener('click', () => toggleMenu(!document.body.classList.contains('menu-open')));
  addEventListener('keydown', e => e.key === 'Escape' && document.body.classList.contains('menu-open') && toggleMenu(false));

  /* ---------- cursor ---------- */
  if (fine && !reduce) {
    const cur = $('.cursor'), dot = $('.cursor__dot'), label = $('.cursor__label');
    const xTo = gsap.quickTo(cur, 'x', { duration: .5, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .5, ease: 'power3' });
    // Cursor state is derived from whatever is under the pointer — on move AND on scroll —
    // so a label never lingers when content scrolls out from under a still mouse.
    let px = -100, py = -100, state = '';
    const update = () => {
      const el = document.elementFromPoint(px, py);
      if (!el) return;
      const media = el.closest('[data-cursor]');
      const link = el.closest('a, button, summary, label');
      cur.classList.toggle('on-dark', !!el.closest('[data-tone="light"], .menu'));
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

  if (reduce) { initTone(); runLoader(); return; }

  const mm = gsap.matchMedia();

  /* ---------- HERO: photo drifts and copy lifts away as you scroll past ---------- */
  gsap.to('.hero__media', { yPercent: 14, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to(['.hero__copy', '.hero__reveal-copy'], { yPercent: -10, autoAlpha: 0, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom 20%', scrub: true } });

  /* ---------- statement: words brighten with scroll ---------- */
  $$('.js-scrub-words').forEach(el => {
    const words = splitWords(el);
    gsap.to(words, {
      opacity: 1, ease: 'none', stagger: .05,
      scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 45%', scrub: true }
    });
  });

  /* ---------- counting numbers ---------- */
  $$('.js-num').forEach(el => {
    const o = { v: 0 };
    gsap.to(o, {
      v: +el.dataset.to, duration: 2, ease: 'power3.out',
      onUpdate: () => el.textContent = Math.round(o.v),
      scrollTrigger: { trigger: el, start: 'top 88%', once: true }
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
    const cap = $('figcaption', el);
    if (cap) gsap.from(cap, { autoAlpha: 0, y: 12, duration: 1, scrollTrigger: { trigger: cap, start: 'top 95%', once: true } });
  });

  /* ---------- parallax (data-speed) ---------- */
  $$('[data-speed]').forEach(el => {
    const sp = parseFloat(el.dataset.speed);
    gsap.fromTo(el, { y: () => -sp * innerHeight * .5 }, {
      y: () => sp * innerHeight * .5, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true }
    });
  });
  $$('.mosaic__i').forEach(el => {
    gsap.fromTo($('img', el), { scale: 1.3 }, { scale: 1.05, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    gsap.from(el, { clipPath: 'inset(30% 30% 30% 30%)', duration: 1.8, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
  });
  // portrait drifts inside its frame
  gsap.to('.studio__portrait img', { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.studio', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* ---------- clip-path helpers ----------
     Browsers report clip-path insets in shorthand ("inset(22% 34%)"), and GSAP pads the
     missing sides with 0%, which made frames jump open on the first scrubbed frame.
     Tweening four plain numbers and writing the string ourselves keeps every side exact. */
  function insetTween(el, from, to, vars) {
    const v = { t: from[0], r: from[1], b: from[2], l: from[3] };
    const apply = () => { el.style.clipPath = `inset(${v.t}% ${v.r}% ${v.b}% ${v.l}%)`; };
    apply();
    return gsap.to(v, { t: to[0], r: to[1], b: to[2], l: to[3], ...vars, onUpdate: apply });
  }
  const wipeUp = (el, duration) => insetTween(el, [100, 0, 0, 0], [0, 0, 0, 0], { duration, ease: 'power2.inOut' });

  /* ---------- desktop-only pinned scenes ---------- */
  mm.add('(min-width: 901px)', () => {
    /* services: stacked image wipes */
    const items = $$('.services__list li');
    const imgs = $$('.services__img');
    const tag = $('.js-svc-tag');
    const names = items.map(li => $('h3', li).textContent);
    let cur = 0;
    const setActive = (i) => {
      if (i === cur) return; cur = i;
      items.forEach((li, k) => li.classList.toggle('is-active', k === i));
      gsap.timeline().to(tag, { yPercent: -110, duration: .35, ease: 'power2.in' })
        .add(() => tag.textContent = names[i]).fromTo(tag, { yPercent: 110 }, { yPercent: 0, duration: .5 });
    };
    const stl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.services', start: 'top top', end: () => '+=' + innerHeight * 2.4,
        pin: '.services__pin', scrub: 1, invalidateOnRefresh: true,
        onUpdate: s => setActive(Math.min(2, Math.floor(s.progress * 2.999)))
      }
    });
    stl.to('.services__progress i', { scaleX: 1, duration: 3 }, 0)
       .to($('img', imgs[0]), { scale: 1, duration: 1.2 }, 0)
       .add(wipeUp(imgs[1], .8), .8)
       .to($('img', imgs[1]), { scale: 1, duration: 1.4 }, .8)
       .add(wipeUp(imgs[2], .8), 1.8)
       .to($('img', imgs[2]), { scale: 1, duration: 1.2 }, 1.8);

    /* cinematic expand */
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '.cine', start: 'top top', end: () => '+=' + innerHeight * 1.6, pin: '.cine__pin', scrub: 1.2,
        anticipatePin: 1,
        onToggle: s => s.isActive && setTone('light'),
      }
    })
      .add(insetTween($('.cine__frame'), [22, 34, 22, 34], [0, 0, 0, 0], { duration: 1, ease: 'power2.inOut' }), 0)
      .fromTo('.cine__frame img', { scale: 1.3 }, { scale: 1, duration: 1.3 }, 0)
      .to('.cine__veil', { opacity: 1, duration: .4 }, .6)
      .fromTo('.cine__copy', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: .4 }, .7)
      .from('.cine__mark path', { scaleY: 0, transformOrigin: 'bottom', stagger: .06, duration: .3 }, .7)
      .to({}, { duration: .3 });

    /* horizontal library */
    const track = $('.library__track');
    const dist = () => track.scrollWidth - innerWidth;
    const cards = $$('.card', track);
    const curEl = $('.js-lib-cur');
    const htl = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: {
        trigger: '.library', start: 'top top', end: () => '+=' + dist(), pin: '.library__pin', scrub: 1, invalidateOnRefresh: true,
        onUpdate: s => {
          gsap.set('.library__bar i', { scaleX: s.progress });
          const idx = Math.min(cards.length, Math.max(1, Math.round(s.progress * (cards.length - 1)) + 1));
          curEl.textContent = String(idx).padStart(2, '0');
        }
      }
    });
    cards.forEach(card => {
      gsap.fromTo($('img', card), { scale: 1.3, xPercent: -6 }, {
        scale: 1.08, xPercent: 6, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: htl, start: 'left right', end: 'right left', scrub: true }
      });
      gsap.from($('.card__cap', card), {
        autoAlpha: 0, y: 20, duration: 1,
        scrollTrigger: { trigger: card, containerAnimation: htl, start: 'left 80%', once: true }
      });
    });
    return () => gsap.set(track, { clearProps: 'transform' });
  });

  mm.add('(max-width: 900px)', () => {
    gsap.set('.cine__frame', { clipPath: 'inset(0% 0% 0% 0%)' });
    gsap.set('.cine__frame img', { scale: 1.05 });
    gsap.set('.cine__veil', { opacity: 1 });
    gsap.set('.cine__copy', { autoAlpha: 1 });
    gsap.set('.services__img:not(:first-child)', { display: 'none' });
    gsap.set('.services__img img', { scale: 1 });
    gsap.set('.services__tag', { display: 'none' });
    $$('.card__img img').forEach(i => gsap.set(i, { scale: 1.05 }));
  });

  /* ---------- process rail ---------- */
  gsap.to('.process__rail i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.process__steps', start: 'top 85%', end: 'bottom 55%', scrub: true } });
  gsap.from('.process__steps li', { autoAlpha: 0, y: 50, duration: 1.4, stagger: .14, scrollTrigger: { trigger: '.process__steps', start: 'top 82%', once: true } });

  /* ---------- marquee with scroll-velocity skew ---------- */
  const mq = $('.marquee__track');
  const loop = gsap.to(mq, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
  let skew = gsap.quickTo(mq, 'skewX', { duration: .6, ease: 'power3' });
  ScrollTrigger.create({
    trigger: '.arch', start: 'top bottom', end: 'bottom top',
    onUpdate: s => {
      const v = s.getVelocity();
      loop.timeScale(1 + Math.min(Math.abs(v) / 400, 5) * (v < 0 ? -1 : 1));
      skew(gsap.utils.clamp(-8, 8, v / -300));
      clearTimeout(loop._t); loop._t = setTimeout(() => { gsap.to(loop, { timeScale: 1, duration: 1 }); skew(0); }, 120);
    }
  });
  gsap.from('.arch__list li', { autoAlpha: 0, y: 40, duration: 1.2, stagger: .1, scrollTrigger: { trigger: '.arch__list', start: 'top 82%', once: true } });

  /* ---------- faq: animated open ---------- */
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

  /* ---------- footer wordmark ---------- */
  gsap.from('.footer__word span', {
    yPercent: 100, duration: 1.6, stagger: .06, ease: 'expo.out',
    scrollTrigger: { trigger: '.footer__word', start: 'top 92%', once: true }
  });

  /* ---------- form ---------- */
  const form = $('.form');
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
    gsap.from(okMsg, { autoAlpha: 0, y: 14, duration: 1 });
    form.reset();
  });

  initTone();

  /* ---------- go ---------- */
  // Start as soon as the hero image is decoded (max 2.5s) — don't wait for every image on the page
  let started = false;
  const start = () => { if (started) return; started = true; ScrollTrigger.refresh(); runLoader(); };
  const heroImg = $('.hero__media img');
  (heroImg.decode ? heroImg.decode() : Promise.resolve()).then(start, start);
  setTimeout(start, 2500);
  addEventListener('load', () => ScrollTrigger.refresh());
  // re-measure once webfonts settle
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
})();
