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

The public diary and saved meals use local storage. The meal function needs Netlify AI Gateway, Netlify Blobs and a random, private `MEAL_DEVICE_SECRET`. The gateway supplies the provider credentials at runtime. To pair a device, use the first four bytes of HMAC-SHA256 of `pair-v1` with the deployment secret as an unsigned big-endian integer, padded to ten decimal digits. Rotating the secret invalidates paired devices. Keep both the code and the secret private.

The server caps calls using an estimated budget. Check Netlify's team-wide usage for the actual balance. Photo and text analysis runs only when the user submits the meal. The diary, serving corrections and saved recipes use on-device arithmetic.

## Device data

Use **Settings → Your data → Export local backup** in the installed app to save personal records separately. Keep exports, subscription data, tokens and private keys out of this repository.
