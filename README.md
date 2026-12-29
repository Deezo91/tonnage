# Tonnage

Workout log. Plain HTML, CSS and JavaScript with no build step and no accounts.

- `js/exercises.js` exercise library and starter routines
- `js/core.js` units, PRs, set order, calculators, CSV (no DOM; tested)
- `js/store.js` saving (journal, IndexedDB, optional mirror inside Claude)
- `js/app.js` screens · `sw.js` offline cache (raise `V` on every release)

Run: `npx serve .` · Test: `node --test tests/core.test.js`

Install on a phone: put this folder on any HTTPS static host (Netlify Drop, GitHub Pages, Cloudflare Pages),
open the address on the phone, then Share > Add to Home Screen (iPhone) or menu > Install app (Android).
