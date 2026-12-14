package ar.aethrion.juego;

import android.app.Activity;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

/** Aethrion 1922 · envoltorio WebView. Sirve app/src/main/assets/ (el contenido de unificado/dist: launcher, un HTML por modo,
 *  js/, voz/, assets/) como https://appassets.androidplatform.net/assets/ con WebViewAssetLoader: los scripts, los mp3 y los
 *  fetch('assets/…') salen de archivos sueltos del APK, sin servidor y sin internet. El origen es siempre el mismo, así que
 *  el guardado unificado (localStorage) persiste entre los modos. */
public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        setContentView(web);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // opciones y partidas guardadas (localStorage)
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        /* Todo sale del APK: sin caché HTTP. Con LOAD_DEFAULT, tras instalar una versión nueva el WebView podía servir
           un HTML viejo que apunta a js/<nombre>-<hash viejo>.js, archivos que ya no existen: el juego no arrancaba. */
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        web.setBackgroundColor(0xff000000);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }
        });
        limpiarSiActualizo();
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
        inmersivo();
    }

    /** Tras instalar una versión nueva: vacía la caché del WebView (el guardado en localStorage se conserva). */
    private void limpiarSiActualizo() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            String v = pi.lastUpdateTime + ":" + pi.versionCode;
            SharedPreferences sp = getSharedPreferences("aethrion", MODE_PRIVATE);
            if (!v.equals(sp.getString("ver", ""))) {
                web.clearCache(true);
                sp.edit().putString("ver", v).apply();
            }
        } catch (Exception e) {
            web.clearCache(true);
        }
    }

    private void inmersivo() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) inmersivo(); }
    @Override protected void onPause() { super.onPause(); web.onPause(); web.pauseTimers(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); web.resumeTimers(); }
    /** Atrás: en el launcher cierra la app; dentro de un modo manda Escape (pausa / volver desde la pantalla de carga). */
    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){if(window.AE_LAUNCHER)return 'launcher';var e=new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true});window.dispatchEvent(e);document.dispatchEvent(e);return 'juego'})()",
                v -> { if (v != null && v.contains("launcher")) finish(); });
    }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); } super.onDestroy(); }
}
