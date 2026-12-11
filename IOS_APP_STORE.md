# Packaging Scripture Voice for the iPhone App Store (iOS)

**Scripture Voice** is a 100% static React + Vite SPA (~150 MB built: ~51 MB in `public/data` and ~96 MB in `src/assets/images`) with zero runtime backend or LLM dependencies. Using **Capacitor**, you can wrap the built `dist/` bundle inside a native Xcode (`WKWebView`) project without rewriting the React/TypeScript UI, keeping all 66 books, devotionals, lyrics, and artwork plates bundled offline inside the `.ipa` (well under Apple's 2 GB App Store cap and 200 MB cellular download prompt).

---

## Prerequisites

- A **Mac** with **Xcode** installed (or a cloud macOS CI runner such as Xcode Cloud or Codemagic)
- An **Apple Developer Program** account ($99/year)
- Node.js dependencies installed (`npm install`)

---

## Step 1: Install and Initialize Capacitor

From the repository root on your Mac:

```bash
npm install @capacitor/core @capacitor/ios
npm install -D @capacitor/cli
npx cap init "Scripture Voice" "com.yourname.scripturevoice" --web-dir=dist
```

*(Replace `com.yourname.scripturevoice` with your reverse-domain Apple Bundle ID.)*

---

## Step 2: Build and Generate the Xcode Project

```bash
npm run build
npx cap add ios
npx cap sync ios
npx cap open ios
```

Whenever you modify web code later, rebuild and re-sync:

```bash
npm run build && npx cap sync ios
```

`vite.config.ts` copies `src/assets/images` into `dist/src/assets` and Vite copies `public/data` into `dist/data`, so `npx cap sync ios` packages the offline scripture JSON, search indexes, and chapter artwork directly into the iOS bundle.

---

## Step 3: Codebase & Xcode Adjustments Before App Store Review

1. **Hide Browser / PWA Install Prompts (Apple Guideline 4.2)**
   - Apple rejects apps that display browser "Add to Home Screen" or "Install App" prompts inside a native app.
   - Return `null` from `src/components/PWAInstallButton.tsx` when `Capacitor.isNativePlatform()` is `true`.
   - Skip Service Worker registration when running under `capacitor://` since assets are already bundled inside the app binary.

2. **Fix File Exports Inside `WKWebView` (PDF / JSON Backup / Markdown)**
   - Clicking `blob:` `<a download>` links (used in `src/utils/exportUtils.ts` and `src/App.tsx`) can fail silently inside `WKWebView`.
   - Install `@capacitor/filesystem` and `@capacitor/share` to write exported PDF, JSON backup, or Markdown files to cache and present the native iOS Share Sheet.

3. **Keep Audio Narration Reliable When Locked**
   - Web `window.speechSynthesis` in `WKWebView` pauses when the screen locks or the app moves to the background.
   - For background/lock-screen narration, wire `@capacitor-community/text-to-speech` (`AVSpeechSynthesizer`) and enable **Audio, AirPlay, and Picture in Picture** under Xcode **Signing & Capabilities → Background Modes**.

4. **App Icons and `Info.plist` Privacy Strings**
   - Generate a **1024×1024 PNG** icon with no alpha transparency (`public/pwa-512x512.png` is 512×512) and place it in Xcode's `App/Assets.xcassets/AppIcon`.
   - Configure `LaunchScreen.storyboard` so launch transitions match the app theme cleanly.
   - Because `src/components/SearchBar.tsx` offers microphone voice search, add `NSMicrophoneUsageDescription` and `NSSpeechRecognitionUsageDescription` to `ios/App/App/Info.plist` (or hide the microphone button in native builds if unused).

---

## Step 4: Test, Archive, and Submit to App Store Connect

1. In Xcode, open the **App** target → **Signing & Capabilities**, select your Apple Developer **Team**, and verify **Version** (`1.4.0`) and **Build** (`1`).
2. Test on a physical iPhone over USB (audio playback, page-flip animations, search, PDF/backup export, and airplane-mode offline reading).
3. Select **Any iOS Device (arm64)** at the top of Xcode and run **Product → Archive**.
4. In Xcode Organizer, choose **Distribute App → App Store Connect → Upload**.
5. In **App Store Connect**:
   - Verify the build via **TestFlight**.
   - Upload iPhone screenshots and fill out App Privacy declarations (all bookmarks, highlights, notes, and reading history stay locally on-device with no external server tracking).
   - Submit for App Review.
