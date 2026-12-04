"""Inline data, rules, app and logo into one self-contained dist/index.html."""
import base64, json, pathlib, re, subprocess, sys
W = pathlib.Path(__file__).parent; ROOT = W.parent
B = ROOT / 'backend' / 'drilling_watch'
res = subprocess.run([sys.executable, '-m', 'pytest', '-v', '-p', 'no:warnings', '--no-header', 'tests'], cwd=B, capture_output=True, text=True)
m = re.search(r'(\d+) passed', res.stdout); failed = re.search(r'(\d+) failed', res.stdout)
assert m and not failed, res.stdout[-800:]
tests = f'{m.group(1)}/{m.group(1)} passed'
log = '$ pytest -v tests/\n' + '\n'.join(l for l in res.stdout.splitlines() if l.strip() and not l.startswith('cachedir') and not l.startswith('rootdir') and not l.startswith('configfile') and not l.startswith('plugins'))
src = {'lambda': (B / 'lambda_function.py').read_text(), 'rules': (B / 'rules.py').read_text(), 'tests': log}
data = {k: json.load(open(B / 'tests' / 'data' / f'scene_{f}.json')) for k, f in (('S', 'S14'), ('I', 'I'), ('S12', 'S'))}
offsets = json.load(open(B / 'tests' / 'data' / 'offsets.json'))
for rows in data.values():
    for r in rows:
        for k, v in list(r.items()):
            if isinstance(v, float): r[k] = round(v, 4 if k == 'ecd' else 2)

# ---- business impact figures, computed from the real data (see README for method) ----
sys.path.insert(0, str(B)); import rules as _rules, csv as _csv, re as _re
from datetime import datetime as _dt
def _impact():
    # Strive (F-14 drilling, limit 1.25 sg from the DDR): last WATCH before the crew reamed, lead time,
    # and logged off-bottom time (ream + shaker problems) until drilling resumed — all from the real DDR.
    fc = [e for e in _rules.run_scene(data['S'], 1.25) if e['type'] == 'ECD_FORECAST']
    D14 = [r for r in _csv.DictReader(open('data/ddr_activities.csv')) if r['wellbore'] == 'F-14']
    ream = next(r for r in D14 if r['comment'].startswith('Reamed full stand due to increase'))
    resume = next(r for r in D14 if r['start'] >= ream['end'] and r['comment'].startswith('Continued drilling'))
    t_ream = _dt.fromisoformat(ream['start'][:19]); watch = [e['t'] for e in fc if _dt.fromisoformat(e['t']) < t_ream][-1]
    lead = int((t_ream - _dt.fromisoformat(watch)).total_seconds() // 60)
    s_off = (_dt.fromisoformat(resume['start'][:19]) - t_ream).total_seconds() / 3600
    # Ignite: minutes without downhole data while pumping (the app's own signal windows)
    I = data['I']; ev = _rules.run_scene(I); idx = {r['t']: k for k, r in enumerate(I)}; win, st = [], None
    for e in ev:
        if e['type'] == 'DOWNHOLE_SIGNAL_LOST': st = e['since']
        if e['type'] == 'DOWNHOLE_SIGNAL_RESTORED' and st: win.append(idx[e['t']] - idx[st]); st = None
    # Empower: logged hours of trouble activities at 1,240-1,560 m (offsets vs. next well)
    D = list(_csv.DictReader(open('data/ddr_activities.csv')))
    key = {(r['wellbore'], r['md_m'], _re.sub(r'\s+', ' ', r['comment']).strip()[:80]): r for r in D}
    def hrs(e):
        for (w, md, c), r in key.items():
            if w == e['v'] and md and abs(float(md) - e['md']) < .01 and c == e['x'][:80]:
                return (_dt.fromisoformat(r['end'][:19]) - _dt.fromisoformat(r['start'][:19])).total_seconds() / 3600
        return 0
    zone = [e for e in offsets['events'] if 1240 <= e['md'] <= 1560]
    off_h = sum(hrs(e) for e in zone if e['w'] != offsets['target']); tgt_h = sum(hrs(e) for e in zone if e['w'] == offsets['target'])
    off_w = sorted({e['w'] for e in zone if e['w'] != offsets['target']})
    return {'S': {'watch': watch[11:16], 'lead': lead, 'ream': ream['start'][11:16], 'off_h': round(s_off, 2)},
            'I': {'blind_min': sum(win), 'episodes': len(win), 'window_h': round(len(I) / 60, 1), 'pct': round(100 * sum(win) / len(I))},
            'E': {'off_h': round(off_h, 1), 'tgt_h': round(tgt_h, 1), 'wells': off_w}}
impact = _impact(); print('impact', impact)

WELLS = [('CND-04', 'F-4', '#3ccf91'), ('CND-05', 'F-5', '#3ccf91'), ('CND-07', 'F-7', '#3ccf91'), ('CND-09A', 'F-9 A', '#3ccf91'),
         ('CND-12', 'F-12', '#f43f5e'), ('CND-14', 'F-14', '#f2a33a'), ('CND-15S', 'F-15 S', '#3ccf91'), ('CND-15A', 'F-15 A', '#3ccf91')]
wells = ''.join(f'<div class="well{" on" if n == "CND-14" else ""}" data-n="{n}"><div>{n}<div class="s">Volve {v} · {"Llanos" if i % 2 == 0 else "Magdalena M."}</div></div><span class="dot" style="background:{c}"></span></div>' for i, (n, v, c) in enumerate(WELLS))
h = (W / 'index.html').read_text()
for k, v in {'/*LOGO*/': base64.b64encode((W / 'logo.png').read_bytes()).decode(), '/*TESTS*/': tests, '/*WELLS*/': wells,
             '/*SRC*/': json.dumps(src).replace('</', '<\\/'), '/*DATA*/': json.dumps({**data, 'O': offsets, 'IMP': impact, 'BT': json.load(open(B / 'tests' / 'data' / 'forecast_backtest.json'))['summary']}, separators=(',', ':')).replace('</', '<\\/'), '/*RULES*/': (W / 'rules.js').read_text(), '/*I18N*/': (W / 'i18n.js').read_text(), '/*APP*/': (W / 'app.js').read_text()}.items():
    h = h.replace(k, v)
(W / 'dist').mkdir(exist_ok=True); (W / 'dist' / 'index.html').write_text(h)
print('built', len(h) // 1024, 'KB ·', tests)
