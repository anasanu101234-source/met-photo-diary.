# met — a private photo diary

A lightweight, installable Progressive Web App (PWA) with a pastel dashboard-inspired interface, designed for iPhone 11 and modern mobile browsers.

## Features
- Add multiple photos to any date (no app-imposed daily limit).
- Take a photo using the device camera or select multiple photos from the photo library.
- Monthly calendar with dots on dates containing memories.
- Captions for every photo.
- Daily mood tracker with one mood per date, optional notes, monthly history and mood statistics.
- Yearly overview grouped by month.
- Local IndexedDB storage; photos and mood entries are not uploaded to a server.
- App shell cached for offline use after the first successful online visit.
- JSON backup export. (Restore is available through the ↧ button in the app header.)

## Publish free with GitHub Pages
1. Create or sign in to a GitHub account.
2. Create a new **public** repository, for example `met-photo-diary`.
3. Upload the contents of this folder (not the enclosing folder) to the repository root.
4. In the repository, open **Settings → Pages**.
5. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
6. Wait for GitHub Pages to publish. Your site will be at `https://YOUR-USERNAME.github.io/met-photo-diary/`.
7. Open that URL in **Safari** on your iPhone. Tap **Share → Add to Home Screen**. Enable **Open as Web App** if shown, then tap Add.

## Important iPhone notes
- PWA installation and service-worker offline support require HTTPS; GitHub Pages provides HTTPS.
- Open the hosted app once while online so the app shell can be cached.
- Camera and photo-library access are provided through the iOS file picker. The camera capture option may appear differently depending on iOS.
- Photos are stored only in this browser's IndexedDB on this device. They are not synced to iCloud or another device.
- Browser storage is not a guaranteed permanent archive. Avoid clearing Safari website data, and export backups regularly using the ↥ button. Keep backup files somewhere safe.
- There is no artificial per-day photo limit, but the iPhone's available storage and browser quota still apply.
- This is a PWA, not a native App Store app. App Store distribution requires a separate native-app process and Apple developer requirements.

## Backup restore
The backup button exports all photos and captions into a JSON file. To restore, tap the ↧ button in the app header and choose a previously exported met JSON backup.
