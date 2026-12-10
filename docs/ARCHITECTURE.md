# Scanwise: Architecture and How It Works

This document describes the system design and the working of each component. It is updated whenever the design changes. Items marked *planned* are not built yet.

## 1. System overview

```
                          +--------------------+
                          |  Open Food Facts   |
                          |  (external data)   |
                          +---------^----------+
                                    |  product lookup, name search
+-------------+   HTTPS   +---------+----------+   Mongoose   +----------------+
|   Browser   +---------->|   Node + Express   +------------->| MongoDB Atlas  |
|   (React)   |<----------+   API server       |<-------------+ users, history,|
+------+------+           +--------------------+              | products,      |
       |                                                      | search log     |
       | in the browser                                       +----------------+
       |  - barcode decoding (ZXing)
       |  - label reading (Tesseract.js)
       +  - light / dark theme
```

The browser never talks to the database or to Open Food Facts directly. Everything goes through our API, which validates input, caches, scores and applies the user's profile.

## 2. Components

| Component | Technology | Responsibility | Status |
|-----------|-----------|----------------|--------|
| Client | React, Vite, React Router | Screens, camera scanning, label photo reading, theme | built |
| API server | Node.js, Express | Routes, validation, caching, proxy to Open Food Facts | built |
| Scoring module | Plain JavaScript, Jest tests | General score, personal score, safety check, insights, combined rating | built |
| Database | MongoDB Atlas, Mongoose | Users, scan history, cached products, search log | built |
| Authentication | bcryptjs, JWT | Password hashing, tokens, protected routes | built |
| Security layer | helmet, CORS allow-list, rate limiting, body size limit | Protect the API | built |
| Label reader | Tesseract.js (in the browser), server-side parser | Photo to nutrition values and ingredients | built |
| Installable app (PWA) | manifest, service worker | Home-screen install | planned |
| Deployment | Vercel (client), Render (API), Atlas (database) | Public hosting | planned |
| ML estimator, AI explanations | See "Future work" in the progress log | | not started |

## 3. API endpoints

| Method | URL | Login | Purpose |
|--------|-----|-------|---------|
| GET | `/api/product/:barcode` | optional | Product by barcode, with rating (personalised when logged in) |
| POST | `/api/custom-rate` | optional | Rate a product from label values entered by the user |
| POST | `/api/parse-label` | no | Turn OCR text into label values |
| GET | `/api/browse/search?q=` | optional | Search by name (our database first, then Open Food Facts) |
| GET | `/api/browse/top` | optional | Most scanned products (aggregate counts only) |
| GET | `/api/browse/picks` | optional | Well-graded products, checked against the user's profile |
| POST | `/api/auth/signup`, `/api/auth/login` | no | Create an account, get a token |
| GET, PUT | `/api/profile` | required | Read and save the health profile |
| GET | `/api/history` | required | The user's last scans |

## 4. Request flow: barcode scan

1. The browser decodes the barcode number from the camera (or the user types it).
2. The client calls `GET /api/product/:barcode`, with the token if logged in.
3. The server validates the barcode (8 to 14 digits), then checks the MongoDB cache.
4. If it is not cached, the server calls Open Food Facts (8 second timeout), normalises the record to our format, and stores it. A record with no usable data is treated as "not found" (404).
5. If the user is logged in, their saved health profile is loaded from the database.
6. The scoring module produces the rating, and for logged-in users the scan is saved to history.
7. The client shows the result card. If the answer is 404, the client opens the label form (section 5).

## 5. Request flow: product not found

1. The user photographs the nutrition table and ingredients, or types the values.
2. Tesseract.js reads the photo in the browser (the photo never leaves the device). The server's parser converts the text to values (kJ to kcal, sodium to salt, comma decimals).
3. The user checks and corrects every value in the form.
4. `POST /api/custom-rate` validates the values (ranges, null versus 0) and rates the product.
5. A user-entered product is flagged "allergen data unknown", so an allergic user always receives a warning.
6. Nothing entered by the user is saved to the shared product cache.

## 6. Scoring design

The rating is deterministic and never produced by an AI model.

- **General score (0 to 100), the same for everyone.** Base from the Nutri-Score letter, refined inside the letter's range by the numeric Nutri-Score points (separate ranges for drinks). Fallbacks when there is no grade: estimate from sugar, saturated fat and salt, then NOVA only. Adjustments: NOVA group, additives (capped at -10), organic label. A confidence level (high, medium, low, none) is returned.
- **Personal adjustments.** Diabetes (sugar), high blood pressure (salt), heart health (saturated fat), weight loss (calories). Missing data is reported as "unchecked", never guessed.
- **Safety check.** Allergens, traces and vegetarian status give ok, warning or avoid. A direct conflict forces the final score to 0 ("Avoid"). Missing data gives a warning, never "ok".
- **Insights.** Short plain-language "Watch out" and "Good points" lists built only from values we have.
- **Display.** The score is shown as 0.0 to 5.0 (rounded down so it always agrees with the band). Bands: Excellent (80+), Good (60 to 79), Mediocre (40 to 59), Poor (20 to 39), Bad (under 20).

## 7. Data model

- **Product (cache):** barcode (unique), name, brand, image, ingredients text, nutrition per 100 g (null when unknown), allergens, traces, diet tags, additives, labels, Nutri-Score letter and points, NOVA group, beverage flag, source.
- **User:** email (unique), password hash, health profile (conditions, allergens, vegetarian).
- **ScanHistory:** user, barcode, snapshot of what the user saw (name, brand, image, score, band, safety level), date. Indexed by user and date.
- **SearchLog:** query text, automatically deleted after 24 hours (so repeated searches do not hit Open Food Facts).

## 8. Security

- Passwords: bcryptjs (salted, deliberately slow). The hash is never returned by any endpoint.
- Sessions: JWT signed with a secret kept in the environment; an expired or invalid token is rejected (401) and the client logs out.
- Access control: user id is taken from the verified token, never from the URL or request body.
- Input: every request is validated; health profile fields use whitelists; user text is escaped before use in a database pattern.
- Protection: helmet headers, CORS allow-list, 10 KB body limit, rate limits (general, login and signup, search), `Cache-Control: no-store` on API responses.
- Privacy: label photos stay in the browser; public lists expose only aggregate counts and never who scanned.
- Dependencies: `npm audit` run at each stage; only safe fixes applied.

## 9. Deployment (planned)

Client on Vercel, API on Render (set `trust proxy` so rate limits count real client addresses), database on MongoDB Atlas. Environment variables set in each dashboard (no secrets in the repository). The camera needs HTTPS, so the real-phone test happens on the deployed site. Installable app through a manifest and service worker.

## 10. Known limitations

Open Food Facts coverage of Indian products, community-entered and changing data, OCR accuracy on curved packs, glare and mixed Hindi and English labels, food limits reused for drinks, weights not yet backed by citations, and the fact that the rating is informational and not medical advice.
