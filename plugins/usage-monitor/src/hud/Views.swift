import AppKit
import CoreGraphics

enum HudFormat {
    static func tokens(_ n: Int) -> String {
        if n >= 1_000_000 { return String(format: "%.2fM", Double(n) / 1_000_000.0) }
        if n >= 1_000 { return String(format: "%.1fK", Double(n) / 1_000.0) }
        return "\(n)"
    }

    static func healthColor(_ health: String) -> NSColor {
        switch health {
        case "danger": return NSColor(calibratedRed: 0.94, green: 0.27, blue: 0.27, alpha: 1.0)
        case "warn", "compact_soon": return NSColor(calibratedRed: 0.96, green: 0.62, blue: 0.04, alpha: 1.0)
        default: return NSColor(calibratedRed: 0.22, green: 0.74, blue: 0.97, alpha: 1.0)
        }
    }

    static func quotaColor(pct: Double, isWeekly: Bool, disabled: Bool) -> NSColor {
        if disabled { return NSColor.tertiaryLabelColor }
        let p = max(0.0, min(100.0, pct))
        // 0% Dark Red (#991B1B) -> 50% Yellow (#F5BE0B) -> 100% Green (#10B981)
        let r0 = 0.600, g0 = 0.106, b0 = 0.106
        let r50 = 0.961, g50 = 0.745, b50 = 0.043
        let r100 = 0.063, g100 = 0.725, b100 = 0.506

        let r: Double
        let g: Double
        let b: Double
        if p >= 50.0 {
            let t = (p - 50.0) / 50.0
            r = r50 + (r100 - r50) * t
            g = g50 + (g100 - g50) * t
            b = b50 + (b100 - b50) * t
        } else {
            let t = p / 50.0
            r = r0 + (r50 - r0) * t
            g = g0 + (g50 - g0) * t
            b = b0 + (b50 - b0) * t
        }
        return NSColor(calibratedRed: r, green: g, blue: b, alpha: 1.0)
    }

    static func contextColor(pct: Double) -> NSColor {
        let p = max(0.0, min(100.0, pct))
        // 0% Green (#10B981) -> 50% Yellow (#F5BE0B) -> 100% Dark Red (#991B1B)
        return quotaColor(pct: 100.0 - p, isWeekly: false, disabled: false)
    }

    static func resetHint(_ iso: String?) -> String {
        guard let iso = iso, !iso.isEmpty else { return "" }
        let fmt = ISO8601DateFormatter()
        fmt.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        let date = fmt.date(from: iso) ?? ISO8601DateFormatter().date(from: iso)
        guard let target = date else { return "" }
        let diff = Int(target.timeIntervalSinceNow)
        if diff <= 0 { return "即将重置" }
        let hrs = diff / 3600
        let mins = (diff % 3600) / 60
        if hrs >= 24 { return "\(hrs / 24)d \(hrs % 24)h" }
        if hrs > 0 { return "\(hrs)h \(mins)m" }
        return "\(max(1, mins))m"
    }

    static func timeAgo(_ ms: Double) -> String {
        guard ms > 0 else { return "未知" }
        let diff = max(0, Int(Date().timeIntervalSince1970 - ms / 1000.0))
        if diff < 8 { return "刚刚" }
        if diff < 60 { return "\(diff)秒前" }
        let mins = diff / 60
        if mins < 60 { return "\(mins)分钟前" }
        let hrs = mins / 60
        return "\(hrs)小时前"
    }
}

struct ThemePalette {
    let isDark: Bool
    let background: NSColor
    let cardBackground: NSColor
    let border: NSColor
    let divider: NSColor
    let foreground: NSColor
    let secondaryForeground: NSColor
    let tertiaryForeground: NSColor
    let accent: NSColor
    let controlFill: NSColor
    let controlHoverFill: NSColor
    let trackBackground: NSColor
    let chartSurface: NSColor

    static let dark = ThemePalette(
        isDark: true,
        background: NSColor(srgbRed: 7.0 / 255.0, green: 7.0 / 255.0, blue: 8.0 / 255.0, alpha: 1.0), // #070708
        cardBackground: NSColor(srgbRed: 17.0 / 255.0, green: 17.0 / 255.0, blue: 20.0 / 255.0, alpha: 1.0), // #111114
        border: NSColor(srgbRed: 34.0 / 255.0, green: 34.0 / 255.0, blue: 38.0 / 255.0, alpha: 1.0), // #222226
        divider: NSColor(srgbRed: 28.0 / 255.0, green: 28.0 / 255.0, blue: 32.0 / 255.0, alpha: 1.0), // #1C1C20
        foreground: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 1.0), // #FFFFFF
        secondaryForeground: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 0.68),
        tertiaryForeground: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 0.45),
        accent: NSColor(srgbRed: 47.0 / 255.0, green: 113.0 / 255.0, blue: 227.0 / 255.0, alpha: 1.0), // #2F71E3
        controlFill: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 0.08),
        controlHoverFill: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 0.15),
        trackBackground: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 0.12),
        chartSurface: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 0.03)
    )

    static let light = ThemePalette(
        isDark: false,
        background: NSColor(srgbRed: 1.0, green: 1.0, blue: 1.0, alpha: 1.0), // #FFFFFF
        cardBackground: NSColor(srgbRed: 248.0 / 255.0, green: 248.0 / 255.0, blue: 250.0 / 255.0, alpha: 1.0), // #F8F8FA
        border: NSColor(srgbRed: 229.0 / 255.0, green: 229.0 / 255.0, blue: 234.0 / 255.0, alpha: 1.0), // #E5E5EA
        divider: NSColor(srgbRed: 235.0 / 255.0, green: 235.0 / 255.0, blue: 240.0 / 255.0, alpha: 1.0), // #EBEBF0
        foreground: NSColor(srgbRed: 10.0 / 255.0, green: 10.0 / 255.0, blue: 12.0 / 255.0, alpha: 1.0), // #0A0A0C
        secondaryForeground: NSColor(srgbRed: 10.0 / 255.0, green: 10.0 / 255.0, blue: 12.0 / 255.0, alpha: 0.62),
        tertiaryForeground: NSColor(srgbRed: 10.0 / 255.0, green: 10.0 / 255.0, blue: 12.0 / 255.0, alpha: 0.42),
        accent: NSColor(srgbRed: 47.0 / 255.0, green: 117.0 / 255.0, blue: 195.0 / 255.0, alpha: 1.0), // #2F75C3
        controlFill: NSColor(srgbRed: 10.0 / 255.0, green: 10.0 / 255.0, blue: 12.0 / 255.0, alpha: 0.05),
        controlHoverFill: NSColor(srgbRed: 10.0 / 255.0, green: 10.0 / 255.0, blue: 12.0 / 255.0, alpha: 0.10),
        trackBackground: NSColor(srgbRed: 10.0 / 255.0, green: 10.0 / 255.0, blue: 12.0 / 255.0, alpha: 0.09),
        chartSurface: NSColor(srgbRed: 10.0 / 255.0, green: 10.0 / 255.0, blue: 12.0 / 255.0, alpha: 0.025)
    )

    static func forAppearance(_ appearance: NSAppearance) -> ThemePalette {
        return appearance.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua ? .dark : .light
    }
}

enum ThemeResolver {
    static func resolveAppearance(mode: String) -> NSAppearance? {
        switch mode {
        case "light":
            return NSAppearance(named: .aqua)
        case "dark":
            return NSAppearance(named: .darkAqua)
        case "antigravity":
            return detectAntigravityAppearance()
        default:
            return nil
        }
    }

    static func detectAntigravityAppearance() -> NSAppearance? {
        let home = FileManager.default.homeDirectoryForCurrentUser.path
        let cfgPath = "\(home)/.gemini/config/config.json"
        if let data = try? Data(contentsOf: URL(fileURLWithPath: cfgPath)),
           let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let userSettings = json["userSettings"] as? [String: Any],
           let themeMode = userSettings["themeMode"] as? String {
            let upper = themeMode.uppercased()
            if upper.contains("LIGHT") {
                return NSAppearance(named: .aqua)
            }
            if upper.contains("DARK") {
                return NSAppearance(named: .darkAqua)
            }
            if upper.contains("INHERIT") || upper.contains("SYSTEM") {
                return nil
            }
        }

        let appStoragePath = "\(home)/Library/Application Support/Antigravity/app_storage.json"
        if let data = try? Data(contentsOf: URL(fileURLWithPath: appStoragePath)),
           let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
           let hex = json["hubSurfaceBackgroundColor"] as? String {
            let cleaned = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
            if cleaned.count == 6, let val = UInt32(cleaned, radix: 16) {
                let r = Double((val >> 16) & 0xFF)
                let g = Double((val >> 8) & 0xFF)
                let b = Double(val & 0xFF)
                let luma = 0.299 * r + 0.587 * g + 0.114 * b
                return luma >= 128.0 ? NSAppearance(named: .aqua) : NSAppearance(named: .darkAqua)
            }
        }

        return nil
    }

    static func panelBorderColor(for appearance: NSAppearance) -> CGColor {
        return ThemePalette.forAppearance(appearance).border.cgColor
    }

    static func markSubtreeNeedsDisplay(_ view: NSView) {
        view.needsDisplay = true
        for sub in view.subviews {
            markSubtreeNeedsDisplay(sub)
        }
    }

    static func applyCardOpacity(_ pct: Int, in view: NSView) {
        if let card = view as? DashboardCardView {
            card.applyOpacityPercent(pct)
        }
        for sub in view.subviews {
            applyCardOpacity(pct, in: sub)
        }
    }
}

final class HairlineDividerView: NSView {
    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        wantsLayer = true
        applyDividerColor()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        applyDividerColor()
    }

    private func applyDividerColor() {
        let color = ThemePalette.forAppearance(effectiveAppearance).divider
        effectiveAppearance.performAsCurrentDrawingAppearance {
            layer?.backgroundColor = color.cgColor
        }
    }
}

final class FlippedView: NSView {
    override var isFlipped: Bool { true }
}

final class DashboardCardView: NSView {
    private var opacityFraction: CGFloat = 0.85

    init(cornerRadius: CGFloat = 10) {
        super.init(frame: .zero)
        wantsLayer = true
        layer?.cornerRadius = cornerRadius
        layer?.masksToBounds = true
        layer?.borderWidth = 1
        applyCardColors()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    func applyOpacityPercent(_ pct: Int) {
        opacityFraction = CGFloat(max(50, min(100, pct))) / 100.0
        applyCardColors()
    }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        applyCardColors()
    }

    private func applyCardColors() {
        let palette = ThemePalette.forAppearance(effectiveAppearance)
        effectiveAppearance.performAsCurrentDrawingAppearance {
            layer?.backgroundColor = palette.cardBackground.withAlphaComponent(opacityFraction * 0.85).cgColor
            layer?.borderColor = palette.border.withAlphaComponent(max(0.55, opacityFraction)).cgColor
        }
    }
}

final class StatusPillView: NSView {
    private let dot = NSView()
    private let label = NSTextField(labelWithString: "")

    init() {
        super.init(frame: .zero)
        wantsLayer = true
        layer?.cornerRadius = 9
        layer?.masksToBounds = true

        dot.wantsLayer = true
        dot.layer?.cornerRadius = 3
        dot.translatesAutoresizingMaskIntoConstraints = false

        label.font = NSFont.systemFont(ofSize: 10, weight: .semibold)
        label.translatesAutoresizingMaskIntoConstraints = false

        addSubview(dot)
        addSubview(label)
        NSLayoutConstraint.activate([
            heightAnchor.constraint(equalToConstant: 18),
            dot.leadingAnchor.constraint(equalTo: leadingAnchor, constant: 7),
            dot.centerYAnchor.constraint(equalTo: centerYAnchor),
            dot.widthAnchor.constraint(equalToConstant: 6),
            dot.heightAnchor.constraint(equalToConstant: 6),
            label.leadingAnchor.constraint(equalTo: dot.trailingAnchor, constant: 5),
            label.trailingAnchor.constraint(equalTo: trailingAnchor, constant: -8),
            label.centerYAnchor.constraint(equalTo: centerYAnchor),
        ])
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    func configure(text: String, color: NSColor) {
        label.stringValue = text
        label.textColor = color
        dot.layer?.backgroundColor = color.cgColor
        layer?.backgroundColor = color.withAlphaComponent(0.14).cgColor
    }
}

final class IconCircleButton: NSButton {
    private var trackingArea: NSTrackingArea?
    private var isHovered = false

    init(symbolName: String, fallbackTitle: String, tooltip: String) {
        super.init(frame: NSRect(x: 0, y: 0, width: 24, height: 24))
        isBordered = false
        bezelStyle = .regularSquare
        setButtonType(.momentaryChange)
        wantsLayer = true
        layer?.cornerRadius = 6
        toolTip = tooltip

        if #available(macOS 11.0, *),
           let img = NSImage(systemSymbolName: symbolName, accessibilityDescription: tooltip) {
            let cfg = NSImage.SymbolConfiguration(pointSize: 11.5, weight: .medium)
            image = img.withSymbolConfiguration(cfg)
            imagePosition = .imageOnly
        } else {
            title = fallbackTitle
            font = NSFont.systemFont(ofSize: 12, weight: .medium)
        }
        applyButtonChrome()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        applyButtonChrome()
    }

    private func applyButtonChrome() {
        let palette = ThemePalette.forAppearance(effectiveAppearance)
        effectiveAppearance.performAsCurrentDrawingAppearance {
            layer?.backgroundColor = (isHovered ? palette.controlHoverFill : palette.controlFill).cgColor
            contentTintColor = isHovered ? palette.foreground : palette.secondaryForeground
        }
    }

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let ta = trackingArea { removeTrackingArea(ta) }
        let ta = NSTrackingArea(rect: bounds, options: [.mouseEnteredAndExited, .activeAlways, .inVisibleRect], owner: self, userInfo: nil)
        addTrackingArea(ta)
        trackingArea = ta
    }

    override func mouseEntered(with event: NSEvent) {
        isHovered = true
        applyButtonChrome()
    }

    override func mouseExited(with event: NSEvent) {
        isHovered = false
        applyButtonChrome()
    }
}

final class HudBackdropView: NSView {
    private var opacityFraction: CGFloat = 0.85

    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        wantsLayer = true
        applyBackdropColor()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    func applyOpacityPercent(_ pct: Int) {
        opacityFraction = CGFloat(max(50, min(100, pct))) / 100.0
        applyBackdropColor()
    }

    private func applyBackdropColor() {
        let palette = ThemePalette.forAppearance(effectiveAppearance)
        effectiveAppearance.performAsCurrentDrawingAppearance {
            layer?.backgroundColor = palette.background.withAlphaComponent(opacityFraction).cgColor
        }
        needsDisplay = true
    }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        applyBackdropColor()
    }
}

final class DraggableContainerView: NSView {
    private let backdrop = HudBackdropView(frame: .zero)
    var isDraggable = false
    var onDragDelta: ((CGFloat, CGFloat) -> Void)?
    var onDragEnd: (() -> Void)?
    var onClick: (() -> Void)?

    private var dragStartScreen: NSPoint = .zero
    private var lastScreen: NSPoint = .zero
    private var didDrag = false

    override init(frame frameRect: NSRect) {
        super.init(frame: frameRect)
        wantsLayer = true
        layer?.cornerRadius = 11
        layer?.masksToBounds = true
        layer?.borderWidth = 1

        backdrop.autoresizingMask = [.width, .height]
        backdrop.frame = bounds
        addSubview(backdrop)
        refreshChrome()
    }

    func applyBackgroundOpacity(_ pct: Int) {
        backdrop.applyOpacityPercent(pct)
    }

    func refreshChrome() {
        effectiveAppearance.performAsCurrentDrawingAppearance {
            layer?.borderColor = ThemeResolver.panelBorderColor(for: effectiveAppearance)
        }
    }

    override func viewDidChangeEffectiveAppearance() {
        super.viewDidChangeEffectiveAppearance()
        refreshChrome()
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    override func acceptsFirstMouse(for event: NSEvent?) -> Bool {
        return true
    }

    override func hitTest(_ point: NSPoint) -> NSView? {
        guard frame.contains(point) else { return nil }
        if let hit = super.hitTest(point), hit is NSControl {
            return hit
        }
        return self
    }

    override func mouseDown(with event: NSEvent) {
        guard let win = window else { return }
        let pt = win.convertPoint(toScreen: event.locationInWindow)
        dragStartScreen = pt
        lastScreen = pt
        didDrag = false
    }

    override func mouseDragged(with event: NSEvent) {
        guard isDraggable, let win = window else { return }
        let pt = win.convertPoint(toScreen: event.locationInWindow)
        let totalDist = hypot(pt.x - dragStartScreen.x, pt.y - dragStartScreen.y)
        if totalDist >= 6.0 {
            didDrag = true
        }
        if didDrag {
            let dx = pt.x - lastScreen.x
            let dy = pt.y - lastScreen.y
            onDragDelta?(dx, dy)
        }
        lastScreen = pt
    }

    override func mouseUp(with event: NSEvent) {
        if !isDraggable || !didDrag {
            onClick?()
        } else {
            onDragEnd?()
        }
    }
}

final class MiniProgressBar: NSView {
    var fraction: Double = 0 { didSet { needsDisplay = true } }
    var barColor: NSColor = .systemGreen { didSet { needsDisplay = true } }
    var markerFraction: Double? = nil { didSet { needsDisplay = true } }

    override func draw(_ dirtyRect: NSRect) {
        super.draw(dirtyRect)
        let bg = NSBezierPath(roundedRect: bounds, xRadius: bounds.height / 2, yRadius: bounds.height / 2)
        ThemePalette.forAppearance(effectiveAppearance).trackBackground.setFill()
        bg.fill()

        let clamped = max(0.0, min(1.0, fraction))
        if clamped > 0.001 {
            let fillRect = NSRect(
                x: 0,
                y: 0,
                width: max(bounds.height, bounds.width * clamped),
                height: bounds.height
            )
            let fg = NSBezierPath(roundedRect: fillRect, xRadius: bounds.height / 2, yRadius: bounds.height / 2)
            barColor.setFill()
            fg.fill()
        }

        if let m = markerFraction, m > 0.01 && m < 0.99 {
            let mx = bounds.width * CGFloat(m)
            NSColor.labelColor.withAlphaComponent(0.55).setFill()
            NSRect(x: mx - 0.75, y: 0, width: 1.5, height: bounds.height).fill()
        }
    }
}

// MARK: - 1. Bottom-Left Configurable Floating Usage HUD Panel

final class UsageHudPanel: NSPanel {
    private let container = DraggableContainerView(frame: .zero)
    private let runDot = NSView(frame: .zero)
    private let modelLabel = NSTextField(labelWithString: "Usage Monitor")
    private let configBtn = NSButton(frame: .zero)
    private let chevronLabel = NSTextField(labelWithString: "›")

    private let divCtx = HairlineDividerView(frame: .zero)
    private let contextLabel = NSTextField(labelWithString: "上下文 -- / --")
    private let contextBar = MiniProgressBar(frame: .zero)

    private let div0 = HairlineDividerView(frame: .zero)
    private let geminiHeader = NSTextField(labelWithString: "Gemini 模型")
    private let gemini5hLabel = NSTextField(labelWithString: "5h 配额  检测中")
    private let gemini5hBar = MiniProgressBar(frame: .zero)
    private let geminiWeekLabel = NSTextField(labelWithString: "周配额   检测中")
    private let geminiWeekBar = MiniProgressBar(frame: .zero)

    private let div1 = HairlineDividerView(frame: .zero)
    private let claudeHeader = NSTextField(labelWithString: "Claude 模型")
    private let claude5hLabel = NSTextField(labelWithString: "5h 配额  检测中")
    private let claude5hBar = MiniProgressBar(frame: .zero)
    private let claudeWeekLabel = NSTextField(labelWithString: "周配额   检测中")
    private let claudeWeekBar = MiniProgressBar(frame: .zero)

    private let div2 = HairlineDividerView(frame: .zero)
    private let todayUsageLabel = NSTextField(labelWithString: "今日用量 -- · 调用 0 次")
    private let todayCacheLabel = NSTextField(labelWithString: "缓存命中率 --%")

    var onToggleDrawer: (() -> Void)?
    var onOpenSettings: (() -> Void)?

    private let fixedOffset = RelativeOffset(x: 6, y: 48)
    private var panelWidth: CGFloat = 242
    private var panelHeight: CGFloat = 258
    private var activeDisplay: HudDisplayConfig = .defaults
    private(set) var isRevealed = false
    private var isAnimating = false

    init() {
        super.init(
            contentRect: NSRect(x: 0, y: 0, width: 242, height: 258),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        level = .floating
        isFloatingPanel = true
        hidesOnDeactivate = false
        worksWhenModal = true
        isOpaque = false
        backgroundColor = .clear
        hasShadow = true
        collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]

        container.frame = NSRect(x: 0, y: 0, width: 242, height: 258)
        contentView = container

        runDot.wantsLayer = true
        runDot.layer?.cornerRadius = 3.5
        runDot.layer?.backgroundColor = NSColor.systemGreen.cgColor

        modelLabel.font = NSFont.systemFont(ofSize: 11.5, weight: .semibold)
        modelLabel.textColor = .labelColor
        modelLabel.lineBreakMode = .byTruncatingTail

        configBtn.isBordered = false
        configBtn.bezelStyle = .regularSquare
        configBtn.setButtonType(.momentaryChange)
        configBtn.wantsLayer = true
        configBtn.layer?.cornerRadius = 4
        configBtn.toolTip = "配置悬浮面板"
        configBtn.target = self
        configBtn.action = #selector(handleConfigClicked)
        if #available(macOS 11.0, *),
           let gear = NSImage(systemSymbolName: "gearshape", accessibilityDescription: "配置悬浮面板") {
            let cfg = NSImage.SymbolConfiguration(pointSize: 10.5, weight: .medium)
            configBtn.image = gear.withSymbolConfiguration(cfg)
            configBtn.contentTintColor = .secondaryLabelColor
            configBtn.imagePosition = .imageOnly
        } else {
            configBtn.title = "⚙"
            configBtn.font = NSFont.systemFont(ofSize: 11, weight: .medium)
            configBtn.contentTintColor = .secondaryLabelColor
        }

        chevronLabel.font = NSFont.systemFont(ofSize: 13, weight: .semibold)
        chevronLabel.textColor = .secondaryLabelColor
        chevronLabel.alignment = .right

        contextLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .medium)
        contextLabel.textColor = .labelColor
        contextLabel.lineBreakMode = .byTruncatingTail

        geminiHeader.font = NSFont.systemFont(ofSize: 10, weight: .semibold)
        geminiHeader.textColor = .secondaryLabelColor

        gemini5hLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .medium)
        gemini5hLabel.textColor = .labelColor
        gemini5hLabel.lineBreakMode = .byTruncatingTail

        geminiWeekLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .medium)
        geminiWeekLabel.textColor = .labelColor
        geminiWeekLabel.lineBreakMode = .byTruncatingTail

        claudeHeader.font = NSFont.systemFont(ofSize: 10, weight: .semibold)
        claudeHeader.textColor = .secondaryLabelColor

        claude5hLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .medium)
        claude5hLabel.textColor = .labelColor
        claude5hLabel.lineBreakMode = .byTruncatingTail

        claudeWeekLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .medium)
        claudeWeekLabel.textColor = .labelColor
        claudeWeekLabel.lineBreakMode = .byTruncatingTail

        todayUsageLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .medium)
        todayUsageLabel.textColor = .secondaryLabelColor
        todayUsageLabel.lineBreakMode = .byTruncatingTail

        todayCacheLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .regular)
        todayCacheLabel.textColor = .tertiaryLabelColor
        todayCacheLabel.lineBreakMode = .byTruncatingTail

        for view: NSView in [
            runDot, modelLabel, configBtn, chevronLabel,
            divCtx, contextLabel, contextBar,
            div0, geminiHeader, gemini5hLabel, gemini5hBar, geminiWeekLabel, geminiWeekBar,
            div1, claudeHeader, claude5hLabel, claude5hBar, claudeWeekLabel, claudeWeekBar,
            div2, todayUsageLabel, todayCacheLabel,
        ] {
            container.addSubview(view)
        }

        container.isDraggable = false
        container.onClick = { [weak self] in
            self?.onToggleDrawer?()
        }

        applyPaletteColors()
        applyDisplayLayout(display: .defaults, width: 242)
    }

    private func applyPaletteColors() {
        let palette = ThemePalette.forAppearance(container.effectiveAppearance)
        modelLabel.textColor = palette.foreground
        configBtn.contentTintColor = palette.secondaryForeground
        chevronLabel.textColor = palette.secondaryForeground
        contextLabel.textColor = palette.foreground
        geminiHeader.textColor = palette.secondaryForeground
        gemini5hLabel.textColor = palette.foreground
        geminiWeekLabel.textColor = palette.foreground
        claudeHeader.textColor = palette.secondaryForeground
        claude5hLabel.textColor = palette.foreground
        claudeWeekLabel.textColor = palette.foreground
        todayUsageLabel.textColor = palette.secondaryForeground
        todayCacheLabel.textColor = palette.tertiaryForeground
    }

    @objc private func handleConfigClicked() {
        onOpenSettings?()
    }

    func applyBackgroundOpacity(_ pct: Int) {
        container.applyBackgroundOpacity(pct)
    }

    func applyAppearance(_ newAppearance: NSAppearance?) {
        appearance = newAppearance
        container.refreshChrome()
        applyPaletteColors()
        ThemeResolver.markSubtreeNeedsDisplay(container)
        invalidateShadow()
    }

    func applyConfig(display: HudDisplayConfig, width: Int, agyFrame: NSRect?) {
        let clampedW = CGFloat(max(196, min(280, width)))
        let changed = (display != activeDisplay || abs(clampedW - panelWidth) > 0.5)
        if changed {
            applyDisplayLayout(display: display, width: clampedW)
        }
        if let agy = agyFrame {
            repositionIfVisible(agyFrame: agy)
        }
    }

    private func applyDisplayLayout(display: HudDisplayConfig, width: CGFloat) {
        activeDisplay = display
        panelWidth = width
        let innerW = max(120, width - 20)

        let showAnyQuotaWindow = display.show5hQuota || display.showWeeklyQuota
        let showGemini = display.showGeminiQuota && showAnyQuotaWindow
        let showClaude = display.showClaudeQuota && showAnyQuotaWindow
        let showToday = display.showTodayUsage || display.showTodayCache

        var yFromTop: CGFloat = 28 // header band

        if display.showContext {
            yFromTop += 8 + 22 // divider + context row
        }
        if showGemini {
            yFromTop += 8 + 16 // divider + header
            if display.show5hQuota { yFromTop += 23 }
            if display.showWeeklyQuota { yFromTop += 23 }
        }
        if showClaude {
            yFromTop += 8 + 16
            if display.show5hQuota { yFromTop += 23 }
            if display.showWeeklyQuota { yFromTop += 23 }
        }
        if showToday {
            yFromTop += 8
            if display.showTodayUsage { yFromTop += 17 }
            if display.showTodayCache { yFromTop += 16 }
        }
        panelHeight = max(36, yFromTop + 8)
        container.frame = NSRect(x: 0, y: 0, width: panelWidth, height: panelHeight)

        // Header (pinned to top)
        let headerY = panelHeight - 25
        runDot.frame = NSRect(x: 10, y: headerY + 4, width: 7, height: 7)
        chevronLabel.frame = NSRect(x: panelWidth - 22, y: headerY - 1, width: 12, height: 17)
        configBtn.frame = NSRect(x: panelWidth - 44, y: headerY - 1, width: 20, height: 18)
        modelLabel.frame = NSRect(x: 22, y: headerY, width: max(60, panelWidth - 70), height: 15)

        var curY = panelHeight - 28

        func placeDivider(_ div: NSView) {
            curY -= 4
            div.isHidden = false
            div.frame = NSRect(x: 10, y: curY, width: innerW, height: 1)
            curY -= 4
        }

        if display.showContext {
            placeDivider(divCtx)
            contextLabel.isHidden = false
            contextBar.isHidden = false
            curY -= 14
            contextLabel.frame = NSRect(x: 10, y: curY, width: innerW, height: 14)
            curY -= 7
            contextBar.frame = NSRect(x: 10, y: curY, width: innerW, height: 5)
            curY -= 1
        } else {
            divCtx.isHidden = true
            contextLabel.isHidden = true
            contextBar.isHidden = true
        }

        if showGemini {
            placeDivider(div0)
            geminiHeader.isHidden = false
            curY -= 13
            geminiHeader.frame = NSRect(x: 10, y: curY, width: innerW, height: 13)
            curY -= 3
            if display.show5hQuota {
                gemini5hLabel.isHidden = false
                gemini5hBar.isHidden = false
                curY -= 14
                gemini5hLabel.frame = NSRect(x: 10, y: curY, width: innerW, height: 14)
                curY -= 7
                gemini5hBar.frame = NSRect(x: 10, y: curY, width: innerW, height: 5)
                curY -= 2
            } else {
                gemini5hLabel.isHidden = true
                gemini5hBar.isHidden = true
            }
            if display.showWeeklyQuota {
                geminiWeekLabel.isHidden = false
                geminiWeekBar.isHidden = false
                curY -= 14
                geminiWeekLabel.frame = NSRect(x: 10, y: curY, width: innerW, height: 14)
                curY -= 7
                geminiWeekBar.frame = NSRect(x: 10, y: curY, width: innerW, height: 5)
                curY -= 2
            } else {
                geminiWeekLabel.isHidden = true
                geminiWeekBar.isHidden = true
            }
        } else {
            div0.isHidden = true
            geminiHeader.isHidden = true
            gemini5hLabel.isHidden = true
            gemini5hBar.isHidden = true
            geminiWeekLabel.isHidden = true
            geminiWeekBar.isHidden = true
        }

        if showClaude {
            placeDivider(div1)
            claudeHeader.isHidden = false
            curY -= 13
            claudeHeader.frame = NSRect(x: 10, y: curY, width: innerW, height: 13)
            curY -= 3
            if display.show5hQuota {
                claude5hLabel.isHidden = false
                claude5hBar.isHidden = false
                curY -= 14
                claude5hLabel.frame = NSRect(x: 10, y: curY, width: innerW, height: 14)
                curY -= 7
                claude5hBar.frame = NSRect(x: 10, y: curY, width: innerW, height: 5)
                curY -= 2
            } else {
                claude5hLabel.isHidden = true
                claude5hBar.isHidden = true
            }
            if display.showWeeklyQuota {
                claudeWeekLabel.isHidden = false
                claudeWeekBar.isHidden = false
                curY -= 14
                claudeWeekLabel.frame = NSRect(x: 10, y: curY, width: innerW, height: 14)
                curY -= 7
                claudeWeekBar.frame = NSRect(x: 10, y: curY, width: innerW, height: 5)
                curY -= 2
            } else {
                claudeWeekLabel.isHidden = true
                claudeWeekBar.isHidden = true
            }
        } else {
            div1.isHidden = true
            claudeHeader.isHidden = true
            claude5hLabel.isHidden = true
            claude5hBar.isHidden = true
            claudeWeekLabel.isHidden = true
            claudeWeekBar.isHidden = true
        }

        if showToday {
            placeDivider(div2)
            if display.showTodayUsage {
                todayUsageLabel.isHidden = false
                curY -= 14
                todayUsageLabel.frame = NSRect(x: 10, y: curY, width: innerW, height: 14)
                curY -= 3
            } else {
                todayUsageLabel.isHidden = true
            }
            if display.showTodayCache {
                todayCacheLabel.isHidden = false
                curY -= 14
                todayCacheLabel.frame = NSRect(x: 10, y: curY, width: innerW, height: 14)
            } else {
                todayCacheLabel.isHidden = true
            }
        } else {
            div2.isHidden = true
            todayUsageLabel.isHidden = true
            todayCacheLabel.isHidden = true
        }
    }

    private func applyQuotaRow(
        bucket: QuotaBucket?,
        prefix: String,
        label: NSTextField,
        bar: MiniProgressBar,
        isWeekly: Bool,
        showResetTime: Bool,
        disconnectedSuffix: String?
    ) {
        if let suffix = disconnectedSuffix {
            label.stringValue = "\(prefix)  \(suffix)"
            bar.fraction = 0
            bar.barColor = .systemGray
            return
        }
        guard let b = bucket else {
            label.stringValue = "\(prefix)  --"
            bar.fraction = 0
            bar.barColor = .systemGray
            return
        }
        if b.disabled == true {
            label.stringValue = "\(prefix)  已停用"
            bar.fraction = 0
            bar.barColor = .tertiaryLabelColor
            return
        }
        let rst = showResetTime ? HudFormat.resetHint(b.resetTimeIso) : ""
        label.stringValue = rst.isEmpty
            ? "\(prefix)  \(Int(round(b.remainingPct)))%"
            : "\(prefix)  \(Int(round(b.remainingPct)))% · \(rst)"
        bar.fraction = b.remainingPct / 100.0
        bar.barColor = HudFormat.quotaColor(pct: b.remainingPct, isWeekly: isWeekly, disabled: false)
    }

    func update(payload: HudPayload, agyFrame: NSRect?) {
        let display = payload.layout.hudDisplay ?? .defaults
        let width = payload.layout.hudWidth ?? 242
        applyBackgroundOpacity(payload.layout.panelBgOpacity ?? 85)
        applyConfig(display: display, width: width, agyFrame: nil)

        if let s = payload.trackedSession {
            modelLabel.stringValue = s.modelDisplayName
            let active = s.runState == "running"
            runDot.layer?.backgroundColor = (active ? NSColor.systemGreen : NSColor.systemGray).cgColor

            contextLabel.stringValue = "上下文 \(HudFormat.tokens(s.currentContextTokens)) / \(HudFormat.tokens(s.contextLimit)) · \(Int(round(s.contextPct)))%"
            contextBar.fraction = s.contextPct / 100.0
            contextBar.barColor = HudFormat.contextColor(pct: s.contextPct)
            contextBar.markerFraction = s.contextLimit > 0
                ? Double(s.compactThresholdTokens) / Double(s.contextLimit)
                : nil
        } else {
            modelLabel.stringValue = "暂无活动会话"
            runDot.layer?.backgroundColor = NSColor.systemGray.cgColor
            contextLabel.stringValue = "上下文 -- / --"
            contextBar.fraction = 0
            contextBar.barColor = .systemGray
            contextBar.markerFraction = nil
        }

        let disconnectedSuffix: String?
        if payload.quota.status == "connected" {
            disconnectedSuffix = nil
        } else if payload.quota.status == "not_installed" {
            disconnectedSuffix = "未装 agy"
        } else if payload.quota.status == "not_logged_in" {
            disconnectedSuffix = "未登录"
        } else {
            disconnectedSuffix = "未连接"
        }

        let geminiGroup = payload.quota.groups.first {
            $0.id.lowercased().contains("gemini") || $0.description.lowercased().contains("gemini")
        }
        let claudeGroup = payload.quota.groups.first {
            let id = $0.id.lowercased()
            let desc = $0.description.lowercased()
            return id.contains("claude") || desc.contains("claude") || id.contains("3p")
        }

        let g5h = geminiGroup?.buckets.first { $0.label == "5h" || $0.id.lowercased().contains("5h") }
        let gWeek = geminiGroup?.buckets.first { $0.label == "周" || $0.id.lowercased().contains("week") }
        applyQuotaRow(
            bucket: g5h,
            prefix: "5h 配额",
            label: gemini5hLabel,
            bar: gemini5hBar,
            isWeekly: false,
            showResetTime: display.showResetTime,
            disconnectedSuffix: disconnectedSuffix
        )
        applyQuotaRow(
            bucket: gWeek,
            prefix: "周配额 ",
            label: geminiWeekLabel,
            bar: geminiWeekBar,
            isWeekly: true,
            showResetTime: display.showResetTime,
            disconnectedSuffix: disconnectedSuffix
        )

        let c5h = claudeGroup?.buckets.first { $0.label == "5h" || $0.id.lowercased().contains("5h") }
        let cWeek = claudeGroup?.buckets.first { $0.label == "周" || $0.id.lowercased().contains("week") }
        applyQuotaRow(
            bucket: c5h,
            prefix: "5h 配额",
            label: claude5hLabel,
            bar: claude5hBar,
            isWeekly: false,
            showResetTime: display.showResetTime,
            disconnectedSuffix: disconnectedSuffix
        )
        applyQuotaRow(
            bucket: cWeek,
            prefix: "周配额 ",
            label: claudeWeekLabel,
            bar: claudeWeekBar,
            isWeekly: true,
            showResetTime: display.showResetTime,
            disconnectedSuffix: disconnectedSuffix
        )

        let t = payload.todaySummary
        todayUsageLabel.stringValue = "今日用量 \(HudFormat.tokens(t.totalTokens)) · 调用 \(t.plannerCalls) 次"
        todayCacheLabel.stringValue = "缓存命中率 \(String(format: "%.1f", t.cacheHitRate))% · \(HudFormat.tokens(t.cacheReadTokens))"

        if let agy = agyFrame {
            repositionIfVisible(agyFrame: agy)
        }
    }

    private func targetRect(agyFrame: NSRect) -> NSRect {
        return NSRect(
            x: agyFrame.minX + fixedOffset.x,
            y: agyFrame.minY + fixedOffset.y,
            width: panelWidth,
            height: panelHeight
        )
    }

    func reveal(agyFrame: NSRect, animated: Bool) {
        let endRect = targetRect(agyFrame: agyFrame)
        if !isRevealed {
            isRevealed = true
            if animated {
                isAnimating = true
                let startRect = NSRect(x: endRect.minX - 24, y: endRect.minY, width: endRect.width, height: endRect.height)
                setFrame(startRect, display: false)
                alphaValue = 0
                orderFrontRegardless()
                NSAnimationContext.runAnimationGroup({ ctx in
                    ctx.duration = 0.16
                    ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
                    animator().setFrame(endRect, display: true)
                    animator().alphaValue = 1
                }, completionHandler: { [weak self] in
                    guard let self = self else { return }
                    self.isAnimating = false
                    if self.isRevealed {
                        self.alphaValue = 1
                        self.setFrame(endRect, display: true)
                    }
                })
            } else {
                isAnimating = false
                alphaValue = 1
                setFrame(endRect, display: true)
                orderFrontRegardless()
            }
        } else if !isAnimating && frame != endRect {
            setFrame(endRect, display: true)
        }
    }

    func conceal(agyFrame: NSRect?, animated: Bool) {
        guard isRevealed || isVisible else { return }
        isRevealed = false
        if animated, let agy = agyFrame {
            isAnimating = true
            let endRect = targetRect(agyFrame: agy)
            let hideRect = NSRect(x: endRect.minX - 20, y: endRect.minY, width: endRect.width, height: endRect.height)
            NSAnimationContext.runAnimationGroup({ ctx in
                ctx.duration = 0.20
                ctx.timingFunction = CAMediaTimingFunction(name: .easeIn)
                animator().setFrame(hideRect, display: true)
                animator().alphaValue = 0
            }, completionHandler: { [weak self] in
                guard let self = self else { return }
                self.isAnimating = false
                if !self.isRevealed {
                    self.orderOut(nil)
                    self.alphaValue = 1
                }
            })
        } else {
            isAnimating = false
            orderOut(nil)
            alphaValue = 1
        }
    }

    func repositionIfVisible(agyFrame: NSRect) {
        guard isRevealed && !isAnimating else { return }
        let target = targetRect(agyFrame: agyFrame)
        if frame != target {
            setFrame(target, display: true)
        }
    }
}
