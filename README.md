# Hevy Atlas — your training, mapped

A data-visualization companion for [Hevy](https://www.hevyapp.com/) that turns a
workout history into three maps a lifter can read in ten seconds:

1. **Consistency map** — a 26-week calendar heatmap of training days, shaded by
   tonnage. Travel weeks, deloads and streaks are impossible to hide.
2. **Muscle balance ledger** — hard sets per muscle group per week (last 4
   weeks) plotted against the commonly used 10–20 set landmark band, with the
   under- and over-trained groups called out in plain language.
3. **Progression atlas** — estimated-1RM (Epley) small multiples for your most
   trained lifts, with the change between your first and latest sessions.

Plus tonnage share by muscle group and a recent-sessions table. Every number is
computed deterministically from the workout data — no model, no vibes.

Built for **Hevy Labs** (first edition), main category: **Best Data
Visualization**.

## Try it

- **Demo mode** loads instantly with 26 weeks of realistic sample training —
  no account needed. Open `index.html` in a browser, or serve the folder:
  `python3 -m http.server 8000` then visit `http://localhost:8000`.
- **Your data**: paste a Hevy personal API key (Hevy Pro, from
  developers.hevy.com) and press Connect. The key is used only in this browser
  tab to call `GET https://api.hevyapp.com/v1/workouts` (paginated,
  pageSize 10). It is never stored, logged or sent anywhere else.

## How it works

Vanilla HTML/CSS/JS, zero dependencies, zero build step. Workouts are mapped to
muscle groups via a built-in exercise table with a keyword fallback for custom
exercises. Warm-up sets are excluded from the set ledger. Estimated 1RM uses
the Epley formula on the best set of each session.

## Roadmap to the judged build

Per Hevy Labs rules, judges test with their own Hevy accounts, so the
submission build connects through an **OAuth app** (scopes: `read-workout`,
`read-exercise`) created in the Hevy Developer Portal — free during the
competition, works for up to 10 accounts before review. The API-key mode above
is the personal-use path; both read the same `/v1/workouts` endpoint and feed
the same renderer.

## Privacy

Read-only. Nothing is written back to Hevy. No analytics, no tracking, no
server-side storage of workout data.
