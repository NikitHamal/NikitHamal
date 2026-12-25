// Share cards for the essays: assets/og/<slug>.png (1200x630) and assets/og/thumb/<slug>.png (640x336), with the same
// art as the essay covers. Needs `npm i @napi-rs/canvas` and a folder with InstrumentSerif.ttf, Poppins-500.ttf and
// Poppins-600.ttf (Google Fonts).   node tools/og-cards.js <font folder> [slug ...]
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..') + '/', C = require('@napi-rs/canvas'), [, , fonts, ...only] = process.argv;
for (const f of ['press', 'parts', 'plants', 'things']) require(R + 'js/print/' + f + '.js');
for (const [f, n] of [['InstrumentSerif.ttf', 'Serif'], ['Poppins-500.ttf', 'P5'], ['Poppins-600.ttf', 'P6']]) if (!C.GlobalFonts.registerFromPath(path.join(fonts, f), n)) throw Error('no font ' + f);
const TONES = { blue: '#E8EDFA', red: '#FCE6E6', green: '#E4F0E3', amber: '#FCF0D5', pink: '#FBE5EA' };
const W = 1200, H = 630, M = 30, PW = 590, PH = H - M * 2, PX = W - M - PW, LEFT = 64, TW = PX - LEFT - 40;
// the largest size at which the title fits in its column, broken so that the lines come out even
function setTitle(g, text) {
  const words = text.split(' '), wide = s => g.measureText(s).width;
  const lay = max => { const out = []; let l = ''; for (const w of words) { if (l && wide(l + ' ' + w) > max) { out.push(l); l = w; } else l = l ? l + ' ' + w : w; } return [...out, l]; };
  for (let s = 104; ; s -= 2) {
    g.font = s + 'px Serif'; const lines = lay(TW); if (s > 46 && (lines.some(l => wide(l) > TW) || lines.length * s > 350 || (s > 78 && lines.length > 1 && lines.some(l => l.length < 4)))) continue;
    let max = TW; while (max > 120 && lay(max - 6).length === lines.length && lay(max - 6).every(l => wide(l) <= max - 6)) max -= 6;
    return { s, lines: lay(max) };
  }
}
(async () => {
  const face = await C.loadImage(R + 'assets/nikit-pp.webp');
  fs.mkdirSync(R + 'assets/og/thumb', { recursive: true });
  for (const p of JSON.parse(fs.readFileSync(R + 'posts/summary.json')).posts) {
    if (only.length && !only.includes(p.slug)) continue;
    const c = C.createCanvas(W, H), g = c.getContext('2d'), sc = InkPress.thing('cover:' + p.slug + ':');
    g.fillStyle = '#faf9f6'; g.fillRect(0, 0, W, H);
    const r = InkPress.renderStillPixels({ scene: sc, dark: false, width: PW, height: PH, dot: 1 }), art = C.createCanvas(r.W, r.H);
    art.getContext('2d').putImageData(new C.ImageData(new Uint8ClampedArray(r.pixels.buffer, r.pixels.byteOffset, r.pixels.byteLength), r.W, r.H), 0, 0);
    g.save(); g.beginPath(); g.roundRect(PX, M, PW, PH, 44); g.clip(); g.fillStyle = TONES[sc.tint] || '#eceae4'; g.fillRect(PX, M, PW, PH); g.imageSmoothingEnabled = false; g.drawImage(art, PX, M, PW, PH); g.restore();
    const t = setTitle(g, p.title), lh = t.s * 1.04, top = (H - 92 - t.lines.length * lh) / 2 + 26;
    g.fillStyle = '#7b7a75'; g.font = '25px P5'; g.fillText(p.category, LEFT + 2, top - 18);
    g.fillStyle = '#17171a'; g.font = t.s + 'px Serif'; t.lines.forEach((l, i) => g.fillText(l, LEFT, top + lh * i + t.s * .84));
    const ay = H - M - 66; g.save(); g.beginPath(); g.arc(LEFT + 33, ay + 33, 33, 0, 7); g.clip(); g.imageSmoothingEnabled = true; const f = face.width * .56; g.drawImage(face, face.width * .22, face.height * .1, f, f, LEFT, ay, 66, 66); g.restore();
    g.fillStyle = '#17171a'; g.font = '24px P6'; g.fillText('Nikit Hamal', LEFT + 82, ay + 29); g.fillStyle = '#7b7a75'; g.font = '21px P5'; g.fillText('nikit.is-a.dev', LEFT + 82, ay + 57);
    fs.writeFileSync(R + 'assets/og/' + p.slug + '.png', c.toBuffer('image/png'));
    const s = C.createCanvas(640, 336), q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, 640, 336); fs.writeFileSync(R + 'assets/og/thumb/' + p.slug + '.png', s.toBuffer('image/png'));
  }
})();
