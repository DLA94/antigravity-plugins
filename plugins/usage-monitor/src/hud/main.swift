import AppKit
import Foundation

final class HudController: NSObject {
    private let tracker = WindowTracker()
    private let hudPanel = UsageHudPanel()
    private let drawerPanel = StatsDrawerPanel()
    private let settingsPanel = HudSettingsPanel()

    private var latestPayload: HudPayload?
    private var currentAgyFrame: NSRect?
    private var isAgyActive = false
    private var userVisibleOverride = true

    private var autoHideDelay: TimeInterval = 3.0
    private var autoHideEnabled = true
    private var currentDisplay: HudDisplayConfig = .defaults
    private var currentHudWidth: Int = 242
    private var currentBgOpacity: Int = 85
    private var currentTheme: String = "antigravity"
    private var lastInteractionAt = Date()
    private var hasShownInitially = false
    private var hoverTimer: Timer?
    private var themePollTick = 0
    private var lastAppliedAppearanceKey: String?

    func start() {
        applyCurrentTheme(force: true)
        wireCallbacks()
        tracker.start()
        startHoverTimer()
        startStdinReader()

        DistributedNotificationCenter.default().addObserver(
            forName: NSNotification.Name("AppleInterfaceThemeChangedNotification"),
            object: nil,
            queue: .main
        ) { [weak self] _ in
            self?.applyCurrentTheme(force: true)
        }
    }

    private func applyCurrentTheme(force: Bool = false) {
        let appearance = ThemeResolver.resolveAppearance(mode: currentTheme)
        let key = appearance?.name.rawValue ?? "system"
        if !force, key == lastAppliedAppearanceKey {
            return
        }
        lastAppliedAppearanceKey = key
        hudPanel.applyAppearance(appearance)
        drawerPanel.applyAppearance(appearance)
        settingsPanel.applyAppearance(appearance)
    }

    private func openOrToggleSettings() {
        guard let agy = currentAgyFrame else { return }
        lastInteractionAt = Date()
        if settingsPanel.isSettingsOpen {
            settingsPanel.hideSettings()
            return
        }
        if !hudPanel.isRevealed {
            hudPanel.reveal(agyFrame: agy, animated: true)
        }
        settingsPanel.update(
            display: currentDisplay,
            autoHideEnabled: autoHideEnabled,
            delaySec: Int(round(autoHideDelay)),
            hudWidth: currentHudWidth,
            bgOpacity: currentBgOpacity,
            panelTheme: currentTheme
        )
        settingsPanel.show(
            anchorHudFrame: drawerPanel.isDrawerOpen ? drawerPanel.frame : hudPanel.frame,
            agyFrame: agy
        )
    }

    private func wireCallbacks() {
        hudPanel.onToggleDrawer = { [weak self] in
            guard let self = self, let agy = self.currentAgyFrame else { return }
            self.lastInteractionAt = Date()
            if self.drawerPanel.isDrawerOpen {
                self.drawerPanel.hideDrawer()
            } else {
                self.drawerPanel.showDrawer(anchorHudFrame: self.hudPanel.frame, agyFrame: agy)
            }
        }

        hudPanel.onOpenSettings = { [weak self] in
            self?.openOrToggleSettings()
        }

        drawerPanel.onOpenSettings = { [weak self] in
            self?.openOrToggleSettings()
        }

        drawerPanel.onClose = { [weak self] in
            self?.lastInteractionAt = Date()
            self?.drawerPanel.hideDrawer()
        }

        drawerPanel.onRangeChange = { [weak self] range in
            self?.lastInteractionAt = Date()
            OutboundBridge.send(["type": "set_range", "range": range])
        }

        drawerPanel.onRefresh = { [weak self] in
            self?.lastInteractionAt = Date()
            OutboundBridge.send(["type": "refresh_now", "refreshQuota": true])
        }

        settingsPanel.onClose = { [weak self] in
            self?.lastInteractionAt = Date()
            self?.settingsPanel.hideSettings()
        }

        settingsPanel.onConfigChange = { [weak self] display, autoHide, delaySec, hudWidth, bgOpacity, panelTheme, persist in
            guard let self = self else { return }
            self.currentDisplay = display
            self.autoHideEnabled = autoHide
            self.autoHideDelay = TimeInterval(max(1, min(60, delaySec)))
            self.currentHudWidth = max(196, min(280, hudWidth))
            self.currentBgOpacity = max(50, min(100, bgOpacity))
            self.currentTheme = panelTheme
            self.lastInteractionAt = Date()

            self.applyCurrentTheme(force: true)
            self.hudPanel.applyBackgroundOpacity(self.currentBgOpacity)
            self.drawerPanel.applyBackgroundOpacity(self.currentBgOpacity)
            self.settingsPanel.applyBackgroundOpacity(self.currentBgOpacity)
            self.hudPanel.applyConfig(display: display, width: self.currentHudWidth, agyFrame: self.currentAgyFrame)
            self.syncVisibilityAndFrames()

            if persist {
                OutboundBridge.send([
                    "type": "save_layout",
                    "autoHideEnabled": autoHide,
                    "autoHideDelaySec": Int(round(self.autoHideDelay)),
                    "hudWidth": self.currentHudWidth,
                    "panelBgOpacity": self.currentBgOpacity,
                    "panelTheme": self.currentTheme,
                    "hudDisplay": display.toDictionary(),
                ])
            }
        }

        settingsPanel.onResetDefaults = { [weak self] in
            guard let self = self else { return }
            self.currentDisplay = .defaults
            self.autoHideEnabled = true
            self.autoHideDelay = 3.0
            self.currentHudWidth = 242
            self.currentBgOpacity = 85
            self.currentTheme = "antigravity"
            self.lastInteractionAt = Date()
            self.applyCurrentTheme(force: true)
            self.hudPanel.applyBackgroundOpacity(85)
            self.drawerPanel.applyBackgroundOpacity(85)
            self.settingsPanel.applyBackgroundOpacity(85)
            self.hudPanel.applyConfig(display: .defaults, width: 242, agyFrame: self.currentAgyFrame)
            self.settingsPanel.update(display: .defaults, autoHideEnabled: true, delaySec: 3, hudWidth: 242, bgOpacity: 85, panelTheme: "antigravity")
            self.syncVisibilityAndFrames()
            OutboundBridge.send(["type": "reset_layout"])
        }

        tracker.onUpdate = { [weak self] active, frame in
            self?.isAgyActive = active
            self?.currentAgyFrame = frame
            self?.syncVisibilityAndFrames()
        }
    }

    private func startHoverTimer() {
        hoverTimer?.invalidate()
        let timer = Timer.scheduledTimer(withTimeInterval: 0.12, repeats: true) { [weak self] _ in
            self?.evaluateAutoHide()
        }
        RunLoop.main.add(timer, forMode: .common)
        hoverTimer = timer
    }

    private func evaluateAutoHide() {
        themePollTick += 1
        if currentTheme == "antigravity" && themePollTick % 12 == 0 {
            applyCurrentTheme()
        }

        guard isAgyActive, let agy = currentAgyFrame, userVisibleOverride else {
            hudPanel.conceal(agyFrame: currentAgyFrame, animated: false)
            drawerPanel.hideDrawer()
            settingsPanel.hideSettings()
            return
        }

        let showHud = latestPayload?.layout.showHud ?? true
        guard showHud else {
            hudPanel.conceal(agyFrame: agy, animated: false)
            settingsPanel.hideSettings()
            return
        }

        if !hasShownInitially {
            hasShownInitially = true
            lastInteractionAt = Date()
            hudPanel.reveal(agyFrame: agy, animated: true)
            return
        }

        if !autoHideEnabled {
            lastInteractionAt = Date()
            if !hudPanel.isRevealed {
                hudPanel.reveal(agyFrame: agy, animated: true)
            } else {
                hudPanel.repositionIfVisible(agyFrame: agy)
            }
            return
        }

        let mouse = NSEvent.mouseLocation
        let screen = NSScreen.screens.first { $0.frame.intersects(agy) } ?? NSScreen.main ?? NSScreen.screens.first
        let atScreenLeftEdge = screen != nil &&
            mouse.x <= screen!.frame.minX + 10 &&
            mouse.y >= screen!.frame.minY &&
            mouse.y <= screen!.frame.maxY
        let atWindowLeftEdge =
            mouse.x >= agy.minX - 6 &&
            mouse.x <= agy.minX + 12 &&
            mouse.y >= agy.minY &&
            mouse.y <= agy.maxY

        let inHud = hudPanel.isRevealed && hudPanel.frame.insetBy(dx: -6, dy: -6).contains(mouse)
        let inDrawer = drawerPanel.isDrawerOpen && drawerPanel.frame.insetBy(dx: -6, dy: -6).contains(mouse)
        let inSettings = settingsPanel.isSettingsOpen && settingsPanel.frame.insetBy(dx: -6, dy: -6).contains(mouse)

        if atScreenLeftEdge || atWindowLeftEdge || inHud || inDrawer || inSettings || settingsPanel.isInteracting {
            lastInteractionAt = Date()
            if !hudPanel.isRevealed {
                hudPanel.reveal(agyFrame: agy, animated: true)
            }
        } else if hudPanel.isRevealed || drawerPanel.isDrawerOpen || settingsPanel.isSettingsOpen {
            if Date().timeIntervalSince(lastInteractionAt) >= autoHideDelay {
                drawerPanel.hideDrawer()
                settingsPanel.hideSettings()
                hudPanel.conceal(agyFrame: agy, animated: true)
            }
        }

        hudPanel.repositionIfVisible(agyFrame: agy)
    }

    private func syncVisibilityAndFrames() {
        evaluateAutoHide()
        if isAgyActive, let agy = currentAgyFrame, userVisibleOverride {
            drawerPanel.repositionIfOpen(anchorHudFrame: hudPanel.frame, agyFrame: agy)
        }
    }

    private func applyEnvelope(_ env: InboundEnvelope) {
        if env.type == "snapshot", let payload = env.payload {
            latestPayload = payload
            userVisibleOverride = payload.layout.showHud
            autoHideEnabled = payload.layout.autoHideEnabled ?? true
            autoHideDelay = TimeInterval(max(1, min(60, payload.layout.autoHideDelaySec ?? 3)))
            currentHudWidth = max(196, min(280, payload.layout.hudWidth ?? 242))
            currentBgOpacity = max(50, min(100, payload.layout.panelBgOpacity ?? 85))
            currentTheme = payload.layout.panelTheme ?? "antigravity"
            currentDisplay = payload.layout.hudDisplay ?? .defaults

            applyCurrentTheme()
            hudPanel.update(payload: payload, agyFrame: currentAgyFrame)
            drawerPanel.update(payload: payload)
            settingsPanel.applyBackgroundOpacity(currentBgOpacity)
            if settingsPanel.isSettingsOpen {
                settingsPanel.update(
                    display: currentDisplay,
                    autoHideEnabled: autoHideEnabled,
                    delaySec: Int(round(autoHideDelay)),
                    hudWidth: currentHudWidth,
                    bgOpacity: currentBgOpacity,
                    panelTheme: currentTheme
                )
            }
            syncVisibilityAndFrames()
            return
        }

        if env.type == "control", let action = env.action {
            switch action {
            case "show":
                userVisibleOverride = true
                lastInteractionAt = Date()
                if let agy = currentAgyFrame, isAgyActive {
                    hudPanel.reveal(agyFrame: agy, animated: true)
                }
            case "hide":
                userVisibleOverride = false
                hudPanel.conceal(agyFrame: currentAgyFrame, animated: false)
                drawerPanel.hideDrawer()
                settingsPanel.hideSettings()
            case "toggle_drawer":
                lastInteractionAt = Date()
                if let agy = currentAgyFrame, isAgyActive {
                    if !hudPanel.isRevealed {
                        hudPanel.reveal(agyFrame: agy, animated: true)
                    }
                    if drawerPanel.isDrawerOpen { drawerPanel.hideDrawer() }
                    else { drawerPanel.showDrawer(anchorHudFrame: hudPanel.frame, agyFrame: agy) }
                }
            default:
                break
            }
        }
    }

    private func startStdinReader() {
        DispatchQueue.global(qos: .utility).async { [weak self] in
            while let line = readLine(strippingNewline: true) {
                let trimmed = line.trimmingCharacters(in: .whitespacesAndNewlines)
                if trimmed.isEmpty { continue }
                guard let data = trimmed.data(using: .utf8) else { continue }
                do {
                    let env = try JSONDecoder().decode(InboundEnvelope.self, from: data)
                    DispatchQueue.main.async {
                        self?.applyEnvelope(env)
                    }
                } catch {
                    if let msg = "decode error: \(error)\n".data(using: .utf8) {
                        FileHandle.standardError.write(msg)
                    }
                }
            }
            // Stdin closed by parent Node MCP server -> exit cleanly with zero orphan process.
            DispatchQueue.main.async {
                NSApp.terminate(nil)
            }
        }
    }
}

// MARK: - CLI Entrypoint

let args = CommandLine.arguments
if args.contains("--version") {
    print("usage-hud 1.1.2")
    exit(0)
}
if args.contains("--self-test") {
    print("{\"ok\":true,\"binary\":\"usage-hud\",\"version\":\"1.1.2\"}")
    exit(0)
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let controller = HudController()
controller.start()
app.run()
