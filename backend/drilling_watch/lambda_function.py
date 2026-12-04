"""Cóndor Drilling Watch — Corva Dev Center stream app (time-based).

Reads real-time drilling records (corva#wits), keeps a short rolling state in the
app cache, runs the ECD and downhole-signal detectors, and writes alerts to the
company dataset condor#drilling-alerts.
"""
import json
from datetime import datetime, timezone

from corva import Api, Cache, Logger, StreamTimeEvent, stream

from rules import ECD_LIMIT, EcdDetector, ForecastDetector, SignalDetector

PROVIDER, DATASET = 'condor', 'drilling-alerts'
# corva#wits fields used by this app. ECD / gamma / flow names vary by rig feed,
# so they are mapped here (configurable per asset in a production version).
CH = {'hole': 'hole_depth', 'bit': 'bit_depth', 'flow': 'mud_flow_in', 'ecd': 'ecd', 'gr': 'gamma_ray'}


def _minute(ts):
    return datetime.fromtimestamp(ts, tz=timezone.utc).strftime('%Y-%m-%dT%H:%M')


@stream
def lambda_handler(event: StreamTimeEvent, api: Api, cache: Cache):
    state = json.loads(cache.get('state') or '{}')
    # ECD limit for this well's current section, as agreed with the operator's engineers (set per asset).
    limit = float(cache.get('ecd_limit') or ECD_LIMIT)
    fc_det = ForecastDetector(state.get('fc'), limit=limit)
    ecd_det = EcdDetector(state.get('ecd'), limit=limit)
    sig_det = SignalDetector(state.get('sig'))
    alerts = []
    for rec in event.records:
        d, t = rec.data, _minute(rec.timestamp)
        ecd, gr = d.get(CH['ecd']), d.get(CH['gr'])
        for ev in (fc_det.step(t, ecd), ecd_det.step(t, ecd), sig_det.step(t, ecd is not None or gr is not None, d.get(CH['flow']))):
            if ev:
                ev.update(bit_depth=d.get(CH['bit']), hole_depth=d.get(CH['hole']))
                alerts.append({'asset_id': event.asset_id, 'company_id': event.company_id,
                               'timestamp': rec.timestamp, 'version': 1, 'data': ev})
    cache.set('state', json.dumps({'fc': fc_det.state(), 'ecd': ecd_det.state(), 'sig': sig_det.state()}))
    if alerts:
        api.insert_data(PROVIDER, DATASET, alerts)
        Logger.info(f'{len(alerts)} alert(s): ' + ', '.join(a["data"]["type"] + '@' + a["data"]["t"] for a in alerts))
    return alerts
