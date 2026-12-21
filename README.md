# Modern Machiavelli app

An installable web app (PWA) for the Modern Machiavelli briefings. Plain HTML, CSS and JavaScript, no build step.
Live since 21 Dec 2026 at https://rickjuliansa-sketch.github.io/modern-machiavelli/ (GitHub Pages from main).

## What is where
- `index.html`, `css/app.css`, `js/app.js` (screens), `js/themes.js` (12 city themes), `lib/` (marked, DOMPurify)
- `papers.json`: the briefings, made by `tools/build_papers.py` from `papers/weekly/*.md`
- `data/`: forecasts, glossary, country files, money trails, sanctions, shadow fleet, news (free articles only), old podcast, world map
- `js/config.js` + `js/backend.js`: optional Firebase backend for the friends leaderboard and alerts (off while `firebase: null`)
- `sw.js`: offline cache. `firebase-messaging-sw.js`: shows alerts. `.github/workflows/notify.yml` + `tools/notify.mjs`: sends the 08:00 alert. `.github/workflows/news.yml` + `tools/fetch_news.py`: collects free-outlet headlines into `data/autonews.json` every 6 hours (readers' own topics search it)

## Adding a new briefing (Wednesday and Sunday)
1. Put the paper in `papers/weekly/` as before. Add a section at the end:
   ```
   ## Two-minute summary
   One-paragraph bottom line.
   - point 1 (five bullets)
   Watch: what to look for next
   Tags: Geopolitics, Money
   Region: Asia
   Countries: CN, US
   ```
   (Or add the same fields to `data/summaries.json`.) A line `**Forecast (logged):** ... Probability N%` is picked up automatically into `data/forecasts.json`; fill in its `due` date.
2. From the repo root run `python3 -I tools/build_papers.py` (reads /mnt/project-files/papers/weekly, writes papers.json).
3. When a forecast resolves, set its `outcome` to 1 (yes) or 0 (no) in `data/forecasts.json`.
4. News: add free-to-read articles only to `data/news.json` (headline, source, date, 2-line summary in our words, link). Never copy articles.
5. Commit and push to main. GitHub Pages redeploys in about a minute, and the push of papers.json sends the "new briefing" alert to everyone who turned alerts on (once per paper).

## Turn on alerts and the leaderboard (needs Rick, free)
Both need a small free backend: Firebase, Spark plan (no card needed). Not set up yet.
1. console.firebase.google.com > Add project > "modern-machiavelli" > turn off Google Analytics > Create.
2. Build > Authentication > Get started > Anonymous > Enable.
3. Build > Firestore Database > Create database > production mode > a European location.
4. Project settings (gear) > General > Your apps > Web (</>) > register "MM app" > copy the config into `js/config.js`.
5. Project settings > Cloud Messaging > Web Push certificates > Generate key pair > copy it into `vapidKey`.
6. Project settings > Service accounts > Generate new private key > save the JSON as the GitHub secret `FIREBASE_SERVICE_ACCOUNT`.
7. Firestore rules: players and push docs writable only by their own anonymous user; players readable by all.
Alerts and installing only work once the app is online over https (GitHub Pages, which needs a public repo Rick creates).
