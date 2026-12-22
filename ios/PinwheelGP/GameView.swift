import SwiftUI
import WebKit

/// Hosts the game full screen. Its files are bundled in the app, so it needs no internet.
struct GameView: UIViewRepresentable {
    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(BundledFiles(), forURLScheme: "pinwheel")
        config.mediaTypesRequiringUserActionForPlayback = []
        config.allowsInlineMediaPlayback = true
        config.userContentController.add(context.coordinator, name: "pinwheel")

        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 0.08, green: 0.40, blue: 0.82, alpha: 1)
        view.scrollView.isScrollEnabled = false
        view.scrollView.bounces = false
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.allowsLinkPreview = false
        context.coordinator.attach(view)
        view.load(URLRequest(url: URL(string: "pinwheel://game/index.html")!))
        return view
    }

    func updateUIView(_ view: WKWebView, context: Context) {}

    /// Passes packets between the game and the Wi-Fi link.
    @MainActor
    final class Coordinator: NSObject, WKScriptMessageHandler {
        private let link = LocalLink()
        private weak var view: WKWebView?

        func attach(_ view: WKWebView) {
            self.view = view
            link.onPacket = { [weak self] text in self?.deliver(text) }
        }

        private func deliver(_ text: String) {
            // Encoded as a JSON string, so nothing a peer sends can run as code.
            guard let data = try? JSONEncoder().encode(text),
                  let literal = String(data: data, encoding: .utf8) else { return }
            view?.evaluateJavaScript("window.pinwheelReceive&&window.pinwheelReceive(\(literal))", completionHandler: nil)
        }

        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard let body = message.body as? [String: String], let kind = body["t"], let data = body["d"] else { return }
            switch kind {
            case "start": link.start(id: data)
            case "send": link.send(data)
            default: break
            }
        }
    }
}

/// Serves the bundled `web` folder (JavaScript modules cannot load from file URLs).
final class BundledFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.bundleURL.appendingPathComponent("web", isDirectory: true).standardizedFileURL
    private let types = ["html": "text/html", "js": "text/javascript", "woff2": "font/woff2", "txt": "text/plain"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        let headers = ["Content-Type": types[file.pathExtension] ?? "application/octet-stream",
                       "Content-Length": String(data.count),
                       "Access-Control-Allow-Origin": "*"]
        guard let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers) else { return }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
