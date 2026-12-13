# Humidor Bridge — uploads stopped (Dec 2026)

## What this is

"Humidor Bridge" is an Android app on the shop phone that scans for a
Bluetooth LE temperature/humidity sensor sitting in the humidor, decodes its
broadcast, and periodically uploads readings to the `ttc-humidor` Cloudflare
Worker (KV namespace `TTC_KV`, same account as the other TTC workers). It has
no git repo of its own — this doc is the only record of it.

## Symptom

Shop phone's Humidor Bridge status screen showed:
- Last Successful Upload stuck at Nov 30, 12:30 PM (reported ~Dec 13)
- Live Decode reading frozen — same temp/RH/battery/raw-payload bytes every
  check, with the "Xs ago" age simply counting up in lockstep with the clock
- Queued (undelivered) readings: 0
- Push timer: every attempted push succeeded (208/208)

That combination (0 queued, 100% push success, but no new data in 13 days)
meant the upload pipeline itself was healthy — the phone just wasn't
receiving any new Bluetooth broadcasts from the sensor at all.

## What was ruled out, in order

1. Restarting the app — no change.
2. Granting the app's Bluetooth/location runtime permissions — no change.
   (Confirmed by taking two screenshots ~3 min apart: the decode's "ago"
   value increased by exactly the elapsed wall-clock time, proving nothing
   new was being decoded even with permissions freshly granted.)
3. Toggling Bluetooth off/on (phone reboot) — no change.
4. Confirming the physical sensor had a brand-new battery — no change.
5. Clearing the app's cache and data entirely (full reset: "Nothing decoded
   yet" / "Last Successful Upload: Never") — still nothing decoded after a
   couple of minutes, which ruled out any stuck/zombie app state.

## Root cause

**Bluetooth range.** The phone was simply too far from the physical sensor
during normal use. Walking the phone within a couple of feet of the sensor
produced a fresh decode within ~45 seconds and the first successful upload
in 13 days.

## Fix

Bring the phone within Bluetooth range of the sensor (or vice versa) for
uploads to resume. No code or server-side change was needed — the
`ttc-humidor` Worker, its KV binding, and the app's own push logic were all
working correctly the entire time.

## For next time

If Humidor Bridge stops uploading again, check in this order — most of the
troubleshooting above can be skipped if range is the likely culprit:

1. **Walk the phone right up to the sensor first.** This was the actual
   cause last time and costs nothing to rule in/out.
2. If that doesn't produce a fresh "Live Decode" within ~30-60s, replace the
   sensor's battery.
3. If still nothing, clear the app's cache/data (Android Settings → Apps →
   Humidor Bridge → Storage → Clear cache / Clear storage) to rule out stale
   app state, then re-check from close range.
4. If still nothing at point-blank range with a fresh battery and cleared
   app state, the sensor itself has likely failed (humidors are humid —
   corrosion is a plausible failure mode) and needs replacing.
5. Re-granting permissions / toggling Bluetooth / disabling battery
   optimization are worth trying but were not the cause last time — don't
   assume they're the fix without also checking range.

Longer-term, consider permanently relocating either the phone (if it has a
fixed spot) or the sensor so they're reliably within range of each other,
so this doesn't recur.
