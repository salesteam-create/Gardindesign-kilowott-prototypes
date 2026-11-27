/* Rosland Gardindesign — conversion tracking
   Invisible layer: no markup or styling changes. Every event is pushed to window.dataLayer
   (Google Tag Manager / GA4 ready) and forwarded to gtag() or plausible() if either is installed.
   Add ?debug=track to the URL to see events in the console. See TRACKING.md for the event list. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const debug = /[?&]debug=track\b/.test(location.search);
  window.dataLayer = window.dataLayer || [];

  function track(event, params = {}) {
    const payload = { event, ...params };
    window.dataLayer.push(payload);
    try { if (typeof window.gtag === 'function') window.gtag('event', event, params); } catch (e) {}
    try { if (typeof window.plausible === 'function') window.plausible(event, { props: params }); } catch (e) {}
    if (debug) console.info('[track]', event, params);
  }
  window.roslandTrack = track;

  // Where on the page an element lives, e.g. "header", "kontakt", "arkitekter"
  const placeOf = (el) => {
    if (el.closest('.header')) return 'header';
    if (el.closest('.menu')) return 'menu';
    if (el.closest('.footer')) return 'footer';
    const sec = el.closest('section');
    return sec ? (sec.id || sec.className.split(' ')[0]) : 'page';
  };
  const text = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60);

  /* ---------- lead source (first touch, kept for the session) ---------- */
  const SRC_KEY = 'rg_lead_source';
  const consented = () => { try { return (JSON.parse(localStorage.getItem('rg_consent') || 'null') || {}).analytics === 'granted'; } catch (e) { return false; } };
  let source = null;
  try { source = JSON.parse(sessionStorage.getItem(SRC_KEY) || 'null'); } catch (e) {}
  if (!source) {
    const q = new URLSearchParams(location.search);
    source = {
      utm_source: q.get('utm_source') || '',
      utm_medium: q.get('utm_medium') || '',
      utm_campaign: q.get('utm_campaign') || '',
      utm_term: q.get('utm_term') || '',
      utm_content: q.get('utm_content') || '',
      gclid: q.get('gclid') || '',
      fbclid: q.get('fbclid') || '',
      referrer: document.referrer ? new URL(document.referrer).hostname : '',
      landing_page: location.pathname,
      first_seen: new Date().toISOString()
    };
    // kept for the visit only when the visitor has accepted statistics (see site.js / cookie banner)
    if (consented()) { try { sessionStorage.setItem(SRC_KEY, JSON.stringify(source)); } catch (e) {} }
  }
  window.roslandLeadSource = source;

  /* ---------- CTA clicks (Book befaring, Bestill stoffprøver, Send en forespørsel …) ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a, button');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href.startsWith('tel:')) return track('contact_click', { method: 'phone', location: placeOf(a) });
    if (href.startsWith('mailto:')) return track('contact_click', { method: 'email', location: placeOf(a) });
    // capture phase runs before the menu toggles, so "not open yet" means it is opening
    if (a.classList.contains('burger')) return track(document.body.classList.contains('menu-open') ? 'menu_close' : 'menu_open');
    const dest = href.replace(/^#/, '').replace(/\.html.*$/, '');
    if (a.closest('.menu__links')) return track('menu_link_click', { target: dest });
    if (a.closest('.footer') && href && !href.startsWith('#top')) return track('footer_link_click', { target: dest });
    if (href === '#kontakt' || href === '#skjema' || /(^|\/)kontakt\.html/.test(href)) {
      const q = href.split('?')[1] || '';
      return track('cta_click', { cta_text: text(a), location: placeOf(a), target: 'kontakt', ...(q && { preset: q }) });
    }
    if (a.closest('.next')) return track('next_page_click', { target: dest });
  }, true);

  /* ---------- section views: how far down the funnel visitors get ---------- */
  const sections = [
    ['hero', '.hero'], ['studio_intro', '.statement'], ['fagfelt', '#fagfelt'], ['materialer', '#materialer'],
    ['om_studio', '#studio'], ['prosess', '#prosess'], ['arkitekter', '#arkitekter'], ['faq', '.faq'], ['kontakt', '#kontakt']
  ];
  if ('IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => entries.forEach(en => {
      if (!en.isIntersecting) return;
      const name = en.target.dataset.trackSection;
      if (seen.has(name)) return;
      seen.add(name);
      track('section_view', { section: name, step: sections.findIndex(s => s[0] === name) + 1 });
      io.unobserve(en.target);
    }), { threshold: 0, rootMargin: '-45% 0px -45% 0px' }); // counts once a section reaches the middle of the screen (works for pinned and very tall sections)
    sections.forEach(([name, sel]) => { const el = $(sel); if (el) { el.dataset.trackSection = name; io.observe(el); } });
  }

  /* ---------- which service people dwell on (pinned Fagfelt section) ---------- */
  const svcItems = $$('.services__list li');
  if (svcItems.length && 'MutationObserver' in window) {
    const seenSvc = new Set();
    const mo = new MutationObserver(() => {
      const active = svcItems.find(li => li.classList.contains('is-active'));
      const name = active && $('h3', active)?.textContent.trim();
      if (name && !seenSvc.has(name)) { seenSvc.add(name); track('service_view', { service: name }); }
    });
    svcItems.forEach(li => mo.observe(li, { attributes: true, attributeFilter: ['class'] }));
  }

  /* ---------- FAQ: which objections people have ---------- */
  $$('.faq details').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) track('faq_open', { question: text($('summary', d)) });
  }));

  /* ---------- scroll depth ---------- */
  const marks = [25, 50, 75, 100]; const hit = new Set();
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max <= 0) return;
    const pct = Math.round((scrollY / max) * 100);
    marks.forEach(m => { if (pct >= m && !hit.has(m)) { hit.add(m); track('scroll_depth', { percent: m }); } });
  };
  addEventListener('scroll', onScroll, { passive: true });

  /* ---------- engaged time (only counts while the tab is visible) ---------- */
  let visibleMs = 0, last = Date.now(); const timeMarks = [30, 60, 120]; const timeHit = new Set();
  setInterval(() => {
    const now = Date.now();
    if (document.visibilityState === 'visible') visibleMs += now - last;
    last = now;
    timeMarks.forEach(s => { if (visibleMs >= s * 1000 && !timeHit.has(s)) { timeHit.add(s); track('engaged_time', { seconds: s }); } });
  }, 5000);

  /* ---------- contact form funnel ---------- */
  const form = $('.form');
  if (form) {
    const formName = form.dataset.form || 'kontakt';
    // Hidden attribution fields: invisible, sent with the form once a backend is connected
    Object.entries(source).forEach(([k, v]) => {
      const inp = document.createElement('input');
      inp.type = 'hidden'; inp.name = k; inp.value = v;
      form.appendChild(inp);
    });

    let started = false, submitted = false, lastField = '';
    const fieldName = (el) => el.name || el.closest('fieldset') && 'type' || 'unknown';

    form.addEventListener('focusin', (e) => {
      const f = e.target.closest('input, textarea');
      if (!f || f.type === 'hidden') return;
      lastField = fieldName(f);
      if (!started) { started = true; track('form_start', { form: formName, first_field: lastField }); }
    });
    form.addEventListener('change', (e) => {
      const f = e.target;
      if (f.name === 'type') track('form_interest_select', { interest: f.value, checked: f.checked });
      if (f.name === 'henvendelse') track('form_enquiry_select', { enquiry: f.value });
    });

    // Capture phase: runs before the existing submit handler validates and resets the form
    form.addEventListener('submit', () => {
      const interests = $$('input[name="type"]:checked', form).map(i => i.value);
      const enquiry = ($('input[name="henvendelse"]:checked', form) || {}).value || '';
      const hasMessage = !!(form.elements.melding && form.elements.melding.value.trim());
      const hasPhone = !!(form.elements.tlf && form.elements.tlf.value.trim());
      const hasCompany = !!(form.elements.firma && form.elements.firma.value.trim());
      track('form_submit_attempt', { form: formName });
      setTimeout(() => {
        const invalid = $$('.field.is-invalid input', form).map(i => i.name);
        if (invalid.length) {
          track('form_validation_error', { form: formName, fields: invalid.join(',') });
          return;
        }
        submitted = true;
        // GA4 recommended conversion event name
        track('generate_lead', {
          form: formName,
          page: location.pathname,
          lead_type: enquiry || (interests.includes('stoffprøver') ? 'stoffprover' : 'befaring'),
          interests: interests.join(',') || 'ikke valgt',
          has_message: hasMessage, has_phone: hasPhone, has_company: hasCompany,
          utm_source: source.utm_source, utm_medium: source.utm_medium, utm_campaign: source.utm_campaign,
          referrer: source.referrer
        });
      }, 0);
    }, true);

    // Started but left without sending: shows where the form loses people
    addEventListener('pagehide', () => {
      if (started && !submitted) track('form_abandon', { form: formName, last_field: lastField });
    });
  }

  track('page_ready', { page: location.pathname, referrer: source.referrer, utm_source: source.utm_source, utm_campaign: source.utm_campaign });
})();
