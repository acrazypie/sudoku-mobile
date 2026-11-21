# Building the iOS app on Linux with xtool

[xtool](https://github.com/xtool-org/xtool) ("cross-platform Xcode replacement") builds a
**SwiftPM package** into an iOS app, signs it with your Apple ID and installs it on an iPhone
over USB, all from Linux. Checked against xtool `main` @ `96df465` (2026-11-20).

## Verdict

**Likely possible, as a second iOS build path next to the Xcode project — not a replacement.**

| Need | xtool | Notes |
|---|---|---|
| Build Capacitor's `ios/App/App.xcodeproj` as is | ❌ | xtool builds SwiftPM packages (it generates its own Xcode project internally), not existing `.xcodeproj` files |
| Capacitor + Cordova (shipped as binary `.xcframework`s by `capacitor-swift-pm`) | ✅ probably | xtool's packer embeds dynamic binary targets into `Frameworks/` (`PackLib/Packer.swift`) — not yet proven with Capacitor's frameworks |
| Our 7 plugins (`@capacitor/app`, `haptics`, …) | ✅ probably | each has a `Package.swift`; same as `ios/App/CapApp-SPM` |
| Web files at the bundle root (`public/`, `capacitor.config.json`) | ✅ | `xtool.yml` → `resources:` are copied to the app root |
| `Main.storyboard`, `LaunchScreen.storyboard` | ❌ | no `ibtool` on Linux → create the window and `CAPBridgeViewController` in Swift code, use a plist `UILaunchScreen` |
| `Assets.xcassets` (icon, splash) | ❌ | no `actool` on Linux → `iconPath:` (one 1024 px PNG) + loose `Splash.png` files |
| iOS Simulator | ❌ | macOS only. xtool installs on a **real iPhone** via USB |
| TestFlight / App Store upload | ❌ | still needs the paid program + a Mac or the macOS CI runner (Phase 6) |

So xtool would let you **run and test the app on your own iPhone from Linux**. Release builds
should still come from the Xcode project (Mac or macOS CI).

## What I need from you (I can't do these)

1. **An iPhone** with a USB cable, set to Developer Mode (Settings → Privacy & Security), trusting this computer.
2. **An Apple ID** to sign in to xtool (`xtool setup`).
   - Free Apple ID: works, uses private Apple APIs (xtool suggests a throwaway Apple ID); apps
     expire after 7 days and you can have 3 sideloaded apps at once.
   - Paid Apple Developer Program: use an App Store Connect **API key** instead (recommended).
   - You type the credentials yourself; I never handle them.
3. **`Xcode.xip`** (the version the xtool docs name, currently 27.1), downloaded by you from
   <https://developer.apple.com/download/all/?q=Xcode> (needs your Apple ID and accepting Apple's licence).
   xtool extracts the iOS SDK from it.
4. Permission to install the **Swift 6.4 toolchain** (swift.org, a few GB) and **xtool**
   (AppImage from GitHub releases) on this machine. `usbmuxd` is already installed.

## Plan once those are in place

A new folder in this repo, built from the same `www/` and `capacitor.config.json` as the Xcode project:

```
ios-xtool/
  Package.swift      # app target depending on capacitor-swift-pm + the 7 plugin packages
                     # (paths into ../node_modules, like ios/App/CapApp-SPM)
  xtool.yml          # bundleID com.egenesio.sudoku, iconPath, infoPath,
                     # resources: [public, capacitor.config.json, Splash.png]
  Info.plist         # UILaunchScreen (plist, no storyboard), status bar, orientations
  Sources/Sudoku/App.swift   # @main AppDelegate: UIWindow + CAPBridgeViewController
```

- `npm run ios:xtool` would run the web build, `cap sync ios` (for the plugin list in
  `capacitor.config.json`), copy `www/` → `ios-xtool/public/`, then `xtool dev` (build, sign, install, launch).
- Nothing changes for the Xcode project or for Android.

### Steps (to run after setup)

```bash
xtool setup                 # you: sign in, point it at Xcode.xip
xtool devices               # the iPhone should be listed
npm run ios:xtool           # build, sign, install, launch
```

## Risks to check first

1. **Capacitor's binary frameworks**: linking/embedding `Capacitor.xcframework` / `Cordova.xcframework`
   under xtool is the main unknown. If it fails, Capacitor can be built from source
   (`node_modules/@capacitor/ios` has the Swift/Obj-C sources), but that needs separate targets for the
   Obj-C parts.
2. **Plugin registration**: Capacitor finds plugins through `packageClassList` in
   `capacitor.config.json`; the classes must be linked into the binary (not dead-stripped).
3. **Splash screen**: the plugin loads an image named `Splash`; without an asset catalog it has
   to come from a loose `Splash.png` (dark/light variants are not automatic).
4. **Free Apple ID limits**: 7-day expiry, 3 apps, private APIs — fine for testing, not for users.
