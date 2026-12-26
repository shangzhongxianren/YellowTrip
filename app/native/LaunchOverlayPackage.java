package com.yellowtrip.launch;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ImageView;

import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.uimanager.ViewManager;

import java.lang.ref.WeakReference;
import java.util.Collections;
import java.util.List;

/** The window outlives the React surface while Revopush replaces the JS runtime. */
public final class LaunchOverlayPackage implements ReactPackage {
    @Override
    public List<NativeModule> createNativeModules(ReactApplicationContext context) {
        return Collections.singletonList(new LaunchOverlay(context));
    }

    @Override
    public List<ViewManager> createViewManagers(ReactApplicationContext context) {
        return Collections.emptyList();
    }

    public static final class LaunchOverlay extends ReactContextBaseJavaModule {
        private static final Handler main = new Handler(Looper.getMainLooper());
        private static WeakReference<ViewGroup> window = new WeakReference<>(null);
        private static WeakReference<ImageView> held = new WeakReference<>(null);

        LaunchOverlay(ReactApplicationContext context) {
            super(context);
        }

        @Override
        public String getName() {
            return "TripLaunchOverlay";
        }

        @ReactMethod
        public void hold(Promise result) {
            main.post(() -> {
                try {
                    Activity activity = getReactApplicationContext().getCurrentActivity();
                    if (activity == null || activity.isFinishing() || activity.isDestroyed()) return;
                    ViewGroup decor = (ViewGroup) activity.getWindow().getDecorView();
                    // Draw only our opaque launch view, never the underlying account or home UI.
                    View launch = decor.findViewWithTag("launch");
                    if (launch == null || !launch.isShown() || held.get() != null) return;
                    int w = launch.getWidth(), h = launch.getHeight();
                    if (w <= 0 || h <= 0) return;
                    float scale = Math.min(1f, 1920f / Math.max(w, h));
                    Bitmap frame = Bitmap.createBitmap(Math.round(w * scale),
                            Math.round(h * scale), Bitmap.Config.ARGB_8888);
                    Canvas canvas = new Canvas(frame);
                    canvas.scale(scale, scale);
                    launch.draw(canvas);

                    int[] xy = new int[2];
                    launch.getLocationInWindow(xy);
                    ImageView image = new ImageView(activity);
                    image.setScaleType(ImageView.ScaleType.FIT_XY);
                    image.setImageBitmap(frame);
                    image.layout(xy[0], xy[1], xy[0] + w, xy[1] + h);
                    decor.getOverlay().add(image);
                    window = new WeakReference<>(decor);
                    held = new WeakReference<>(image);
                    // Even a failed JS reload cannot leave a permanent cover.
                    main.postDelayed(() -> remove(decor, image), 8000);
                } catch (RuntimeException | OutOfMemoryError ignored) {
                    // Low-memory devices can still apply the update normally.
                } finally {
                    result.resolve(null);
                }
            });
        }

        private static void remove(ViewGroup decor, ImageView image) {
            if (held.get() != image) return;
            held.clear();
            window.clear();
            decor.getOverlay().remove(image);
            image.setImageDrawable(null);
        }

        @ReactMethod
        public void release() {
            main.post(() -> {
                ImageView image = held.get();
                ViewGroup decor = window.get();
                if (image == null || decor == null) return;
                decor.postOnAnimation(() -> {
                    if (held.get() != image) return;
                    image.animate().alpha(0f).setDuration(180)
                            .withEndAction(() -> remove(decor, image)).start();
                });
            });
        }
    }
}
