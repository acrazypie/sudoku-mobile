# sudoku-app

iOS and Android apps for [sudoku-game](https://github.com/acrazypie/sudoku-game), built with Capacitor.
The game itself lives in the `web/` submodule and is never edited from here.

## Setup

```bash
git clone --recurse-submodules <this repo>
npm ci
```

## Commands

| Command | What it does |
|---|---|
| `npm run build` | copies the game from `web/` into `www/` and injects `native/` |
| `npm run sync` | build + `cap sync` (copies into the native projects) |
| `npm run android` | sync + open Android Studio |
| `npm run ios` | sync + open Xcode (macOS only) |
| `WEB_DIR=../sudoku-game npm run sync` | build from a local, unpushed web checkout |
| `PREVIEW=ios npm run build` | app UI in a desktop browser with a fake Capacitor (`python3 -m http.server -d www`); run `npm run build` again before syncing |
| `npm run assets` | regenerate all icons and splash screens from `scripts/icon.mjs` (one sudoku box with a selected 7; needs headless Chrome) |

Update the game: `git submodule update --remote web && git add web && git commit`.

## Layout

- `web/` — the game (submodule, public repo)
- `native/bridge.js` — storage (Preferences), haptics, pause on background, Android back button, status bar, splash
- `native/ui.js` — app-only markup hooks: tab bar, play header, Settings as a page (haptics, appearance, language rows)
- `native/app.css` — app-only CSS (iOS + Android look, no selection/callout/overscroll), scoped to `html[data-platform="ios|android"]`
- `scripts/build-web.mjs` — the copy step (no bundler)
- `android/`, `ios/` — generated native projects (committed)
- `docs/IOS-TODO.md` — what's needed to build and test on iOS
- `docs/mockups/redesign/` — the approved 2.0 design (family style of Slate, Color, Palette) and icon; `src/` regenerates them
- `docs/mockups/websync/`, `docs/mockups/icon-v2/` — the home with pills and the "Select difficulty" card; the icon directions (E chosen)
- `store/` — Play listing text and graphics; `store/src/capture.sh` + `make.mjs` rebuild them
- `docs/PLAY-CONSOLE.md` — publishing on Google Play
- `.github/workflows/` — `build.yml` (debug APK + iOS Simulator build), `release.yml` (signed APK/AAB on a `v*` tag)

## Releasing Android

1. Bump `versionCode` / `versionName` in `android/app/build.gradle`.
2. Commit, then `git tag v1.2 && git push origin main v1.2`.
3. The Release workflow signs with the upload key (repo secrets), checks that the version matches the tag, and publishes `sudoku-v1.2` with the APK, the AAB and checksums. Upload the AAB to Play Console (Play App Signing).

Two Android flavors: `github` (the release APK; checks this repo's latest release and installs updates in the app, after a SHA-256 check) and `play` (the AAB for Google Play, with no self-update code or install permission).

Local signed build: copy `android/keystore.properties.example` to `android/keystore.properties` (git-ignored), fill in the password, then `cd android && ./gradlew assembleGithubRelease bundlePlayRelease`.

## Android without Android Studio

```bash
cd android && ./gradlew assembleGithubDebug    # needs ANDROID_HOME or android/local.properties
~/Android/Sdk/emulator/emulator -avd sudoku_api36 -gpu host   # -gpu host: default GPU mode crashes on Wayland
adb install -r app/build/outputs/apk/github/debug/app-github-debug.apk
```
