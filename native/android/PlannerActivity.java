package app.my2027.planner;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintManager;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.IOException;
import java.io.OutputStream;

public final class PlannerActivity extends Activity {
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final int OPEN = 1, SAVE = 2;
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private String pendingFile;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(255, 249, 248));
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportMultipleWindows(false);
        web.setWebViewClient(new LocalClient());
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                                       FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                try {
                    startActivityForResult(params.createIntent(), OPEN);
                } catch (android.content.ActivityNotFoundException e) {
                    picker.onReceiveValue(null);
                    picker = null;
                }
                return true;
            }
        });
        web.addJavascriptInterface(new FileActions(), "My2027Android");
        web.loadUrl(ORIGIN + (getIntent().getBooleanExtra("water", false) ? "/health/water" : "/dashboard"));
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (intent.getBooleanExtra("water", false)) {
            web.evaluateJavascript("history.pushState(null,'','/health/water');window.dispatchEvent(new PopStateEvent('popstate'));window.scrollTo(0,0)", null);
        }
    }

    // Serve only packaged resources. No network permission or remote scripts.
    private final class LocalClient extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (uri.toString().startsWith(ORIGIN + "/")) return false;
            if (request.hasGesture() && request.isForMainFrame() && "https".equals(uri.getScheme())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (android.content.ActivityNotFoundException ignored) {}
            }
            return true;
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getPath();
            if (!uri.toString().startsWith(ORIGIN + "/") || path == null || path.contains("..")
                    || path.startsWith("/api/")) return missing();
            String file = request.isForMainFrame() ? "index.html" : path.substring(1);
            String ext = file.substring(file.lastIndexOf('.') + 1);
            String mime = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            if (ext.equals("js")) mime = "application/javascript";
            if (ext.equals("css")) mime = "text/css";
            if (ext.equals("woff2")) mime = "font/woff2";
            if (mime == null) mime = "application/octet-stream";
            try {
                return new WebResourceResponse(mime, "UTF-8", getAssets().open(file));
            } catch (IOException e) {
                return missing();
            }
        }

        private WebResourceResponse missing() {
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
        }
    }

    @Override protected void onResume() { super.onResume(); DiaryReceiver.visible = true; }
    @Override protected void onPause() { DiaryReceiver.visible = false; super.onPause(); }

    public final class FileActions {
        @JavascriptInterface public void updateDiary(String json) {
            runOnUiThread(() -> DiaryReceiver.update(PlannerActivity.this, json));
        }

        @JavascriptInterface public boolean exactAllowed() { return DiaryReceiver.exactAllowed(PlannerActivity.this); }

        @JavascriptInterface public void checkAlerts() {
            runOnUiThread(() -> DiaryReceiver.check(PlannerActivity.this, false));
        }

        @JavascriptInterface public void testWater(boolean hidden) {
            runOnUiThread(() -> DiaryReceiver.notifyWater(PlannerActivity.this, hidden, true));
        }

        @JavascriptInterface public boolean adhanPlaying() { return AdhanService.playing; }

        @JavascriptInterface public void stopAdhan() {
            runOnUiThread(() -> stopService(new Intent(PlannerActivity.this, AdhanService.class)));
        }

        @JavascriptInterface public void alertSettings(boolean exact) {
            runOnUiThread(() -> {
                Intent intent = exact && android.os.Build.VERSION.SDK_INT >= 31
                    ? new Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))
                    : new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                try { startActivity(intent); }
                catch (android.content.ActivityNotFoundException e) {
                    Toast.makeText(PlannerActivity.this, "افتحي إعدادات التطبيق من الهاتف", Toast.LENGTH_LONG).show();
                }
            });
        }

        @JavascriptInterface public void enableAlerts() {
            if (android.os.Build.VERSION.SDK_INT >= 33)
                runOnUiThread(() -> requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 3));
        }

        @JavascriptInterface public boolean alertsAllowed() {
            return getSystemService(android.app.NotificationManager.class).areNotificationsEnabled();
        }

        @JavascriptInterface public void saveFile(String filename, String type, String base64) {
            runOnUiThread(() -> {
                if (pendingFile != null) return;
                pendingFile = base64;
                Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(type).putExtra(Intent.EXTRA_TITLE, filename);
                try {
                    startActivityForResult(save, SAVE);
                } catch (android.content.ActivityNotFoundException e) {
                    pendingFile = null;
                    saveFailed();
                }
            });
        }

        @JavascriptInterface public void printPage() {
            runOnUiThread(() -> ((PrintManager) getSystemService(PRINT_SERVICE))
                .print("My 2027", web.createPrintDocumentAdapter("My 2027"), null));
        }
    }

    private void saveFailed() {
        Toast.makeText(this, "تعذّر حفظ الملف", Toast.LENGTH_LONG).show();
    }

    @Override protected void onActivityResult(int code, int result, Intent data) {
        super.onActivityResult(code, result, data);
        if (code == OPEN && picker != null) {
            picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
            picker = null;
        } else if (code == SAVE) {
            String file = pendingFile;
            pendingFile = null;
            if (result != RESULT_OK || data == null || data.getData() == null || file == null) return;
            new Thread(() -> {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    if (out == null) throw new IOException();
                    out.write(Base64.decode(file, Base64.DEFAULT));
                } catch (IOException | RuntimeException e) {
                    runOnUiThread(this::saveFailed);
                }
            }).start();
        }
    }

    @Override public void onBackPressed() {
        if (web.canGoBack()) web.goBack();
        else super.onBackPressed();
    }
}
