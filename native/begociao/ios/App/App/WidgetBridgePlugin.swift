import Foundation
import Capacitor
import WidgetKit

/// Bridge from the web app to the home-screen widget (src/lib/widget.ts): the app sends a small JSON snapshot
/// (streak, today's XP, goal, word of the day), saved in the App Group the widget extension reads (HomeWidget).
@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)
    ]

    /// The App Group shared with the widget: "group." + this app's bundle id (App.entitlements).
    static var appGroup: String { "group." + (Bundle.main.bundleIdentifier ?? "") }

    @objc func update(_ call: CAPPluginCall) {
        guard let snapshot = call.getString("snapshot") else {
            call.reject("snapshot missing")
            return
        }
        UserDefaults(suiteName: Self.appGroup)?.set(snapshot, forKey: "snapshot")
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }
}
