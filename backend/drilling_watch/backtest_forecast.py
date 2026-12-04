"""Backtest of the ECD forecast (WATCH tier) on every Volve time log with ECD.

The section limit differs per well/section (different mud weights), so each section uses its own
"unusually high" level — the 95th percentile of its smoothed ECD — as the limit. We then count:
  * hits      — forecasts followed by a real crossing within 60 min
  * caught    — crossings that had a forecast in the 60 min before
  * lead time — minutes from forecast to crossing
Usage: python backtest_forecast.py /path/to/volve_time_csvs  → writes tests/data/forecast_backtest.json
"""
import csv, glob, json, os, statistics as st, sys
import rules

def section(path):
    rows = []
    for r in csv.DictReader(open(path)):
        try: x = float(r['ECD']) if r['ECD'] else None
        except ValueError: x = None
        rows.append((r['INDEX'][:16], x if x is not None and 1.0 <= x <= 2.2 else None))
    return rows

def smooth(rows):
    out = []
    for i in range(len(rows)):
        v = [x for _, x in rows[max(0, i - rules.ECD_WIN + 1):i + 1] if x is not None]
        out.append(st.median(v) if len(v) >= 3 else None)
    return out

def run(path):
    rows = section(path)
    if sum(1 for _, x in rows if x is not None) < 600: return None
    sm = smooth(rows); vals = sorted(v for v in sm if v is not None)
    rules.ECD_LIMIT = vals[int(.95 * len(vals))]
    det, fires = rules.ForecastDetector(), []
    for i, (t, x) in enumerate(rows):
        if det.step(t, x): fires.append(i)
    cross = [i for i in range(1, len(sm)) if sm[i] is not None and sm[i - 1] is not None and sm[i - 1] < rules.ECD_LIMIT <= sm[i]]
    leads = []
    for f in fires:
        c = [k for k in cross if 0 <= k - f <= 60]
        if c: leads.append(c[0] - f)
    caught = sum(1 for c in cross if any(0 <= c - f <= 60 for f in fires))
    return {'file': os.path.basename(path), 'limit': round(rules.ECD_LIMIT, 3), 'forecasts': len(fires), 'hits': len(leads),
            'crossings': len(cross), 'caught': caught, 'hours': round(sum(v is not None for v in sm) / 60, 1), 'leads': leads}

if __name__ == '__main__':
    base = rules.ECD_LIMIT
    res = [r for f in sorted(glob.glob(os.path.join(sys.argv[1], '*__time__*.csv'))) if not os.path.basename(f).startswith('HIRES') for r in [run(f)] if r]
    rules.ECD_LIMIT = base
    T = lambda k: sum(r[k] for r in res); leads = [l for r in res for l in r['leads']]
    summary = {'sections': len(res), 'wells': len({r['file'].split('__')[0] for r in res}), 'hours': round(T('hours')),
               'forecasts': T('forecasts'), 'hits': T('hits'), 'precision': round(T('hits') / T('forecasts'), 2),
               'crossings': T('crossings'), 'caught': T('caught'), 'recall': round(T('caught') / T('crossings'), 2),
               'per_day': round(T('forecasts') / T('hours') * 24, 1), 'lead_median_min': st.median(leads)}
    json.dump({'summary': summary, 'sections': res}, open(os.path.join(os.path.dirname(__file__), 'tests', 'data', 'forecast_backtest.json'), 'w'), indent=1)
    print(json.dumps(summary))
