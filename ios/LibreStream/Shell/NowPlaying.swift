import Foundation
import MediaPlayer
import UIKit
import AVFoundation

/// Pantalla de bloqueo y Centro de control de iOS: título, artista, carátula cuadrada, barra de tiempo y los botones
/// anterior / siguiente (sin «±10 s»). La interfaz web envía los datos; los botones vuelven a ella como eventos.
final class NowPlayingBridge {
    /// Se llama con {"cmd": "play" | "pause" | "next" | "prev" | "seek", "position": segundos}.
    var onCommand: (([String: Any]) -> Void)?

    private var info: [String: Any] = [:]
    private var configured = false
    private var holding = false   // true solo mientras está en pausa: sonando manda el reproductor de YouTube
    private var playing = false
    private var artworkURL = ""
    private var artworkObject: MPMediaItemArtwork?
    private var artworkTask: URLSessionDataTask?

    private func configureCommands() {
        guard !configured else { return }
        configured = true
        let c = MPRemoteCommandCenter.shared()
        c.playCommand.isEnabled = true
        c.playCommand.addTarget { [weak self] _ in self?.sendHeld(["cmd": "play"]); return .success }
        c.pauseCommand.isEnabled = true
        c.pauseCommand.addTarget { [weak self] _ in self?.sendHeld(["cmd": "pause"]); return .success }
        c.togglePlayPauseCommand.isEnabled = true
        c.togglePlayPauseCommand.addTarget { [weak self] _ in
            self?.sendHeld(["cmd": (self?.playing ?? false) ? "pause" : "play"]); return .success
        }
        c.nextTrackCommand.isEnabled = true
        c.nextTrackCommand.addTarget { [weak self] _ in self?.sendHeld(["cmd": "next"]); return .success }
        c.previousTrackCommand.isEnabled = true
        c.previousTrackCommand.addTarget { [weak self] _ in self?.sendHeld(["cmd": "prev"]); return .success }
        c.skipForwardCommand.isEnabled = false
        c.skipBackwardCommand.isEnabled = false
        c.changePlaybackPositionCommand.isEnabled = true
        c.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let e = event as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            self?.sendHeld(["cmd": "seek", "position": e.positionTime])
            return .success
        }
    }

    func update(title: String, artist: String, album: String, artwork: String, duration: Double, position: Double, playing: Bool) {
        configureCommands()
        self.playing = playing
        var next: [String: Any] = [
            MPMediaItemPropertyTitle: title,
            MPMediaItemPropertyArtist: artist,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: position,
            MPNowPlayingInfoPropertyPlaybackRate: playing ? 1.0 : 0.0,
            MPNowPlayingInfoPropertyDefaultPlaybackRate: 1.0,
            MPNowPlayingInfoPropertyMediaType: MPNowPlayingInfoMediaType.audio.rawValue,   // música, no «vídeo suelto»
        ]
        if !album.isEmpty { next[MPMediaItemPropertyAlbumTitle] = album }
        if duration > 0 { next[MPMediaItemPropertyPlaybackDuration] = duration }
        if artwork == artworkURL, let art = artworkObject { next[MPMediaItemPropertyArtwork] = art }
        info = next
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        MPNowPlayingInfoCenter.default().playbackState = playing ? .playing : .paused
        loadArtwork(artwork)
    }

    private var wakeTask: UIBackgroundTaskIdentifier = .invalid

    /// En pausa iOS puede tener la app dormida: antes de pasar la orden se pide tiempo en segundo plano y se reactiva la sesión de audio,
    /// para que la canción nueva (siguiente / anterior / reproducir) pueda empezar sin abrir la app.
    private func sendHeld(_ command: [String: Any]) {
        guard holding else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            if self.wakeTask != .invalid { UIApplication.shared.endBackgroundTask(self.wakeTask) }
            self.wakeTask = UIApplication.shared.beginBackgroundTask(withName: "nsound.command") { [weak self] in
                guard let self = self else { return }
                UIApplication.shared.endBackgroundTask(self.wakeTask); self.wakeTask = .invalid
            }
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
            try? AVAudioSession.sharedInstance().setActive(true)
            self.onCommand?(command)
            DispatchQueue.main.asyncAfter(deadline: .now() + 20) { [weak self] in
                guard let self = self, self.wakeTask != .invalid else { return }
                UIApplication.shared.endBackgroundTask(self.wakeTask); self.wakeTask = .invalid
            }
        }
    }

    /// En pausa YouTube suelta su sesión y iOS quita el reproductor al cabo de unos segundos: la app lo sostiene con los datos de Nsound.
    /// keepAlive (prueba «Audio sin freno»): en pausa suena un silencio en bucle para que iOS no suspenda la app a los ~30 s
    /// y los botones de la pantalla de bloqueo sigan funcionando. Se corta solo tras una hora en pausa.
    func hold(title: String, artist: String, album: String, artwork: String, duration: Double, position: Double, keepAlive: Bool = false) {
        holding = true
        update(title: title, artist: artist, album: album, artwork: artwork, duration: duration, position: position, playing: false)
        if keepAlive { startKeepAlive() } else { stopKeepAlive() }
    }

    /// Vuelve a sonar: manda otra vez el reproductor de YouTube (no se borra nada: lo reescribe él).
    func release() { holding = false; stopKeepAlive() }

    // MARK: - Silencio en bucle (mantiene la app despierta en pausa)
    private var keepPlayer: AVAudioPlayer?
    private var keepTimer: Timer?

    /// WAV de 1 s de silencio (8 kHz, 8 bits, mono), generado aquí: no hay ningún archivo de audio.
    private static let silence: Data = {
        func le<T: FixedWidthInteger>(_ v: T) -> Data { withUnsafeBytes(of: v.littleEndian) { Data($0) } }
        let n: UInt32 = 8000
        var d = Data("RIFF".utf8)
        d.append(le(36 + n)); d.append(Data("WAVEfmt ".utf8)); d.append(le(UInt32(16)))
        d.append(le(UInt16(1))); d.append(le(UInt16(1))); d.append(le(UInt32(8000))); d.append(le(UInt32(8000)))
        d.append(le(UInt16(1))); d.append(le(UInt16(8))); d.append(Data("data".utf8)); d.append(le(n))
        d.append(Data(repeating: 128, count: Int(n)))
        return d
    }()

    private func startKeepAlive() {
        if keepPlayer?.isPlaying == true { return }
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
        guard let p = try? AVAudioPlayer(data: Self.silence) else { return }
        p.numberOfLoops = -1
        p.prepareToPlay()
        p.play()
        keepPlayer = p
        keepTimer?.invalidate()
        keepTimer = Timer.scheduledTimer(withTimeInterval: 3600, repeats: false) { [weak self] _ in self?.stopKeepAlive() }
    }

    private func stopKeepAlive() {
        keepTimer?.invalidate(); keepTimer = nil
        keepPlayer?.stop(); keepPlayer = nil
    }

    func updateState(position: Double, duration: Double, playing: Bool) {
        guard !info.isEmpty else { return }
        self.playing = playing
        info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = position
        info[MPNowPlayingInfoPropertyPlaybackRate] = playing ? 1.0 : 0.0
        if duration > 0 { info[MPMediaItemPropertyPlaybackDuration] = duration }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
        MPNowPlayingInfoCenter.default().playbackState = playing ? .playing : .paused
    }

    /// Solo se descargan carátulas de los servidores de imágenes de YouTube.
    private func loadArtwork(_ s: String) {
        if s == artworkURL { return }
        artworkURL = s
        artworkObject = nil
        artworkTask?.cancel()
        guard let url = URL(string: s), url.scheme == "https", let host = url.host,
              host.hasSuffix("googleusercontent.com") || host.hasSuffix("ggpht.com") || host.hasSuffix("ytimg.com") else { return }
        artworkTask = URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
            guard let self = self, let data = data, data.count < 3_000_000, let image = UIImage(data: data) else { return }
            let art = MPMediaItemArtwork(boundsSize: image.size) { _ in image }
            DispatchQueue.main.async {
                guard self.artworkURL == s else { return }
                self.artworkObject = art
                self.info[MPMediaItemPropertyArtwork] = art
                MPNowPlayingInfoCenter.default().nowPlayingInfo = self.info
            }
        }
        artworkTask?.resume()
    }
}
