package vn.growup.app;

import android.os.Bundle;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        getBridge().setWebViewClient(new KeptPages(getBridge()));
    }

    /**
     * Capacitor shows the "no network" page as soon as a page request fails, even when it is the service worker's own
     * request and a kept page is about to open. This one waits, and shows it only when nothing opened.
     */
    private static class KeptPages extends BridgeWebViewClient {

        private final Bridge bridge;
        private boolean failed;

        KeptPages(Bridge bridge) {
            super(bridge);
            this.bridge = bridge;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) failed = true;
        }

        /** The service worker opens the kept page on a server error; without one, the server's own page shows. */
        @Override
        public void onReceivedHttpError(WebView view, WebResourceRequest request, WebResourceResponse response) {}

        @Override
        public void onPageFinished(WebView view, String url) {
            super.onPageFinished(view, url);
            if (!failed) return;
            failed = false;
            view.evaluateJavascript("location.protocol", (protocol) -> {
                if (protocol.contains("chrome-error")) view.loadUrl(bridge.getErrorUrl());
            });
        }
    }
}
