/* Rosland Gardindesign — shared by every page:
   1. the curtain that closes when you go to another page (it opens again on the next page)
   2. the cookie banner (Google Consent Mode: analytics stays off until the visitor says yes) */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = document.documentElement.dataset.base || '';

  /* ---------- 1. page-to-page curtain ---------- */
  let curtain = $('.ptrans');
  if (!curtain) {
    curtain = document.createElement('div');
    curtain.className = 'ptrans';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = '<span></span>'.repeat(8);
    document.body.appendChild(curtain);
  }
  const isPageLink = (a, e) => {
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
    if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return false;
    const href = a.getAttribute('href') || '';
    if (!href || href.startsWith('#') || /^(mailto|tel|javascript):/i.test(href)) return false;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (url.pathname === location.pathname && url.search === location.search) return false;
    return true;
  };
  let leaving = false;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!isPageLink(a, e) || reduce || !window.gsap) return;
    e.preventDefault();
    if (leaving) return;
    leaving = true;
    let gone = false;
    const go = () => { if (!gone) { gone = true; location.href = a.href; } };
    const spans = $$('span', curtain);
    curtain.classList.remove('is-covering');
    curtain.style.visibility = 'visible';
    window.__lenis?.stop();
    gsap.fromTo(spans, { yPercent: 100 }, { yPercent: 0, duration: .8, ease: 'expo.inOut', stagger: { each: .04, from: 'edges' }, onComplete: go });
    setTimeout(go, 1500);
  });
  // Coming back with the browser's back button can restore the page with the curtain closed
  addEventListener('pageshow', e => {
    if (!e.persisted) return;
    leaving = false;
    curtain.style.visibility = 'hidden';
    if (window.gsap) gsap.set($$('span', curtain), { clearProps: 'transform' });
    window.__lenis?.start();
    if (document.body.classList.contains('menu-open')) $('.burger')?.click();
  });

  /* ---------- 2. cookie consent ---------- */
  const KEY = 'rg_consent';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  const consent = function () { window.dataLayer = window.dataLayer || []; window.dataLayer.push(arguments); };
  function save(choice) {
    const val = { analytics: choice, ts: new Date().toISOString(), v: 1 };
    try { localStorage.setItem(KEY, JSON.stringify(val)); } catch (e) {}
    consent('consent', 'update', { analytics_storage: choice });
    window.dataLayer.push({ event: 'consent_update', analytics_storage: choice });
    // campaign source (utm, referrer) is only kept for the visit once statistics are allowed
    if (choice === 'granted' && window.roslandLeadSource) {
      try { sessionStorage.setItem('rg_lead_source', JSON.stringify(window.roslandLeadSource)); } catch (e) {}
    }
    if (choice === 'denied') { try { sessionStorage.removeItem('rg_lead_source'); } catch (e) {} }
  }

  let banner = null;
  function show() {
    if (banner) return;
    banner = document.createElement('div');
    banner.className = 'consent';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Informasjonskapsler');
    banner.innerHTML =
      '<p><b>Informasjonskapsler</b>Vi bruker bare det som trengs for at nettsiden skal virke. ' +
      'Statistikk om besøk bruker vi kun hvis du sier ja. ' +
      `<a href="${base}personvern.html#cookies" class="ulink">Les mer</a></p>` +
      '<div class="consent__btns"><button type="button" data-choice="denied">Kun nødvendige</button>' +
      '<button type="button" class="consent__yes" data-choice="granted">Godta statistikk</button></div>';
    document.body.appendChild(banner);
    banner.addEventListener('click', e => {
      const b = e.target.closest('[data-choice]');
      if (!b) return;
      save(b.dataset.choice);
      hide();
    });
    if (window.gsap && !reduce) gsap.fromTo(banner, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'expo.out' });
  }
  function hide() {
    const b = banner; banner = null;
    if (!b) return;
    if (window.gsap && !reduce) gsap.to(b, { autoAlpha: 0, y: 20, duration: .5, ease: 'power2.in', onComplete: () => b.remove() });
    else b.remove();
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-consent-open]')) return;
    e.preventDefault();
    show();
  });
  if (!read()) {
    // wait for the homepage loader / page curtain before asking
    const wait = () => document.body.classList.contains('is-loading') ? setTimeout(wait, 400) : setTimeout(show, 1400);
    wait();
  }
})();
