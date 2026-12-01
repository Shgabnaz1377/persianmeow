package com.shabnazghaffari.persianmeow;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Bridge from the web app to the home-screen widget (src/lib/widget.ts): the app sends a small JSON snapshot
 * (streak, today's XP, goal, word of the day), which is saved for the widget and shown at once.
 */
@CapacitorPlugin(name = "WidgetBridge")
public class WidgetBridgePlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        String snapshot = call.getString("snapshot");
        if (snapshot == null) {
            call.reject("snapshot missing");
            return;
        }
        StreakWidget.save(getContext(), snapshot);
        call.resolve();
    }
}
