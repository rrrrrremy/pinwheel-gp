# Pinwheel GP

An original kart racer for phones: eight racers, three courses, drifting, seven items, computer opponents and live races between phones.

## Play in a browser with race codes
Serve this folder from any https address (GitHub Pages works: Settings, Pages, branch `main`, folder `/ (root)`). One phone taps **Create race**, the other types the code or opens the shared link. No accounts and nothing to install.
The public PeerJS service introduces the phones; after that they connect directly, falling back to a PeerJS relay only if the network blocks a direct link.

## Install it on iPhones (no internet needed to play)
Needs a Mac with Xcode 16 or later.
1. Open `ios/PinwheelGP.xcodeproj`.
2. Under Signing & Capabilities, choose your team and change the bundle identifier to something of your own.
3. Plug in each iPhone and press Run.
4. Open the game on both phones and allow Local Network access. Each shows the other's name, then tap **Race together**.

With a free Apple ID the app stops opening after 7 days until you run it from Xcode again.

## Play over Wi-Fi without a Mac
Run `npm install`, then `npm start` on any computer, and open the printed address in Safari on each phone. The phones and the computer must be on the same Wi-Fi.

## Controls
Phone: slide your left thumb to steer; the kart accelerates by itself. Hold Drift in a corner and let go for a boost. Tap Drift in the air off a ramp for a landing boost. Tap the round button to use an item.
Keyboard: arrows, Space to drift, E for items, Down to brake.

## Files
`web/js/track.js` courses, `world.js` scenery, `models.js` racers, `game.js` driving and items, `net.js` phone-to-phone play, `audio.js` sound and music. `server.js` is the Wi-Fi server and `ios/` is the iPhone app.
