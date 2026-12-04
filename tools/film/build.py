"""python3 build.py [--sheet] id ...  -> readme/<id>/hero.svg (and a contact sheet for review)"""
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
FILMS = ['bamboo', 'zen', 'duel', 'bug', 'warrior', 'rooftop']

if __name__ == '__main__':
    args = sys.argv[1:]
    sheet = '--sheet' in args
    ids = [a for a in args if not a.startswith('--')] or FILMS
    for fid in ids:
        mod = importlib.import_module('f_' + fid)
        F = mod.make()
        if sheet:
            from fx import contact_sheet
            lo, hi = 0.0, None
            for a in args:
                if a.startswith('--t='):
                    lo, hi = [float(x) for x in a[4:].split(',')]
            n = 12
            for a in args:
                if a.startswith('--n='):
                    n = int(a[4:])
            print(contact_sheet(F, '/home/user/sandbox/NikitHamal/.sheets/%s_%d.png' % (fid, __import__('time').time() % 100000), n, 4, lo, hi))
        else:
            d = os.path.join(ROOT, 'readme', fid)
            os.makedirs(d, exist_ok=True)
            size, D, N, warns = F.build(os.path.join(d, 'hero.svg'))
            print(fid, '%.0fKB' % (size / 1024), '%.1fs' % D, N, 'frames', 'facing warnings:', warns[:8])
