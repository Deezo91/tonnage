# DeezoFit

Workout and food log. Plain HTML, CSS and JavaScript with no build step and no accounts.

- `js/exercises.js` exercise library and starter routines
- `js/foods.js` built-in foods and the calorie plan
- `js/label.js` turns the text of a nutrition label into numbers · `ocr/` reads the text from a photo, on the device
- `js/core.js` units, PRs, set order, calculators, CSV (no DOM; tested)
- `js/more.js` 693 extra exercises, from the public-domain [Free Exercise DB](https://github.com/yuhonas/free-exercise-db)
- `js/guide.js` recognises exercises by name; rep ranges and next steps for new ones (no DOM; tested)
- `js/program.js` training plans: styles, exercise choice, weekly weights, interval timers (no DOM; tested)
- `js/coach.js` workout and weekly reviews, stall detection, next targets (no DOM; tested)
- `js/store.js` saving (journal, IndexedDB, optional mirror inside Claude)
- `img/` gym pictures, rendered for this app
- `js/app.js` screens · `sw.js` offline cache (raise `V` on every release)

Run: `npx serve .` · Test: `node --test tests/*.test.js`

Install on a phone: put this folder on any HTTPS static host (Netlify Drop, GitHub Pages, Cloudflare Pages),
open the address on the phone, then Share > Add to Home Screen (iPhone) or menu > Install app (Android).
