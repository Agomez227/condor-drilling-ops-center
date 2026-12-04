"""Cóndor Drilling Watch — detection rules.

Single source of truth for the alert logic. The web replay (web/app.js) mirrors these
rules 1:1 and tests/test_rules_parity.py checks that both produce the same alerts.
"""
from statistics import median

ECD_LIMIT = 1.40        # sg — default ECD limit; each well/section passes the limit its engineers agreed
ECD_WIN = 10            # min — rolling median window
ECD_SLOPE_WIN = 20      # min — look-back for "is it rising?"
ECD_SLOPE_MIN = 0.002   # sg  — minimum rise over the look-back
ECD_CLEAR = 0.005       # sg  — hysteresis below the limit to clear
COOLDOWN = 60           # min — no repeated alert inside this window
SIG_FLOW_MIN = 1000     # L/min — pumps on
SIG_LOST_MIN = 5        # min without downhole samples while pumping
SIG_BACK_MIN = 2        # min of samples to call the signal restored
FC_WIN = 20             # min — trend window for the ECD forecast
FC_HORIZON = 20         # min — warn if the trend reaches the limit within this horizon
FC_HOLD = 3             # min — the projection must hold this long (avoids one-minute spikes)


class EcdDetector:
    """ECD above limit AND rising (rolling median), with hysteresis and cooldown."""

    def __init__(self, state=None, limit=ECD_LIMIT):
        s = state or {}
        self.limit = limit
        self.buf = s.get('buf', [])          # last ECD_WIN+ECD_SLOPE_WIN smoothed-input values (None allowed)
        self.active = s.get('active', False)
        self.n = s.get('n', 0)
        self.last = s.get('last', -10**9)

    def state(self):
        return {'buf': self.buf, 'active': self.active, 'n': self.n, 'last': self.last}

    def _smooth(self, end):
        v = [x for x in self.buf[max(0, end - ECD_WIN + 1):end + 1] if x is not None]
        return median(v) if len(v) >= 3 else None

    def step(self, t, ecd):
        self.buf.append(ecd)
        self.buf = self.buf[-(ECD_WIN + ECD_SLOPE_WIN):]
        i = self.n; self.n += 1
        end = len(self.buf) - 1
        s = self._smooth(end)
        p = self._smooth(end - ECD_SLOPE_WIN) if i >= ECD_SLOPE_WIN else None
        if s is None:
            return None
        if not self.active and s > self.limit and p is not None and s - p > ECD_SLOPE_MIN and i - self.last >= COOLDOWN:
            self.active, self.last = True, i
            return {'type': 'ECD_RISING', 't': t, 'ecd': round(s, 4), 'rise': round(s - p, 4)}
        if self.active and s < self.limit - ECD_CLEAR:
            self.active = False
            return {'type': 'ECD_CLEARED', 't': t, 'ecd': round(s, 4)}
        return None


class SignalDetector:
    """Downhole (MWD) data stops arriving while surface data shows pumps on."""

    def __init__(self, state=None):
        s = state or {}
        self.lost = s.get('lost', False); self.quiet = s.get('quiet', 0); self.back = s.get('back', 0)
        self.since = s.get('since')

    def state(self):
        return {'lost': self.lost, 'quiet': self.quiet, 'back': self.back, 'since': self.since}

    def step(self, t, downhole_present, flow):
        pumping = (flow or 0) > SIG_FLOW_MIN
        if not downhole_present and pumping:
            if self.quiet == 0: self.since = t
            self.quiet += 1
        elif downhole_present:
            self.quiet = 0
        if not self.lost and self.quiet >= SIG_LOST_MIN:
            self.lost, self.back = True, 0
            return {'type': 'DOWNHOLE_SIGNAL_LOST', 't': t, 'since': self.since}
        if self.lost:
            self.back = self.back + 1 if downhole_present else 0
            if self.back >= SIG_BACK_MIN:
                self.lost = False
                return {'type': 'DOWNHOLE_SIGNAL_RESTORED', 't': t}
        return None


class ForecastDetector:
    """WATCH tier: smoothed ECD is still below the limit but its 20-min trend reaches it within 20 min.
    A heads-up, not an alarm — see tests/data/forecast_backtest.json for its measured quality."""

    def __init__(self, state=None, limit=ECD_LIMIT):
        s = state or {}
        self.limit = limit
        self.buf = s.get('buf', [])        # last FC_WIN smoothed values (None allowed)
        self.raw = s.get('raw', [])        # last ECD_WIN raw values
        self.run = s.get('run', 0); self.armed = s.get('armed', True); self.n = s.get('n', 0); self.last = s.get('last', -10**9)

    def state(self):
        return {'buf': self.buf, 'raw': self.raw, 'run': self.run, 'armed': self.armed, 'n': self.n, 'last': self.last}

    def step(self, t, ecd):
        self.raw = (self.raw + [ecd])[-ECD_WIN:]
        v = [x for x in self.raw if x is not None]
        s = median(v) if len(v) >= 3 else None
        self.buf = (self.buf + [s])[-FC_WIN:]
        i = self.n; self.n += 1
        pts = [(k, x) for k, x in enumerate(self.buf) if x is not None]
        if s is None or len(pts) < 8:
            self.run = 0
            return None
        mx = sum(k for k, _ in pts) / len(pts); my = sum(x for _, x in pts) / len(pts)
        sxx = sum((k - mx) ** 2 for k, _ in pts)
        b = sum((k - mx) * (x - my) for k, x in pts) / sxx if sxx else 0.0
        if s < self.limit - ECD_CLEAR:
            self.armed = True
        ok = s < self.limit and b > 0 and (self.limit - s) / b <= FC_HORIZON
        self.run = self.run + 1 if ok else 0
        if self.run >= FC_HOLD and self.armed and i - self.last >= COOLDOWN:
            self.armed, self.last = False, i
            return {'type': 'ECD_FORECAST', 't': t, 'ecd': round(s, 4), 'eta': round((self.limit - s) / b)}
        return None


def run_scene(rows, limit=ECD_LIMIT):
    """Batch helper: run the detectors over minute rows (used by tests and parity check)."""
    f, e, s, out = ForecastDetector(limit=limit), EcdDetector(limit=limit), SignalDetector(), []
    for r in rows:
        for ev in (f.step(r['t'], r.get('ecd')), e.step(r['t'], r.get('ecd')), s.step(r['t'], r.get('ecd') is not None or r.get('gr') is not None, r.get('flow'))):
            if ev: out.append(ev)
    return out
