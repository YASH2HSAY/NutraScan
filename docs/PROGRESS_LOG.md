# Scanwise: Progress Log

A running record of everything built, learned and decided. Each entry later becomes material for the final report (Implementation, Testing, Results, Limitations).

**Status legend:** [ ] not started, [~] in progress, [x] done

---

## Project summary

Scanwise is a web app (installable on a phone as a PWA, also usable on a laptop) that scans a packaged-food barcode, or looks a product up by name, and returns a 0 to 5 health rating personalised to the user's health needs. A rule-based scoring engine produces the rating, so it is auditable and explainable. If a product is not in the database, the user can photograph the label, have it read by in-browser OCR, check the values, and still get a rating.

## Key decisions (with reasons)

| # | Decision | Reason |
|---|----------|--------|
| 1 | The score is calculated by deterministic rules, never by an AI model | Auditable, reproducible, defensible in a viva. AI may only extract, estimate or explain |
| 2 | Stack: React (Vite), Node + Express, MongoDB Atlas, Mongoose | Agreed project plan |
| 3 | Data source: Open Food Facts, cached in our own database | Free and open; the cache makes repeat lookups fast and tolerates outages |
| 4 | Missing nutrition values are stored as `null`, never `0` | "No data" must not be scored or shown as "zero sugar" |
| 5 | Internal score 0 to 100, displayed as 0.0 to 5.0 (rounded down) | Keeps fine detail for comparison; rounding down means the number always agrees with the band |
| 6 | Safety is fail-safe: missing allergen data gives a warning, never "ok" | A false alarm costs a second look at the label; a false all-clear could harm |
| 7 | Free label reading (Tesseract.js in the browser) instead of a paid vision API | No cost, and the photo never leaves the device. Accuracy is lower, so the user always checks the values |
| 8 | bcryptjs instead of bcrypt | Same algorithm, pure JavaScript, avoids Windows build problems |
| 9 | ML model and AI-written explanations postponed | Time priority is evaluation and deployment. Listed as future work |

## Timeline

| Day | Focus | Status |
|-----|-------|--------|
| 1 | HTTP/REST, Git, Express server, product proxy endpoint | [x] |
| 2 | Middleware, env vars, MongoDB, caching, scoring module, tests | [x] |
| 3 | Authentication, profile, history, personalised product route | [x] |
| 4 | Security hardening, React frontend, design system | [x] |
| 5 | Camera scanning, not-found flow, label photo reading | [x] |
| 6 | Plain-language insights, search, home page | [x] |
| 7 | Evaluation scripts and results | [ ] |
| 8 | Deployment, installable app, real-phone test | [ ] |
| 9 | README, demo video, report, citations, viva preparation | [ ] |

---

## Day-by-day log

### Day 0: Planning
- Defined the concept, scoring logic, architecture and plan. Built an early front-end prototype (single HTML file) tested only with a mock product.
- **Report material:** problem statement, initial requirements.

### Day 1: Server foundations
**Concepts learned:** client/server, HTTP methods and status codes, JSON, REST, route parameters, async/await and Promises, input validation (regular expressions), try/catch, Git.
**Built:** Express server; `GET /api/product/:barcode` proxying Open Food Facts, with validation (400), not found (404) and upstream failure (502).
**Problems and fixes:**
1. Empty `server.js`: the file had not been saved (Length 0 in `dir`).
2. `${PORT}` printed literally: single quotes were used instead of backticks (template literal).
3. Every product returned 404: a missing `await` before `response.json()`, so `data` was a Promise and `data.status` was undefined.
**Tests:** Coca-Cola and Nutella return product JSON; a 3-digit barcode returns 400; an unknown barcode returns 404.
**Report material:** system design (request flow), implementation (API design, error handling), testing (status code cases).

### Day 2: Environment, database, caching, scoring and safety
**Concepts learned:** middleware, environment variables (dotenv), MongoDB document database, Mongoose schema and model, unique index, normalising third-party data, caching, request timeouts, pure functions, unit testing with Jest, data-driven rules, fail-safe design.
**Built:**
- nodemon, dotenv with a `.env` file kept out of Git, MongoDB Atlas free cluster and Mongoose connection.
- Product model and normaliser (about 15 fields in our own format).
- Cache-first product route with an 8 second timeout on Open Food Facts calls.
- `scoring/generalScore.js`: Nutri-Score base, NOVA adjustment, additives (capped at -10), organic bonus; fallbacks (estimate from nutrition, NOVA only) with a confidence level.
- `scoring/personalScore.js`: rules for diabetes, hypertension, heart health and weight loss, stored as data. Missing nutrient data is reported as "unchecked", never guessed.
- `scoring/safetyCheck.js`: allergens, traces and vegetarian status; levels ok, warning, avoid.
- `scoring/rate.js`: combines the three; an "avoid" result forces the score to 0.
**Improvement after evaluation:** the first version gave Coca-Cola and Nutella the same score, because both are Nutri-Score E and NOVA 4. The base score now uses the numeric Nutri-Score points (2023 algorithm) to place a product inside its letter's range, with separate ranges for drinks. The letter always wins, and missing points fall back to the fixed letter value.
**Measurements (evaluation data):** Coca-Cola, first request (Open Food Facts) 3,180 ms; cached request 63 ms (about 50 times faster). To repeat 20 times and report the mean.
**Problems and fixes:** `npm install` showed only a thick progress bar (a PowerShell display issue, fixed with `npm config set progress false`); `npm audit` warnings handled with the safe `npm audit fix`, never `--force`; two tests failed after a helper default changed (test data had no grade, so the function correctly returned null), so the tests were fixed, not the function.
**Report material:** scoring methodology, system design (cache flow), testing, evaluation (cache timing), limitations, ethics (fail-safe design).

### Day 3: Authentication, profile and history
**Concepts learned:** hashing versus encryption, bcrypt (salt, deliberate slowness, cost factor), JWT (signed, not encrypted; the secret stays on the server), authentication versus authorization, protected and optional-auth middleware, Router, mass assignment, input whitelisting, compound indexes.
**Built:**
- User model (email, password hash, health profile) and ScanHistory model (a snapshot of what the user saw, indexed by user and date).
- `POST /api/auth/signup` and `/login` (bcryptjs, JWT valid for 7 days, the same error message for a wrong email or a wrong password).
- `requireAuth` and `optionalAuth` middleware.
- `GET` and `PUT /api/profile` with every field validated; `GET /api/history` taking the user id from the verified token, never from the URL.
- The product route personalises from the saved profile and records history. The temporary query-string profile was removed, so health data no longer travels in URLs.
**Design decisions:** an invalid token on the product route returns 401 instead of silently falling back to anonymous, so a user never believes an allergy profile is protecting them when it is not.
**Security:** `npm audit` found two production vulnerabilities (body-parser, qs); fixed with the safe `npm audit fix`, then re-audited and re-tested.
**Report material:** security chapter (hashing, JWT, access control), ethics (sensitive health data).

### Day 4: Security hardening, React frontend and design
**Concepts learned:** helmet, CORS, rate limiting, request size limits, React components, props, state (`useState`), effects (`useEffect`), React Router, Context, controlled forms, CSS variables, media queries, mobile-first design.
**Built:**
- `helmet`, an origin allow-list for CORS, a 10 KB body limit, a general rate limit (300 per 15 minutes) and a strict one for login and signup (20 per 15 minutes). Verified: repeated wrong logins return 401 and then 429.
- `Cache-Control: no-store` on all API responses, because ratings depend on who is logged in.
- React app with Vite: login and signup, auth context (token kept in localStorage; an expired token logs the user out automatically), My health page (tappable chips), History page, result card.
- Design system: warm white and blue palette, light and dark mode (automatic, with a manual toggle), phone-first layout with a bottom bar and a raised Scan button that becomes a floating button on wide screens.
- Rating shown as 0.0 to 5.0 (rounded down, so it always agrees with the band); the 0 to 100 score is kept in "Technical details".
**Problems and fixes:** "Failed to fetch" was the server not running; a stray `:` caused a build error in `History.jsx`; a CSS specificity bug misplaced the Scan icon (fixed by raising the selector's specificity); the camera went black in development because React's double-run shared one video element (fixed by giving each run its own).
**Report material:** security (rate limiting, CORS), usability and design rationale, limitations (token in localStorage can be read by injected scripts; an httpOnly cookie is the safer alternative).

### Day 5: Scanning, not-found flow and label photo reading
**Concepts learned:** camera access (`getUserMedia`, secure origins), barcode decoding (ZXing), cleanup functions in effects, server-side validation of user-entered data, OCR, parsing unstructured text.
**Built:**
- Camera barcode scanner (EAN-13, EAN-8, UPC) that starts only when the user chooses to scan, with a typed-barcode option.
- Open Food Facts placeholder records with no data are treated as "not found" (and previously cached empty records are discarded).
- Not-found flow: the user enters label values (or photographs the label) and gets a rating from `POST /api/custom-rate`. Every value is validated (ranges, null versus 0).
- Label photo reading: Tesseract.js runs in the browser, so the photo never leaves the device; a tested parser (`services/parseLabel.js`) extracts energy (kJ converted to kcal), sugars, saturated fat, salt (sodium converted), fibre, protein and the ingredients. The user checks every value before rating.
**Design decisions:** products entered by the user are flagged "allergen data unknown", so the safety check warns allergic users instead of showing an all-clear, even when ingredients were typed in.
**Known limitations:** OCR accuracy is limited on curved packs, glare and mixed Hindi and English labels. To measure on about 10 real packs and report the results. Scanning has only been tested on a laptop webcam so far; a phone test needs the deployed HTTPS site.
**Report material:** implementation, evaluation (OCR accuracy table), limitations, ethics (fail-safe handling of unverified data).

### Day 6: Plain-language insights, search and home page
**Built:**
- `scoring/insights.js`: short plain-language "Watch out" and "Good points" lists built only from values we have (nothing is claimed for missing data). The technical breakdown moved under "Technical details".
- `GET /api/browse/search`: name search that checks our own database first, then Open Food Facts (limited to 10 search requests per minute, so results are cached, repeated searches are remembered for 24 hours, and our own limiter protects the shared quota). If Open Food Facts fails, cached results are still returned.
- `GET /api/browse/top` (most scanned, shown only when at least 2 different people scanned it, and only counts leave the database) and `GET /api/browse/picks` (well-graded products, never recommending anything unverified for the user's profile).
- Home page (search, big Scan button, top scanned, healthy picks), profile menu (My health, History, Theme, Log out), search results and product pages.
**Report material:** system design (search and caching), privacy (aggregate-only lists), limitations (healthy picks grow as the cache grows; Indian product coverage is patchy).

---

## Open issues and limitations

- Open Food Facts coverage of Indian products is patchy, and records change over time (for example Nutella's NOVA group changed between fetches), so cached products need a refresh policy.
- Scoring weights are judgment calls and need citations (WHO, FSSAI, ICMR-NIN, Nutri-Score) and validation against Nutri-Score on 50 to 100 products.
- Food sugar, fat and salt limits are also used for drinks; drink-specific limits need a cited source.
- Nutri-Score was designed for European diets and may fit some Indian foods poorly.
- Allergen data from Open Food Facts is community entered; an empty list does not prove a product is allergen-free.
- The rating is an informational guide, not medical advice.
- Not yet done: a real-phone camera test, automated tests for the auth routes, a refresh policy for the cache.

## Future work

- A model trained on the Open Food Facts dataset to estimate NOVA from an ingredient list.
- A vision model for label reading, compared against Tesseract on the same photos.
- AI-written plain-language explanations (descriptive only, product facts only, never the user's health profile), cached per product with the rule-based lists as the fallback.
- Healthier alternatives for a scanned product.
- Search-a-licious, the newer Open Food Facts search service, in place of the legacy search endpoint.

## Concepts glossary

| Term | Meaning |
|------|---------|
| Middleware | A function that runs between a request arriving and the route answering |
| JWT | A signed token that proves who a user is; readable by anyone, but cannot be changed without the server's secret |
| Salt | Random text mixed into a password before hashing, so identical passwords get different hashes |
| Pure function | A function whose output depends only on its input and that touches nothing else, which makes it easy to test |
| TTL index | A database index that deletes entries automatically after a set time |
| Fail-safe | When information is missing, choose the safer behaviour (warn, never reassure) |
