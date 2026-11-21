# iOS: what's needed to continue

Everything for iOS is already in the repo (`ios/` project, plugins, `native/bridge.js`),
but it has **never been built or run**: iOS builds need macOS + Xcode, and this
project is developed on Linux.

## What I need from you

| Need | For | Required now? |
|---|---|---|
| A Mac (or the `macos-latest` GitHub runner, Phase 6) with **Xcode 26+** | building, iOS Simulator testing | Yes, to finish Phase 3 and 4 on iOS |
| Free Apple ID signed into Xcode | running on your own iPhone (7-day builds) | Optional |
| **Apple Developer Program** membership ($99/yr) | TestFlight, App Store, push, 1-year signing | Only before release |
| App Store Connect app record for `com.egenesio.sudoku` | TestFlight / release | Only before release |

The Simulator does **not** need a paid account.

No Mac? See `docs/IOS-XTOOL.md`: xtool can build, sign and install the app on a real iPhone from Linux (no Simulator).

## Steps on the Mac

```bash
git clone --recurse-submodules <sudoku-app repo> && cd sudoku-app
npm ci
npm run ios          # build web → cap sync → opens Xcode
```

In Xcode: pick an iPhone simulator → Run. (Capacitor 8 uses Swift Package
Manager, so no CocoaPods step.)

## Phase 3 checks still to do on iOS

- [ ] App launches, splash hides once the game appears.
- [ ] Status bar icons are dark in light theme, light in dark theme, and flip when toggling.
- [ ] Notch / Dynamic Island: top nav sits below it; home indicator doesn't cover the
      number pad or the "New game" button (`env(safe-area-inset-*)`).
- [ ] No text selection / callout on long-press, no rubber-band bounce.
- [ ] Mid-game, swipe to home → reopen: game is paused, time kept.
- [ ] Force-quit (swipe up in app switcher) → reopen: "Continue" with progress.
- [ ] Simulator → Device → Erase is not needed, but check data survives
      Settings → Safari → Clear History (only affects Safari, so it should).
- [ ] Haptics need a real iPhone (the Simulator has none).
- [ ] Settings → Export opens the share sheet (Save to Files works); Import picks that file and restores progress.

## Known iOS-specific risks to watch

- `overscroll-behavior: none` stops bounce on iOS 16+. If bounce still appears,
  set `ios.scrollEnabled` per-screen is not an option (home scrolls); instead add
  `WKWebView.scrollView.bounces = false` in a small `AppDelegate` / view controller tweak.
- Status bar style: Capacitor needs `UIViewControllerBasedStatusBarAppearance = YES`
  (the default in the generated `Info.plist`).
