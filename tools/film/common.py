"""Shared building blocks for the films."""
import math
import random

from engine import W, H, FPS, f, f2, EASE
from fx import burst, ring, sparks, dust, flash, Type

NAME = 'NIKIT HAMAL'
ROLE = 'ANDROID  /  DJANGO  /  SVELTEKIT'


def hit(film, t, x, y, col='#fff', big=1.0, spark='#ffd45a', shake=.5, seed=None, ang=None, fl=0.0, spread=360):
    """Impact: star burst, ring, sparks, camera kick."""
    seed = seed if seed is not None else int(t * 100) + int(x)
    film.add(burst(x, y, t, col, 60 * big, 9, .26, seed), 90)
    film.add(ring(x, y, t, 110 * big, col, .4, 4), 89)
    film.add(sparks(x, y, t, int(14 * big), 560 * big, spark, .55, ang=ang, spread=spread, seed=seed), 91)
    if shake:
        film.cam.bump(t, .3 + .1 * big, tr=shake)
    if fl:
        film.post(flash(t, .14, '#fff', fl))


def land(film, t, x, y, col='#6f6a5f', big=1.0, shake=.0, seed=None):
    film.add(dust(x, y, t, int(9 * big), col, .8, 80 * big, 24, 15 * big, seed or int(x + t * 10)), 20)
    if shake:
        film.cam.bump(t, .3, tr=shake)


def screen_cut(film, t_cut, ang, cx, cy, dur=1.1, line='#fff', hold=.0):
    """The screen is sliced along a line; both halves of the frozen last frame slide away, revealing the live scene."""
    a = math.radians(ang)
    d = (math.cos(a), math.sin(a))
    n = (-d[1], d[0])
    R = 850
    state = {}
    key = 'cut%d' % int(t_cut * 100)

    for sg, nm in ((1, 'a'), (-1, 'b')):
        film.defs.append('<clipPath id="%s%s"><rect x="%s" y="%s" width="1900" height="950"/></clipPath>' % (key, nm, f(cx - 950), f(cy if sg == 1 else cy - 950)))

    def fl(s, content, i):
        if s < t_cut - .12:
            return content
        if s < t_cut:
            u = (s - (t_cut - .12)) / .12
            x0, y0 = cx - d[0] * 1300 * u, cy - d[1] * 1300 * u
            x1, y1 = cx + d[0] * 1300 * u, cy + d[1] * 1300 * u
            return content + '<path d="M%s %sL%s %s" stroke="%s" stroke-width="4" stroke-linecap="round"/>' % (f(x0), f(y0), f(x1), f(y1), line)
        t = s - t_cut
        if t > dur:
            return content
        if 'snap' not in state:
            state['snap'] = 1
            film.defs.append('<g id="%s_s">%s</g>' % (key, film.snapshot(t_cut - .01)))
        u = t / dur
        dist = 6 * min(1, t / .12) + 900 * u ** 2.6
        o = content
        for sg, nm in ((1, 'a'), (-1, 'b')):
            o += '<g transform="translate(%s %s) rotate(%s %s %s)"><g clip-path="url(#%s%s)"><g transform="rotate(%s %s %s)"><use href="#%s_s" xlink:href="#%s_s"/></g></g></g>' % (
                f(n[0] * dist * sg), f(n[1] * dist * sg), f(ang), f(cx), f(cy), key, nm, f(-ang), f(cx), f(cy), key, key)
        if u < .25:
            o += '<path d="M%s %sL%s %s" stroke="%s" stroke-width="%s" stroke-linecap="round" opacity="%s"/>' % (
                f(cx - d[0] * 1500), f(cy - d[1] * 1500), f(cx + d[0] * 1500), f(cy + d[1] * 1500), line, f(6 * (1 - u * 4) + 1), f2(1 - u * 4))
        return o
    film.filter(fl)


def end_card(film, t0, cx, cy, fg='#f4f1e8', accent='#d6403a', style='slice', size=92, role_size=15, hold_to=None, role_col=None, y_role=None):
    """NAME and ROLE reveal. Styles: slice, drop, type, zoom, rise."""
    ty = Type(film, NAME, size, track=.012)
    ry = Type(film, ROLE, role_size, font='inter-700', track=.09, cap=.72)
    ro = y_role if y_role is not None else cy + size * .74
    n = len(ty.glyphs)
    rng = random.Random(9)
    rj = [rng.uniform(-1, 1) for _ in range(n)]

    def fn(t):
        u = t - t0
        if u < 0:
            return ''
        def per(i):
            k = max(0.0, min(1.0, (u - i * .045) / .5))
            if style == 'slice':
                k2 = EASE['out5'](k)
                return dict(o=k2 * 0 + (1 if k > 0 else 0), x=0, y=0)
            if style == 'drop':
                e = EASE['bounce'](k)
                return dict(y=-(1 - e) * 300, o=1 if k > 0 else 0, r=(1 - e) * rj[i] * 25)
            if style == 'zoom':
                e = EASE['out5'](k)
                return dict(sx=1 + (1 - e) * 4, sy=1 + (1 - e) * 4, o=e)
            if style == 'type':
                return dict(o=1 if u > i * .07 else 0, y=0)
            return dict(y=(1 - EASE['out5'](k)) * 46, o=EASE['out'](k))
        o = ty.draw(cx, cy, fg, per)
        if style == 'slice':
            o = ''
            for sgn in (1, -1):
                key = 'sl%d_%d' % (int(t0 * 10), sgn)
                if key not in film.__dict__:
                    film.__dict__[key] = 1
                    film.defs.append('<clipPath id="%s"><rect x="0" y="%s" width="%d" height="%s"/></clipPath>' % (key, f(cy - size if sgn == 1 else cy), W, f(size)))
                def per2(i, sgn=sgn):
                    k = max(0.0, min(1.0, (u - i * .04) / .45))
                    e = EASE['out5'](k)
                    return dict(x=sgn * (1 - e) * 160 * (1 if i % 2 else -1), o=1 if k > 0 else 0)
                o += '<g clip-path="url(#%s)">%s</g>' % (key, ty.draw(cx, cy, fg, per2))
        # underline bar and role
        k2 = max(0.0, min(1.0, (u - .9) / .5))
        if k2 > 0:
            wbar = ty.width * EASE['out5'](k2)
            o += '<rect x="%s" y="%s" width="%s" height="4" fill="%s"/>' % (f(cx - wbar / 2), f(cy + size * .44), f(wbar), accent)
        k3 = max(0.0, min(1.0, (u - 1.25) / .5))
        if k3 > 0:
            o += ry.draw(cx, ro, role_col or fg, per=lambda i: dict(o=k3, y=(1 - k3) * 10))
        return o
    film.add(fn, 250, p=None)
