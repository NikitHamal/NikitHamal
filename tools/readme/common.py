"""Shared helpers for the README animation generator.

Everything is SMIL only (no CSS animation, no scripts, no web fonts) so GitHub
renders it inside <img>, and so the preview harness can scrub time.
"""
import math

SANS = "'Segoe UI','Helvetica Neue',Helvetica,Arial,sans-serif"
HEAVY = "'Arial Black','Helvetica Neue',Impact,Arial,sans-serif"
SERIF = "Georgia,'Times New Roman',serif"
MONO = "'SFMono-Regular',Menlo,Consolas,'Liberation Mono',monospace"

EASE = {
    'io': '0.4 0 0.2 1',
    'out': '0.16 1 0.3 1',
    'in': '0.7 0 0.84 0',
    'lin': '0 0 1 1',
    'soft': '0.45 0.05 0.55 0.95',
}


def f(n):
    s = ('%.2f' % n).rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def ft(x):
    x = max(0.0, min(1.0, x))
    return ('%.4f' % x).rstrip('0').rstrip('.') if x not in (0, 1) else str(int(x))


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def _norm(kf, D):
    kf = [tuple(k) for k in kf]
    if kf[0][0] > 0:
        kf.insert(0, (0, kf[0][1]))
    if kf[-1][0] < D:
        kf.append((D, kf[-1][1]))
    return kf


def A(attr, kf, D, ease='io', tt=None, extra=''):
    """Looping keyframe animation over a master cycle of D seconds.

    kf: [(t, value[, ease])]; ease applies to the segment that ends at t.
    tt: if given, emits animateTransform of that type.
    """
    kf = _norm(kf, D)
    times = ';'.join(ft(k[0] / D) for k in kf)
    vals = ';'.join(str(k[1]) for k in kf)
    sp = []
    for i in range(1, len(kf)):
        e = kf[i][2] if len(kf[i]) > 2 else ease
        sp.append(EASE.get(e, e))
    allin = all(s == EASE['lin'] for s in sp)
    mode = 'calcMode="linear"' if allin else 'calcMode="spline" keySplines="%s"' % ';'.join(sp)
    common = 'dur="%ss" repeatCount="indefinite" keyTimes="%s" values="%s" %s %s' % (f(D), times, vals, mode, extra)
    if tt:
        return '<animateTransform attributeName="transform" type="%s" %s/>' % (tt, common)
    return '<animate attributeName="%s" %s/>' % (attr, common)


def AD(attr, kf, D, tt=None):
    """Discrete animation. kf: [(t, value)] each value holds until the next t."""
    kf = _norm(kf, D)
    kf = kf[:-1] if len(kf) > 1 and kf[-1][0] >= D and kf[-2][0] < D else kf
    times = ';'.join(ft(k[0] / D) for k in kf)
    vals = ';'.join(str(k[1]) for k in kf)
    common = 'dur="%ss" repeatCount="indefinite" calcMode="discrete" keyTimes="%s" values="%s"' % (f(D), times, vals)
    if tt:
        return '<animateTransform attributeName="transform" type="%s" %s/>' % (tt, common)
    return '<animate attributeName="%s" %s/>' % (attr, common)


def windows(spans, D, fade=0.4, hi=1, lo=0):
    """Opacity keyframes: visible during each (t_in, t_out) span."""
    kf = [(0, lo)]
    for a, b in spans:
        a = max(a, 0.001)
        if a - fade > kf[-1][0]:
            kf.append((a - fade, lo))
        kf.append((a, hi))
        kf.append((b, hi))
        kf.append((min(b + fade, D - 0.001), lo))
    kf.append((D, lo))
    return kf


def svg(w, h, body, defs='', title='', desc=''):
    t = '<title>%s</title>' % esc(title) if title else ''
    d = '<desc>%s</desc>' % esc(desc) if desc else ''
    return ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
            'viewBox="0 0 %d %d" width="%d" height="%d" role="img">%s%s<defs>%s</defs>%s</svg>\n'
            % (w, h, w, h, t, d, defs, body))


# ---------------------------------------------------------------- wordmark
# Monoline display letters on a 4 x 6 grid. Same shape on every platform.
GLYPHS = {
    'A': [[(0, 6), (2, 0), (4, 6)], [(0.7, 4.2), (3.3, 4.2)]],
    'B': [[(0, 6), (0, 0), (2.4, 0), (3.6, 0.8), (3.6, 2.2), (2.4, 3), (0, 3)], [(2.4, 3), (3.9, 3.9), (3.9, 5.2), (2.6, 6), (0, 6)]],
    'C': [[(4, 0.8), (3, 0), (1, 0), (0, 1), (0, 5), (1, 6), (3, 6), (4, 5.2)]],
    'D': [[(0, 0), (0, 6), (2, 6), (4, 4.6), (4, 1.4), (2, 0), (0, 0)]],
    'E': [[(4, 0), (0, 0), (0, 6), (4, 6)], [(0, 3), (3, 3)]],
    'H': [[(0, 0), (0, 6)], [(4, 0), (4, 6)], [(0, 3), (4, 3)]],
    'I': [[(2, 0), (2, 6)], [(0.8, 0), (3.2, 0)], [(0.8, 6), (3.2, 6)]],
    'K': [[(0, 0), (0, 6)], [(4, 0), (0, 3.6)], [(1.3, 2.5), (4, 6)]],
    'L': [[(0, 0), (0, 6), (4, 6)]],
    'M': [[(0, 6), (0, 0), (2, 4), (4, 0), (4, 6)]],
    'N': [[(0, 6), (0, 0), (4, 6), (4, 0)]],
    'O': [[(1, 0), (3, 0), (4, 1), (4, 5), (3, 6), (1, 6), (0, 5), (0, 1), (1, 0)]],
    'S': [[(4, 0.9), (3, 0), (1, 0), (0, 1), (0, 2.2), (1, 3), (3, 3), (4, 3.8), (4, 5), (3, 6), (1, 6), (0, 5.1)]],
    'T': [[(0, 0), (4, 0)], [(2, 0), (2, 6)]],
    'Y': [[(0, 0), (2, 3.2), (4, 0)], [(2, 3.2), (2, 6)]],
    ' ': [],
}


def wordmark_width(text, h, gap=1.5):
    s = h / 6.0
    return sum((4 if c != ' ' else 2.2) + gap for c in text) * s - gap * s


def wordmark(text, x, y, h, color, sw, gap=1.5, anchor='start', draw=None, cap='round', opacity=None):
    """Return (svg_fragment, width). y is the baseline. draw=(D, t0, dur, stagger, erase_t, erase_dur)."""
    s = h / 6.0
    w = wordmark_width(text, h, gap)
    if anchor == 'middle':
        x -= w / 2
    elif anchor == 'end':
        x -= w
    out = []
    cx = x
    idx = 0
    for c in text:
        if c == ' ':
            cx += (2.2 + gap) * s
            continue
        for stroke in GLYPHS[c]:
            pts = ' '.join('%s,%s' % (f(cx + px * s), f(y - h + py * s)) for px, py in stroke)
            d = 'M' + pts.replace(' ', ' L')
            anim = ''
            if draw:
                D, t0, dur, stag, et, ed = draw
                a = t0 + idx * stag
                kf = [(0, 1), (a, 1), (a + dur, 0)]
                if et is not None:
                    kf += [(et + idx * stag * 0.4, 0), (et + idx * stag * 0.4 + ed, 1)]
                anim = A('stroke-dashoffset', kf, D, ease='io')
                anim += A('opacity', [(0, 0), (max(a - 0.01, 0.001), 0), (a, 1)] + ([(et + idx * stag * 0.4 + ed, 1), (et + idx * stag * 0.4 + ed + 0.01, 0)] if et is not None else []), D, ease='lin')
            out.append('<path d="%s" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="%s">%s</path>' % (d, '1' if draw else '0', anim))
        idx += 1
        cx += (4 + gap) * s
    g = '<g fill="none" stroke="%s" stroke-width="%s" stroke-linecap="%s" stroke-linejoin="round"%s>%s</g>' % (
        color, f(sw), cap, (' opacity="%s"' % opacity) if opacity else '', ''.join(out))
    return g, w


# ---------------------------------------------------------------- shapes
def smooth_closed(points):
    """Closed Catmull-Rom spline through points as a cubic Bezier path."""
    n = len(points)
    d = 'M%s,%s' % (f(points[0][0]), f(points[0][1]))
    for i in range(n):
        p0, p1, p2, p3 = points[(i - 1) % n], points[i], points[(i + 1) % n], points[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += 'C%s,%s %s,%s %s,%s' % (f(c1[0]), f(c1[1]), f(c2[0]), f(c2[1]), f(p2[0]), f(p2[1]))
    return d + 'Z'


def polar_path(fn, cx, cy, r, n=48, rot=0):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n + rot
        rr = r * fn(a)
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return smooth_closed(pts)


# ---------------------------------------------------------------- strip
SKILLS = ['Kotlin', 'Jetpack Compose', 'Material 3', 'Django', 'Python', 'SvelteKit', 'Firebase', 'Flutter',
          'TypeScript', 'JavaScript', 'Tailwind', 'MySQL', 'Redis', 'Git']


def text_w(t, fs, k=0.56):
    return len(t) * fs * k


def marquee(items, D, speed_dir=-1, gap=0, y=0):
    """items: list of (width, fragment_at_x0). Returns group that scrolls one full loop in D seconds."""
    total = sum(w + gap for w, _ in items)
    x = 0
    frags = []
    for w, fr in items:
        frags.append('<g transform="translate(%s,0)">%s</g>' % (f(x), fr))
        x += w + gap
    one = ''.join(frags)
    g = '<g>%s<g transform="translate(%s,0)">%s</g>%s</g>' % (
        one, f(total), one, A('transform', [(0, '0 0'), (D, '%s 0' % f(speed_dir * total))], D, ease='lin', tt='translate'))
    return g, total
