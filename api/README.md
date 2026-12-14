# Cóndor Drilling Watch · Alerts API (v1, read-only)

This is the contract another app needs to read Cóndor's alerts and link back to them.
It is written for two readers: a person building that app, and the AI assistant helping them.
Everything below is served as static files by GitHub Pages: there is no server, no login and no key.

> Cóndor Energy is a **fictional operator**. The well data is real and public, from Equinor's Volve field
> (Equinor Open Data Licence). The well names `CND-12` and `CND-14` are Cóndor's own names, not the official ones.

## Base URL

```
https://agomez227.github.io/condor-drilling-ops-center/
```

## Endpoints

| Method | Path | Returns |
|---|---|---|
| GET | `api/index.json` | The list of wells that have alerts, with the URL of each well's file |
| GET | `api/alerts/{well}.json` | Every alert of one well, oldest first (for example `api/alerts/CND-14.json`) |
| Browser link | `index.html#{alert_id}` | Opens Cóndor on that alert (for example `#CND-14-20080512-0051`) |

Any other path returns HTTP 404. Wells available today: `CND-12`, `CND-14`.

## `api/index.json`

```json
{
  "api": "Cóndor Drilling Watch · alerts (read-only)",
  "operator": "Cóndor Energy (fictional operator, real public well data)",
  "time_reference": "rig local time (UTC+2), minute resolution",
  "depth_reference": "measured depth (MD), metres",
  "wells": [
    { "well": "CND-12", "alerts": 14, "url": "https://agomez227.github.io/condor-drilling-ops-center/api/alerts/CND-12.json" },
    { "well": "CND-14", "alerts": 2,  "url": "https://agomez227.github.io/condor-drilling-ops-center/api/alerts/CND-14.json" }
  ]
}
```

## `api/alerts/{well}.json`

```json
{
  "well": "CND-14",
  "ecd_limit_sg": 1.25,
  "time_reference": "rig local time (UTC+2), minute resolution",
  "depth_reference": "measured depth (MD), metres",
  "count": 2,
  "alerts": [
    {
      "id": "CND-14-20080512-0051",
      "type": "ECD_FORECAST",
      "time": "2008-05-12T00:51",
      "hole_depth_m": 1223.62,
      "bit_depth_m": 1223.62,
      "ecd_sg": 1.2435,
      "eta_min": 16,
      "open_in_condor": "https://agomez227.github.io/condor-drilling-ops-center/#CND-14-20080512-0051"
    }
  ]
}
```

### Well fields

| Field | Type | Meaning |
|---|---|---|
| `well` | string | Cóndor's well name |
| `ecd_limit_sg` | number | ECD limit used by the rules for this well, in specific gravity (sg) |
| `time_reference` | string | How to read `time` |
| `depth_reference` | string | How to read the depth fields |
| `count` | integer | Number of alerts in `alerts` |
| `alerts` | array | The alerts, oldest first |

### Alert fields

| Field | Type | Always present | Meaning |
|---|---|---|---|
| `id` | string | yes | Unique id: `{well}-{YYYYMMDD}-{HHMM}`, with `-2`, `-3`… added if two alerts share a minute |
| `type` | string | yes | One of the types below |
| `time` | string | yes | `YYYY-MM-DDTHH:MM`, rig local time (UTC+2), **no time zone suffix** |
| `hole_depth_m` | number or null | yes | Hole depth at that minute, metres MD |
| `bit_depth_m` | number or null | yes | Bit depth at that minute, metres MD. Differs from hole depth when the bit is off bottom |
| `ecd_sg` | number | ECD types only | Smoothed ECD at that minute, sg |
| `rise` | number | `ECD_RISING` | ECD rise over the last 20 minutes, sg |
| `eta_min` | integer | `ECD_FORECAST` | Minutes until the trend reaches the limit |
| `since` | string | `DOWNHOLE_SIGNAL_LOST` | Time the downhole data stopped arriving, same format as `time` |
| `open_in_condor` | string | yes | Link that opens Cóndor on this alert |

### Alert types

| Type | Meaning |
|---|---|
| `ECD_FORECAST` | Watch: ECD is still below the limit, but its trend reaches it within 20 minutes |
| `ECD_RISING` | Alert: ECD is above the limit and still rising |
| `ECD_CLEARED` | ECD went back below the limit |
| `DOWNHOLE_SIGNAL_LOST` | Downhole (MWD) data stopped arriving while the pumps are on |
| `DOWNHOLE_SIGNAL_RESTORED` | Downhole data is arriving again |

## Things to get right

- **Units.** Depths in this API are **metres**. Cóndor's screen shows feet by default (US units). 1 ft = 0.3048 m.
- **Time.** `time` has no time zone. It is rig local time, UTC+2. Convert before comparing with data in UTC.
- **Depth reference.** Depths are measured depth (MD). Before matching them with another source, check that both use the same reference point.
- **Null depths.** A depth can be `null` if the rig sent no value that minute. Do not treat it as zero.
- **Well names.** `CND-12` and `CND-14` are not official well names. Matching them to another source's names is up to the consuming app.
- **Read-only.** There is no way to write to this API.

## Calling it from an app

GitHub Pages allows reading these files from any website. In a browser:

```js
const BASE = 'https://agomez227.github.io/condor-drilling-ops-center/';
const index = await (await fetch(BASE + 'api/index.json')).json();
const well = await (await fetch(BASE + 'api/alerts/CND-14.json')).json();
for (const a of well.alerts) console.log(a.type, a.time, a.hole_depth_m, a.open_in_condor);
```

In Python:

```python
import requests
BASE = 'https://agomez227.github.io/condor-drilling-ops-center/'
well = requests.get(BASE + 'api/alerts/CND-14.json', timeout=10).json()
```

## Linking back to Cóndor

Use `open_in_condor` as is, or build `BASE + '#' + id`. Cóndor opens the tab that shows that well
(Strive for `CND-14`, Ignite for `CND-12`), moves the replay to that minute, pauses it and shows the alert card.
An id Cóndor does not recognise leaves the page as it normally opens.

## Where the alerts come from

`tools/build_api.py` runs the same rules as the Corva Dev Center app (`backend/drilling_watch/rules.py`)
over the replays the web page shows, and writes these files. Rerun it after any change to the rules or the data.

## For AI assistants helping to build a consuming app

- Treat this file as the contract. Do not invent fields, endpoints, parameters or well names that are not listed here.
- If something you need is not in this API, say so instead of assuming it exists.
- Convert units and time explicitly, and show the user where you did it.
- There is no authentication, pagination or query parameter: each file is fetched whole.

## Versioning

This is v1. Fields may be added later; existing fields will not change meaning or units within v1.
