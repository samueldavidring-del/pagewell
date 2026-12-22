# Pagewell for iPhone and Android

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

`.github/workflows/iphone-app.yml` (named *iPhone app* in the Actions tab, but it ships both apps) runs on every push to `main` that touches `index.html` or `mobile/`:

- **Web or app-code changes** → an EAS Update. The app downloads it on launch and uses it the next time it opens. No new build, no review.
- **Native changes** (`package.json`, `app.json`, `eas.json`, `assets/`, `widgets/`) → new builds in Expo's cloud: iPhone to TestFlight, Android to Google Play internal testing (Android is sent only when the repository variable `ANDROID_SUBMIT` is `true`; until then it is built but not sent).
- From the **Actions** tab → *iPhone app* → *Run workflow*, you can force an update or a build, for one platform or both, from any branch.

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

## Android

The same app builds for Android. Differences from iPhone:

- **Widget** (`widgets/PagewellWidget.android.js`): one resizable home-screen widget (4 × 2 by default) with pages this week, days read, streak and current book. Android widgets can't schedule future entries, so it shows the numbers from the last time the app was open, with an "Updated" time. There are no lock-screen widgets on Android.
- **Back button:** closes an open book or Settings first, then goes to Today, then leaves the app.
- **Reminder** uses an "Evening reminder" notification channel; the notification icon is `assets/notification-icon.png`.
- **Icon:** adaptive icon (`assets/adaptive-icon.png` on brand green) with a monochrome version for themed icons.
- Outside links open in the default browser; imports use Android's file picker.

### First Android build (once, from a computer with Node)

```sh
cd pagewell/mobile
git pull
npm run setup
npx eas-cli@latest build --platform android --profile preview
```

Say **Yes** when it offers to generate a new Android keystore; Expo keeps it for every later build. This makes an `.apk` you can install on an Android phone straight from the link it prints (or run in the Android Studio emulator). After this, the GitHub workflow can build Android on its own.

### Google Play

1. Create a Google Play developer account (play.google.com/console, one-time fee) and create the app: name *Pagewell: Reading Log*, App, Free.
2. Build the Play version: `npx eas-cli@latest build --platform android --profile production`. Download the `.aab` and upload it by hand to **Testing → Internal testing → Create release**. Google requires the first upload to be done by hand.
3. Fill in the store listing, app content and data safety from `../docs/google-play-listing.md`.
4. For automatic uploads: in Google Cloud, create a service account with a JSON key, invite it in Play Console under **Users and permissions** with release permissions, then upload the key in expo.dev → Pagewell → Credentials → Android → Google Service Account. Then add a repository variable `ANDROID_SUBMIT` = `true` in GitHub (Settings → Secrets and variables → Actions → Variables).
5. New personal developer accounts must run a closed test with at least 12 testers for 14 days in a row before the app can go to production.
