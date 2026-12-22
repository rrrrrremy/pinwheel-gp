import Foundation
import MultipeerConnectivity
import UIKit

/// Finds other phones running the game on the same Wi-Fi and swaps packets with them directly.
/// There is no server and no pairing screen: every phone advertises and browses, and the one with
/// the lower id sends the invitation so that two phones never invite each other at once.
final class LocalLink: NSObject {
    var onPacket: ((String) -> Void)?

    private let service = "pinwheel-gp"
    private var id = ""
    private var peer: MCPeerID?
    private var session: MCSession?
    private var advertiser: MCNearbyServiceAdvertiser?
    private var browser: MCNearbyServiceBrowser?
    private var found: [MCPeerID: String] = [:]
    private var retry: Timer?

    func start(id: String) {
        stop()
        self.id = id
        let peer = MCPeerID(displayName: id)
        let session = MCSession(peer: peer, securityIdentity: nil, encryptionPreference: .required)
        session.delegate = self
        let advertiser = MCNearbyServiceAdvertiser(peer: peer, discoveryInfo: ["id": id], serviceType: service)
        advertiser.delegate = self
        let browser = MCNearbyServiceBrowser(peer: peer, serviceType: service)
        browser.delegate = self
        self.peer = peer
        self.session = session
        self.advertiser = advertiser
        self.browser = browser
        advertiser.startAdvertisingPeer()
        browser.startBrowsingForPeers()
        // Invitations can be lost, and phones drop out when locked, so keep asking.
        retry = Timer.scheduledTimer(withTimeInterval: 4, repeats: true) { [weak self] _ in self?.inviteAll() }
    }

    func stop() {
        retry?.invalidate()
        advertiser?.stopAdvertisingPeer()
        browser?.stopBrowsingForPeers()
        session?.disconnect()
        found.removeAll()
    }

    func send(_ text: String) {
        guard let session, !session.connectedPeers.isEmpty else { return }
        try? session.send(Data(text.utf8), toPeers: session.connectedPeers, with: .unreliable)
    }

    private func inviteAll() {
        guard let session else { return }
        for (other, otherId) in found where id < otherId && !session.connectedPeers.contains(other) {
            browser?.invitePeer(other, to: session, withContext: nil, timeout: 8)
        }
    }
}

extension LocalLink: MCSessionDelegate {
    func session(_ session: MCSession, didReceive data: Data, fromPeer peerID: MCPeerID) {
        guard data.count < 8192, let text = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { [weak self] in self?.onPacket?(text) }
    }

    func session(_ session: MCSession, peer peerID: MCPeerID, didChange state: MCSessionState) {}
    func session(_ session: MCSession, didReceive stream: InputStream, withName streamName: String, fromPeer peerID: MCPeerID) {}
    func session(_ session: MCSession, didStartReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, with progress: Progress) {}
    func session(_ session: MCSession, didFinishReceivingResourceWithName resourceName: String, fromPeer peerID: MCPeerID, at localURL: URL?, withError error: Error?) {}
}

extension LocalLink: MCNearbyServiceAdvertiserDelegate {
    func advertiser(_ advertiser: MCNearbyServiceAdvertiser, didReceiveInvitationFromPeer peerID: MCPeerID,
                    withContext context: Data?, invitationHandler: @escaping (Bool, MCSession?) -> Void) {
        let room = (session?.connectedPeers.count ?? 0) < 7
        invitationHandler(room, session)
    }
}

extension LocalLink: MCNearbyServiceBrowserDelegate {
    func browser(_ browser: MCNearbyServiceBrowser, foundPeer peerID: MCPeerID, withDiscoveryInfo info: [String: String]?) {
        guard let other = info?["id"], other != id else { return }
        DispatchQueue.main.async { [weak self] in
            self?.found[peerID] = other
            self?.inviteAll()
        }
    }

    func browser(_ browser: MCNearbyServiceBrowser, lostPeer peerID: MCPeerID) {
        DispatchQueue.main.async { [weak self] in self?.found[peerID] = nil }
    }
}
