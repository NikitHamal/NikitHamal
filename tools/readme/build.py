#!/usr/bin/env python3
"""Build the README films.

  python3 build.py                 build every film into readme/<id>/hero.svg
  python3 build.py duel zen        build selected films
  python3 build.py duel --sheet 1.5,4,9   render still frames (needs node + sharp) into .prev/ for review
  python3 build.py --site          regenerate readme/index.html + readme/variants.json + per-film README.md

bamboo and ship are hand-kept (not generated here); everything else lives in f_<id>.py exposing make().
"""
import importlib
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)

FILMS = [
    ('bamboo', 'Bamboo', None, 'Nikit Hamal. A stick swordsman meditates in a moonlit bamboo grove, fights an ambush and a giant, and ends with one clean cut.'),
    ('duel', 'Duel', 'f_duel', 'Nikit Hamal. Two stick swordsmen stare down at sunset, trade blows, and the screen splits on the last cut.'),
    ('warrior', 'Warrior', 'f_warrior', 'Nikit Hamal. A stick warrior with a staff takes on a crew of thugs and a giant, then breaks the screen.'),
    ('zen', 'Zen', 'f_zen', 'Nikit Hamal. A stick figure sits in meditation while distractions swarm, and the watcher dissolves into the night.'),
    ('bug', 'Bug', 'f_bug', 'Nikit Hamal. Bugs eat the README, a stick developer fights them with a keyboard, and ships the fix.'),
    ('rooftop', 'Rooftop', 'f_rooftop', 'Nikit Hamal. A night chase over city rooftops ends with a jump through the screen.'),
    ('ship', 'Ship', None, 'Nikit Hamal. Ship'),
]


def sheet(name, times):
    mod = importlib.import_module(dict((a, c) for a, b, c, d in FILMS)[name])
    out = os.path.join(ROOT, '.prev')
    os.makedirs(out, exist_ok=True)
    files = []
    from engine import FPS
    for t in times:
        film = mod.make()
        fi = min(film.N - 1, int(round(t * FPS)))
        p = os.path.join(out, '%s_%05.2f.svg' % (name, t))
        open(p, 'w').write(film.build([fi]))
        files.append(p)
    subprocess.check_call(['node', os.path.join(HERE, 'preview.mjs'), out] + files)
    pngs = [f.replace('.svg', '.png') for f in files]
    sheet_png = os.path.join(out, '%s_sheet.png' % name)
    subprocess.check_call(['montage'] + pngs + ['-tile', '2x', '-geometry', '+4+4', '-background', '#888', sheet_png])
    for f in files + pngs:
        os.remove(f)
    print(sheet_png)


def build(name):
    mod = importlib.import_module(dict((a, c) for a, b, c, d in FILMS)[name])
    film = mod.make()
    d = os.path.join(ROOT, 'readme', name)
    os.makedirs(d, exist_ok=True)
    svg = film.build()
    with open(os.path.join(d, 'hero.svg'), 'w') as fh:
        fh.write(svg)
    print('%s: %.2f MB, %d frames, %.1fs' % (name, len(svg) / 1e6, film.N, film.T))


BODY = open(os.path.join(ROOT, 'readme', 'bamboo', 'README.md')).read().split('\n', 1)[1] if os.path.exists(os.path.join(ROOT, 'readme', 'bamboo', 'README.md')) else ''


def site():
    body = BODY
    variants = []
    p0 = os.path.join(ROOT, 'readme', 'index.html')
    html0 = open(p0).read()
    md = json.loads(re.search(r'const V=\[.*\],MD=(\{.*\}),\$=s=>', html0).group(1))
    for fid, name, mod, alt in FILMS:
        variants.append({'id': fid, 'name': name})
        if fid == 'ship':
            continue
        md[fid] = '<img src="readme/%s/hero.svg" width="100%%" alt="%s">\n' % (fid, alt) + body
        with open(os.path.join(ROOT, 'readme', fid, 'README.md'), 'w') as fh:
            fh.write(md[fid])
    with open(os.path.join(ROOT, 'readme', 'variants.json'), 'w') as fh:
        json.dump(variants, fh, indent=1)
    p = os.path.join(ROOT, 'readme', 'index.html')
    html = open(p).read()
    V = [{'id': fid, 'name': name, 'src': '../readme/%s/hero%s.svg' % (fid, '-light' if fid == 'ship' else ''), 'alt': alt} for fid, name, mod, alt in FILMS]
    for v in V:
        if v['id'] == 'ship':
            v['dark'] = '../readme/ship/hero-dark.svg'
    html = re.sub(r'const V=\[.*\],MD=\{.*\},\$=s=>', lambda m: 'const V=' + json.dumps(V) + ',MD=' + json.dumps(md) + ',$=s=>', html, count=1)
    open(p, 'w').write(html)


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--site' in args:
        site()
    elif '--sheet' in args:
        i = args.index('--sheet')
        sheet(args[0], [float(x) for x in args[i + 1].split(',')])
    else:
        names = args or [f[0] for f in FILMS if f[2]]
        for n in names:
            build(n)
