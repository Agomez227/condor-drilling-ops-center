# Cóndor Energy · Drilling Ops Center

**Live demo:** open `index.html`, or the GitHub Pages link of this repository.

A drilling engineer's take on Corva's **RISE** values. Four decisions I made in the field (Respect, Ignite, Strive, Empower) are turned into a small real-time drilling app, built on **Corva's public Python SDK** and tested on **real well data**.

> Cóndor Energy is a **fictional** operator. The well data is public and real, from Equinor's **Volve** field (North Sea), used to illustrate situations similar to the ones I lived in the field. This is a prototype built with the help of AI (Claude). It is **not deployed on Corva** and **not affiliated with Corva or Equinor**.

## What's inside

| Tab | Field story | What the app does |
|---|---|---|
| **R** · Respect | A client asked for restricted logs | Client data view: share by data type; restricted data only through an approval request |
| **I** · Ignite | A "lost" MWD signal that was a surface problem | Signal Watch: flags downhole data lost while surface data keeps arriving |
| **S** · Strive | Rising ECD while drilling, caught early | ECD Early Warning: a *watch* when ECD trends toward the limit, an *alert* when it crosses and keeps rising |
| **E** · Empower | Lessons from an offset well | Offset Lessons: turns offset daily reports into a pre-spud checklist |

Each tab shows three layers: **① my decision in the field → ② the rule, written as a Corva SDK app → ③ the test on real data.**

## Repository layout

```
index.html                     Self-contained web app (what GitHub Pages serves)
backend/drilling_watch/        Corva Dev Center stream app (Python, corva-sdk)
  lambda_function.py           @stream handler: runs the detectors, writes to the drilling-alerts dataset
  rules.py                     ECD early warning, ECD forecast (watch tier), MWD signal watch
  backtest_forecast.py         Backtest of the watch tier on 8 Volve wells
  tests/                       pytest suite (10 tests), incl. Python ↔ JavaScript rule parity
web/                           Source of the web app (rules.js mirrors rules.py 1:1)
tools/                         Scripts used to prepare minute-level replays from the Volve files
```

## Alerts API (read-only) and deep links

Other apps can read Cóndor's alerts and link back to them. Both are static files served by GitHub Pages. **Full specification, for people and AI assistants: [`api/README.md`](api/README.md).**

| What | Where |
|---|---|
| List of wells | `api/index.json` |
| Alerts of one well | `api/alerts/<well>.json` (for example `api/alerts/CND-14.json`) |
| Open an alert in Cóndor | `index.html#<alert id>` (for example `#CND-14-20080512-0051`) |

Each alert carries its type, time (rig local time, UTC+2), the hole and bit depth at that minute (metres MD) and its link back. The files are produced by `tools/build_api.py`, which runs the same rules as the Corva app (`backend/drilling_watch/rules.py`) over the replays shown in the web app.

## Run the tests

```bash
cd backend/drilling_watch
pip install -r requirements.txt pytest
pytest -q          # the parity test also needs Node.js
```

## Honest notes

- The ECD forecast is shown as a **watch**, not an alarm. In a backtest on 8 wells, it caught about 7 of 10 limit crossings, but only about 1 in 3 forecasts was followed by a crossing. With a client, I would calibrate it with their own limits and data.
- In the Strive scene, the 1.25 sg line is an **illustrative reference** taken from the rig's daily report, not a confirmed operating limit.
- `tools/` and `web/build.py` expect the Volve source files in a local `data/` folder. They are not included here.

## Data licence

Volve historical data: **Equinor ASA, ExxonMobil Exploration & Production Norway AS and Bayerngas Norge AS**, made available under the Equinor Open Data Licence. See the [Volve data licence](https://www.equinor.com/energy/volve-data-sharing). The data is provided "as is" and may contain errors and omissions.

---
Alejandra Patiño · Drilling engineer
