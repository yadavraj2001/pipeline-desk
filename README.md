# Pipeline Desk

A small, local-first sales workspace for tracking inbound leads, next actions and deal value. It answers one practical question: **which customers should I follow up with today?**

## Try it

Requires Node.js 20+ and a modern browser. No libraries, account, database, or API keys.

```sh
npm start
```

Open **http://127.0.0.1:4173**. The demo starts with five fictional deals and dates relative to the day the browser first loads it.

1. Click **Due now**. The list includes today's and overdue follow-ups for open deals only.
2. Edit a demo lead and change its stage to **Won**. Check that it leaves the due queue and its value moves into the won total.
3. Add your own fictional lead and refresh. It persists in the same browser.

Dashboard totals are for the whole pipeline; lane counts reflect the current filters. Rupee amounts are entered in whole INR. Dates are calendar dates in the browser's local timezone, not UTC cutoffs. No messages are sent from the app.

## Design

- `pipeline.mjs`: pure validation, follow-up rules, filtering, rollups and versioned storage decoding.
- `app.mjs`: DOM, form state and persistence. Text input is displayed as text and never inserted as HTML.
- `index.html` and `styles.css`: responsive pipeline and a keyboard-accessible native edit dialog.
- `serve.mjs`: optional dependency-free development server with an allowlist of served files.

```sh
npm test
```

Tests cover date boundaries, invalid inputs, closed-stage exclusion, filtered rolls, stage totals and persisted data validation.

**Limits:** Portfolio demo, not customer-record software. Data is stored in localStorage and can be lost when site data is cleared. There is no sync, backup, account security, contact automation, or multi-user collaboration. Use fictional data only. The app was developed with AI assistance; the code and tests are intended to be easy to read, run and explain.
