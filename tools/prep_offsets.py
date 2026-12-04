"""Offset lessons from the real Volve daily drilling reports (DDR)."""
import csv, json, re, collections
R = list(csv.DictReader(open('data/ddr_activities.csv')))
CL = [('pack', 'Pack-off / tight hole', r'pack.?off|tight|sticky|stuck'),
      ('over', 'Overpull', r'overpull|over pull'),
      ('ecd', 'High ECD', r'ecd\s*(>|above|increas|high)|increas\w* ecd|high ecd'),
      ('loss', 'Mud losses', r'mud loss|losses|lost circulation|loss rate'),
      ('sig', 'MWD signal', r'(lost|loss of|no) signal|signal loss')]
NAME = {'F-12': 'CND-12', 'F-14': 'CND-14', 'F-15': 'CND-15S', 'F-4': 'CND-04', 'F-5': 'CND-05', 'F-7': 'CND-07', 'F-9': 'CND-09', 'F-15 A': 'CND-15A'}
TARGET, CUT = 'F-15 A', '2008-12-15'          # planning CND-15A's 17½" section; offsets = reports written before it
LO, HI = 1000, 2000
# reject statements of absence and non-drilling operations (wellhead landing tests, casing handling, plugs, swab tests)
NEG = (r"\bno (overpull|tight|losses|obstruction|excessive|swabbing)|without (overpull|losses)|no tight spots|overpull test|landing string|landed|"
       r"wellhead|\bWH\b|EZSV|conveyer|\bPRS\b|without applying overpull|casing elevator|derrick|upper cup|swabbed the well|pilot hole|\btongs?\b|\bCART\b")
ev = []
for r in R:
    w = r['wellbore']
    if w not in NAME: continue
    try: md = float(r['md_m'])
    except ValueError: continue
    if not (LO <= md <= HI): continue
    if w == TARGET and not ('2008-12-15' <= r['start'][:10] <= '2008-12-22'): continue
    if w != TARGET and r['start'][:10] >= CUT: continue
    c0 = r['comment']
    if re.search(NEG, c0, re.I): continue
    for k, n, p in CL:
        if re.search(p, c0, re.I):
            c = re.sub(r'\s+', ' ', r['comment']).strip()
            ev.append({'w': NAME[w], 'v': w, 'md': md, 'k': k, 'd': r['start'][:10], 'x': c[:260] + ('…' if len(c) > 260 else '')})
            break
ev.sort(key=lambda e: (e['w'], e['md']))
cnt = collections.Counter((e['w'], e['k']) for e in ev)
for (w, k), n in sorted(cnt.items()): print(w, k, n)
json.dump({'classes': [{'k': k, 'n': n} for k, n, _ in CL], 'target': NAME[TARGET], 'cut': CUT, 'lo': LO, 'hi': HI, 'events': ev},
          open('backend/drilling_watch/tests/data/offsets.json', 'w'), separators=(',', ':'))
print(len(ev))
