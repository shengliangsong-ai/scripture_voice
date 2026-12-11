# Packaging Scripture Voice for the Google Play Store (Android)

There are two ways to publish **Scripture Voice** on the Google Play Store:

1. **Capacitor (Recommended for 100% Offline Bundle)**: Packages the built `dist/` bundle (~150 MB total across `51 MB` in `public/data` and `96 MB` in `src/assets/images`) directly inside the Android App Bundle (`.aab`), staying under Google Play's **200 MB compressed `.aab` base module limit**.
2. **Bubblewrap / TWA (Online-First Wrapper)**: Creates a ~2 MB Trusted Web Activity shell pointing to a live HTTPS-hosted deployment of this PWA.

---

## Prerequisites

- **Windows, macOS, or Linux** with **Android Studio** (Android SDK + JDK 17+)
- A **Google Play Console** developer account ($25 one-time registration fee)
- Node.js dependencies installed (`npm install`)

---

## Option A: Bundle Offline with Capacitor (Recommended)

### Step 1: Install and Initialize Capacitor
*(Skip `npm install @capacitor/core` and `npx cap init` if you already ran them for iOS.)*

```bash
npm install @capacitor/core @capacitor/android
npm install -D @capacitor/cli
npx cap init "Scripture Voice" "com.yourname.scripturevoice" --web-dir=dist
```

*(Replace `com.yourname.scripturevoice` with your unique reverse-domain Android Application ID.)*

### Step 2: Build and Generate the Android Studio Project

```bash
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

Whenever you update web code later, rebuild and re-sync:

```bash
npm run build && npx cap sync android
```

`vite.config.ts` copies `src/assets/images` into `dist/src/assets` and Vite copies `public/data` into `dist/data`, so `npx cap sync android` includes all 66 books, search indexes, and chapter artwork in the Android project automatically.

> **Bundle Size Note:** 824 chapter paintings + JSON bundles fit under Google Play's 200 MB compressed base `.aab` cap. If you expand artwork to all 1,189 chapters and exceed 200 MB compressed, split images into an `install-time` **Play Asset Delivery** pack or serve high-resolution artwork via CDN.

### Step 3: Codebase Adjustments Before Play Store Release

1. **Hide Browser / PWA Install Prompts & Skip Service Worker**
   - In `src/components/PWAInstallButton.tsx`, return `null` when `Capacitor.isNativePlatform()` is `true` so Play Store users do not see browser install guides.
   - Skip Service Worker registration inside native Capacitor so Android assets are not cached twice.

2. **Fix File Exports Inside Android `WebView` (PDF / JSON Backup / Markdown)**
   - `<a download>` links to `blob:` URLs (used in `src/utils/exportUtils.ts` and `src/App.tsx`) often fail silently in Android `WebView`.
   - Use `@capacitor/filesystem` and `@capacitor/share` to write exported PDF, backup, and Markdown files to cache and open the native Android Share sheet.

3. **Speech Synthesis & Microphone Permissions**
   - Web `window.speechSynthesis` behaves inconsistently across Android OEM WebViews and stops when backgrounded. Wire `@capacitor-community/text-to-speech` (Android's native `TextToSpeech` engine) and a foreground media service if you want screen-off narration.
   - Because `src/components/SearchBar.tsx` supports voice search, either declare `<uses-permission android:name="android.permission.RECORD_AUDIO" />` in `android/app/src/main/AndroidManifest.xml` (plus runtime permission request and Data Safety disclosure) or hide the microphone button in native builds.

4. **Adaptive Launcher Icons**
   - In Android Studio, open **File → New → Image Asset** and use `public/pwa-512x512.png` to generate adaptive launcher icons in `android/app/src/main/res/mipmap-*`.

### Step 4: Sign `.aab` and Upload to Google Play Console

1. In Android Studio, select **Build → Generate Signed Bundle / APK → Android App Bundle (.aab)**.
2. Create an **upload keystore** (back up the `.jks` file and passwords securely; losing it prevents app updates) and build the `release` `.aab`.
3. In **Google Play Console**:
   - Create your app, enroll in **Play App Signing**, and upload `app-release.aab` under **Testing → Internal testing** *(new personal developer accounts must complete Closed testing before Production unlocks)*.
   - Complete **App content**: Privacy Policy URL, **Data safety** (study history, bookmarks, highlights, and notes are stored locally on-device with no server collection), **Content rating**, and target audience.
   - Upload a **512×512** store icon, **1024×500** feature graphic, phone screenshots, and submit for review.

---

## Option B: Lightweight TWA Shell via Bubblewrap (Online-First)

If you host **Scripture Voice** on a public HTTPS domain with Digital Asset Links configured (`/.well-known/assetlinks.json`), you can generate a ~2 MB Trusted Web Activity `.aab` instead of bundling the ~150 MB offline archive inside the APK:

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest="https://your-domain.com/manifest.webmanifest"
bubblewrap build
```

This relies on Chrome Custom Tabs and your Workbox Service Worker (`vite.config.ts`) to cache scripture and artwork at runtime.
