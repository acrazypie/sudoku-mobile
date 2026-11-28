package com.egenesio.sudoku;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // local plugins must be registered before super.onCreate
        registerPlugin(WindowBackgroundPlugin.class);
        Flavor.registerPlugins(this); // the in-app updater, GitHub build only
        super.onCreate(savedInstanceState);
    }
}
