# Lorenzo Supplement Stack

[Open the app](https://lorenzosupplementstack.netlify.app)

## Backups

- `main` holds the editable project, including the reminder functions, tests, dependencies and Netlify settings.
- `netlify-live` saves the public app from the production URL alongside the latest committed server source. GitHub Actions checks the service worker twice an hour and fetches the full public app after a version change, a source update or the daily check. A failed download or an unrecognized file list stops the snapshot. The workflow only creates a new commit when files change.
- For an immediate check, open **Actions → Back up Lorenzo Stack → Run workflow**. GitHub can pause scheduled workflows after 60 days of public repository inactivity. Use **Enable workflow** to resume.

## Publishing a change

Work on `main` in this folder. Install Node 24 and the Netlify CLI, run `npm ci`, and sign in to Netlify. Commit the changes, then run `bash tools/publish.sh`. This tests the app, pushes the complete source to GitHub, verifies the commit and deploys to the existing Netlify project. Keep the offline file list in `dist/sw.js` current.

Direct Netlify uploads can bypass source control. Public snapshots can recover the latest listed browser assets, while server functions, build configuration and intermediate releases require a source commit.

## Meal analysis

The diary, serving corrections and saved recipes use local storage and on-device arithmetic. Uncertain portions use a triangular planning estimate at the 80th percentile with the central portion as mode and co-moving bounds. These are assumptions, not measured error probabilities. Only the main calorie display and the higher estimate comparison use this adjustment.

Run the meal API separately with Cloudflare Workers Free from `worker/wrangler.jsonc`. Use encrypted Worker secrets `GEMINI_API_KEY` (unbilled project), `TAVILY_API_KEY` (optional, free plan with pay-as-you-go off) and `MEAL_DEVICE_SECRET` (same private value as before to retain the device code). Pairing uses the first four bytes of HMAC-SHA256 of `pair-v1` as an unsigned big-endian integer padded to ten decimal digits. A new pairing is required after migration. Keep the key and code private.

The verified HTTPS endpoint is pinned in `dist/meal-review.js`. The Worker also serves the standalone calculator. To regenerate its browser bundle, install esbuild locally and run `node worker/build-calculator.mjs` after changing its client code. Empty configuration disables remote estimates. The app sends meal data on explicit submission. Provider quota failures never route through Netlify. The site itself and reminders still use hosting credits.

## Device data

Use **Settings → Your data → Export local backup** in the installed app to save personal records separately. Keep exports, subscription data, tokens and private keys out of this repository.
