package ar.hame.operacionplata;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Operación Plata: el juego entero (página, voces, música y modelos) sale de los assets de la APK, sin servidor ni internet.
 *  Origen fijo y https, para que fetch() y el guardado (localStorage) funcionen igual que en la web. La app no pide permiso de internet. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net", RAIZ = "https://" + HOST + "/";
    private WebView web;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        arma();
    }

    private void arma() {
        web = new WebView(this);
        web.setBackgroundColor(Color.BLACK);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);   // todo está en la APK: que una versión vieja en caché no tape a la nueva
        s.setTextZoom(100);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return HOST.equals(r.getUrl().getHost()) ? sirve(r.getUrl().getPath()) : null; }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
            /* si el teléfono se queda sin memoria, Android mata el proceso de la página: se vuelve a abrir en vez de cerrar la app */
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                v.destroy();
                Toast.makeText(MainActivity.this, "Faltó memoria. Bajá la calidad en Opciones. Tu progreso quedó guardado.", Toast.LENGTH_LONG).show();
                arma();
                return true;
            }
        });
        web.loadUrl(RAIZ + "index.html");
        inmersivo();
    }

    private WebResourceResponse sirve(String ruta) {
        String p = ruta == null || ruta.length() < 2 ? "index.html" : ruta.substring(1);
        Map<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        try {
            return new WebResourceResponse(tipo(p), p.endsWith(".html") || p.endsWith(".json") ? "utf-8" : null, 200, "OK", h, getAssets().open(p, AssetManager.ACCESS_STREAMING));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "No encontrado", h, new ByteArrayInputStream(new byte[0]));
        }
    }

    private static String tipo(String p) {
        switch (p.substring(p.lastIndexOf('.') + 1)) {
            case "html": return "text/html";
            case "json": return "application/json";
            case "glb": return "model/gltf-binary";
            case "jpg": return "image/jpeg";
            case "png": return "image/png";
            case "webp": return "image/webp";
            case "mp3": return "audio/mpeg";
            case "ogg": return "audio/ogg";
            default: return "application/octet-stream";
        }
    }

    private void inmersivo() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) inmersivo(); }
    @Override protected void onPause() { web.evaluateJavascript("typeof JUEGO!=='undefined'&&JUEGO.on&&!UI.enPausa&&dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}))", null); web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    /** Atrás: en partida, pausa; en el menú, sale. */
    @Override public void onBackPressed() {
        web.evaluateJavascript("(function(){if(typeof JUEGO==='undefined'||!JUEGO.on)return 0;dispatchEvent(new KeyboardEvent('keydown',{code:'Escape',key:'Escape'}));return 1})()", v -> { if (!"1".equals(v)) finish(); });
    }
    @Override protected void onDestroy() { if (web != null) web.destroy(); super.onDestroy(); }
}
