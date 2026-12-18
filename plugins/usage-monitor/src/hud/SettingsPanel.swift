import AppKit
import Foundation

final class HudSettingsPanel: NSPanel {
    private let container = NSView(frame: .zero)
    private let backdrop = HudBackdropView(frame: .zero)
    private let closeBtn = IconCircleButton(symbolName: "xmark", fallbackTitle: "×", tooltip: "关闭配置")

    private let cbContext = NSButton(checkboxWithTitle: "当前会话上下文", target: nil, action: nil)
    private let cbGemini = NSButton(checkboxWithTitle: "Gemini 模型配额", target: nil, action: nil)
    private let cbClaude = NSButton(checkboxWithTitle: "Claude 模型配额", target: nil, action: nil)
    private let cb5h = NSButton(checkboxWithTitle: "5h 配额进度条", target: nil, action: nil)
    private let cbWeekly = NSButton(checkboxWithTitle: "周配额进度条", target: nil, action: nil)
    private let cbResetTime = NSButton(checkboxWithTitle: "配额重置倒计时", target: nil, action: nil)
    private let cbTodayUsage = NSButton(checkboxWithTitle: "今日用量与调用次数", target: nil, action: nil)
    private let cbTodayCache = NSButton(checkboxWithTitle: "缓存命中率", target: nil, action: nil)

    private let cbAutoHide = NSButton(checkboxWithTitle: "鼠标移开自动隐藏", target: nil, action: nil)
    private let delaySegmented = NSSegmentedControl(labels: ["3秒", "5秒", "10秒", "30秒"], trackingMode: .selectOne, target: nil, action: nil)
    private let themePopup = NSPopUpButton(frame: .zero, pullsDown: false)
    private let widthValueLabel = NSTextField(labelWithString: "242 px")
    private let widthSlider = NSSlider(value: 242, minValue: 200, maxValue: 280, target: nil, action: nil)
    private let opacityValueLabel = NSTextField(labelWithString: "85%")
    private let opacitySlider = NSSlider(value: 85, minValue: 50, maxValue: 100, target: nil, action: nil)

    private let resetBtn = NSButton(title: "恢复默认", target: nil, action: nil)
    private let doneBtn = NSButton(title: "完成", target: nil, action: nil)

    private let delayOptions = [3, 5, 10, 30]
    private let themeValues = ["light", "dark", "system", "antigravity"]
    private let themeTitles = ["白色", "黑色", "跟随系统", "与 Antigravity 一致"]
    private var sliderPersistTimer: Timer?

    private(set) var isSettingsOpen = false
    private(set) var isInteracting = false

    var onConfigChange: ((HudDisplayConfig, Bool, Int, Int, Int, String, Bool) -> Void)?
    var onResetDefaults: (() -> Void)?
    var onClose: (() -> Void)?

    override var canBecomeKey: Bool { true }

    init() {
        super.init(
            contentRect: NSRect(x: 0, y: 0, width: 272, height: 518),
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

        container.wantsLayer = true
        container.layer?.cornerRadius = 12
        container.layer?.masksToBounds = true
        container.layer?.borderWidth = 1
        container.layer?.borderColor = ThemeResolver.panelBorderColor(for: container.effectiveAppearance)
        contentView = container

        backdrop.applyOpacityPercent(85)
        backdrop.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(backdrop)
        NSLayoutConstraint.activate([
            backdrop.topAnchor.constraint(equalTo: container.topAnchor),
            backdrop.bottomAnchor.constraint(equalTo: container.bottomAnchor),
            backdrop.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            backdrop.trailingAnchor.constraint(equalTo: container.trailingAnchor),
        ])

        setupLayout()
        ThemeResolver.applyCardOpacity(85, in: container)
        applyPaletteColors()
    }

    func applyBackgroundOpacity(_ pct: Int) {
        backdrop.applyOpacityPercent(pct)
        ThemeResolver.applyCardOpacity(pct, in: container)
    }

    func applyAppearance(_ newAppearance: NSAppearance?) {
        appearance = newAppearance
        container.effectiveAppearance.performAsCurrentDrawingAppearance {
            container.layer?.borderColor = ThemeResolver.panelBorderColor(for: container.effectiveAppearance)
        }
        applyPaletteColors()
        ThemeResolver.markSubtreeNeedsDisplay(container)
        invalidateShadow()
    }

    private func applyPaletteColors() {
        let palette = ThemePalette.forAppearance(container.effectiveAppearance)
        widthValueLabel.textColor = palette.foreground
        opacityValueLabel.textColor = palette.foreground
        if #available(macOS 10.14, *) {
            doneBtn.bezelColor = palette.accent
        }
        if #available(macOS 11.0, *) {
            widthSlider.trackFillColor = palette.accent
            opacitySlider.trackFillColor = palette.accent
        }
    }

    private func setupLayout() {
        let titleLabel = NSTextField(labelWithString: "悬浮面板配置")
        titleLabel.font = NSFont.systemFont(ofSize: 13.5, weight: .bold)

        closeBtn.target = self
        closeBtn.action = #selector(dismissSettingsClicked)

        let headerRow = NSStackView(views: [titleLabel, NSView(), closeBtn])
        headerRow.orientation = .horizontal
        headerRow.alignment = .centerY

        // Section 1: Display toggles card
        let displayTitle = NSTextField(labelWithString: "显示内容（悬浮面板）")
        displayTitle.font = NSFont.systemFont(ofSize: 11, weight: .semibold)
        displayTitle.textColor = .secondaryLabelColor

        let displayCard = DashboardCardView(cornerRadius: 9)
        let checkboxes = [
            cbContext, cbGemini, cbClaude, cb5h,
            cbWeekly, cbResetTime, cbTodayUsage, cbTodayCache,
        ]
        for cb in checkboxes {
            cb.font = NSFont.systemFont(ofSize: 11.5)
            cb.target = self
            cb.action = #selector(handleCheckboxChanged)
        }
        let cbStack = NSStackView(views: checkboxes)
        cbStack.orientation = .vertical
        cbStack.alignment = .leading
        cbStack.spacing = 5
        cbStack.translatesAutoresizingMaskIntoConstraints = false
        displayCard.addSubview(cbStack)
        NSLayoutConstraint.activate([
            cbStack.topAnchor.constraint(equalTo: displayCard.topAnchor, constant: 9),
            cbStack.bottomAnchor.constraint(equalTo: displayCard.bottomAnchor, constant: -9),
            cbStack.leadingAnchor.constraint(equalTo: displayCard.leadingAnchor, constant: 10),
            cbStack.trailingAnchor.constraint(equalTo: displayCard.trailingAnchor, constant: -10),
        ])

        // Section 2: Behavior & size card
        let behaviorTitle = NSTextField(labelWithString: "交互与尺寸")
        behaviorTitle.font = NSFont.systemFont(ofSize: 11, weight: .semibold)
        behaviorTitle.textColor = .secondaryLabelColor

        let behaviorCard = DashboardCardView(cornerRadius: 9)
        cbAutoHide.font = NSFont.systemFont(ofSize: 11.5)
        cbAutoHide.target = self
        cbAutoHide.action = #selector(handleCheckboxChanged)

        let delayLabel = NSTextField(labelWithString: "隐藏延迟")
        delayLabel.font = NSFont.systemFont(ofSize: 11)
        delayLabel.textColor = .secondaryLabelColor

        delaySegmented.controlSize = .small
        delaySegmented.target = self
        delaySegmented.action = #selector(handleDelayChanged)

        let delayRow = NSStackView(views: [delayLabel, NSView(), delaySegmented])
        delayRow.orientation = .horizontal
        delayRow.alignment = .centerY

        let themeTitle = NSTextField(labelWithString: "外观主题")
        themeTitle.font = NSFont.systemFont(ofSize: 11)
        themeTitle.textColor = .secondaryLabelColor

        themePopup.removeAllItems()
        themePopup.addItems(withTitles: themeTitles)
        themePopup.controlSize = .small
        themePopup.font = NSFont.systemFont(ofSize: 11)
        themePopup.target = self
        themePopup.action = #selector(handleThemeChanged)
        themePopup.selectItem(at: 3)

        let themeRow = NSStackView(views: [themeTitle, NSView(), themePopup])
        themeRow.orientation = .horizontal
        themeRow.alignment = .centerY

        let widthTitle = NSTextField(labelWithString: "面板宽度")
        widthTitle.font = NSFont.systemFont(ofSize: 11)
        widthTitle.textColor = .secondaryLabelColor

        widthValueLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 11, weight: .medium)
        widthValueLabel.textColor = .labelColor

        let widthHeaderRow = NSStackView(views: [widthTitle, NSView(), widthValueLabel])
        widthHeaderRow.orientation = .horizontal
        widthHeaderRow.alignment = .centerY

        widthSlider.isContinuous = true
        widthSlider.target = self
        widthSlider.action = #selector(handleSliderChanged)

        let opacityTitle = NSTextField(labelWithString: "背景不透明度")
        opacityTitle.font = NSFont.systemFont(ofSize: 11)
        opacityTitle.textColor = .secondaryLabelColor

        opacityValueLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 11, weight: .medium)
        opacityValueLabel.textColor = .labelColor

        let opacityHeaderRow = NSStackView(views: [opacityTitle, NSView(), opacityValueLabel])
        opacityHeaderRow.orientation = .horizontal
        opacityHeaderRow.alignment = .centerY

        opacitySlider.isContinuous = true
        opacitySlider.target = self
        opacitySlider.action = #selector(handleSliderChanged)
        opacitySlider.toolTip = "同时调整悬浮面板与统计详情页的背景不透明度，值越小越透明"

        let behaviorStack = NSStackView(views: [
            cbAutoHide,
            delayRow,
            themeRow,
            widthHeaderRow,
            widthSlider,
            opacityHeaderRow,
            opacitySlider,
        ])
        behaviorStack.orientation = .vertical
        behaviorStack.alignment = .leading
        behaviorStack.spacing = 7
        behaviorStack.translatesAutoresizingMaskIntoConstraints = false
        behaviorCard.addSubview(behaviorStack)
        NSLayoutConstraint.activate([
            behaviorStack.topAnchor.constraint(equalTo: behaviorCard.topAnchor, constant: 9),
            behaviorStack.bottomAnchor.constraint(equalTo: behaviorCard.bottomAnchor, constant: -9),
            behaviorStack.leadingAnchor.constraint(equalTo: behaviorCard.leadingAnchor, constant: 10),
            behaviorStack.trailingAnchor.constraint(equalTo: behaviorCard.trailingAnchor, constant: -10),
            delayRow.widthAnchor.constraint(equalTo: behaviorStack.widthAnchor),
            themeRow.widthAnchor.constraint(equalTo: behaviorStack.widthAnchor),
            widthHeaderRow.widthAnchor.constraint(equalTo: behaviorStack.widthAnchor),
            widthSlider.widthAnchor.constraint(equalTo: behaviorStack.widthAnchor),
            opacityHeaderRow.widthAnchor.constraint(equalTo: behaviorStack.widthAnchor),
            opacitySlider.widthAnchor.constraint(equalTo: behaviorStack.widthAnchor),
        ])

        // Footer
        resetBtn.bezelStyle = .rounded
        resetBtn.controlSize = .small
        resetBtn.target = self
        resetBtn.action = #selector(handleReset)

        doneBtn.bezelStyle = .rounded
        doneBtn.controlSize = .small
        doneBtn.keyEquivalent = "\r"
        doneBtn.target = self
        doneBtn.action = #selector(dismissSettingsClicked)

        let footerRow = NSStackView(views: [resetBtn, NSView(), doneBtn])
        footerRow.orientation = .horizontal
        footerRow.alignment = .centerY

        let mainStack = NSStackView(views: [
            headerRow,
            displayTitle,
            displayCard,
            behaviorTitle,
            behaviorCard,
            NSView(),
            footerRow,
        ])
        mainStack.orientation = .vertical
        mainStack.alignment = .leading
        mainStack.spacing = 8
        mainStack.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(mainStack)

        NSLayoutConstraint.activate([
            closeBtn.widthAnchor.constraint(equalToConstant: 24),
            closeBtn.heightAnchor.constraint(equalToConstant: 24),
            mainStack.topAnchor.constraint(equalTo: container.topAnchor, constant: 12),
            mainStack.bottomAnchor.constraint(equalTo: container.bottomAnchor, constant: -12),
            mainStack.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 12),
            mainStack.trailingAnchor.constraint(equalTo: container.trailingAnchor, constant: -12),
            headerRow.widthAnchor.constraint(equalTo: mainStack.widthAnchor),
            displayCard.widthAnchor.constraint(equalTo: mainStack.widthAnchor),
            behaviorCard.widthAnchor.constraint(equalTo: mainStack.widthAnchor),
            footerRow.widthAnchor.constraint(equalTo: mainStack.widthAnchor),
        ])
    }

    override func cancelOperation(_ sender: Any?) {
        onClose?()
    }

    override func keyDown(with event: NSEvent) {
        if event.keyCode == 53 {
            onClose?()
            return
        }
        super.keyDown(with: event)
    }

    func update(display: HudDisplayConfig, autoHideEnabled: Bool, delaySec: Int, hudWidth: Int, bgOpacity: Int, panelTheme: String) {
        guard !isInteracting else { return }
        cbContext.state = display.showContext ? .on : .off
        cbGemini.state = display.showGeminiQuota ? .on : .off
        cbClaude.state = display.showClaudeQuota ? .on : .off
        cb5h.state = display.show5hQuota ? .on : .off
        cbWeekly.state = display.showWeeklyQuota ? .on : .off
        cbResetTime.state = display.showResetTime ? .on : .off
        cbTodayUsage.state = display.showTodayUsage ? .on : .off
        cbTodayCache.state = display.showTodayCache ? .on : .off

        cbAutoHide.state = autoHideEnabled ? .on : .off
        delaySegmented.isEnabled = autoHideEnabled

        if let idx = delayOptions.firstIndex(of: delaySec) {
            delaySegmented.selectedSegment = idx
        } else {
            let nearestIdx = delayOptions.enumerated().min(by: { abs($0.element - delaySec) < abs($1.element - delaySec) })?.offset ?? 0
            delaySegmented.selectedSegment = nearestIdx
        }

        let clampedW = max(200, min(280, hudWidth))
        widthSlider.integerValue = clampedW
        widthValueLabel.stringValue = "\(clampedW) px"

        let clampedOpacity = max(50, min(100, bgOpacity))
        opacitySlider.integerValue = clampedOpacity
        opacityValueLabel.stringValue = "\(clampedOpacity)%"

        if let themeIdx = themeValues.firstIndex(of: panelTheme) {
            themePopup.selectItem(at: themeIdx)
        } else {
            themePopup.selectItem(at: 3)
        }
    }

    private func currentDisplayConfig() -> HudDisplayConfig {
        return HudDisplayConfig(
            showContext: cbContext.state == .on,
            showGeminiQuota: cbGemini.state == .on,
            showClaudeQuota: cbClaude.state == .on,
            show5hQuota: cb5h.state == .on,
            showWeeklyQuota: cbWeekly.state == .on,
            showResetTime: cbResetTime.state == .on,
            showTodayUsage: cbTodayUsage.state == .on,
            showTodayCache: cbTodayCache.state == .on
        )
    }

    private func currentDelaySec() -> Int {
        let idx = max(0, min(delayOptions.count - 1, delaySegmented.selectedSegment))
        return delayOptions[idx]
    }

    private func currentThemeValue() -> String {
        let idx = max(0, min(themeValues.count - 1, themePopup.indexOfSelectedItem))
        return themeValues[idx]
    }

    private func emitCurrentConfig(persist: Bool) {
        let autoHide = cbAutoHide.state == .on
        delaySegmented.isEnabled = autoHide
        let w = max(200, min(280, widthSlider.integerValue))
        widthValueLabel.stringValue = "\(w) px"
        let opacity = max(50, min(100, opacitySlider.integerValue))
        opacityValueLabel.stringValue = "\(opacity)%"
        onConfigChange?(currentDisplayConfig(), autoHide, currentDelaySec(), w, opacity, currentThemeValue(), persist)
    }

    @objc private func handleCheckboxChanged() {
        emitCurrentConfig(persist: true)
    }

    @objc private func handleDelayChanged() {
        emitCurrentConfig(persist: true)
    }

    @objc private func handleThemeChanged() {
        emitCurrentConfig(persist: true)
    }

    @objc private func handleSliderChanged() {
        isInteracting = true
        emitCurrentConfig(persist: false)
        sliderPersistTimer?.invalidate()
        let timer = Timer.scheduledTimer(withTimeInterval: 0.14, repeats: false) { [weak self] _ in
            guard let self = self else { return }
            self.isInteracting = false
            self.emitCurrentConfig(persist: true)
        }
        RunLoop.main.add(timer, forMode: .common)
        sliderPersistTimer = timer
    }

    @objc private func handleReset() {
        isInteracting = false
        sliderPersistTimer?.invalidate()
        onResetDefaults?()
    }

    @objc private func dismissSettingsClicked() {
        onClose?()
    }

    func show(anchorHudFrame: NSRect?, agyFrame: NSRect) {
        let width: CGFloat = 272
        let height: CGFloat = 518
        let screenFrame = (NSScreen.screens.first { $0.frame.intersects(agyFrame) } ?? NSScreen.main)?.visibleFrame
            ?? NSRect(x: 0, y: 0, width: 1440, height: 900)

        let baseX = (anchorHudFrame?.maxX ?? (agyFrame.minX + 248)) + 10
        let baseY = anchorHudFrame?.minY ?? (agyFrame.minY + 48)
        let targetX = max(screenFrame.minX + 8, min(screenFrame.maxX - width - 8, baseX))
        let targetY = max(screenFrame.minY + 8, min(screenFrame.maxY - height - 8, baseY))
        let endRect = NSRect(x: targetX, y: targetY, width: width, height: height)

        if !isSettingsOpen {
            isSettingsOpen = true
            setFrame(endRect, display: true)
            alphaValue = 0
            orderFrontRegardless()
            makeKey()
            NSAnimationContext.runAnimationGroup { ctx in
                ctx.duration = 0.14
                ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
                animator().alphaValue = 1
            }
        } else {
            setFrame(endRect, display: true)
            orderFrontRegardless()
            makeKey()
        }
    }

    func hideSettings() {
        guard isSettingsOpen else { return }
        isSettingsOpen = false
        isInteracting = false
        sliderPersistTimer?.invalidate()
        orderOut(nil)
    }
}
