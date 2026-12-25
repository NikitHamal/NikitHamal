/**
 * MINIMALIST PORTFOLIO - Nikit Hamal
 * Clean, modern JavaScript with Accordion & Minimal Aesthetics
 */

(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  // ============================================
  // CLEAN TRACKING PARAMS (fbclid, gclid, utm_*, …)
  // Social/ad redirects append junk like ?slug=x&fbclid=…. The post still
  // loads (URLSearchParams ignores extras), but the junk stays in the
  // address bar and leaks into og:url / copied links. Strip it in place.
  // ============================================

  const TRACKING_PARAMS = new Set([
    'fbclid', 'gclid', 'gbraid', 'wbraid', 'msclkid', 'dclid',
    'ttclid', 'twclid', 'igshid', 'yclid', 'zanpid', 'scop',
    'mc_cid', 'mc_eid', '_ga', '_gl', '_openstat',
    'vero_conv', 'vero_id', 'mkt_tok', 'fb_action_ids',
    'fb_action_types', 'fb_source', 'fb_ref'
  ]);

  function isTrackingParam(name) {
    const n = name.toLowerCase();
    return TRACKING_PARAMS.has(n) || n.startsWith('utm_');
  }

  function stripTrackingParams() {
    try {
      const url = new URL(window.location.href);
      // Collect first: deleting inside forEach skips entries.
      const junk = [];
      url.searchParams.forEach((_, name) => {
        if (isTrackingParam(name)) junk.push(name);
      });
      if (junk.length) {
        junk.forEach((name) => url.searchParams.delete(name));
        window.history.replaceState(null, '', url.toString());
      }
    } catch (e) {}
  }

  let nextPageToken = null;
  let isFetching = false;

  // ============================================
  // THEMES & PALETTES (Default, Sepia, Slate)
  // ============================================

  const PALETTE_COLORS = {
    default: { light: '#faf9f6', dark: '#0e0e10' },
    sepia: { light: '#f4ede2', dark: '#181512' },
    slate: { light: '#f1f4f8', dark: '#0c121e' }
  };

  function applyPalette(palette, save = true) {
    const valid = ['default', 'sepia', 'slate'].includes(palette) ? palette : 'default';
    document.documentElement.setAttribute('data-palette', valid);
    if (save) {
      try {
        localStorage.setItem('reader-palette', valid);
      } catch (e) {}
    }
    const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const colors = PALETTE_COLORS[valid] || PALETTE_COLORS.default;
      metaTheme.setAttribute('content', currentTheme === 'dark' ? colors.dark : colors.light);
    }
    document.querySelectorAll('[data-set-palette]').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.setPalette === valid));
    });
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const currentPalette = document.documentElement.getAttribute('data-palette') || 'default';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const colors = PALETTE_COLORS[currentPalette] || PALETTE_COLORS.default;
      metaTheme.setAttribute('content', theme === 'dark' ? colors.dark : colors.light);
    }
  }

  function initTheme() {
    const storedPalette = localStorage.getItem('reader-palette') || 'default';
    applyPalette(storedPalette, false);

    const stored = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = stored || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem('theme')) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    });

    document.querySelectorAll('.theme-toggle .theme-icon').forEach((el) => {
      if (el.children.length) return;
      el.textContent = '';
      el.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">'
        + '<mask id="ti-cut"><rect width="24" height="24" fill="#fff" stroke="none"/><circle class="ti-bite" cx="24" cy="4" r="7" fill="#000" stroke="none"/></mask>'
        + '<circle class="ti-core" cx="12" cy="12" r="4.5" fill="currentColor" stroke="none" mask="url(#ti-cut)"/>'
        + '<g class="ti-beams"><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g></svg>';
      el.classList.add('is-svg');
    });
    document.querySelectorAll('.foot-top').forEach((el) => el.addEventListener('click', () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })));
    document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

    document.querySelectorAll('.theme-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        const swap = () => {
          applyTheme(next);
          localStorage.setItem('theme', next);
        };
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (document.startViewTransition && !reduceMotion) {
          // Smooth reveal: the new theme grows out of the toggle as a soft circle.
          const rect = btn.getBoundingClientRect();
          const x = rect.left + rect.width / 2;
          const y = rect.top + rect.height / 2;
          const endRadius = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
          ) + 24;
          const keyframes = [
            { clipPath: `circle(0px at ${x}px ${y}px)` },
            { clipPath: `circle(${endRadius}px at ${x}px ${y}px)` }
          ];
          document.documentElement.classList.add('vt-theme');
          const transition = document.startViewTransition(swap);
          transition.ready.then(() => {
            document.documentElement.animate(keyframes, {
              duration: 760,
              easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
              pseudoElement: '::view-transition-new(root)'
            });
          }).catch(() => {});
          transition.finished.finally(() => document.documentElement.classList.remove('vt-theme'));
        } else {
          swap();
        }
      });
    });
  }

  // ============================================
  // ACCORDION NAVIGATION
  // ============================================

  function initAccordions() {
    const items = $$('.accordion-item');
    items.forEach((item, index) => {
      const btn = item.querySelector('.accordion-header');
      if (!btn) return;

      // Expand ABOUT section by default
      if (index === 0) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }

      btn.addEventListener('click', () => {
        const isOpen = item.classList.contains('open');
        item.classList.toggle('open', !isOpen);
        btn.setAttribute('aria-expanded', String(!isOpen));
      });
    });
  }

  // ============================================
  // MODALS & DIALOGS
  // ============================================

  function initModals() {
    // (the avatar opens the painted-portraits viewer: js/painted.js)

    const closeDlg = (dlg) => {
      if (!dlg) return;
      if (typeof dlg.close === 'function') dlg.close();
      else dlg.removeAttribute('open');
    };

    $$('.minimal-modal, .modal').forEach((dlg) => {
      const closeBtn = dlg.querySelector('[data-close]');
      if (closeBtn) closeBtn.addEventListener('click', () => closeDlg(dlg));

      dlg.addEventListener('click', (e) => {
        const rect = dlg.getBoundingClientRect();
        const inDialog = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
        if (!inDialog) closeDlg(dlg);
      });

      dlg.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDlg(dlg);
      });
    });
  }

  // ============================================
  // UTILITY FUNCTIONS
  // ============================================

  function htmlToText(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || tmp.innerText || '').trim();
  }

  function estimateReadingTime(html) {
    const words = htmlToText(html).split(/\s+/).filter(Boolean).length;
    const mins = Math.max(1, Math.round(words / 220));
    return { mins, words };
  }

  function resolveImagePath(src) {
    if (!src) return null;
    if (/^https?:\/\//i.test(src)) return src;
    if (src.startsWith('/')) return src;
    if (src.startsWith('assets/')) return `/${src}`;
    return `/assets/${src}`;
  }

  function svgPlaceholder(text = 'No image') {
    const theme = document.documentElement.getAttribute('data-theme') || 'light';
    const bg = theme === 'dark' ? '%23161616' : '%23f5f5f5';
    const fg = theme === 'dark' ? '%23999' : '%23525252';
    const svg = encodeURIComponent(`<?xml version="1.0" encoding="UTF-8"?><svg xmlns='http://www.w3.org/2000/svg' width='1200' height='630'><rect width='100%' height='100%' fill='${bg}'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='48' font-weight='700' fill='${fg}'>${text}</text></svg>`);
    return `url("data:image/svg+xml,${svg}")`;
  }

  // ============================================
  // WRITING / BLOG
  // ============================================

  async function fetchJSON(url) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });   // revalidate, but let the browser reuse what it has
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return await res.json();
    } catch (e) {
      console.warn('Failed to fetch', url, e);
      return null;
    }
  }

  async function loadAllPosts(pageToken = null) {
    const { apiKey, blogId } = window.BLOGGER_CONFIG || {};
    if (!apiKey || !blogId || apiKey === 'YOUR_API_KEY_HERE') {
      if (!pageToken) {
        // one small file with everything the lists need (tools/posts-summary.py); full posts only as a fallback
        const sum = await fetchJSON('/posts/summary.json');
        if (sum && Array.isArray(sum.posts) && sum.posts.length) return sum.posts.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
        const idx = await fetchJSON('/posts/index.json');
        if (!idx || !Array.isArray(idx.posts)) return [];
        const posts = await Promise.all(idx.posts.map(slug => fetchJSON(`/posts/${slug}.json`)));
        return posts.filter(Boolean).sort((a, b) => new Date(b.date) - new Date(a.date));
      }
      return [];
    }

    let url = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts?key=${apiKey}&maxResults=9`;
    if (pageToken) url += `&pageToken=${pageToken}`;

    const data = await fetchJSON(url);
    if (!data || !data.items) { nextPageToken = null; return []; }

    nextPageToken = data.nextPageToken || null;
    return data.items.map(post => ({
      id: post.id,
      slug: post.id,
      title: post.title,
      date: post.published,
      category: 'Blogger',
      image: post.images ? post.images[0].url : null,
      contentHtml: post.content,
      isBlogger: true
    }));
  }

  // Each essay has its own pastel painting (js/code-art.js, scene "cover"), the same one on every page it appears.
  // The PNGs in assets/og stay for link previews on social sites.
  const artMood = (post) => { const c = String(post.category || '').toLowerCase(); return ['poem', 'reflection'].includes(c) ? c : 'essay'; };
  function coverFor(post, cls) {
    const seed = String(post.slug || post.id || post.title || '').replace(/"/g, '&quot;');
    return `<span class="${cls} code-art" data-code-art="cover" data-seed="${seed}" data-mood="${artMood(post)}" aria-hidden="true"></span>`;
  }
  const mountArt = (root) => { if (window.Covers) window.Covers.mount(root); };

  // Canonical link target for a post. Local posts use the pretty
  // /writings/<slug> URL; Blogger posts (no static page) keep read.html?id=.
  function postLink(post) {
    if (post.isBlogger) return `/read.html?id=${post.slug}`;
    return `/writings/${post.slug}`;
  }

  function renderMinimalWritingItem(post) {
    const cardVisual = coverFor(post, 'writing-mini-thumb');
    const link = postLink(post);
    const date = new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const readingTime = post.mins || estimateReadingTime(post.contentHtml).mins;

    return `
      <a href="${link}" class="writing-mini-item">
        <div class="writing-mini-thumb-wrap">
          ${cardVisual}
        </div>
        <div class="writing-mini-content">
          <div class="writing-mini-title">${post.title}</div>
          <div class="writing-mini-meta">${date} &bull; ${readingTime} min read</div>
        </div>
      </a>
    `;
  }

  function renderWritingCard(post) {
    const cardVisual = coverFor(post, 'writing-card__thumb');
    const readingTime = post.mins || estimateReadingTime(post.contentHtml).mins;
    const excerpt = post.excerpt || (htmlToText(post.contentHtml).substring(0, 140) + '...');
    const date = new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const link = postLink(post);

    return `
      <article class="writing-card">
        <a href="${link}" class="writing-card__link">
          <div class="writing-card__body">
            <span class="writing-card__category">${post.category || 'Essay'}</span>
            <h3 class="writing-card__title">${post.title}</h3>
            <p class="writing-card__excerpt">${excerpt}</p>
            <div class="writing-card__meta">
              <time datetime="${post.date}">${date}</time>
              <span>&middot;</span>
              <span>${readingTime} min read</span>
            </div>
          </div>
          <div class="writing-card__thumb-wrap">
            ${cardVisual}
          </div>
        </a>
      </article>
    `;
  }

  async function initWritingPreview() {
    const container = $('#writing-preview');
    if (!container) return;
    const posts = await loadAllPosts();
    if (!posts || posts.length === 0) {
      container.innerHTML = '<p style="color:var(--text-muted);font-size:0.85rem;">Essays coming soon.</p>';
      return;
    }
    container.innerHTML = posts.slice(0, 4).map(renderMinimalWritingItem).join('');
    mountArt(container);
  }

  const WRITING_PAGE_SIZE = 6;
  const WRITING_CATS = [
    { key: 'all', label: 'All' },
    { key: 'essay', label: 'Essays' },
    { key: 'reflection', label: 'Reflections' },
    { key: 'poem', label: 'Poems' },
  ];

  function isBloggerMode() {
    const { apiKey, blogId } = window.BLOGGER_CONFIG || {};
    return Boolean(apiKey && blogId && apiKey !== 'YOUR_API_KEY_HERE');
  }

  async function initWritingPage() {
    const grid = $('#postsGrid');
    if (!grid) return;

    // Legacy Blogger path (API-driven with Load More) — unchanged behavior.
    if (isBloggerMode()) {
      const posts = await loadAllPosts();
      if (!posts || posts.length === 0) {
        grid.innerHTML = '<p style="text-align:center;padding:60px 20px;color:var(--text-muted);grid-column:1/-1;">No posts yet.</p>';
        return;
      }
      grid.innerHTML = posts.map(renderWritingCard).join('');
      mountArt(grid);
      updatePaginationControls();
      return;
    }

    const all = await loadAllPosts();
    if (!all || all.length === 0) {
      grid.innerHTML = '<p style="text-align:center;padding:60px 20px;color:var(--text-muted);grid-column:1/-1;">No posts yet.</p>';
      return;
    }

    const searchInput = $('#writingSearch');
    const chipsBox = $('#filterChips');
    const pager = $('#paginationContainer');
    const meta = $('#resultsMeta');
    const state = { q: '', cat: 'all', page: 1 };

    // Chip counts.
    const counts = { all: all.length, essay: 0, reflection: 0, poem: 0 };
    all.forEach((p) => {
      const c = String(p.category || '').toLowerCase();
      if (counts[c] !== undefined) counts[c]++;
    });
    if (chipsBox) {
      chipsBox.querySelectorAll('.filter-chip').forEach((chip) => {
        const c = chip.dataset.cat;
        const def = WRITING_CATS.find((d) => d.key === c);
        const label = def ? def.label : c;
        chip.innerHTML = '';
        const t = document.createElement('span');
        t.textContent = label;
        const n = document.createElement('span');
        n.className = 'chip-count';
        n.textContent = counts[c] !== undefined ? counts[c] : 0;
        chip.append(t, n);
        chip.setAttribute('aria-pressed', String(chip.classList.contains('is-active')));
      });
      chipsBox.addEventListener('click', (e) => {
        const chip = e.target.closest('.filter-chip');
        if (!chip) return;
        state.cat = chip.dataset.cat;
        state.page = 1;
        chipsBox.querySelectorAll('.filter-chip').forEach((b) => { b.classList.toggle('is-active', b === chip); b.setAttribute('aria-pressed', String(b === chip)); });
        render(true);
      });
    }

    if (searchInput) {
      const searchBox = searchInput.closest('.writing-search');
      searchInput.addEventListener('input', () => {
        state.q = searchInput.value;
        searchBox.classList.toggle('has-query', !!state.q.trim());
        state.page = 1;
        render(true);
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && searchInput.value) {
          searchInput.value = '';
          state.q = '';
          searchBox.classList.remove('has-query');
          state.page = 1;
          render(true);
        }
      });
      // "/" or Ctrl/Cmd+K focuses the filter from anywhere on this page.
      document.addEventListener('keydown', (e) => {
        const tag = (e.target.tagName || '').toUpperCase();
        if (/INPUT|TEXTAREA|SELECT/.test(tag) || e.target.isContentEditable) return;
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          searchInput.focus();
        } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
          e.preventDefault();
          searchInput.focus();
        }
      });
    }

    function filtered() {
      const q = state.q.trim().toLowerCase();
      return all.filter((p) => {
        if (state.cat !== 'all' && String(p.category || '').toLowerCase() !== state.cat) return false;
        if (q) {
          const hay = `${p.title || ''} ${(p.excerpt || '')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    function renderPager(pages) {
      if (!pager) return;
      if (pages <= 1) { pager.innerHTML = ''; return; }
      const nums = [];
      for (let i = 1; i <= pages; i++) {
        if (pages <= 7 || i === 1 || i === pages || Math.abs(i - state.page) <= 1) nums.push(i);
        else if (nums[nums.length - 1] !== '…') nums.push('…');
      }
      let html = '<nav class="page-nav" aria-label="Pages">';
      html += `<button type="button" class="page-btn" data-page="${state.page - 1}"${state.page <= 1 ? ' disabled' : ''} aria-label="Previous page">←</button>`;
      nums.forEach((n) => {
        if (n === '…') html += '<span class="page-ellipsis">…</span>';
        else html += `<button type="button" class="page-btn${n === state.page ? ' is-current' : ''}" data-page="${n}"${n === state.page ? ' aria-current="page"' : ''}>${n}</button>`;
      });
      html += `<button type="button" class="page-btn" data-page="${state.page + 1}"${state.page >= pages ? ' disabled' : ''} aria-label="Next page">→</button>`;
      html += '</nav>';
      pager.innerHTML = html;
      pager.querySelectorAll('.page-btn[data-page]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = +btn.dataset.page;
          if (!p || p === state.page) return;
          state.page = p;
          render(false);
          const anchor = $('#writing-content');
          if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    }

    function render(fromFilter) {
      void fromFilter;
      const list = filtered();
      const pages = Math.max(1, Math.ceil(list.length / WRITING_PAGE_SIZE));
      state.page = Math.min(Math.max(1, state.page), pages);
      const start = (state.page - 1) * WRITING_PAGE_SIZE;
      const slice = list.slice(start, start + WRITING_PAGE_SIZE);
      if (!slice.length) {
        grid.innerHTML = '<p style="text-align:center;padding:60px 20px;color:var(--text-muted);grid-column:1/-1;">Nothing matches. Try a different search or category.</p>';
      } else {
        grid.innerHTML = slice.map(renderWritingCard).join('');
        mountArt(grid);
      }
      if (meta) {
        const catLabel = state.cat === 'all' ? '' : ` in ${(WRITING_CATS.find((d) => d.key === state.cat) || {}).label || state.cat}`;
        meta.textContent = list.length === all.length && !state.q
          ? `${all.length} posts`
          : `${list.length} of ${all.length}${catLabel}`;
      }
      renderPager(pages);
    }

    render(false);
  }

  function updatePaginationControls() {
    const container = $('#paginationContainer');
    if (!container) return;
    if (nextPageToken) {
      container.innerHTML = '<button id="loadMoreBtn" class="load-more-btn"><span>Load More Posts</span><i class="ri-refresh-line"></i></button>';
      $('#loadMoreBtn').addEventListener('click', handleLoadMore);
    } else {
      container.innerHTML = '';
    }
  }

  async function handleLoadMore() {
    if (isFetching || !nextPageToken) return;
    const btn = $('#loadMoreBtn');
    if (btn) { btn.disabled = true; btn.classList.add('loading'); btn.querySelector('span').textContent = 'Loading...'; }
    isFetching = true;
    const newPosts = await loadAllPosts(nextPageToken);
    isFetching = false;
    if (newPosts.length > 0) {
      const grid = $('#postsGrid');
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = newPosts.map(renderWritingCard).join('');
      while (tempDiv.firstChild) {
        const el = tempDiv.firstChild;
        grid.appendChild(el);
      }
    }
    updatePaginationControls();
  }

  // ============================================
  // READ PAGE
  // ============================================

  function slugify(text) {
    return (text || '').toString().trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
  }

  function buildTOC() {
    const container = $('#readBody');
    const list = $('#tocList');
    if (!container || !list) return;

    list.innerHTML = '';
    const headings = $$('h2, h3', container);
    const tocWrap = $('#toc');
    const layout = $('.read-layout');

    if (!headings.length) {
      if (tocWrap) tocWrap.style.display = 'none';
      if (layout) layout.classList.add('no-sidebar');
      return;
    }

    if (tocWrap) tocWrap.style.display = '';
    if (layout) layout.classList.remove('no-sidebar');

    headings.forEach((h) => {
      if (!h.id) h.id = slugify(h.textContent);
      const depth = h.tagName.toLowerCase() === 'h3' ? 2 : 1;
      const li = document.createElement('li');
      if (depth === 2) li.classList.add('depth-2');
      const a = document.createElement('a');
      a.href = `#${h.id}`;
      a.textContent = h.textContent;
      li.appendChild(a);
      list.appendChild(li);
    });
  }

  function cleanBloggerStyles(element) {
    if (!element) return;
    const styledEls = $$('[style]', element);
    styledEls.forEach(el => {
      el.removeAttribute('style');
    });
  }

  function structureProseSections(body) {
    if (!body || body.querySelector('.passage')) return;

    // What the old blog editor left behind: wrappers round the text, bare spans and empty paragraphs
    body.querySelectorAll('div').forEach(d => { if (d.querySelector('p')) d.replaceWith(...d.childNodes); });
    body.querySelectorAll('span:not([class])').forEach(el => el.replaceWith(...el.childNodes));
    body.normalize();

    // Normalize unformatted prose (e.g. posts with double <br> or <div> blocks instead of <p>)
    const initialParas = Array.from(body.querySelectorAll('p')).filter(p => p.textContent.trim().length > 10);
    if (initialParas.length <= 1) {
      // 1. If any <p> contains double <br>, split into separate <p> tags
      initialParas.forEach(p => {
        if (/<br\s*\/?>\s*<br\s*\/?>/i.test(p.innerHTML)) {
          const parts = p.innerHTML.split(/<br\s*\/?>\s*<br\s*\/?>/gi);
          if (parts.length > 1) {
            const frag = document.createDocumentFragment();
            for (let i = 0; i < parts.length; i++) {
              const part = parts[i].trim();
              if (!part) continue;
              if (i === parts.length - 1 && /^~?\s*proofread/i.test(part.replace(/<[^>]+>/g, '').trim()) && frag.lastChild) {
                frag.lastChild.innerHTML += `<br><br>${part}`;
                continue;
              }
              const newP = document.createElement('p');
              newP.innerHTML = part;
              frag.appendChild(newP);
            }
            if (frag.childNodes.length > 0) {
              p.parentNode.replaceChild(frag, p);
            }
          }
        }
      });

      // 2. If still <= 1 <p>, check for content divs or loose double <br> in body
      const remainingParas = Array.from(body.querySelectorAll('p')).filter(p => p.textContent.trim().length > 10);
      if (remainingParas.length <= 1) {
        const divs = Array.from(body.querySelectorAll('div')).filter(d => {
          if (d.classList.contains('separator') || d.querySelector('img, figure, svg, iframe')) return false;
          return d.textContent.trim().length > 15;
        });
        if (divs.length > 1) {
          divs.forEach(d => {
            const p = document.createElement('p');
            p.innerHTML = d.innerHTML;
            d.parentNode.replaceChild(p, d);
          });
        } else if (/<br\s*\/?>\s*<br\s*\/?>/i.test(body.innerHTML)) {
          const rawHTML = body.innerHTML;
          const parts = rawHTML.split(/<br\s*\/?>\s*<br\s*\/?>/gi);
          if (parts.length > 1) {
            body.innerHTML = parts.map((pt) => {
              const trimmed = pt.trim();
              if (!trimmed) return '';
              if (/^<(p|figure|div|blockquote|h[1-6])/i.test(trimmed)) return trimmed;
              return `<p>${trimmed}</p>`;
            }).join('');
          }
        }

        // 3. If still <= 1 <p> and the paragraph is long, split on sentence clusters
        const finalCheckParas = Array.from(body.querySelectorAll('p')).filter(p => p.textContent.trim().length > 10);
        if (finalCheckParas.length === 1 && finalCheckParas[0].textContent.trim().length > 320) {
          const singleP = finalCheckParas[0];
          const text = singleP.innerHTML.trim();
          // Split by sentence terminators followed by spaces and opening quotes/caps
          const sentences = text.split(/(?<=[.?!])\s+(?=[A-Z“"‘'—])/g);
          if (sentences.length > 1) {
            const frag = document.createDocumentFragment();
            let chunk = '';
            for (let i = 0; i < sentences.length; i++) {
              chunk += (chunk ? ' ' : '') + sentences[i];
              if (chunk.length >= 280 || i === sentences.length - 1) {
                const newP = document.createElement('p');
                newP.innerHTML = chunk;
                frag.appendChild(newP);
                chunk = '';
              }
            }
            if (frag.childNodes.length > 1) {
              singleP.parentNode.replaceChild(frag, singleP);
            }
          }
        }
      }
    }

    // Find all readable paragraphs and blockquotes
    const elements = Array.from(body.querySelectorAll('p, blockquote')).filter(el => {
      if (el.tagName.toLowerCase() === 'p' && el.parentElement && el.parentElement.tagName.toLowerCase() === 'blockquote') {
        return false;
      }
      return el.textContent.replace(/\u00a0/g, ' ').trim().length > 0;
    });

    if (!elements.length) return;

    elements.forEach(el => {
      const section = document.createElement('section');
      section.className = 'passage';
      el.parentNode.insertBefore(section, el);
      section.appendChild(el);
    });
    body.querySelectorAll('p').forEach(p => { if (!p.textContent.replace(/\u00a0/g, ' ').trim() && !p.querySelector('figure, img')) p.remove(); });

    // If the opening paragraph starts with a quote mark, pull it out of the
    // ::first-letter drop cap and render it as a hanging serif drop-quote.
    const firstPara = body.querySelector('.passage p');
    if (firstPara && firstPara.parentElement.classList.contains('passage') &&
        firstPara.parentElement === body.querySelector('.passage')) {
      const firstNode = firstPara.firstChild;
      const leadMatch = firstPara.textContent.match(/^\s*(["“'])/);
      if (leadMatch && firstNode && firstNode.nodeType === 3) {
        firstNode.textContent = firstNode.textContent.replace(/^\s*["“']/, '');
        const dropQuote = document.createElement('span');
        dropQuote.className = 'dropcap-quote';
        dropQuote.setAttribute('aria-hidden', 'true');
        dropQuote.textContent = leadMatch[1] === "'" ? '\u2018' : '\u201C';
        firstPara.prepend(dropQuote);
        firstPara.classList.add('has-drop-quote');
      }
    }
  }

  function enhanceContentImages(element) {
    if (!element) return;
    const images = $$('img', element);
    images.forEach(img => {
      const src = img.getAttribute('src');
      if (src && !src.startsWith('data:')) {
        img.loading = 'lazy';
      }
    });
  }

  async function initReadPage() {
    const body = $('#readBody');
    if (!body) return;

    // The essays are written into their pages by tools/bake-essays.js, so the words are there before any script runs.
    // A page without them (a new essay, read.html) builds itself from posts/<slug>.json.
    if (body.dataset.essay) {
      initReader(body.dataset.essay);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    // Pretty URLs look like /writings/<slug> (served from writings/<slug>/index.html).
    const pathSlug = (window.location.pathname.match(/^\/writings\/([^/]+)\/?$/) || [])[1];
    const slug = (pathSlug ? decodeURIComponent(pathSlug) : null) || params.get('slug');
    const id = params.get('id');
    let post = null;

    if (id) {
      const { apiKey, blogId } = window.BLOGGER_CONFIG || {};
      if (apiKey && blogId && apiKey !== 'YOUR_API_KEY_HERE') {
        const url = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts/${id}?key=${apiKey}`;
        const data = await fetchJSON(url);
        if (data) {
          post = { id: data.id, title: data.title, date: data.published, category: 'Blogger', image: data.images ? data.images[0].url : null, contentHtml: data.content, isBlogger: true };
        }
      }
    } else if (slug) {
      post = await fetchJSON(`/posts/${slug}.json`);
    }

    if (!post) {
      const allPosts = await loadAllPosts();
      post = allPosts[0] && !allPosts[0].contentHtml ? (await fetchJSON(`/posts/${allPosts[0].slug}.json`)) || allPosts[0] : allPosts[0];
    }

    if (!post) {
      body.innerHTML = '<p style="text-align:center;padding:40px;color:var(--text-muted);">Post not found.</p>';
      return;
    }

    const img = post.isBlogger ? post.image : resolveImagePath(post.image);
    const meta = $('#readMeta');
    const titleEl = $('#readTitle');
    const catEl = $('#readCategory');
    const banner = $('#readBanner');

    if (titleEl) titleEl.textContent = post.title;
    if (catEl) catEl.textContent = post.category || 'Article';

    // Show only this post's category decor (poem blooms / essay sparkles / reflection pebbles).
    const decorCat = String(post.category || '').toLowerCase();
    if (['poem', 'essay', 'reflection'].includes(decorCat)) {
      document.body.dataset.decor = decorCat;
    }

    const rt = estimateReadingTime(post.contentHtml).mins;
    const date = new Date(post.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    if (meta) meta.textContent = `${date} \u2022 ${rt} min read`;

    // The essay's own painting
    const coverArt = $('#readCoverArt');
    if (coverArt && !coverArt.firstElementChild) {
      coverArt.innerHTML = coverFor(post, 'read-cover');
      mountArt(coverArt);
    }

    if (banner) {
      if (img) {
        banner.style.backgroundImage = `url('${img}')`;
        banner.style.backgroundSize = 'cover';
        banner.style.backgroundPosition = 'center';
      } else {
        banner.style.display = 'none';
      }
    }

    body.innerHTML = post.contentHtml;
    cleanBloggerStyles(body);
    structureProseSections(body);
    buildTOC();
    enhanceContentImages(body);
    mountArt(body);
    initReader(post.slug || slug || '');

    const fullTitle = `${post.title} \u2014 Nikit Hamal`;
    document.title = fullTitle;

    const postSlug = post.slug || slug || '';
    const postOgCard = postSlug ? `https://nikit.is-a.dev/assets/og/${postSlug}.png?v=2` : 'https://nikit.is-a.dev/assets/og-image.png';
    const postImage = img ? (img.startsWith('http') ? img : `https://nikit.is-a.dev/${img}`) : postOgCard;
    const excerpt = post.excerpt || (htmlToText(post.contentHtml).substring(0, 150) + '...');
    // The canonical + address-bar URL is always the pretty one for local posts,
    // so old-style read.html?slug= links (incl. fbclid variants) present cleanly.
    const postUrl = (!post.isBlogger && postSlug)
      ? `https://nikit.is-a.dev/writings/${postSlug}`
      : window.location.href;
    if (postUrl !== window.location.href) {
      try { window.history.replaceState(null, '', postUrl); } catch (e) {}
    }

    if ($('#og-title')) $('#og-title').setAttribute('content', fullTitle);
    if ($('#og-desc')) $('#og-desc').setAttribute('content', excerpt);
    if ($('#og-url')) $('#og-url').setAttribute('content', postUrl);
    if ($('#canonical-url')) $('#canonical-url').setAttribute('href', postUrl);
    if ($('#og-image')) $('#og-image').setAttribute('content', postImage);
    if ($('#twitter-title')) $('#twitter-title').setAttribute('content', fullTitle);
    if ($('#twitter-desc')) $('#twitter-desc').setAttribute('content', excerpt);
    if ($('#twitter-url')) $('#twitter-url').setAttribute('content', postUrl);
    if ($('#twitter-image')) $('#twitter-image').setAttribute('content', postImage);
  }

  // ============================================
  // THE READER: dock, time left, focus, settings, your place, what to read next
  // ============================================

  function initReader(slug) {
    const body = $('#readBody'), dock = $('#readerDock');
    if (!body || !dock) return;

    const leftEl = $('#dockLeft'), focusBtn = $('#dockFocus'), shareBtn = $('#dockShare'), settingsBtn = $('#dockSettings');
    const panel = $('#readSettingsPanel'), toast = $('#readToast'), topline = $('.topline'), nextUp = $('#readNext'), root = document.documentElement;
    let passages = $$('.passage', body);
    if (!passages.length) passages = $$('p, blockquote', body);
    if (!passages.length) passages = [body];
    const poem = document.body.dataset.decor === 'poem';

    // words from each paragraph to the end, for the time left
    const wordsFrom = new Array(passages.length + 1).fill(0);
    for (let i = passages.length - 1; i >= 0; i--) wordsFrom[i] = wordsFrom[i + 1] + passages[i].textContent.split(/\s+/).filter(Boolean).length;

    // ---- settings -------------------------------------------------------------------------------------------------
    const KEY = 'nikit-reader-settings-v4', small = matchMedia('(max-width: 650px)').matches;
    const defaults = { font: 'sans', size: small ? 16 : 17, leading: 1.75, motion: !matchMedia('(prefers-reduced-motion: reduce)').matches };
    let settings = { ...defaults };
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null'), old = saved || JSON.parse(localStorage.getItem('nikit-reader-settings-v3') || 'null');
      if (saved) settings = { ...defaults, ...saved };
      else if (old) settings = { ...defaults, font: old.font || 'sans', motion: old.motion !== false && defaults.motion, ...(old.size && old.size !== 16 ? { size: old.size } : {}), ...(old.leading && old.leading !== 1.8 ? { leading: old.leading } : {}) };
    } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {} };

    function applySettings() {
      root.setAttribute('data-font', settings.font);
      root.style.setProperty('--text-size', settings.size + 'px');
      root.style.setProperty('--leading', settings.leading);
      root.classList.toggle('motion-off', !settings.motion);
      const palette = root.getAttribute('data-palette') || 'default';
      $$('[data-set-palette]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setPalette === palette)));
      $$('[data-set-font]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.setFont === settings.font)));
      const size = $('#fontSizeRange'), leading = $('#lineHeightRange'), motion = $('#motionToggle');
      if (size) size.value = settings.size;
      if (leading) leading.value = settings.leading;
      if (motion) motion.checked = settings.motion;
    }
    // changing the type keeps the paragraph you are on where it is
    function change(patch) {
      const el = passages[current], top = el && el.getBoundingClientRect().top;
      Object.assign(settings, patch); applySettings(); save();
      if (el && window.scrollY > 200) window.scrollBy({ top: el.getBoundingClientRect().top - top, behavior: 'instant' });
    }

    let toastTimer = null;
    function say(text, action) {
      if (!toast) return;
      clearTimeout(toastTimer);
      toast.textContent = text;
      toast.classList.toggle('has-action', !!action);
      if (action) {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'toast-btn'; b.textContent = action.label;
        b.addEventListener('click', () => { toast.classList.remove('shown', 'has-action'); action.run(); });
        toast.append(' ', b);
      }
      toast.classList.add('shown');
      toastTimer = setTimeout(() => toast.classList.remove('shown', 'has-action'), action ? 9000 : 2600);
    }

    // ---- where you are ----------------------------------------------------------------------------------------------
    let current = 0, focus = false, ticking = false, lastY = window.scrollY, lastProgress = -1, lastLeft = '', placeTimer = null;
    const PLACE = 'nikit-read-place:' + slug;
    const showDock = on => dock.classList.toggle('is-away', !on);

    function update() {
      ticking = false;
      const y = window.scrollY, view = window.innerHeight, line = view * .36;
      let best = 0;
      for (let i = 0; i < passages.length; i++) { if (passages[i].getBoundingClientRect().top <= line) best = i; else break; }
      const end = body.getBoundingClientRect().bottom, done = end <= view * .9;
      if (done) best = passages.length - 1;
      if (best !== current || !update.ran) {
        passages[current].classList.remove('is-current');
        current = best; update.ran = true;
        passages[current].classList.add('is-current');
      }
      // the line across the top fills with the essay, not with the page
      const start = body.getBoundingClientRect().top + y, span = body.offsetHeight - view * .6;
      const progress = done ? 1 : Math.round(Math.min(1, Math.max(0, (y - start + view * .3) / Math.max(1, span))) * 1000) / 1000;
      if (progress !== lastProgress && topline) { lastProgress = progress; topline.style.setProperty('--progress', progress); }
      if (leftEl) {
        const mins = Math.ceil(wordsFrom[current] / 220), text = done && y > 40 ? 'The end' : poem ? 'A poem' : mins <= 1 ? 'Under a minute left' : `${mins} min left`;
        if (text !== lastLeft) { lastLeft = text; leftEl.textContent = text; }
      }
      // reading on puts the dock away, scrolling back brings it out
      const dy = y - lastY;
      if (panel && !panel.hidden) showDock(true);
      else if (y < 120 || done) showDock(true);
      else if (Math.abs(dy) > 6) showDock(dy < 0);
      if (Math.abs(dy) > 6 || y < 120) lastY = y;
      clearTimeout(placeTimer);
      placeTimer = setTimeout(() => {
        try {
          if (done || current < 2) { if (done || y > 200) localStorage.removeItem(PLACE); }
          else localStorage.setItem(PLACE, JSON.stringify({ i: current }));
        } catch (e) {}
      }, 400);
    }
    const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

    function goTo(index, smooth = settings.motion) {
      const el = passages[Math.max(0, Math.min(passages.length - 1, index))];
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * .28, behavior: smooth ? 'smooth' : 'instant' });
    }

    // back again: offer the paragraph where you stopped
    try {
      const place = JSON.parse(localStorage.getItem(PLACE) || 'null');
      if (place && place.i >= 2 && place.i < passages.length && window.scrollY < 200) setTimeout(() => { if (window.scrollY < 200) say('You were partway through.', { label: 'Continue', run: () => goTo(place.i) }); }, 700);
    } catch (e) {}

    // ---- controls -------------------------------------------------------------------------------------------------
    function toggleFocus() {
      focus = !focus;
      document.body.classList.toggle('focus-mode', focus);
      if (focusBtn) focusBtn.setAttribute('aria-pressed', String(focus));
      if (focus) { say('Focus on'); if (window.scrollY < 200) goTo(current); } else say('Focus off');
    }
    function openSettings(on) {
      if (!panel) return;
      panel.hidden = !on; showDock(true);
      if (settingsBtn) settingsBtn.setAttribute('aria-expanded', String(on));
      if (on) { const first = panel.querySelector('[aria-pressed="true"]'); if (first) first.focus({ preventScroll: true }); } else if (settingsBtn && panel.contains(document.activeElement)) settingsBtn.focus({ preventScroll: true });
    }
    async function share() {
      const url = slug ? `https://nikit.is-a.dev/writings/${slug}` : location.href, title = ($('#readTitle') || {}).textContent || document.title;
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title, url }); } catch (e) {} return; }
      try { await navigator.clipboard.writeText(url); say('Link copied'); } catch (e) { say(url); }
    }
    if (focusBtn) focusBtn.addEventListener('click', toggleFocus);
    if (shareBtn) shareBtn.addEventListener('click', share);
    if (settingsBtn) settingsBtn.addEventListener('click', () => openSettings(panel.hidden));
    const closeBtn = $('#closeSettings');
    if (closeBtn) closeBtn.addEventListener('click', () => openSettings(false));
    document.addEventListener('pointerdown', e => { if (panel && !panel.hidden && !panel.contains(e.target) && !e.target.closest('#dockSettings')) openSettings(false); });

    $$('[data-set-palette]').forEach(b => b.addEventListener('click', () => { applyPalette(b.dataset.setPalette); applySettings(); }));
    $$('[data-set-font]').forEach(b => b.addEventListener('click', () => change({ font: b.dataset.setFont })));
    const on = (id, type, f) => { const el = $(id); if (el) el.addEventListener(type, f); };
    on('#fontSizeRange', 'input', e => change({ size: Number(e.target.value) }));
    on('#lineHeightRange', 'input', e => change({ leading: Number(e.target.value) }));
    on('#motionToggle', 'change', e => change({ motion: e.target.checked }));
    on('#resetReadingSettings', 'click', () => { applyPalette('default'); change({ ...defaults }); });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (panel && !panel.hidden) openSettings(false); else if (focus) toggleFocus(); return; }
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable || e.ctrlKey || e.metaKey || e.altKey || (panel && !panel.hidden)) return;
      const key = e.key.toLowerCase();
      if (key === 'arrowright' || key === 'arrowleft') { e.preventDefault(); goTo(current + (key === 'arrowright' ? 1 : -1)); }
      else if (key === 'f') { e.preventDefault(); toggleFocus(); }
      else if (key === 't') {
        e.preventDefault();
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem('theme', next); } catch (err) {}
      }
    });

    // ---- what to read next ----------------------------------------------------------------------------------------
    if (nextUp && slug) loadAllPosts().then(posts => {
      const at = posts.findIndex(p => p.slug === slug);
      if (posts.length < 3) return;
      const pick = [1, 2].map(k => posts[(at + k) % posts.length]);
      nextUp.innerHTML = `<h2 class="read-next__title">Read next</h2><div class="read-next__row">${pick.map(p => `<a class="read-next__card" href="${postLink(p)}">${coverFor(p, 'read-next__art')}<span class="read-next__name">${p.title}</span><span class="read-next__meta">${p.category || 'Essay'}, ${p.mins || 1} min read</span></a>`).join('')}</div>`;
      nextUp.hidden = false;
      mountArt(nextUp);
    }).catch(() => {});

    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request, { passive: true });
    dock.addEventListener('focusin', () => showDock(true));
    applySettings();
    update();
  }

  // ============================================
  // SITE HEADER (sticky nav, contact shortcut, command palette)
  // ============================================

  function openContactSection() {
    const item = $('.accordion-item[data-accordion="contact"]');
    if (!item) {
      // No contact section on this view (e.g. /writings shares the same
      // header) — take the user home and open it there.
      location.href = '/#contact';
      return;
    }
    const btn = item.querySelector('.accordion-header');
    if (btn && !item.classList.contains('open')) btn.click();
    item.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function initSiteHeader() {
    const header = $('.site-header');
    if (header) {
      let stuck = null;
      const onScroll = () => { const s = window.scrollY > 8; if (s !== stuck) { stuck = s; header.classList.toggle('is-stuck', s); } };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    const contactBtn = $('#navContact');
    if (contactBtn) contactBtn.addEventListener('click', openContactSection);
  }

  // ============================================
  // INIT
  // ============================================

  function initSkillReadouts() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $$('.skill-stage').forEach((stage) => {
      const readout = $('.skill-readout', stage);
      if (!readout) return;
      const fallback = stage.getAttribute('data-default') || readout.textContent;
      let timer = null;
      const show = (name) => {
        if (!name || readout.textContent === name) return;
        if (reduceMotion) {
          readout.textContent = name;
          return;
        }
        readout.classList.add('is-fading');
        clearTimeout(timer);
        timer = setTimeout(() => {
          readout.textContent = name;
          readout.classList.remove('is-fading');
        }, 140);
      };
      stage.addEventListener('mouseover', (e) => {
        const orb = e.target.closest('.skill-orb');
        if (orb) show(orb.getAttribute('data-name'));
      });
      stage.addEventListener('focusin', (e) => {
        const orb = e.target.closest('.skill-orb');
        if (orb) show(orb.getAttribute('data-name'));
      });
      stage.addEventListener('mouseleave', () => show(fallback));
      stage.addEventListener('focusout', () => show(fallback));
    });
  }

  function init() {
    stripTrackingParams();
    initSkillReadouts();
    initTheme();
    initSiteHeader();
    initAccordions();
    if (location.hash === '#contact') openContactSection();
    initModals();
    initWritingPreview();
    initWritingPage();
    initReadPage();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();