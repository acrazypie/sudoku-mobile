package com.egenesio.sudoku;

import com.getcapacitor.BridgeActivity;

/**
 * The "github" build (the APK attached to GitHub releases) can update itself:
 * it registers ApkInstallerPlugin and asks for REQUEST_INSTALL_PACKAGES
 * (src/github/AndroidManifest.xml). The "play" build has neither, since
 * Play Store apps must update only through Google Play.
 */
final class Flavor {
    private Flavor() {}

    static void registerPlugins(BridgeActivity activity) {
        activity.registerPlugin(ApkInstallerPlugin.class);
    }
}
