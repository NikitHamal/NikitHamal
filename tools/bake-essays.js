// Writes each essay into its page, so the words show before any script runs. Run after adding or editing a post:
//   python3 tools/posts-summary.py && node tools/bake-essays.js        (needs `npm i jsdom`)
// The page's own js/app.js does the work here, so the result is what the browser would have built from posts/<slug>.json.
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom'), R = path.join(__dirname, '..') + '/', app = fs.readFileSync(R + 'js/app.js', 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  for (const { slug, category } of JSON.parse(fs.readFileSync(R + 'posts/summary.json')).posts) {
    const file = R + `writings/${slug}/index.html`; let h = fs.readFileSync(file, 'utf8');
    const dom = new JSDOM('<html data-theme="light"><body><span id="readCategory"></span><h1 id="readTitle"></h1><div id="readMeta"></div><figure id="readCoverArt"></figure><article id="readBody"></article></body></html>', { url: `https://nikit.is-a.dev/writings/${slug}`, runScripts: 'outside-only' }), w = dom.window, $ = id => w.document.getElementById(id);
    w.fetch = async u => { const f = R + new URL(u, w.location).pathname.slice(1); return { ok: fs.existsSync(f), json: async () => JSON.parse(fs.readFileSync(f)) }; };
    w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} });
    w.eval(app); if (w.document.readyState !== 'loading') await new Promise(r => setTimeout(r, 30)); else { await new Promise(r => w.addEventListener('load', r)); await new Promise(r => setTimeout(r, 30)); }
    const put = (re, make) => { const n = h.replace(re, (...m) => make(m)); if (n === h && !re.test(h)) throw Error(slug + ' has no ' + re); h = n; };
    if (!$('readBody').querySelector('.passage')) throw Error(slug + ' did not build');
    put(/(<body data-decor=")[^"]*/, m => m[1] + String(category || 'essay').toLowerCase());
    put(/(<span class="read-category" id="readCategory">)[^<]*/, m => m[1] + esc($('readCategory').textContent));
    put(/(<h1 class="read-title" id="readTitle">)[^<]*/, m => m[1] + esc($('readTitle').textContent));
    put(/(<div class="read-meta" id="readMeta">)[^<]*/, m => m[1] + esc($('readMeta').textContent));
    put(/(<figure class="cover-art read-cover-art" id="readCoverArt" aria-hidden="true">)[^]*?(<\/figure>)/, m => m[1] + $('readCoverArt').innerHTML + m[2]);
    put(/<article class="read-prose-body" id="readBody"[^>]*>[^]*?<\/article>/, () => `<article class="read-prose-body" id="readBody" data-essay="${slug}">\n${$('readBody').innerHTML.trim().replace(/<\/(section|figure)>\s*(?=<)/g, '</$1>\n')}\n      </article>`);
    h = h.replace(/ *<link rel="preload" as="fetch" href="\/posts\/[^>]*>\n/, '');
    fs.writeFileSync(file, h); w.close();
  }
  console.log('done');
})();
