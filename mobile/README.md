# Pagewell for iPhone

An Expo app that ships the Pagewell web app (`../index.html`) inside a native shell, adding:

- **Evening reminder:** a daily local notification at a time you choose (Settings in the app), naming the books you're reading. Tapping it opens Today.
- **Native share sheet** for Download backup.
- **Haptic tap** when you save a day's reading.
- Outside links (Goodreads, Libby, Amazon, privacy policy) open in Safari.
- File imports use the iPhone's own file picker.
- **Barcode scanning:** Start a book → Scan barcode reads a book's ISBN with the camera and fills in title, author, pages and cover.
- **Home-screen and lock-screen widget** (`widgets/PagewellWidget.js`, built with `expo-widgets`): pages this week, days read this week, streak, today's pages and your current book. Entries are scheduled for each midnight so the widget stays right even if the app isn't opened.

`scripts/bundle-web.js` copies `../index.html` into `web-bundle.js` on every install, so the app always carries the current web app.

## First build (on a Mac, once)

```sh
git clone https://github.com/samueldavidring-del/pagewell.git
cd pagewell/mobile
npm run setup                      # installs Expo SDK 58 and matching packages
npx eas-cli@latest login           # your Expo account
npx eas-cli@latest init            # creates the Expo project (answer Y)
npx eas-cli@latest build --platform ios --profile production --auto-submit
```

The build command signs in to your Apple Developer account, creates the certificates, builds in Expo's cloud and uploads to App Store Connect / TestFlight.

## Later builds

From `pagewell/mobile`: `git pull`, then `npm install`, then `npm run build:ios`.
