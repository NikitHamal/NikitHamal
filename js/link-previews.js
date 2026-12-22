/* link-previews.js — small preview cards for the links in the bio and the AI models list.
 * A compact card springs out of the link with the project's logo (or an M3 shape), its name, a one-line
 * description and the address. It stays open while you move into it and flips below the link when there is
 * no room above. Pointer devices with hover only; keyboard focus shows it too. */
(() => {
  'use strict';
  const D = document;
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INFO = {
    'consicalabs.com': { accent: '#7c6cf0', title: 'Consica Labs', tag: 'Head of Operations', desc: 'The studio behind NEBians and AstroWeb, where I lead operations.', logo: 'assets/consica-logo.png' },
    'ai.consicalabs.com': { accent: '#14b8a6', title: 'Consica Labs AI', tag: 'Research', desc: 'Our research site: small Nepali models for speech, OCR and text, with notes and playgrounds.', logo: 'assets/consica-logo.png' },
    'nebians.consica.com.np': { accent: '#3b6fd8', title: 'NEBians', tag: 'Android · Django', desc: 'Study app and backend for NEB students in Nepal: notes, AI chat, forums and a result checker.', logo: 'assets/neb-logo.svg' },
    'play.google.com': { accent: '#e0517a', title: 'Lami Nepal', tag: 'Flutter · Firebase', desc: 'Matrimonial and spiritual services app with real-time chat and full Nepali localization.', logo: 'assets/lami-logo-120.webp' },
    'astroweb.consicalabs.com': { accent: '#8b5cf6', title: 'AstroWeb', tag: 'SvelteKit · TypeScript', desc: 'Free Vedic astrology web app with Kundali charts and Dasha calculations.', logo: 'assets/astroweb-logo.png' },
    'huggingface.co/NikitHamal/sakhiya-2': { accent: '#ec4899', title: 'Sakhiya', tag: 'Text to speech', desc: 'Nepali voices in many sizes, down to ones small enough to run on a phone.', shape: 'sunny' },
    'huggingface.co/NikitHamal/shrota-swara': { accent: '#06b6d4', title: 'Shrota', tag: 'Speech recognition', desc: 'Streaming Nepali speech recognition that listens as you talk.', shape: 'clover4' },
    'huggingface.co/NikitHamal/glyph-ocr': { accent: '#f59e0b', title: 'Glyph OCR', tag: 'Image to text', desc: 'Reads printed and handwritten Devanagari and English from photos and scans.', shape: 'cookie7' },
    'nikithamal.github.io/transliteration': { accent: '#10b981', title: 'TransliterationLM', tag: 'Open source', desc: 'Roman letters in, clean Devanagari out: Nepali the way people actually type it.', shape: 'gem' }
  };
  const infoFor = a => {
    try {
      const u = new URL(a.href, location.href), host = u.hostname.replace(/^www\./, ''), path = u.pathname.replace(/\/$/, '');
      return INFO[host + path] || INFO[host] || null;
    } catch (e) { return null; }
  };

  const card = D.createElement('div'); card.className = 'lp-card'; card.setAttribute('role', 'tooltip'); card.id = 'lp-card';
  card.innerHTML = '<span class="lp-top"><span class="lp-badge"><img alt="" width="24" height="24"><span class="lp-letter"></span></span><span class="lp-head"><strong class="lp-title"></strong><span class="lp-tag"></span></span></span><span class="lp-desc"></span><span class="lp-foot"><span class="lp-url"></span><span class="lp-go" aria-hidden="true">↗</span></span>';
  D.body.appendChild(card);
  const $ = s => card.querySelector(s);
  let cur = null, openT = 0, closeT = 0, over = false;

  function place(a) {
    const r = a.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight, m = 12;
    const above = r.top - ch - 14 > 8, x = Math.min(innerWidth - cw - m, Math.max(m, r.left + r.width / 2 - cw / 2));
    card.style.left = x + 'px'; card.style.top = (above ? r.top - ch - 10 : r.bottom + 10) + 'px';
    card.classList.toggle('below', !above);
    card.style.transformOrigin = `${Math.max(16, Math.min(cw - 16, r.left + r.width / 2 - x))}px ${above ? '100%' : '0%'}`;
  }
  function show(a) {
    const info = infoFor(a); if (!info) return;
    clearTimeout(closeT);
    if (cur === a && card.classList.contains('on')) return;
    cur = a;
    $('.lp-title').textContent = info.title; $('.lp-tag').textContent = info.tag; $('.lp-desc').textContent = info.desc;
    const u = new URL(a.href, location.href); $('.lp-url').textContent = (u.hostname.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
    const img = $('.lp-badge img'), letter = $('.lp-letter'), badge = $('.lp-badge');
    card.style.setProperty('--acc', info.accent || 'var(--text-primary)');
    badge.dataset.shape = info.shape || '';
    if (info.logo) { img.src = info.logo; img.style.display = ''; letter.style.display = 'none'; }
    else { img.removeAttribute('src'); img.style.display = 'none'; letter.style.display = ''; letter.textContent = info.title[0]; }
    a.setAttribute('aria-describedby', 'lp-card');
    card.classList.remove('on'); void card.offsetWidth; place(a); card.classList.add('on');
  }
  function hide(now) {
    clearTimeout(openT); clearTimeout(closeT);
    const go = () => { if (over) return; card.classList.remove('on'); if (cur) cur.removeAttribute('aria-describedby'); cur = null; };
    if (now) go(); else closeT = setTimeout(go, 140);
  }
  D.querySelectorAll('a.bio-link').forEach(a => {
    if (!infoFor(a)) return;
    a.addEventListener('pointerenter', () => { clearTimeout(closeT); clearTimeout(openT); openT = setTimeout(() => show(a), card.classList.contains('on') ? 0 : 220); });
    a.addEventListener('pointerleave', () => { clearTimeout(openT); hide(); });
    a.addEventListener('focus', () => show(a)); a.addEventListener('blur', () => hide(true));
    a.addEventListener('pointermove', e => { if (!card.classList.contains('on') || reduce) return; const r = a.getBoundingClientRect(), u = (e.clientX - r.left) / r.width - .5; card.style.setProperty('--shift', (u * 10).toFixed(1) + 'px'); });
  });
  card.addEventListener('pointerenter', () => { over = true; clearTimeout(closeT); });
  card.addEventListener('pointerleave', () => { over = false; hide(); });
  card.addEventListener('click', () => { if (cur) cur.click(); });
  addEventListener('scroll', () => { if (card.classList.contains('on')) hide(true); }, { passive: true });
  D.addEventListener('keydown', e => { if (e.key === 'Escape') hide(true); });
})();
