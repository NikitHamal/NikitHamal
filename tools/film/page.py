"""Writes readme/<id>/README.md for each film and readme/index.html (the gallery)."""
import html
import importlib
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
FILMS = [('bamboo', 'Bamboo'), ('duel', 'Duel'), ('warrior', 'Warrior'), ('zen', 'Zen'), ('bug', 'Bug'), ('rooftop', 'Rooftop')]


def inline(t):
    t = t.replace('&nbsp;', '\x00')
    t = html.escape(t, quote=False).replace('\x00', '&nbsp;')
    t = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', t)
    t = re.sub(r'\*([^*]+)\*', r'<em>\1</em>', t)
    return re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', t)


def body_html(md):
    out = []
    for b in re.split(r'\n\s*\n', md.strip()):
        b = b.strip('\n')
        if b.startswith('<picture>'):
            m = re.search(r'alt="([^"]*)"', b)
            out.append('<p><img class="strip" alt="%s" data-l="../readme/strip-light.svg" data-d="../readme/strip-dark.svg"></p>' % html.escape(m.group(1)))
        elif b.startswith('## '):
            out.append('<h2>%s</h2>' % inline(b[3:]))
        elif b.startswith('|'):
            rows = [r for r in b.split('\n') if not re.match(r'^\|\s*-', r)]
            cells = [[c.strip() for c in r.strip().strip('|').split('|')] for r in rows]
            t = '<table><thead><tr>%s</tr></thead><tbody>' % ''.join('<th>%s</th>' % inline(c) for c in cells[0])
            for r in cells[1:]:
                t += '<tr>%s</tr>' % ''.join('<td>%s</td>' % inline(c) for c in r)
            out.append(t + '</tbody></table>')
        elif b.startswith('- '):
            out.append('<ul>%s</ul>' % ''.join('<li>%s</li>' % inline(l[2:]) for l in b.split('\n')))
        else:
            out.append('<p>%s</p>' % inline(b.replace('\n', ' ')))
    return '\n'.join(out)


def main():
    root_md = open(os.path.join(ROOT, 'README.md')).read()
    root_md = re.sub(r'^<!--.*?-->\n', '', root_md)
    m = re.search(r'<picture>.*?</picture>\n\n', root_md, re.S)
    rest = root_md[m.end():]
    rest = rest.replace('readme/ship/strip-', 'readme/strip-')
    variants, md_map = [], {}
    for fid, name in FILMS:
        mod = importlib.import_module('f_' + fid)
        hero = '<img src="readme/%s/hero.svg" width="100%%" alt="%s">\n\n' % (fid, mod.ALT)
        md = hero + rest
        open(os.path.join(ROOT, 'readme', fid, 'README.md'), 'w').write(md)
        md_map[fid] = md
        variants.append(dict(id=fid, name=name, src='../readme/%s/hero.svg' % fid, alt=mod.ALT))
    ship = open(os.path.join(ROOT, 'readme', 'ship', 'README.md')).read()
    md_map['ship'] = ship
    variants.append(dict(id='ship', name='Ship', src='../readme/ship/hero-light.svg', dark='../readme/ship/hero-dark.svg', alt='Nikit Hamal. Ship'))
    open(os.path.join(ROOT, 'readme', 'variants.json'), 'w').write(json.dumps([dict(id=v['id'], name=v['name']) for v in variants], indent=1))
    page = PAGE.replace('__BODY__', body_html(rest)).replace('__VARIANTS__', json.dumps(variants)).replace('__MD__', json.dumps(md_map).replace('</', '<\\/'))
    open(os.path.join(ROOT, 'readme', 'index.html'), 'w').write(page)


PAGE = r'''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>README films | Nikit Hamal</title><meta name="robots" content="noindex">
<style>
:root{--bg:#f6f5f1;--fg:#16161a;--mute:#6a6a72;--line:#dcdad2;--gh:#fff;--ghfg:#1f2328;--ghline:#d1d9e0;--head:#f6f8fa;--link:#0969da;--on:#16161a;--ont:#fff}
[data-theme=dark]{--bg:#0d0d10;--fg:#f2f2f4;--mute:#9a9aa4;--line:#26262c;--gh:#0d1117;--ghfg:#f0f6fc;--ghline:#3d444d;--head:#151b23;--link:#4493f8;--on:#f2f2f4;--ont:#0d0d10}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.5 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
header{display:flex;flex-wrap:wrap;gap:8px;align-items:center;max-width:1012px;margin:0 auto;padding:18px 16px 12px}
nav{display:flex;flex-wrap:wrap;gap:6px;flex:1}
button{font:inherit;font-size:14px;border:1px solid var(--line);background:transparent;color:var(--fg);padding:6px 14px;border-radius:999px;cursor:pointer}
button[aria-pressed=true]{background:var(--on);color:var(--ont);border-color:var(--on)}
button:focus-visible{outline:2px solid var(--link);outline-offset:2px}
main{max-width:1012px;margin:0 auto;padding:0 16px 48px}
.gh{background:var(--gh);color:var(--ghfg);border:1px solid var(--ghline);border-radius:8px;overflow:hidden}
.gh .bar{background:var(--head);border-bottom:1px solid var(--ghline);padding:10px 16px;font-size:13px;font-weight:600}
.gh .doc{padding:24px 32px 32px;font-size:16px;line-height:1.5}
.doc img{max-width:100%;display:block;border-radius:6px}
.doc h2{font-size:1.5em;border-bottom:1px solid var(--ghline);padding-bottom:.3em;margin:24px 0 16px}
.doc a{color:var(--link);text-decoration:none}.doc a:hover{text-decoration:underline}
.doc table{border-collapse:collapse;display:block;overflow:auto}.doc th,.doc td{border:1px solid var(--ghline);padding:6px 13px;text-align:left}.doc tr:nth-child(2n){background:var(--head)}
.doc li{margin:4px 0}.doc p{margin:0 0 16px}
@media(max-width:640px){.gh .doc{padding:16px}}
</style></head><body>
<header><nav id="nav" aria-label="Films"></nav><button id="theme" type="button">Dark</button><button id="copy" type="button">Copy README.md</button></header>
<main><div class="gh"><div class="bar">README.md</div><div class="doc"><p><img id="hero" alt=""></p>__BODY__</div></div></main>
<script>
const V=__VARIANTS__,MD=__MD__,$=s=>document.querySelector(s);
let cur=(location.hash||'').slice(1),dark=matchMedia('(prefers-color-scheme: dark)').matches;
if(!V.find(v=>v.id===cur))cur=V[0].id;
function paint(){document.documentElement.dataset.theme=dark?'dark':'light';$('#theme').textContent=dark?'Light':'Dark';
 const v=V.find(x=>x.id===cur);$('#hero').src=(dark&&v.dark)||v.src;$('#hero').alt=v.alt;
 document.querySelectorAll('.strip').forEach(i=>i.src=dark?i.dataset.d:i.dataset.l);
 $('#nav').innerHTML='';V.forEach(x=>{const b=document.createElement('button');b.type='button';b.textContent=x.name;b.setAttribute('aria-pressed',x.id===cur);b.onclick=()=>{cur=x.id;history.replaceState(0,'','#'+cur);paint()};$('#nav').append(b)})}
$('#theme').onclick=()=>{dark=!dark;paint()};
$('#copy').onclick=async()=>{const b=$('#copy');try{await navigator.clipboard.writeText(MD[cur]);b.textContent='Copied'}catch(e){b.textContent='Select failed'}setTimeout(()=>b.textContent='Copy README.md',1400)};
paint();
</script></body></html>
'''

if __name__ == '__main__':
    main()
