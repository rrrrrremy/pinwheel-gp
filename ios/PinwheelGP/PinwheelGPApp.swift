import SwiftUI
import UIKit

@main
struct PinwheelGPApp: App {
    var body: some Scene {
        WindowGroup {
            GameView()
                .ignoresSafeArea()
                // Edge swipes reach the steering first instead of the system.
                .defersSystemGestures(on: .all)
                .persistentSystemOverlays(.hidden)
                .statusBarHidden()
                .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
        }
    }
}
