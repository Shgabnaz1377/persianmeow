import UIKit
import Capacitor

/// The app's web view (Main.storyboard), with the app's own plugins registered.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(WidgetBridgePlugin())
    }
}
