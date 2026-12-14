"""Build the read-only alerts API that other apps can call (served by GitHub Pages under /api/).

Runs the same rules as the Corva app (backend/drilling_watch/rules.py) over the replays the web app
shows, and writes one JSON file per well. Each alert carries the hole and bit depth at the moment it
fired, which is what another app needs to place it on a depth-indexed log, plus a link back to Cóndor.

Usage (from the repo root):  python tools/build_api.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend' / 'drilling_watch'))
import rules  # noqa: E402

SITE = 'https://agomez227.github.io/condor-drilling-ops-center/'
# The replays shown in the web app: scene key -> (well, ECD limit in sg, alert types shown in that tab)
SCENES = {
    'S': ('CND-14', 1.25, r'^ECD_'),
    'I': ('CND-12', 1.40, r'^DOWNHOLE_'),
}


def load_data():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    start = html.index('const DATA=') + len('const DATA=')
    end = html.index(';</script>', start)
    return json.loads(html[start:end])


def build():
    data = load_data()
    out_dir = ROOT / 'api' / 'alerts'
    out_dir.mkdir(parents=True, exist_ok=True)
    wells = {}
    for key, (well, limit, types) in SCENES.items():
        rows = data[key]
        by_t = {r['t']: r for r in rows}
        for ev in rules.run_scene(rows, limit):
            if not re.match(types, ev['type']):
                continue
            r = by_t[ev['t']]
            day, hhmm = ev['t'][:10].replace('-', ''), ev['t'][11:].replace(':', '')
            a = {'id': f'{well}-{day}-{hhmm}', 'type': ev['type'], 'time': ev['t'],
                 'hole_depth_m': r.get('hole'), 'bit_depth_m': r.get('bit')}
            for k in ('ecd', 'rise', 'eta', 'since'):
                if k in ev:
                    a[{'ecd': 'ecd_sg', 'eta': 'eta_min'}.get(k, k)] = ev[k]
            a['open_in_condor'] = SITE + '#' + a['id']
            wells.setdefault(well, {'limit': limit, 'alerts': []})['alerts'].append(a)

    index = {
        'api': 'Cóndor Drilling Watch · alerts (read-only)',
        'operator': 'Cóndor Energy (fictional operator, real public well data)',
        'time_reference': 'rig local time (UTC+2), minute resolution',
        'depth_reference': 'measured depth (MD), metres',
        'wells': [],
    }
    for well, w in sorted(wells.items()):
        w['alerts'].sort(key=lambda a: a['time'])
        seen = {}
        for a in w['alerts']:            # keep ids unique if two alerts share a minute
            n = seen.get(a['id'], 0)
            seen[a['id']] = n + 1
            if n:
                a['id'] += f'-{n + 1}'
                a['open_in_condor'] = SITE + '#' + a['id']
        doc = {'well': well, 'ecd_limit_sg': w['limit'], 'time_reference': index['time_reference'],
               'depth_reference': index['depth_reference'], 'count': len(w['alerts']), 'alerts': w['alerts']}
        (out_dir / f'{well}.json').write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        index['wells'].append({'well': well, 'alerts': len(w['alerts']), 'url': SITE + f'api/alerts/{well}.json'})
    (ROOT / 'api' / 'index.json').write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return index


if __name__ == '__main__':
    print(json.dumps(build(), ensure_ascii=False, indent=2))
