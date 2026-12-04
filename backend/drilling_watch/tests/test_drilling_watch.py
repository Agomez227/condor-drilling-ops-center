"""Tests run the real app handler (via Corva's app_runner) on real Volve F-12 data,
represented as Cóndor well CND-12. Times are rig local time.
"""
import calendar
import itertools
from datetime import datetime
from unittest import mock

from corva import StreamTimeEvent, StreamTimeRecord
from corva.configuration import SETTINGS
from corva.service.cache_sdk import UserRedisSdk

import rules
from lambda_function import CH, lambda_handler


def to_records(rows):
    recs = []
    for r in rows:
        ts = calendar.timegm(datetime.strptime(r['t'], '%Y-%m-%dT%H:%M').timetuple())
        data = {CH['hole']: r['hole'], CH['bit']: r['bit'], CH['flow']: r['flow']}
        if r.get('ecd') is not None: data[CH['ecd']] = r['ecd']
        if r.get('gr') is not None: data[CH['gr']] = r['gr']
        recs.append(StreamTimeRecord(timestamp=ts, data=data))
    return recs


_asset_ids = itertools.count(1000)


def run_in_batches(app_runner, rows, size=30, limit=None):
    """Feed the stream in 30-record batches, like Corva does, so state must survive in the cache."""
    out = []
    recs = to_records(rows)
    asset_id = next(_asset_ids)
    # one cache per well, like the platform (app_runner's default cache name is shared by all tests)
    cache = UserRedisSdk(hash_name=f'condor.drilling-watch/{asset_id}', redis_dsn=SETTINGS.CACHE_URL, use_fakes=True)
    if limit is not None:
        cache.set('ecd_limit', str(limit))   # the section limit, set per well
    with mock.patch('corva.Api.insert_data', return_value={}) as ins:
        for i in range(0, len(recs), size):
            out += app_runner(lambda_handler, StreamTimeEvent(asset_id=asset_id, company_id=1, records=recs[i:i + size]), cache=cache)
    return out, ins


def types_at(alerts):
    return [(a['data']['type'], a['data']['t'][11:]) for a in alerts]


def test_ecd_alert_matches_the_rigs_daily_report(app_runner, scene):
    alerts, ins = run_in_batches(app_runner, scene('S'))
    got = [x for x in types_at(alerts) if x[0] in ('ECD_RISING', 'ECD_CLEARED')]
    # Daily report: 02:15 "increasing ECD > 1,40 ... circulated"; 05:00 "increased flow ... due to increasing ECD > 1,40";
    # 07:00 "circulated hole clean".
    # Replay starts 23:30 so the detector has its 20-min trend history before the first episode.
    assert got == [('ECD_RISING', '01:45'), ('ECD_CLEARED', '03:21'), ('ECD_RISING', '05:05'), ('ECD_CLEARED', '07:54')]
    assert ins.call_count >= 1 and ins.call_args.args[:2] == ('condor', 'drilling-alerts')


def test_signal_loss_matches_the_rigs_daily_report(app_runner, scene):
    alerts, _ = run_in_batches(app_runner, scene('I'))
    lost = [a['data'] for a in alerts if a['data']['type'] == 'DOWNHOLE_SIGNAL_LOST']
    # Daily report 04:15 block: "Lost signal from MWD tool on connection ... reduced pump rate to keep tool in sync"
    assert lost[0]['since'][11:] == '04:23' and lost[0]['t'][11:] == '04:27'
    restored = [a['data'] for a in alerts if a['data']['type'] == 'DOWNHOLE_SIGNAL_RESTORED']
    assert restored[0]['t'][11:] == '04:41'
    # Daily report 07:15: "Reamed ... while MWD had signal loss"
    assert any(l['t'][11:] == '07:15' for l in lost)


def test_streaming_equals_batch(app_runner, scene):
    """State kept in the Corva cache between invocations gives the same answer as one pass."""
    for name, limit in (('S', None), ('I', None), ('S14', 1.25)):
        alerts, _ = run_in_batches(app_runner, scene(name), size=7, limit=limit)
        batch = rules.run_scene(scene(name), limit or rules.ECD_LIMIT)
        strip = lambda d: {k: v for k, v in d.items() if k not in ('bit_depth', 'hole_depth')}
        assert [strip(a['data']) for a in alerts] == batch


def test_no_alert_when_ecd_is_flat_below_limit(app_runner):
    rows = [{'t': f'2026-01-01T00:{m:02d}', 'hole': 1000, 'bit': 1000, 'flow': 3000, 'ecd': 1.38, 'gr': 50} for m in range(60)]
    alerts, ins = run_in_batches(app_runner, rows)
    assert alerts == [] and ins.call_count == 0


def test_no_signal_alert_when_pumps_are_off(app_runner):
    rows = [{'t': f'2026-01-01T00:{m:02d}', 'hole': 1000, 'bit': 1000, 'flow': 0, 'ecd': None, 'gr': None} for m in range(30)]
    alerts, _ = run_in_batches(app_runner, rows)
    assert alerts == []


def test_ecd_forecast_watch_tier(app_runner, scene):
    """WATCH tier: the trend reaches the limit within 20 min while ECD is still below it.
    Real F-12 replay: 01:34 (crossed 01:36, crew action logged 02:15), 04:18 (crossed 05:05, crew action 05:00),
    and 23:54, which did NOT cross within the hour — kept on purpose: a forecast is a heads-up, not an alarm."""
    alerts, _ = run_in_batches(app_runner, scene('S'))
    fc = [(a['data']['t'][11:], a['data']['eta']) for a in alerts if a['data']['type'] == 'ECD_FORECAST']
    assert [t for t, _ in fc] == ['23:54', '01:34', '04:18']
    assert all(0 < eta <= 20 for _, eta in fc)


def test_drilling_f14_watch_before_the_crew_reamed(app_runner, scene):
    """Strive scene: real Volve F-14 drilling 17½" ahead (hole 1,127 → 1,238 m MD), limit 1.25 sg —
    the value the crew named in the daily report: 01:30 "Reamed full stand due to increasing ECD 1,22 => 1,25 sg".
    Smoothed ECD peaks at 1.2485, just under the limit, so no red alert: the WATCH tier fires at 00:51,
    39 min before the logged reaming. 23:10 is a watch that eased by itself on a connection — kept on purpose."""
    rows = scene('S14')
    assert rows[-1]['hole'] - rows[0]['hole'] > 100          # drilling ahead, not tripping
    alerts, _ = run_in_batches(app_runner, rows, limit=1.25)
    got = [(a['data']['type'], a['data']['t'][11:]) for a in alerts]
    assert got == [('ECD_FORECAST', '23:10'), ('ECD_FORECAST', '00:51')]
