# Scripture Voice

**Scripture Voice** is an offline-capable, installable PWA Bible audio, study, and devotional reader designed to run **100% locally on static scripture JSON, lightweight vector/image artwork, and your device's built-in voice synthesis**—with **zero runtime LLM, cloud TTS, translation, or image generation API calls**.

## Key Features

- **Zero Runtime AI or Server Dependencies**: All Bible passages, multi-length devotionals (`1`, `3`, `5`, `10`, `15` min), worship song lyrics, artwork plates, and search indexes load directly from static files in `public/data/` and `src/assets/images/`.
- **Lazy-Loaded 66-Book Architecture**: On startup, the app fetches only the lightweight `7.1 KB` manifest (`public/data/books-manifest.json`), then lazy-loads individual per-book JSON bundles (`public/data/books/{book}.json`) on demand with in-memory caching and request deduplication.
- **66-Book Canonical Sidebar**: Browse all Old Testament (`1`–`39`) and New Testament (`40`–`66`) books with **Old** / **New** testament tabs, explicit chapter counts, chapter grids, and localized book names.
- **Scoped Client-Side BM25 & Voice Search**: Query keywords, themes (`"Comfort in anxiety"`, `"焦慮中的安慰"`), or scripture references (`"John 3:16"`, `"約翰福音 3:16"`) with CJK character/bigram tokenization across either **This Book only** or the **Full Bible** (assembled from split `books/*.json` bundles without a duplicate monolith), plus optional microphone voice search via the browser Web Speech API.
- **Real-Time OS Voice Synthesis & Follow-Along Highlighting**: Reads localized scripture verses, devotional commentary, and worship lyrics aloud in real time via **`window.speechSynthesis`** matched to the active locale (`en-US`, `zh-CN`, etc.)—with a direct **installed OS voice picker**, narrator timbre tuning (`Fenrir`, `Kore`, `Puck`, `Charon`, `Zephyr`), playback speed control (`0.85×`–`1.3×`), live spoken subtitles, lock-screen Media Session controls, and automatic verse-by-verse highlighting & scrolling as audio plays. **Zero pre-generated `.wav`/`.mp3` files are shipped.**
- **Default English & Simplified Chinese (`en`, `zh-CN`) + On-Demand Languages**: Ships streamlined with English and Simplified Chinese (`~197` tracked files, `~8.3 MB` working tree), while supporting on-demand generation of 9 additional languages (`zh`, `es`, `fr`, `de`, `pt`, `it`, `ja`, `ko`, `hi`) via `scripts/pregenerate.ts`.
- **Per-Book Content Bundles (`content/{lang}/{bookSlug}.json`)**: Each book packs scripture, multi-length devotionals, and worship lyrics into a single minified JSON file per language (`66` files per language across all `1,189` chapters—`132` files for `en` + `zh-CN` instead of `7,134` chapter files), cutting chapter navigation inside a book to zero extra requests.
- **Artwork Plates**: Features **146 classical oil paintings** (`Genesis 1`, `Psalm 23`, `1 Corinthians 13`, **50/50** New Testament opening/closing chapters, **89/89** complete **Four Gospels** [Matthew, Mark, Luke, John], and `Acts 2–13` in `src/assets/images/`) and **66 bespoke archival SVG book plates** (`public/data/images/books/{book}.svg`).
- **Study Library, Font Sizing & Installable PWA**: Includes a reader font-size toggle (`Compact` / `Standard` / `Large`), bilingual side-by-side mode, per-verse bookmarks & reading history stored privately in `localStorage`, one-tap **Save Book / Entire Bible Offline** precaching via Workbox, Mac/Desktop & iPhone **Add to Home Screen** guidance, clipboard copy, Web Share, and printable PDF study sheets via `html2canvas` and `jspdf`.

## Current Offline Content Coverage

| Tier | Scope | Details |
| --- | --- | --- |
| **Canonical Index** | **66 books / 1,189 chapters** navigable (`en`, `zh-CN`) | Full per-book JSON bundles & search indexes (`public/data/books-manifest.json` + `public/data/books/*.json`) |
| **Artwork Plates** | **146 oil paintings** + **66 book SVG plates** | `212` manifest entries wired via `src/data/ntChapterArtwork.ts`, `src/data/bibleBooks.ts`, and `public/data/images/manifest.json` |
| **Full Canon Artwork Expansion** | `1,043` remaining chapters across 66 books | **21 days** remaining (`23 slots total`) for 1 Google AI account (`50/day`), or **1 day** across **23 contributors** (see guide below) |

## Repository Structure

```text
scripture_voice/
├── src/
│   ├── assets/images/          # Classical 16:9 oil-painting JPEG plates (146 generated so far)
│   ├── components/             # AudioPlayer, BibleSidebar, Header, PassageReader, SearchBar, modals
│   ├── data/                   # 66-book metadata (bibleBooks.ts), ntChapterArtwork.ts, uiStrings.ts
│   ├── services/               # bibleDataService.ts (lazy manifest/book loader) & offlineDataService.ts
│   ├── types/                  # TypeScript interfaces for scripture, devotionals, lyrics & audio segments
│   └── utils/                  # Rich/plain clipboard copy & PDF export helpers
├── public/
│   └── data/
│       ├── books-manifest.json # Lightweight manifest of all 66 books & chapter lists
│       ├── books/              # 66 per-book search & index JSON files (lazy-loaded)
│       ├── content/            # Per-book bundles: {lang}/{bookSlug}.json (scripture + devotionals + lyrics)
│       └── images/             # 66 book SVGs (books/*.svg), NT 16:9 SVGs (nt/*.svg) & manifest.json
├── scripts/
│   ├── pregenerate.ts          # Public-domain crawler & static JSON bundle compiler
│   ├── generate_book_plates.py # Generator for the 66 bespoke SVG book plates
│   └── generate_nt_chapter_plates.py # Generator for 16:9 NT chapter fallback SVG plates
├── split_bible.py              # Splits index.json into books-manifest.json + books/*.json
├── IOS_APP_STORE.md            # Guide for packaging & submitting iOS app via Capacitor + Xcode
├── ANDROID_PLAY_STORE.md       # Guide for packaging & submitting Android .aab via Capacitor / TWA
├── PREGENERATE_66_BOOKS.md     # Quick-copy per-book pre-generation commands (1–66)
├── package.json
└── vite.config.ts              # Vite + VitePWA Workbox configuration
```

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start the development server** (port `3000`):
   ```bash
   npm run dev
   ```

3. **Type-check & build for production**:
   ```bash
   npm run lint
   npm run build
   ```

4. **Preview the production PWA & test offline mode locally**:
   ```bash
   npm run preview
   ```
   Open DevTools → Application → Service Workers (or toggle Offline) to verify precaching and runtime book caching.

## Mobile App Packaging (iOS & Android)

Because **Scripture Voice** builds to a static `dist/` folder (~150 MB total across `public/data` and `src/assets/images`), it can be packaged for mobile app stores without rewriting the React UI:

- **iPhone App Store (Capacitor + Xcode)**: See [`IOS_APP_STORE.md`](./IOS_APP_STORE.md)
- **Google Play Store (Capacitor `.aab` or Bubblewrap TWA)**: See [`ANDROID_PLAY_STORE.md`](./ANDROID_PLAY_STORE.md)

## Expanding the Dataset & Pre-Generation Pipeline

All static JSON bundles under `public/data/` are compiled at build time by `scripts/pregenerate.ts` using curated chapters (`src/data/seededCorpus.ts`), the keyless public-domain crawler (`bible.helloao.org`), and local cache (`scripts/.cache/`). No LLM or TTS API keys are used:

```bash
# Rebuild seeded + cached chapters for default languages (en, zh-CN)
npm run pregenerate

# Generate additional languages (or all 11 supported languages) on demand
npm run pregenerate -- --langs=es,fr,ja
npm run pregenerate -- --langs=all

# Crawl Chapter 1 of all 66 Bible books + flagship chapters
npm run pregenerate -- --all-books

# Crawl >=50% of New Testament books in Simplified Chinese
npm run pregenerate -- --nt-half --langs=zh-CN

# Crawl a single chapter or an entire book by slug or number (1-66)
npm run pregenerate -- --chapters=ezra_2
npm run pregenerate -- --book=ezra
npm run pregenerate -- --book=24 chapter=all

# Crawl the entire 66-book, 1,189-chapter public-domain Bible (English + Simplified Chinese)
npm run pregenerate -- --all-canon --langs=en,zh-CN

# Rebuild purely from local cache without network access
npm run pregenerate -- --chapters=ezra_2 --no-crawl
```

### Example: Pre-Generate All 66 Books / 1,189 Chapters (English & Simplified Chinese Only)

To populate every book and chapter in English and Simplified Chinese (`public/data/content/{lang}/{book}.json` — only **66 files per language**, **132 total** instead of thousands of chapter files):

```bash
# 1. Pre-generate all 66 books / 1,189 chapters in English + Simplified Chinese
npm run pregenerate -- --all-canon --langs=en,zh-CN

# 2. Later rebuilds from local cache (scripts/.cache/) without hitting the network:
npm run pregenerate -- --all-canon --langs=en,zh-CN --no-crawl

# 3. Rebuild the production PWA bundle
npm run build
```

This caches the public-domain source archives in `scripts/.cache/` (gitignored) and writes localized scripture, multi-length devotionals (`1`, `3`, `5`, `10`, `15` min), worship lyrics into per-book `public/data/content/{lang}/{book}.json` bundles, plus per-book search indexes (`public/data/books/*.json`) and `public/data/books-manifest.json` across all 1,189 chapters.

### Branch Workflow: `chinese`, `english`, and `chinese_english`

Keep `main` lightweight with the default seeded chapters, and build full 1,189-chapter branches cleanly (`scripts/.cache/` stays intact across branch switches, so subsequent branches can use `--no-crawl`):

```bash
# 1. Chinese-only branch (Simplified Chinese; use --langs=zh,zh-CN to include Traditional)
git checkout main
git checkout -b chinese
rm -rf public/data/content public/data/books
npm run pregenerate -- --all-canon --langs=zh-CN
git add public/data && git commit -m "Generate full Chinese canon (66 book bundles)"
git push -u origin chinese

# 2. English-only branch (reuses local scripts/.cache/ offline with --no-crawl)
git checkout main
git checkout -b english
rm -rf public/data/content public/data/books
npm run pregenerate -- --all-canon --langs=en --no-crawl
git add public/data && git commit -m "Generate full English canon (66 book bundles)"
git push -u origin english

# 3. Combined Chinese + English branch
git checkout main
git checkout -b chinese_english
rm -rf public/data/content public/data/books
npm run pregenerate -- --all-canon --langs=en,zh-CN --no-crawl
git add public/data && git commit -m "Generate full English + Chinese canon (132 book bundles)"
git push -u origin chinese_english
```

Utilities for split indexes and SVG book plates:

```bash
# Re-split public/data/index.json into books-manifest.json + 66 books/*.json files
python3 split_bible.py --force

# Regenerate the 66 bespoke 16:9 archival SVG plates under public/data/images/books/
python3 scripts/generate_book_plates.py
```

> **Per-Book Command Reference**: See [`PREGENERATE_66_BOOKS.md`](./PREGENERATE_66_BOOKS.md) for all **66 individual book commands** (Genesis through Revelation).

---

## Full 66-Book Chapter Artwork Plan (1,189 Chapters)

Google AI Studio's image-generation quota allows **50 images per day per Google AI account** (up to **6 images per prompt/turn**, i.e., ~9 turns per day). Because each account has its own daily 50-image allowance:
- **1 person / 1 Google AI account** finishes all remaining chapters in **22 days**.
- **22 contributors working in parallel** (1 assigned slot of ≤50 chapters per Google account) can generate **all 1,089 remaining paintings in a single day**.

### Current Progress Snapshot

| Scope | Total Chapters | Completed (Oil Paintings) | Remaining | Account-Days (@ 50/day) |
| :--- | :---: | :---: | :---: | :---: |
| **New Testament (27 books)** | 260 | 144 *(50/50 1st & Last + Four Gospels 89/89 + Acts 2–13)* | 116 | 3 remaining account-days *(Slots 03–05)* |
| **Old Testament (39 books)** | 929 | 2 (`Genesis 1`, `Psalm 23`) | 927 | 19 account-days (combined) |
| **Entire Bible (66 books)** | **1,189** | **146** | **1,043** | **23 account-days (or 23 people × 1 day)** |

> **Lighter Milestone Alternative (2 Account-Days Total):** Now that all **50/50 NT opening & closing chapters** are complete, only **76 OT images** (`39` books × 2 − single-chapter `Obadiah 1` − `Genesis 1`) remain to give every book matching oil paintings for its 1st & last chapter — just **2 account-days** (`50 + 26`).

---

### 23-Slot Assignment Table (1 Slot = 1 Day for 1 Account, or 1 Person for 1 Day)

| Slot / Day | Images | Chapters Assigned |
| :---: | :---: | :--- |
| **Slot 01** | 49 *(Day 1 complete — 50/day rolling cap hit)* | ~~3 John 1, Jude 1, Revelation 1, Matthew 2–27, Mark 2–15, Luke 2–7~~ *(Batches 1–9 done)* |
| **Slot 02** | 46 *(Day 2 complete — 50/day rolling cap hit)* | ~~Luke 8–23, John 2, 4–20, Acts 2–13~~ *(Batches 1–8 done; all 4 Gospels 89/89 complete!)* |
| **Slot 03** | 50 | **Acts 14–27** (14) + **Romans 2–15** (14) + **1 Corinthians 2–12, 14–15** (13) + **2 Corinthians 2–10** (9) |
| **Slot 04** | 50 | **2 Corinthians 11–12** (2) + **Galatians 2–5** (4) + **Ephesians 2–5** (4) + **Philippians 2–3** (2) + **Colossians 2–3** (2) + **1 Thess 2–4** (3) + **2 Thess 2** (1) + **1 Tim 2–5** (4) + **2 Tim 2–3** (2) + **Titus 2** (1) + **Hebrews 2–12** (11) + **James 2–4** (3) + **1 Peter 2–4** (3) + **2 Peter 2** (1) + **1 John 2–4** (3) + **Revelation 2–5** (4) |
| **Slot 05** | 50 | **Revelation 6–21** (16 — *NT 100% Complete*) + **Genesis 2–35** (34) |
| **Slot 06** | 50 | **Genesis 36–50** (15) + **Exodus 1–35** (35) |
| **Slot 07** | 50 | **Exodus 36–40** (5) + **Leviticus 1–27** (27) + **Numbers 1–18** (18) |
| **Slot 08** | 50 | **Numbers 19–36** (18) + **Deuteronomy 1–32** (32) |
| **Slot 09** | 50 | **Deuteronomy 33–34** (2) + **Joshua 1–24** (24) + **Judges 1–21** (21) + **Ruth 1–3** (3) |
| **Slot 10** | 50 | **Ruth 4** (1) + **1 Samuel 1–31** (31) + **2 Samuel 1–18** (18) |
| **Slot 11** | 50 | **2 Samuel 19–24** (6) + **1 Kings 1–22** (22) + **2 Kings 1–22** (22) |
| **Slot 12** | 50 | **2 Kings 23–25** (3) + **1 Chronicles 1–29** (29) + **2 Chronicles 1–18** (18) |
| **Slot 13** | 50 | **2 Chronicles 19–36** (18) + **Ezra 1–10** (10) + **Nehemiah 1–13** (13) + **Esther 1–9** (9) |
| **Slot 14** | 50 | **Esther 10** (1) + **Job 1–42** (42) + **Psalms 1–7** (7) |
| **Slot 15** | 50 | **Psalms 8–22, 24–58** (50) *(Psalm 23 already complete)* |
| **Slot 16** | 50 | **Psalms 59–108** (50) |
| **Slot 17** | 50 | **Psalms 109–150** (42) + **Proverbs 1–8** (8) |
| **Slot 18** | 50 | **Proverbs 9–31** (23) + **Ecclesiastes 1–12** (12) + **Song of Solomon 1–8** (8) + **Isaiah 1–7** (7) |
| **Slot 19** | 50 | **Isaiah 8–57** (50) |
| **Slot 20** | 50 | **Isaiah 58–66** (9) + **Jeremiah 1–41** (41) |
| **Slot 21** | 50 | **Jeremiah 42–52** (11) + **Lamentations 1–5** (5) + **Ezekiel 1–34** (34) |
| **Slot 22** | 50 | **Ezekiel 35–48** (14) + **Daniel 1–12** (12) + **Hosea 1–14** (14) + **Joel 1–3** (3) + **Amos 1–7** (7) |
| **Slot 23** | **43** | **Amos 8–9** (2) + **Obadiah 1** (1) + **Jonah 1–4** (4) + **Micah 1–7** (7) + **Nahum 1–3** (3) + **Habakkuk 1–3** (3) + **Zephaniah 1–3** (3) + **Haggai 1–2** (2) + **Zechariah 1–14** (14) + **Malachi 1–4** (4) |

---

### How to Port to Google AI Studio & Generate Your Slot (Step-by-Step)

Any contributor can use their own Google account to generate up to **50 paintings per day** cleanly without merge conflicts:

#### 1. Fork & Import Into Google AI Studio
1. **Fork** this GitHub repository to your GitHub account, and pick an unclaimed slot (e.g., `Slot 06`) on a dedicated branch:
   ```bash
   git checkout -b artwork/slot-06
   ```
2. Open **Google AI Studio** signed in with your own Google account, import your forked GitHub repository (or upload the workspace), and confirm `npm run dev` builds cleanly.

#### 2. Generate Paintings in Batches of 6 (Max 50 / Day)
Ask the AI Studio coding assistant to generate **6 chapters at a time** (matching the 6-call-per-request limit) using `AspectRatio: "16:9"`, saving `.jpg` files into `src/assets/images/`. Repeat `"next batch"` up to 8–9 times until your 50-chapter slot is complete.

Copy-paste prompt template for AI Studio:
```text
Generate 6 classical 16:9 oil-painting images (no text inside the artwork) for Slot 06,
batch 1: Genesis 41, Genesis 42, Genesis 43, Genesis 44, Genesis 45, Genesis 46.
Save them under src/assets/images/, wire each {bookSlug}_{chapter} entry into
src/data/bibleBooks.ts (CHAPTER_ARTWORK_MAP), localized captions in src/data/uiStrings.ts,
and public/data/images/manifest.json, then run npm run lint and npm run build.
```

> **Art-Direction Rules for Visual Consistency:**
> - **Aspect Ratio:** Always `16:9` (matches the `aspect-[16/9]` banner in `PassageReader.tsx`).
> - **Style:** Classical 17th–19th-century oil painting on linen canvas, warm parchment/amber lighting, museum-grade brushwork, **no readable text or watermarks**.
> - **Key Naming:** Always `{bookSlug}_{chapter}` matching `src/data/bibleBooks.ts` (e.g., `genesis_41`, `1samuel_5`, `psalm_1`, `songofsolomon_3`, `2peter_2`).

#### 3. Wire Each Generated Image Into the App
Each new painting (`src/assets/images/<name>_<timestamp>.jpg`) only needs three lightweight edits (no component changes required):

1. **`src/data/bibleBooks.ts`** (or `src/data/ntChapterArtwork.ts` for New Testament):
   Add `{ url: '/src/assets/images/<filename>.jpg', caption: 'Classical Study — <Scene> (<Book> <Chapter>)' }` under the `{bookSlug}_{chapter}` key in `CHAPTER_ARTWORK_MAP`.
2. **`src/data/uiStrings.ts`**:
   Add localized caption keys under `artworkCaptions` for English (`en`), Traditional Chinese (`zh`), and Simplified Chinese (`zh-CN`).
3. **`public/data/images/manifest.json`**:
   Add the matching `"{bookSlug}_{chapter}": { "url": "...", "caption": "..." }` entry so offline precaching tracks the asset.

> **Do Not Delete `copy-unbundled-src-assets` in `vite.config.ts`:** Production builds automatically copy `/src/assets` into `dist/src/assets` and Workbox precaches `.jpg` files so every painting loads both online and offline.

#### 4. Verify & Submit Your Branch / PR
Before pushing your branch back to GitHub, verify every manifest file path resolves and the app builds cleanly:

```bash
# Verify every manifest.json image exists on disk
node -e "const fs=require('fs'),m=JSON.parse(fs.readFileSync('public/data/images/manifest.json','utf8'));const bad=Object.entries(m).filter(([,v])=>!fs.existsSync(v.url.startsWith('/src/')?v.url.slice(1):'public'+v.url));console.log('Entries:',Object.keys(m).length,'Missing:',bad.length,bad);"

# Type-check and production build
npm run lint
npm run build
```

Then commit your slot's `.jpg` assets and updated data files (`src/assets/images/`, `src/data/`, `public/data/images/manifest.json`) and open a Pull Request to merge all 23 slots together.

> **Repository Size Tip:** Classic `16:9` `.jpg` paintings average ~500–900 KB each (~0.8 GB for all 1,189 chapters). If deploying as a lightweight web bundle or committing 1,000+ images, consider optimizing `.jpg` quality (`82%` / `1280×720`) or using Git LFS / CDN hosting while keeping Workbox runtime caching enabled.

---

## Clone & Deploy Your Own Scripture Voice Website (Humans & AI)

> **Built-In Website Access:** Visitors can also open this complete guide, copy the AI prompt, and generate a personalized certificate directly inside the live website by clicking the **`?` (How It Works)** button in the top navigation bar and switching to the **Clone This Website** tab.

### Part A: Beginner-Friendly Guide for Humans (Zero Coding Experience Required)

#### 1. Create a Free GitHub Account
1. Open **[github.com](https://github.com)** in your browser and click **Sign up** in the top-right corner.
2. Enter your email address, create a password, and choose a username (for example, `alex-reader`).
3. Complete the human verification step, enter the verification code sent to your email, and choose the **Free** plan.

#### 2. Fork (Copy) the GitHub Repository
In GitHub, **Forking** means creating your own personal, independent copy of the project.
1. While signed in to GitHub, open **[https://github.com/shengliangsong-ai/scripture_voice](https://github.com/shengliangsong-ai/scripture_voice)**.
2. Click the **Fork** button near the top-right corner of the page.
3. Keep the `main` branch option checked and click the green **Create fork** button.
4. Confirm the URL bar now shows `https://github.com/<your-username>/scripture_voice`.

#### 3. Open a Google AI Studio Account
1. Open a new browser tab and go to **[aistudio.google.com](https://aistudio.google.com)**.
2. Sign in with any Google / Gmail account and accept the terms of service if prompted.

#### 4. Import From Your Cloned GitHub Repository
1. In Google AI Studio, open the **Build** section.
2. Click **Import from GitHub** and authorize Google AI Studio to access your GitHub repositories if asked.
3. Select your forked repository (`<your-username>/scripture_voice`) and click **Import**.
4. Wait 15–30 seconds until the live website preview appears.

#### 5. Increase the Web App Version
Give your personal edition its own incremented version number (for example, `1.4.0` → `1.4.1`). Type this in the Google AI Studio chat box:

> *"Please increase the web app version in `package.json` from `1.4.0` to `1.4.1`, then verify lint, tests, and build pass cleanly."*

*(Updating `"version"` in `package.json` automatically updates `__APP_VERSION__` and refreshes the PWA/offline data cache fingerprint in `vite.config.ts`.)*

#### 6. Deploy and Test Your Web App Live
1. Click **Deploy** / **Publish** in Google AI Studio to generate your public `https://...` live website URL.
2. Open your live URL on your computer and phone and verify:
   - **Initial Load**: Scripture Voice loads cleanly without error screens and shows your updated version in **`?` (How It Works)**.
   - **Navigation**: Open the **Index**, select *Psalms 23* or *John 3*, and flip pages in **Book** view.
   - **Audio Playback**: Tap **Listen** and confirm spoken narration plays and continues smoothly to the next chapter.
   - **Full Screen Mode**: Enter and exit **Full Screen** cleanly in Book View on both desktop and mobile/iPhone Home Screen PWA.
   - **Persistence**: Save a bookmark, reload the page, and confirm the bookmark remains saved.

#### 7. Award Yourself the Certificate of Web App Cloning
Once your live website passes all checks, fill in your details using the **Certificate Generator** inside the website (**`?` How It Works → Clone This Website**) or the template below!

---

### Part B: Playbook & Prompt for Claude (or Any AI Assistant)

Copy and paste this prompt into **Claude** (or any AI assistant) to guide or execute all 7 steps:

```markdown
# AI Assistant Role & Goal (For Claude or Any AI Model)
You are guiding a user with **zero software engineering experience** through cloning, versioning, deploying, testing, and certifying a personal copy of **Scripture Voice** (Vite + React 19 + TypeScript + Workbox PWA).
Keep every instruction concrete, jargon-free, and focused on exact clicks or verification checks.

## Project Context
- **Source GitHub Repository**: https://github.com/shengliangsong-ai/scripture_voice
- **Current Version File**: `package.json` -> `"version": "1.4.0"`
- **Cache Coupling**: `vite.config.ts` automatically reads `pkg.version` from `package.json` to compute `__APP_VERSION__` and `__DATA_VERSION__` for Workbox & offline JSON cache busting (`src/utils/appRefresh.ts`).

## 7-Step Execution Workflow

### 1. Create a Free GitHub Account (User Action)
- Direct the user to https://github.com -> **Sign up** -> enter email, password, username -> verify email code -> pick **Free** plan.

### 2. Fork the GitHub Repository (User Action)
- Direct the user to `https://github.com/shengliangsong-ai/scripture_voice`.
- Click **Fork** (top-right) -> keep `main` branch -> click **Create fork**.
- Confirm URL bar now reads `https://github.com/<THEIR_USERNAME>/scripture_voice`.

### 3. Open a Google AI Studio Account (User Action)
- Direct the user to https://aistudio.google.com and sign in with any Google account.

### 4. Import From Their Cloned GitHub Repository (User Action)
- In Google AI Studio, open **Build** -> **Import from GitHub** -> authorize GitHub -> select `<THEIR_USERNAME>/scripture_voice` -> **Import**.
- Wait for the live dev preview to start cleanly.

### 5. Increase the Web App Version (AI Action)
- Update `package.json` `"version"` from `"1.4.0"` to `"1.4.1"` (or requested SemVer).
- Run verification checks before deploying:
  - `npm run lint` (`tsc --noEmit`)
  - `npm test` (`tsx --test tests/*.test.ts`)
  - `npm run build` (verify Vite + Workbox PWA precache build succeeds).

### 6. Deploy and Test Live (User + AI Action)
- Click **Deploy** / **Publish** in Google AI Studio to get the public `https://...` URL.
- Open the live URL and verify 5 smoke checks:
  1. App loads cleanly with zero console/runtime errors and displays the updated version in How It Works.
  2. Chapter navigation works across Old & New Testament books (e.g., Psalms 23, John 3).
  3. Audio playback (**Listen**) speaks chapters and continues smoothly to the next chapter.
  4. Book View Full Screen enters and exits cleanly on desktop and iPhone/Android PWA.
  5. Bookmarks/notes/preferences persist across page reload.

### 7. Award the Certificate of Web App Cloning
- Once live checks pass, collect **Builder Name**, **GitHub Fork URL**, **Live Deployed URL**, and **New Version** (`v1.4.1`), and output the filled **Official Certificate of Web App Cloning**.
```

---

### Certificate of Web App Cloning Template

```text
========================================================================
               ★  CERTIFICATE OF WEB APP CLONING  ★
========================================================================

                      This proudly certifies that

                        [ FULL NAME / USERNAME ]

       has successfully forked, versioned, deployed, and verified
                 a live personal edition of the web app:

                            SCRIPTURE VOICE
         (Offline Bible Audio, Study, Book View & Devotional PWA)

  --------------------------------------------------------------------
   New App Version   : v1.4.1
   Cloned From       : https://github.com/shengliangsong-ai/scripture_voice
   Forked Repository : https://github.com/[username]/scripture_voice
   Live Website URL  : https://[your-live-app-url]
   Verification      : Build, Lint, Automated Tests & Live Smoke Check
   Date Awarded      : [YYYY-MM-DD]
  --------------------------------------------------------------------

   Recognized for completing every stage of modern AI-assisted cloud
   publishing—from GitHub repository ownership to live web deployment.

   Issued by: Scripture Voice Project (Shengliang Song)
========================================================================
```


