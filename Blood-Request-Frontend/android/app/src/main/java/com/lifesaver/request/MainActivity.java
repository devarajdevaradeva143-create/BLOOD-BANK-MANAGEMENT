package com.lifesaver.request;

import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Always start the WebView from the app's start URL. Restoring the
        // saved bridge state would reopen the last visited route without
        // re-running the JS entry point, so the welcome screen would be
        // skipped on relaunch.
        super.onCreate(null);
        // Hide the Android WebView's native scroll indicator for a cleaner UI.
        // Scrolling itself still works.
        hideWebViewScrollbars(findViewById(android.R.id.content));
    }

    private void hideWebViewScrollbars(View view) {
        if (view instanceof WebView) {
            view.setVerticalScrollBarEnabled(false);
            view.setHorizontalScrollBarEnabled(false);
            return;
        }
        if (view instanceof ViewGroup) {
            ViewGroup group = (ViewGroup) view;
            for (int i = 0; i < group.getChildCount(); i++) {
                hideWebViewScrollbars(group.getChildAt(i));
            }
        }
    }
}
