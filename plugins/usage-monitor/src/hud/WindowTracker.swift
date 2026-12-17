import AppKit
import CoreGraphics

final class WindowTracker {
    private var timer: Timer?
    private let targetBundleId = "com.google.antigravity"
    private var lastFrame: NSRect?
    private var lastActive: Bool = false

    var onUpdate: ((Bool, NSRect?) -> Void)?

    func start() {
        stop()
        poll()
        timer = Timer.scheduledTimer(withTimeInterval: 0.12, repeats: true) { [weak self] _ in
            self?.poll()
        }
        if let timer = timer {
            RunLoop.main.add(timer, forMode: .common)
        }
    }

    func stop() {
        timer?.invalidate()
        timer = nil
    }

    func poll() {
        let frontApp = NSWorkspace.shared.frontmostApplication
        let ownPid = ProcessInfo.processInfo.processIdentifier
        let isAntigravityFront = frontApp?.bundleIdentifier == targetBundleId
        let isSelfFront = frontApp?.processIdentifier == ownPid

        let agyApps = NSRunningApplication.runningApplications(withBundleIdentifier: targetBundleId)
        guard let agyPid = agyApps.first?.processIdentifier else {
            emit(active: false, frame: nil)
            return
        }

        let isActive = isAntigravityFront || isSelfFront
        let frame = findMainWindowFrame(ownerPid: agyPid)
        emit(active: isActive, frame: frame)
    }

    private func emit(active: Bool, frame: NSRect?) {
        if active != lastActive || frame != lastFrame {
            lastActive = active
            lastFrame = frame
            onUpdate?(active, frame)
        }
    }

    private func findMainWindowFrame(ownerPid: pid_t) -> NSRect? {
        let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
        guard let rawList = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] else {
            return nil
        }

        // CoreGraphics origin is top-left of the primary screen (screens[0]).
        let primaryHeight = NSScreen.screens.first?.frame.height ?? 900.0
        var bestRect: NSRect?
        var bestArea: CGFloat = 0

        for item in rawList {
            guard let pid = item[kCGWindowOwnerPID as String] as? pid_t, pid == ownerPid else {
                continue
            }
            if let layer = item[kCGWindowLayer as String] as? Int, layer != 0 {
                continue
            }
            guard let boundsDict = item[kCGWindowBounds as String] as? NSDictionary,
                  let cgRect = CGRect(dictionaryRepresentation: boundsDict) else {
                continue
            }
            if cgRect.width < 460 || cgRect.height < 340 {
                continue
            }
            let area = cgRect.width * cgRect.height
            if area > bestArea {
                bestArea = area
                let appKitY = primaryHeight - cgRect.origin.y - cgRect.height
                bestRect = NSRect(x: cgRect.origin.x, y: appKitY, width: cgRect.width, height: cgRect.height)
            }
        }

        return bestRect
    }
}
