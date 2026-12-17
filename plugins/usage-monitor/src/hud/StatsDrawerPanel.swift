import AppKit
import CoreGraphics

// MARK: - Interactive CoreGraphics Stacked Trend Bar Chart

final class TrendChartView: NSView {
    var buckets: [TrendBucket] = [] {
        didSet {
            hoveredIndex = nil
            needsDisplay = true
        }
    }

    private var hoveredIndex: Int? = nil
    private var trackingArea: NSTrackingArea?
    private var barRects: [NSRect] = []

    override func updateTrackingAreas() {
        super.updateTrackingAreas()
        if let ta = trackingArea { removeTrackingArea(ta) }
        let ta = NSTrackingArea(
            rect: bounds,
            options: [.mouseMoved, .mouseEnteredAndExited, .activeAlways, .inVisibleRect],
            owner: self,
            userInfo: nil
        )
        addTrackingArea(ta)
        trackingArea = ta
    }

    override func mouseMoved(with event: NSEvent) {
        let pt = convert(event.locationInWindow, from: nil)
        let idx = barRects.firstIndex { $0.contains(pt) }
        if idx != hoveredIndex {
            hoveredIndex = idx
            needsDisplay = true
        }
    }

    override func mouseExited(with event: NSEvent) {
        if hoveredIndex != nil {
            hoveredIndex = nil
            needsDisplay = true
        }
    }

    override func draw(_ dirtyRect: NSRect) {
        super.draw(dirtyRect)
        let bg = NSBezierPath(roundedRect: bounds, xRadius: 8, yRadius: 8)
        NSColor.labelColor.withAlphaComponent(0.03).setFill()
        bg.fill()

        guard !buckets.isEmpty else {
            barRects = []
            let emptyAttrs: [NSAttributedString.Key: Any] = [
                .font: NSFont.systemFont(ofSize: 11),
                .foregroundColor: NSColor.tertiaryLabelColor,
            ]
            let s = NSAttributedString(string: "暂无趋势数据", attributes: emptyAttrs)
            let sz = s.size()
            s.draw(at: NSPoint(x: (bounds.width - sz.width) / 2, y: (bounds.height - sz.height) / 2))
            return
        }

        let padL: CGFloat = 40
        let padR: CGFloat = 10
        let padT: CGFloat = 24
        let padB: CGFloat = 22
        let innerW = max(10, bounds.width - padL - padR)
        let innerH = max(10, bounds.height - padT - padB)
        let maxVal = max(1000, buckets.map { $0.totalTokens }.max() ?? 1000)

        let yAttrs: [NSAttributedString.Key: Any] = [
            .font: NSFont.monospacedDigitSystemFont(ofSize: 9, weight: .regular),
            .foregroundColor: NSColor.tertiaryLabelColor,
        ]
        for ratio in [0.0, 0.5, 1.0] {
            let y = padB + innerH * CGFloat(ratio)
            let grid = NSBezierPath()
            grid.move(to: NSPoint(x: padL, y: y))
            grid.line(to: NSPoint(x: bounds.width - padR, y: y))
            grid.lineWidth = 0.75
            if ratio > 0 {
                grid.setLineDash([3, 3], count: 2, phase: 0)
            }
            NSColor.separatorColor.withAlphaComponent(ratio == 0 ? 0.35 : 0.22).setStroke()
            grid.stroke()

            let val = Int(Double(maxVal) * ratio)
            let lbl = ratio == 0 ? "0" : HudFormat.tokens(val)
            let attr = NSAttributedString(string: lbl, attributes: yAttrs)
            let sz = attr.size()
            attr.draw(at: NSPoint(x: max(2, padL - sz.width - 6), y: y - sz.height / 2))
        }

        let slotW = innerW / CGFloat(buckets.count)
        let barW = max(4, min(18, slotW * 0.62))
        let xAttrs: [NSAttributedString.Key: Any] = [
            .font: NSFont.monospacedDigitSystemFont(ofSize: 9, weight: .regular),
            .foregroundColor: NSColor.tertiaryLabelColor,
        ]
        let labelStep = max(1, buckets.count / 5)

        let cacheColor = NSColor(calibratedRed: 0.231, green: 0.510, blue: 0.965, alpha: 1.0) // #3B82F6
        let uncachedColor = NSColor(calibratedRed: 0.078, green: 0.722, blue: 0.651, alpha: 1.0) // #14B8A6
        let outputColor = NSColor(calibratedRed: 0.659, green: 0.333, blue: 0.969, alpha: 1.0) // #A855F7

        var nextRects: [NSRect] = []
        for (idx, b) in buckets.enumerated() {
            let slotX = padL + CGFloat(idx) * slotW
            nextRects.append(NSRect(x: slotX, y: padB, width: slotW, height: innerH + 6))

            if hoveredIndex == idx {
                let hi = NSBezierPath(
                    roundedRect: NSRect(x: slotX + 1, y: padB, width: max(4, slotW - 2), height: innerH + 2),
                    xRadius: 4,
                    yRadius: 4
                )
                NSColor.labelColor.withAlphaComponent(0.06).setFill()
                hi.fill()
            }

            let x = slotX + (slotW - barW) / 2
            var cursorY = padB

            let cacheH = CGFloat(b.cacheReadTokens) / CGFloat(maxVal) * innerH
            let uncachedH = CGFloat(b.uncachedInputTokens) / CGFloat(maxVal) * innerH
            let outH = CGFloat(b.outputTokens) / CGFloat(maxVal) * innerH

            let segs: [(CGFloat, NSColor)] = [
                (cacheH, cacheColor),
                (uncachedH, uncachedColor),
                (outH, outputColor),
            ].filter { $0.0 > 0.5 }

            for (segIdx, seg) in segs.enumerated() {
                let h = max(1.5, seg.0)
                let rect = NSRect(x: x, y: cursorY, width: barW, height: h)
                seg.1.setFill()
                if segIdx == segs.count - 1 && h >= 4 {
                    let path = NSBezierPath(roundedRect: rect, xRadius: min(3, barW / 2), yRadius: min(3, barW / 2))
                    path.fill()
                } else {
                    rect.fill()
                }
                cursorY += h
            }

            if idx % labelStep == 0 || idx == buckets.count - 1 {
                let s = NSAttributedString(string: b.label, attributes: xAttrs)
                let size = s.size()
                s.draw(at: NSPoint(x: max(padL, min(bounds.width - size.width - 4, x + barW / 2 - size.width / 2)), y: 4))
            }
        }
        barRects = nextRects

        if let hiIdx = hoveredIndex, hiIdx >= 0 && hiIdx < buckets.count {
            let b = buckets[hiIdx]
            let text = "\(b.label) · 总计 \(HudFormat.tokens(b.totalTokens)) · 缓存 \(HudFormat.tokens(b.cacheReadTokens)) · 输出 \(HudFormat.tokens(b.outputTokens)) · \(b.calls)次"
            let tipAttrs: [NSAttributedString.Key: Any] = [
                .font: NSFont.monospacedDigitSystemFont(ofSize: 9.5, weight: .medium),
                .foregroundColor: NSColor.white,
            ]
            let attr = NSAttributedString(string: text, attributes: tipAttrs)
            let sz = attr.size()
            let pillW = min(bounds.width - 12, sz.width + 14)
            let pillRect = NSRect(x: (bounds.width - pillW) / 2, y: bounds.height - 20, width: pillW, height: 17)
            let pill = NSBezierPath(roundedRect: pillRect, xRadius: 8.5, yRadius: 8.5)
            NSColor.black.withAlphaComponent(0.76).setFill()
            pill.fill()
            attr.draw(in: NSRect(x: pillRect.minX + 7, y: pillRect.minY + 2, width: pillRect.width - 14, height: 13))
        }
    }
}

// MARK: - Slide-out Right Stats Drawer Panel (Dashboard Redesign)

final class StatsDrawerPanel: NSPanel {
    private let container = NSView(frame: .zero)
    private let backdrop = HudBackdropView(frame: .zero)
    private let statusDot = NSView(frame: .zero)
    private let subtitleLabel = NSTextField(labelWithString: "正在读取...")
    private let settingsBtn = IconCircleButton(symbolName: "gearshape", fallbackTitle: "⚙", tooltip: "配置悬浮面板")
    private let headerRefreshBtn = IconCircleButton(symbolName: "arrow.clockwise", fallbackTitle: "↻", tooltip: "立即刷新")
    private let closeBtn = IconCircleButton(symbolName: "xmark", fallbackTitle: "×", tooltip: "关闭")
    private let segmented = NSSegmentedControl(labels: ["近 1 天", "近 7 天", "近 30 天"], trackingMode: .selectOne, target: nil, action: nil)

    // KPI tiles
    private let kpiTotalValue = NSTextField(labelWithString: "--")
    private let kpiTotalSub = NSTextField(labelWithString: "--")
    private let kpiCacheValue = NSTextField(labelWithString: "--%")
    private let kpiCacheSub = NSTextField(labelWithString: "--")
    private let kpiCallsValue = NSTextField(labelWithString: "--")
    private let kpiCallsSub = NSTextField(labelWithString: "--")
    private let kpiToolsValue = NSTextField(labelWithString: "--")
    private let kpiToolsSub = NSTextField(labelWithString: "--")

    // Quota card
    private let quotaStatusPill = StatusPillView()
    private let quotaStack = NSStackView()

    // Chart card
    private let chartView = TrendChartView(frame: .zero)

    // Models card
    private let modelsCountLabel = NSTextField(labelWithString: "0 个模型")
    private let modelsStack = NSStackView()

    // Session card
    private let sessionHealthPill = StatusPillView()
    private let sessionTitleLabel = NSTextField(wrappingLabelWithString: "暂无活动会话")
    private let sessionBar = MiniProgressBar(frame: .zero)
    private let sessionMetaLeft = NSTextField(labelWithString: "")
    private let sessionMetaRight = NSTextField(labelWithString: "")

    // Footer
    private let footerSettingsBtn = NSButton(title: "面板配置", target: nil, action: nil)
    private let footerRefreshBtn = NSButton(title: "立即刷新", target: nil, action: nil)

    var onClose: (() -> Void)?
    var onRangeChange: ((String) -> Void)?
    var onRefresh: (() -> Void)?
    var onOpenSettings: (() -> Void)?

    private(set) var isDrawerOpen = false
    private var isAnimating = false

    override var canBecomeKey: Bool { true }

    init() {
        super.init(
            contentRect: NSRect(x: 0, y: 0, width: 400, height: 640),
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
        container.layer?.cornerRadius = 14
        container.layer?.masksToBounds = true
        container.layer?.borderWidth = 1
        container.layer?.borderColor = NSColor.separatorColor.withAlphaComponent(0.35).cgColor
        contentView = container

        backdrop.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(backdrop)
        NSLayoutConstraint.activate([
            backdrop.topAnchor.constraint(equalTo: container.topAnchor),
            backdrop.bottomAnchor.constraint(equalTo: container.bottomAnchor),
            backdrop.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            backdrop.trailingAnchor.constraint(equalTo: container.trailingAnchor),
        ])

        setupLayout()
    }

    func applyBackgroundOpacity(_ pct: Int) {
        backdrop.applyOpacityPercent(pct)
    }

    private func makeKpiTile(title: String, accent: NSColor, valueLabel: NSTextField, subLabel: NSTextField) -> DashboardCardView {
        let card = DashboardCardView(cornerRadius: 10)
        let dot = NSView()
        dot.wantsLayer = true
        dot.layer?.cornerRadius = 3
        dot.layer?.backgroundColor = accent.cgColor
        dot.translatesAutoresizingMaskIntoConstraints = false

        let titleLbl = NSTextField(labelWithString: title)
        titleLbl.font = NSFont.systemFont(ofSize: 10.5, weight: .medium)
        titleLbl.textColor = .secondaryLabelColor

        let topRow = NSStackView(views: [dot, titleLbl])
        topRow.orientation = .horizontal
        topRow.alignment = .centerY
        topRow.spacing = 5

        valueLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 17.5, weight: .bold)
        valueLabel.textColor = .labelColor
        valueLabel.lineBreakMode = .byTruncatingTail

        subLabel.font = NSFont.monospacedDigitSystemFont(ofSize: 10, weight: .regular)
        subLabel.textColor = .tertiaryLabelColor
        subLabel.lineBreakMode = .byTruncatingTail

        let stack = NSStackView(views: [topRow, valueLabel, subLabel])
        stack.orientation = .vertical
        stack.alignment = .leading
        stack.spacing = 3
        stack.translatesAutoresizingMaskIntoConstraints = false
        card.addSubview(stack)

        NSLayoutConstraint.activate([
            dot.widthAnchor.constraint(equalToConstant: 6),
            dot.heightAnchor.constraint(equalToConstant: 6),
            stack.topAnchor.constraint(equalTo: card.topAnchor, constant: 10),
            stack.bottomAnchor.constraint(equalTo: card.bottomAnchor, constant: -10),
            stack.leadingAnchor.constraint(equalTo: card.leadingAnchor, constant: 11),
            stack.trailingAnchor.constraint(equalTo: card.trailingAnchor, constant: -10),
        ])
        return card
    }

    private func makeLegendDot(title: String, color: NSColor) -> NSStackView {
        let dot = NSView()
        dot.wantsLayer = true
        dot.layer?.cornerRadius = 3.5
        dot.layer?.backgroundColor = color.cgColor
        dot.translatesAutoresizingMaskIntoConstraints = false
        dot.widthAnchor.constraint(equalToConstant: 7).isActive = true
        dot.heightAnchor.constraint(equalToConstant: 7).isActive = true

        let lbl = NSTextField(labelWithString: title)
        lbl.font = NSFont.systemFont(ofSize: 9.5, weight: .medium)
        lbl.textColor = .secondaryLabelColor

        let row = NSStackView(views: [dot, lbl])
        row.orientation = .horizontal
        row.alignment = .centerY
        row.spacing = 4
        return row
    }

    private func setupLayout() {
        // 1. Fixed Header
        statusDot.wantsLayer = true
        statusDot.layer?.cornerRadius = 4
        statusDot.layer?.backgroundColor = NSColor.systemGreen.cgColor
        statusDot.translatesAutoresizingMaskIntoConstraints = false

        let titleLabel = NSTextField(labelWithString: "Usage 统计详情")
        titleLabel.font = NSFont.systemFont(ofSize: 15, weight: .bold)

        let titleRow = NSStackView(views: [statusDot, titleLabel])
        titleRow.orientation = .horizontal
        titleRow.alignment = .centerY
        titleRow.spacing = 6

        subtitleLabel.font = NSFont.systemFont(ofSize: 10.5, weight: .regular)
        subtitleLabel.textColor = .secondaryLabelColor
        subtitleLabel.lineBreakMode = .byTruncatingTail

        let titleCol = NSStackView(views: [titleRow, subtitleLabel])
        titleCol.orientation = .vertical
        titleCol.alignment = .leading
        titleCol.spacing = 1

        settingsBtn.target = self
        settingsBtn.action = #selector(handleOpenSettings)
        headerRefreshBtn.target = self
        headerRefreshBtn.action = #selector(handleRefresh)
        closeBtn.target = self
        closeBtn.action = #selector(dismissDrawerClicked)

        let btnRow = NSStackView(views: [settingsBtn, headerRefreshBtn, closeBtn])
        btnRow.orientation = .horizontal
        btnRow.alignment = .centerY
        btnRow.spacing = 6

        let headerTop = NSStackView(views: [titleCol, NSView(), btnRow])
        headerTop.orientation = .horizontal
        headerTop.alignment = .top

        segmented.target = self
        segmented.action = #selector(handleRangeChanged)
        segmented.selectedSegment = 0

        let headerStack = NSStackView(views: [headerTop, segmented])
        headerStack.orientation = .vertical
        headerStack.alignment = .leading
        headerStack.spacing = 10
        headerStack.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(headerStack)

        let topDiv = NSView()
        topDiv.wantsLayer = true
        topDiv.layer?.backgroundColor = NSColor.separatorColor.withAlphaComponent(0.28).cgColor
        topDiv.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(topDiv)

        // 2. Scrollable Dashboard Cards
        let scrollView = NSScrollView()
        scrollView.hasVerticalScroller = true
        scrollView.autohidesScrollers = true
        scrollView.drawsBackground = false
        scrollView.translatesAutoresizingMaskIntoConstraints = false

        let docView = FlippedView()
        docView.translatesAutoresizingMaskIntoConstraints = false
        scrollView.documentView = docView
        container.addSubview(scrollView)

        // Card 1: 2x2 Hero KPI Grid
        let tileTotal = makeKpiTile(title: "总 Token", accent: .systemBlue, valueLabel: kpiTotalValue, subLabel: kpiTotalSub)
        let tileCache = makeKpiTile(title: "缓存命中率", accent: .systemTeal, valueLabel: kpiCacheValue, subLabel: kpiCacheSub)
        let tileCalls = makeKpiTile(title: "模型调用", accent: .systemPurple, valueLabel: kpiCallsValue, subLabel: kpiCallsSub)
        let tileTools = makeKpiTile(title: "工具调用", accent: .systemOrange, valueLabel: kpiToolsValue, subLabel: kpiToolsSub)

        let kpiRow1 = NSStackView(views: [tileTotal, tileCache])
        kpiRow1.orientation = .horizontal
        kpiRow1.distribution = .fillEqually
        kpiRow1.spacing = 8

        let kpiRow2 = NSStackView(views: [tileCalls, tileTools])
        kpiRow2.orientation = .horizontal
        kpiRow2.distribution = .fillEqually
        kpiRow2.spacing = 8

        let kpiGrid = NSStackView(views: [kpiRow1, kpiRow2])
        kpiGrid.orientation = .vertical
        kpiGrid.spacing = 8

        // Card 2: Official Quotas
        let quotaCard = DashboardCardView(cornerRadius: 10)
        let quotaTitle = NSTextField(labelWithString: "官方配额（agy CLI）")
        quotaTitle.font = NSFont.systemFont(ofSize: 12, weight: .semibold)
        let quotaHeader = NSStackView(views: [quotaTitle, NSView(), quotaStatusPill])
        quotaHeader.orientation = .horizontal
        quotaHeader.alignment = .centerY

        quotaStack.orientation = .vertical
        quotaStack.alignment = .leading
        quotaStack.spacing = 8

        let quotaCardStack = NSStackView(views: [quotaHeader, quotaStack])
        quotaCardStack.orientation = .vertical
        quotaCardStack.alignment = .leading
        quotaCardStack.spacing = 8
        quotaCardStack.translatesAutoresizingMaskIntoConstraints = false
        quotaCard.addSubview(quotaCardStack)

        // Card 3: Interactive Trend Chart
        let chartCard = DashboardCardView(cornerRadius: 10)
        let chartTitle = NSTextField(labelWithString: "Token 趋势")
        chartTitle.font = NSFont.systemFont(ofSize: 12, weight: .semibold)
        let legendRow = NSStackView(views: [
            makeLegendDot(title: "缓存", color: NSColor(calibratedRed: 0.231, green: 0.510, blue: 0.965, alpha: 1.0)),
            makeLegendDot(title: "新增", color: NSColor(calibratedRed: 0.078, green: 0.722, blue: 0.651, alpha: 1.0)),
            makeLegendDot(title: "输出", color: NSColor(calibratedRed: 0.659, green: 0.333, blue: 0.969, alpha: 1.0)),
        ])
        legendRow.orientation = .horizontal
        legendRow.spacing = 8
        let chartHeader = NSStackView(views: [chartTitle, NSView(), legendRow])
        chartHeader.orientation = .horizontal
        chartHeader.alignment = .centerY

        chartView.heightAnchor.constraint(equalToConstant: 158).isActive = true

        let chartCardStack = NSStackView(views: [chartHeader, chartView])
        chartCardStack.orientation = .vertical
        chartCardStack.alignment = .leading
        chartCardStack.spacing = 8
        chartCardStack.translatesAutoresizingMaskIntoConstraints = false
        chartCard.addSubview(chartCardStack)

        // Card 4: Model Breakdown
        let modelsCard = DashboardCardView(cornerRadius: 10)
        let modelsTitle = NSTextField(labelWithString: "模型用量分布")
        modelsTitle.font = NSFont.systemFont(ofSize: 12, weight: .semibold)
        modelsCountLabel.font = NSFont.systemFont(ofSize: 10.5, weight: .medium)
        modelsCountLabel.textColor = .tertiaryLabelColor
        let modelsHeader = NSStackView(views: [modelsTitle, NSView(), modelsCountLabel])
        modelsHeader.orientation = .horizontal
        modelsHeader.alignment = .centerY

        modelsStack.orientation = .vertical
        modelsStack.alignment = .leading
        modelsStack.spacing = 8

        let modelsCardStack = NSStackView(views: [modelsHeader, modelsStack])
        modelsCardStack.orientation = .vertical
        modelsCardStack.alignment = .leading
        modelsCardStack.spacing = 8
        modelsCardStack.translatesAutoresizingMaskIntoConstraints = false
        modelsCard.addSubview(modelsCardStack)

        // Card 5: Current Session Context
        let sessionCard = DashboardCardView(cornerRadius: 10)
        let sessionTitle = NSTextField(labelWithString: "当前会话上下文")
        sessionTitle.font = NSFont.systemFont(ofSize: 12, weight: .semibold)
        let sessionHeader = NSStackView(views: [sessionTitle, NSView(), sessionHealthPill])
        sessionHeader.orientation = .horizontal
        sessionHeader.alignment = .centerY

        sessionTitleLabel.font = NSFont.systemFont(ofSize: 11, weight: .medium)
        sessionTitleLabel.textColor = .labelColor

        sessionBar.heightAnchor.constraint(equalToConstant: 7).isActive = true

        sessionMetaLeft.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .regular)
        sessionMetaLeft.textColor = .secondaryLabelColor
        sessionMetaRight.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .regular)
        sessionMetaRight.textColor = .tertiaryLabelColor
        sessionMetaRight.alignment = .right
        let sessionMetaRow = NSStackView(views: [sessionMetaLeft, NSView(), sessionMetaRight])
        sessionMetaRow.orientation = .horizontal
        sessionMetaRow.alignment = .centerY

        let sessionCardStack = NSStackView(views: [sessionHeader, sessionTitleLabel, sessionBar, sessionMetaRow])
        sessionCardStack.orientation = .vertical
        sessionCardStack.alignment = .leading
        sessionCardStack.spacing = 6
        sessionCardStack.translatesAutoresizingMaskIntoConstraints = false
        sessionCard.addSubview(sessionCardStack)

        let bodyStack = NSStackView(views: [kpiGrid, quotaCard, chartCard, modelsCard, sessionCard])
        bodyStack.orientation = .vertical
        bodyStack.alignment = .leading
        bodyStack.spacing = 10
        bodyStack.translatesAutoresizingMaskIntoConstraints = false
        docView.addSubview(bodyStack)

        // 3. Fixed Footer
        let botDiv = NSView()
        botDiv.wantsLayer = true
        botDiv.layer?.backgroundColor = NSColor.separatorColor.withAlphaComponent(0.28).cgColor
        botDiv.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(botDiv)

        let footerHint = NSTextField(labelWithString: "点击 ⚙ 自定义悬浮面板")
        footerHint.font = NSFont.systemFont(ofSize: 10.5)
        footerHint.textColor = .tertiaryLabelColor

        footerSettingsBtn.bezelStyle = .rounded
        footerSettingsBtn.controlSize = .small
        footerSettingsBtn.target = self
        footerSettingsBtn.action = #selector(handleOpenSettings)

        footerRefreshBtn.bezelStyle = .rounded
        footerRefreshBtn.controlSize = .small
        footerRefreshBtn.target = self
        footerRefreshBtn.action = #selector(handleRefresh)

        let footerRow = NSStackView(views: [footerHint, NSView(), footerSettingsBtn, footerRefreshBtn])
        footerRow.orientation = .horizontal
        footerRow.alignment = .centerY
        footerRow.spacing = 6
        footerRow.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(footerRow)

        NSLayoutConstraint.activate([
            statusDot.widthAnchor.constraint(equalToConstant: 8),
            statusDot.heightAnchor.constraint(equalToConstant: 8),

            settingsBtn.widthAnchor.constraint(equalToConstant: 24),
            settingsBtn.heightAnchor.constraint(equalToConstant: 24),
            headerRefreshBtn.widthAnchor.constraint(equalToConstant: 24),
            headerRefreshBtn.heightAnchor.constraint(equalToConstant: 24),
            closeBtn.widthAnchor.constraint(equalToConstant: 24),
            closeBtn.heightAnchor.constraint(equalToConstant: 24),

            headerStack.topAnchor.constraint(equalTo: container.topAnchor, constant: 14),
            headerStack.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 14),
            headerStack.trailingAnchor.constraint(equalTo: container.trailingAnchor, constant: -14),
            headerTop.widthAnchor.constraint(equalTo: headerStack.widthAnchor),
            segmented.widthAnchor.constraint(equalTo: headerStack.widthAnchor),

            topDiv.topAnchor.constraint(equalTo: headerStack.bottomAnchor, constant: 10),
            topDiv.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            topDiv.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            topDiv.heightAnchor.constraint(equalToConstant: 1),

            scrollView.topAnchor.constraint(equalTo: topDiv.bottomAnchor),
            scrollView.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            scrollView.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            scrollView.bottomAnchor.constraint(equalTo: botDiv.topAnchor),

            docView.topAnchor.constraint(equalTo: scrollView.contentView.topAnchor),
            docView.leadingAnchor.constraint(equalTo: scrollView.contentView.leadingAnchor),
            docView.trailingAnchor.constraint(equalTo: scrollView.contentView.trailingAnchor),
            docView.widthAnchor.constraint(equalTo: scrollView.widthAnchor),

            bodyStack.topAnchor.constraint(equalTo: docView.topAnchor, constant: 12),
            bodyStack.bottomAnchor.constraint(equalTo: docView.bottomAnchor, constant: -12),
            bodyStack.leadingAnchor.constraint(equalTo: docView.leadingAnchor, constant: 14),
            bodyStack.trailingAnchor.constraint(equalTo: docView.trailingAnchor, constant: -14),

            kpiGrid.widthAnchor.constraint(equalTo: bodyStack.widthAnchor),
            kpiRow1.widthAnchor.constraint(equalTo: kpiGrid.widthAnchor),
            kpiRow2.widthAnchor.constraint(equalTo: kpiGrid.widthAnchor),
            quotaCard.widthAnchor.constraint(equalTo: bodyStack.widthAnchor),
            chartCard.widthAnchor.constraint(equalTo: bodyStack.widthAnchor),
            modelsCard.widthAnchor.constraint(equalTo: bodyStack.widthAnchor),
            sessionCard.widthAnchor.constraint(equalTo: bodyStack.widthAnchor),

            quotaCardStack.topAnchor.constraint(equalTo: quotaCard.topAnchor, constant: 11),
            quotaCardStack.bottomAnchor.constraint(equalTo: quotaCard.bottomAnchor, constant: -11),
            quotaCardStack.leadingAnchor.constraint(equalTo: quotaCard.leadingAnchor, constant: 12),
            quotaCardStack.trailingAnchor.constraint(equalTo: quotaCard.trailingAnchor, constant: -12),
            quotaHeader.widthAnchor.constraint(equalTo: quotaCardStack.widthAnchor),
            quotaStack.widthAnchor.constraint(equalTo: quotaCardStack.widthAnchor),

            chartCardStack.topAnchor.constraint(equalTo: chartCard.topAnchor, constant: 11),
            chartCardStack.bottomAnchor.constraint(equalTo: chartCard.bottomAnchor, constant: -11),
            chartCardStack.leadingAnchor.constraint(equalTo: chartCard.leadingAnchor, constant: 12),
            chartCardStack.trailingAnchor.constraint(equalTo: chartCard.trailingAnchor, constant: -12),
            chartHeader.widthAnchor.constraint(equalTo: chartCardStack.widthAnchor),
            chartView.widthAnchor.constraint(equalTo: chartCardStack.widthAnchor),

            modelsCardStack.topAnchor.constraint(equalTo: modelsCard.topAnchor, constant: 11),
            modelsCardStack.bottomAnchor.constraint(equalTo: modelsCard.bottomAnchor, constant: -11),
            modelsCardStack.leadingAnchor.constraint(equalTo: modelsCard.leadingAnchor, constant: 12),
            modelsCardStack.trailingAnchor.constraint(equalTo: modelsCard.trailingAnchor, constant: -12),
            modelsHeader.widthAnchor.constraint(equalTo: modelsCardStack.widthAnchor),
            modelsStack.widthAnchor.constraint(equalTo: modelsCardStack.widthAnchor),

            sessionCardStack.topAnchor.constraint(equalTo: sessionCard.topAnchor, constant: 11),
            sessionCardStack.bottomAnchor.constraint(equalTo: sessionCard.bottomAnchor, constant: -11),
            sessionCardStack.leadingAnchor.constraint(equalTo: sessionCard.leadingAnchor, constant: 12),
            sessionCardStack.trailingAnchor.constraint(equalTo: sessionCard.trailingAnchor, constant: -12),
            sessionHeader.widthAnchor.constraint(equalTo: sessionCardStack.widthAnchor),
            sessionTitleLabel.widthAnchor.constraint(equalTo: sessionCardStack.widthAnchor),
            sessionBar.widthAnchor.constraint(equalTo: sessionCardStack.widthAnchor),
            sessionMetaRow.widthAnchor.constraint(equalTo: sessionCardStack.widthAnchor),

            botDiv.leadingAnchor.constraint(equalTo: container.leadingAnchor),
            botDiv.trailingAnchor.constraint(equalTo: container.trailingAnchor),
            botDiv.bottomAnchor.constraint(equalTo: footerRow.topAnchor, constant: -8),
            botDiv.heightAnchor.constraint(equalToConstant: 1),

            footerRow.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 14),
            footerRow.trailingAnchor.constraint(equalTo: container.trailingAnchor, constant: -14),
            footerRow.bottomAnchor.constraint(equalTo: container.bottomAnchor, constant: -10),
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

    @objc private func dismissDrawerClicked() { onClose?() }
    @objc private func handleRefresh() { onRefresh?() }
    @objc private func handleOpenSettings() { onOpenSettings?() }

    @objc private func handleRangeChanged() {
        let map = ["1d", "7d", "30d"]
        let idx = max(0, min(2, segmented.selectedSegment))
        onRangeChange?(map[idx])
    }

    private func makeQuotaBucketRow(bucket: QuotaBucket, isWeekly: Bool) -> NSView {
        let wrap = NSStackView()
        wrap.orientation = .vertical
        wrap.alignment = .leading
        wrap.spacing = 3

        let leftLbl = NSTextField(labelWithString: isWeekly ? "周配额" : "5h 配额")
        leftLbl.font = NSFont.systemFont(ofSize: 10.5, weight: .medium)
        leftLbl.textColor = .secondaryLabelColor

        let rightLbl = NSTextField(labelWithString: "")
        rightLbl.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .semibold)
        rightLbl.alignment = .right

        let bar = MiniProgressBar()
        bar.heightAnchor.constraint(equalToConstant: 6).isActive = true

        if bucket.disabled == true {
            rightLbl.stringValue = "已停用"
            rightLbl.textColor = .tertiaryLabelColor
            bar.fraction = 0
            bar.barColor = .tertiaryLabelColor
        } else {
            let rst = HudFormat.resetHint(bucket.resetTimeIso)
            rightLbl.stringValue = rst.isEmpty
                ? "\(Int(round(bucket.remainingPct)))%"
                : "\(Int(round(bucket.remainingPct)))% · \(rst) 后重置"
            let c = HudFormat.quotaColor(pct: bucket.remainingPct, isWeekly: isWeekly, disabled: false)
            rightLbl.textColor = c
            bar.fraction = bucket.remainingPct / 100.0
            bar.barColor = c
        }

        let top = NSStackView(views: [leftLbl, NSView(), rightLbl])
        top.orientation = .horizontal
        top.alignment = .centerY

        wrap.addArrangedSubview(top)
        wrap.addArrangedSubview(bar)
        top.widthAnchor.constraint(equalTo: wrap.widthAnchor).isActive = true
        bar.widthAnchor.constraint(equalTo: wrap.widthAnchor).isActive = true
        return wrap
    }

    func update(payload: HudPayload) {
        applyBackgroundOpacity(payload.layout.panelBgOpacity ?? 85)
        switch payload.rangeStats.range {
        case "7d": segmented.selectedSegment = 1
        case "30d": segmented.selectedSegment = 2
        default: segmented.selectedSegment = 0
        }

        if payload.quota.status == "connected" {
            statusDot.layer?.backgroundColor = NSColor.systemGreen.cgColor
            subtitleLabel.stringValue = "官方配额已连接 · 更新于 \(HudFormat.timeAgo(payload.quota.fetchedAtMs))"
            quotaStatusPill.configure(text: "已连接", color: .systemGreen)
        } else {
            statusDot.layer?.backgroundColor = NSColor.systemOrange.cgColor
            subtitleLabel.stringValue = "配额未连接 · 仅显示本地统计"
            quotaStatusPill.configure(text: "未连接", color: .systemOrange)
        }

        // 1. Hero KPI Grid
        let s = payload.rangeStats.summary
        kpiTotalValue.stringValue = HudFormat.tokens(s.totalTokens)
        kpiTotalSub.stringValue = "输入 \(HudFormat.tokens(s.inputTokens)) · 输出 \(HudFormat.tokens(s.outputTokens))"

        kpiCacheValue.stringValue = "\(String(format: "%.1f", s.cacheHitRate))%"
        kpiCacheSub.stringValue = "命中 \(HudFormat.tokens(s.cacheReadTokens)) · 新增 \(HudFormat.tokens(s.uncachedInputTokens))"

        kpiCallsValue.stringValue = "\(s.plannerCalls) 次"
        kpiCallsSub.stringValue = "对话 \(s.userTurns) 轮 · 活跃会话 \(s.activeSessions)"

        kpiToolsValue.stringValue = "\(s.toolCalls) 次"
        let successPct = s.toolCalls > 0
            ? max(0.0, Double(s.toolCalls - s.toolErrors) / Double(s.toolCalls) * 100.0)
            : 100.0
        kpiToolsSub.stringValue = "成功率 \(String(format: "%.0f", successPct))% · 错误 \(s.toolErrors)"

        // 2. Official Quota Section
        quotaStack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        if payload.quota.status == "connected", !payload.quota.groups.isEmpty {
            for group in payload.quota.groups.prefix(4) {
                let isGemini = group.description.lowercased().contains("gemini") || group.id.lowercased().contains("gemini")
                let isClaude = group.description.lowercased().contains("claude") || group.id.lowercased().contains("3p")
                let groupName = isGemini ? "Gemini 模型" : (isClaude ? "Claude / GPT 模型" : group.description)

                let header = NSTextField(labelWithString: groupName)
                header.font = NSFont.systemFont(ofSize: 11, weight: .semibold)
                header.textColor = .labelColor
                quotaStack.addArrangedSubview(header)

                for b in group.buckets {
                    let isWeekly = b.label == "周" || b.id.lowercased().contains("week")
                    let row = makeQuotaBucketRow(bucket: b, isWeekly: isWeekly)
                    quotaStack.addArrangedSubview(row)
                    row.widthAnchor.constraint(equalTo: quotaStack.widthAnchor).isActive = true
                }
            }
        } else {
            let msg = payload.quota.error ?? "未连接（请在终端运行 agy 登录 Google 账号）"
            let lbl = NSTextField(wrappingLabelWithString: msg)
            lbl.font = NSFont.systemFont(ofSize: 11)
            lbl.textColor = .tertiaryLabelColor
            quotaStack.addArrangedSubview(lbl)
        }

        // 3. Trend Chart
        chartView.buckets = payload.rangeStats.trend

        // 4. Models Breakdown
        modelsStack.arrangedSubviews.forEach { $0.removeFromSuperview() }
        modelsCountLabel.stringValue = "\(payload.rangeStats.models.count) 个模型"
        if payload.rangeStats.models.isEmpty {
            let empty = NSTextField(labelWithString: "暂无模型调用记录")
            empty.font = NSFont.systemFont(ofSize: 11)
            empty.textColor = .tertiaryLabelColor
            modelsStack.addArrangedSubview(empty)
        } else {
            let palette: [NSColor] = [.systemBlue, .systemPurple, .systemTeal, .systemOrange, .systemPink, .systemIndigo]
            for (idx, m) in payload.rangeStats.models.prefix(6).enumerated() {
                let color = palette[idx % palette.count]
                let rowWrap = NSStackView()
                rowWrap.orientation = .vertical
                rowWrap.alignment = .leading
                rowWrap.spacing = 4

                let dot = NSView()
                dot.wantsLayer = true
                dot.layer?.cornerRadius = 3.5
                dot.layer?.backgroundColor = color.cgColor
                dot.translatesAutoresizingMaskIntoConstraints = false
                dot.widthAnchor.constraint(equalToConstant: 7).isActive = true
                dot.heightAnchor.constraint(equalToConstant: 7).isActive = true

                let nameLbl = NSTextField(labelWithString: m.displayName)
                nameLbl.font = NSFont.systemFont(ofSize: 11, weight: .semibold)
                nameLbl.textColor = .labelColor
                nameLbl.lineBreakMode = .byTruncatingTail

                let rightLbl = NSTextField(labelWithString: "\(HudFormat.tokens(m.totalTokens)) · \(String(format: "%.1f", m.sharePct))% · \(m.calls)次")
                rightLbl.font = NSFont.monospacedDigitSystemFont(ofSize: 10.5, weight: .medium)
                rightLbl.textColor = .secondaryLabelColor
                rightLbl.alignment = .right

                let topRow = NSStackView(views: [dot, nameLbl, NSView(), rightLbl])
                topRow.orientation = .horizontal
                topRow.alignment = .centerY
                topRow.spacing = 5

                let bar = MiniProgressBar()
                bar.fraction = m.sharePct / 100.0
                bar.barColor = color
                bar.heightAnchor.constraint(equalToConstant: 4).isActive = true

                let cacheHint = NSTextField(labelWithString: "缓存命中率 \(String(format: "%.1f", m.cacheHitRate))%")
                cacheHint.font = NSFont.monospacedDigitSystemFont(ofSize: 9.5, weight: .regular)
                cacheHint.textColor = .tertiaryLabelColor

                rowWrap.addArrangedSubview(topRow)
                rowWrap.addArrangedSubview(bar)
                rowWrap.addArrangedSubview(cacheHint)
                modelsStack.addArrangedSubview(rowWrap)
                rowWrap.widthAnchor.constraint(equalTo: modelsStack.widthAnchor).isActive = true
                topRow.widthAnchor.constraint(equalTo: rowWrap.widthAnchor).isActive = true
                bar.widthAnchor.constraint(equalTo: rowWrap.widthAnchor).isActive = true
            }
        }

        // 5. Current Session Context
        if let sess = payload.trackedSession {
            let healthText: String
            switch sess.contextHealth {
            case "danger": healthText = "接近极限"
            case "warn", "compact_soon": healthText = "接近压缩"
            default: healthText = "健康"
            }
            let ctxColor = HudFormat.contextColor(pct: sess.contextPct)
            sessionHealthPill.configure(text: healthText, color: ctxColor)
            sessionTitleLabel.stringValue = "\(sess.title) · \(sess.modelDisplayName)"
            sessionBar.fraction = sess.contextPct / 100.0
            sessionBar.barColor = ctxColor
            sessionBar.markerFraction = sess.contextLimit > 0
                ? Double(sess.compactThresholdTokens) / Double(sess.contextLimit)
                : nil
            sessionMetaLeft.stringValue = "\(HudFormat.tokens(sess.currentContextTokens)) / \(HudFormat.tokens(sess.contextLimit)) (\(String(format: "%.1f", sess.contextPct))%)"
            sessionMetaRight.stringValue = "峰值 \(HudFormat.tokens(sess.peakContextTokens)) · 压缩 \(sess.compactionCount) 次"
        } else {
            sessionHealthPill.configure(text: "空闲", color: .systemGray)
            sessionTitleLabel.stringValue = "暂无活动会话"
            sessionBar.fraction = 0
            sessionBar.barColor = .systemGray
            sessionBar.markerFraction = nil
            sessionMetaLeft.stringValue = "-- / --"
            sessionMetaRight.stringValue = "峰值 -- · 压缩 0 次"
        }
    }

    private func targetDrawerRect(anchorHudFrame: NSRect?, agyFrame: NSRect) -> NSRect {
        let height = max(520, min(760, agyFrame.height - 36))
        let width: CGFloat = 400
        let screenFrame = (NSScreen.screens.first { $0.frame.intersects(agyFrame) } ?? NSScreen.main)?.visibleFrame
            ?? agyFrame

        let baseX = (anchorHudFrame?.maxX ?? (agyFrame.minX + 248)) + 10
        let baseY = anchorHudFrame?.minY ?? (agyFrame.minY + 48)
        let targetX = max(screenFrame.minX + 8, min(screenFrame.maxX - width - 8, baseX))
        let targetY = max(screenFrame.minY + 8, min(screenFrame.maxY - height - 8, baseY))
        return NSRect(x: targetX, y: targetY, width: width, height: height)
    }

    func showDrawer(anchorHudFrame: NSRect?, agyFrame: NSRect) {
        let endRect = targetDrawerRect(anchorHudFrame: anchorHudFrame, agyFrame: agyFrame)
        let startRect = NSRect(x: endRect.minX - 18, y: endRect.minY, width: endRect.width, height: endRect.height)

        if !isDrawerOpen {
            isDrawerOpen = true
            isAnimating = true
            setFrame(startRect, display: false)
            alphaValue = 0
            orderFrontRegardless()
            makeKey()
            NSAnimationContext.runAnimationGroup({ ctx in
                ctx.duration = 0.16
                ctx.timingFunction = CAMediaTimingFunction(name: .easeOut)
                animator().setFrame(endRect, display: true)
                animator().alphaValue = 1
            }, completionHandler: { [weak self] in
                guard let self = self else { return }
                self.isAnimating = false
                if self.isDrawerOpen {
                    self.alphaValue = 1
                    self.setFrame(endRect, display: true)
                }
            })
        } else {
            orderFrontRegardless()
            setFrame(endRect, display: true)
        }
    }

    func hideDrawer() {
        guard isDrawerOpen else { return }
        isDrawerOpen = false
        isAnimating = false
        orderOut(nil)
    }

    func repositionIfOpen(anchorHudFrame: NSRect?, agyFrame: NSRect) {
        guard isDrawerOpen && !isAnimating else { return }
        let target = targetDrawerRect(anchorHudFrame: anchorHudFrame, agyFrame: agyFrame)
        if frame != target {
            setFrame(target, display: true)
        }
    }
}
