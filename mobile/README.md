# Pagewell for iPhone

An Expo app that ships the Pagewell web app (`../index.html`) inside a native shell, adding:

- **Evening reminder:** a daily local notification at a time you choose (Settings in the app), naming the books you're reading. Tapping it opens Today.
- **Native share sheet** for Download backup.
- **Haptic tap** when you save a day's reading.
- Outside links (Goodreads, Libby, Amazon, privacy policy) open in Safari.
- File imports use the iPhone's own file picker.
- **Barcode scanning:** Start a book → Scan barcode reads a book's ISBN with the camera and fills in title, author, pages and cover.
- **Quick actions** (long-press the app icon, via `expo-quick-actions`): one per book you're reading, most recently logged first, showing your page or %. Tapping one opens Today with that book's entry box focused. With fewer than 4 books, the last slot is **Start a book**, which opens the add form.
- **Home-screen and lock-screen widget** (`widgets/PagewellWidget.js`, built with `expo-widgets`): pages this week, days read this week, streak, today's pages and your current book. Entries are scheduled for each midnight so the widget stays right even if the app isn't opened.

`scripts/bundle-web.js` copies `../index.html` into `web-bundle.js` on every install, so the app always carries the current web app.

## Shipping (automatic)

`.github/workflows/iphone-app.yml` runs on every push to `main` that touches `index.html` or `mobile/`:

- **Web or app-code changes** → an EAS Update. The app downloads it on launch and uses it the next time it opens. No new build, no review.
- **Native changes** (`package.json`, `app.json`, `eas.json`, `assets/`, `widgets/`) → a new build in Expo's cloud, sent to TestFlight.
- From the **Actions** tab → *iPhone app* → *Run workflow*, you can force an update or a build.

It needs one repository secret, `EXPO_TOKEN` (an Expo access token).

## First build (on a Mac, once)

```sh
git clone https://github.com/samueldavidring-del/pagewell.git
cd pagewell/mobile
npm run setup
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile production --auto-submit
```
