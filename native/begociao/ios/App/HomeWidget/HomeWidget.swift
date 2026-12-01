import WidgetKit
import SwiftUI
import UIKit

/// Home-screen widget: streak, today's XP against the daily goal, and the word of the day.
/// The app writes a JSON snapshot to the shared App Group (WidgetBridgePlugin, src/lib/widget.ts); the widget only
/// reads it. Tapping the widget opens the app.

/// What the app saves. Every field is optional so an older or missing snapshot still shows something.
struct Snapshot: Decodable {
    struct Labels: Decodable {
        var streak: String?
        var xp: String?
        var word: String?
    }
    var streak: Int?
    var xpToday: Int?
    var goal: Int?
    var word: String?
    var finglish: String?
    var meaning: String?
    var updated: Double?
    var labels: Labels?
}

/// The App Group shared with the app: "group." + the app's bundle id (this extension's id without ".widget").
private var appGroup: String {
    let id = Bundle.main.bundleIdentifier ?? ""
    let app = id.hasSuffix(".widget") ? String(id.dropLast(".widget".count)) : id
    return "group." + app
}

private let isBego = (Bundle.main.bundleIdentifier ?? "").contains("begociao")

func loadSnapshot() -> Snapshot? {
    guard let raw = UserDefaults(suiteName: appGroup)?.string(forKey: "snapshot"),
          let data = raw.data(using: .utf8) else { return nil }
    return try? JSONDecoder().decode(Snapshot.self, from: data)
}

struct WidgetEntry: TimelineEntry {
    let date: Date
    let snapshot: Snapshot?

    /// A snapshot from an earlier day: no XP yet today, and the streak is gone once a whole day was missed.
    var shown: (streak: Int, xp: Int, goal: Int) {
        var streak = snapshot?.streak ?? 0
        var xp = snapshot?.xpToday ?? 0
        let goal = max(1, snapshot?.goal ?? 20)
        if let updated = snapshot?.updated {
            let cal = Calendar.current
            let then = cal.startOfDay(for: Date(timeIntervalSince1970: updated / 1000))
            let now = cal.startOfDay(for: date)
            let gap = cal.dateComponents([.day], from: then, to: now).day ?? 0
            if gap > 0 {
                if gap - (xp > 0 ? 0 : 1) > 1 { streak = 0 }
                xp = 0
            }
        }
        return (streak, xp, goal)
    }
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> WidgetEntry {
        WidgetEntry(date: Date(), snapshot: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (WidgetEntry) -> Void) {
        completion(WidgetEntry(date: Date(), snapshot: loadSnapshot()))
    }

    /// Now, and again at midnight (a new day starts at 0 XP). The app reloads the timeline whenever it writes.
    func getTimeline(in context: Context, completion: @escaping (Timeline<WidgetEntry>) -> Void) {
        let now = Date()
        let snap = loadSnapshot()
        let midnight = Calendar.current.startOfDay(for: now.addingTimeInterval(86400))
        let entries = [WidgetEntry(date: now, snapshot: snap), WidgetEntry(date: midnight, snapshot: snap)]
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

private func rgb(_ hex: UInt32) -> UIColor {
    UIColor(red: CGFloat((hex >> 16) & 0xff) / 255, green: CGFloat((hex >> 8) & 0xff) / 255, blue: CGFloat(hex & 0xff) / 255, alpha: 1)
}

/// The app's colours (src/styles/base.css), light and dark.
private func dynamic(_ light: UInt32, _ dark: UInt32) -> Color {
    Color(UIColor { $0.userInterfaceStyle == .dark ? rgb(dark) : rgb(light) })
}

private enum Palette {
    static let bg = dynamic(0xffffff, 0x142036)
    static let ink = dynamic(0x13213a, 0xe6edf6)
    static let muted = dynamic(0x55667e, 0x97a8c0)
    static let accent = dynamic(0x0a7b7a, 0x3ec3be)
}

struct HomeWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: WidgetEntry

    var body: some View {
        let s = entry.shown
        let labels = entry.snapshot?.labels
        let word = entry.snapshot?.word ?? ""
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline) {
                Text("🔥 \(s.streak)").font(.headline).foregroundColor(Palette.ink)
                Text(labels?.streak ?? (isBego ? "روز پیاپی" : "Day streak"))
                    .font(.caption2).foregroundColor(Palette.muted).lineLimit(1)
                Spacer(minLength: 4)
                Text("\(s.xp) / \(s.goal)").font(.subheadline.bold()).foregroundColor(Palette.accent)
            }
            ProgressView(value: Double(min(s.xp, s.goal)), total: Double(s.goal))
                .tint(Palette.accent)
            Text(labels?.xp ?? (isBego ? "XP امروز" : "XP today"))
                .font(.caption2).foregroundColor(Palette.muted).lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .trailing)
            Spacer(minLength: 2)
            Text((labels?.word ?? (isBego ? "کلمهٔ روز" : "Word of the day")).uppercased())
                .font(.caption2.bold()).foregroundColor(Palette.accent).lineLimit(1)
            Text(word.isEmpty ? (isBego ? "بگو چائو را باز کن" : "Open PersianMeow to start") : word)
                .font(family == .systemSmall ? .title3.bold() : .title2.bold())
                .foregroundColor(Palette.ink).lineLimit(1).minimumScaleFactor(0.6)
            if let tr = entry.snapshot?.finglish, !tr.isEmpty {
                Text(tr).font(.caption.italic()).foregroundColor(Palette.muted).lineLimit(1)
            }
            if let meaning = entry.snapshot?.meaning, !meaning.isEmpty {
                Text(meaning).font(.caption).foregroundColor(Palette.ink).lineLimit(family == .systemSmall ? 1 : 2)
            }
        }
        .widgetBackground(Palette.bg)
    }
}

extension View {
    /// iOS 17 draws the widget's background itself (containerBackground); earlier versions need it painted.
    @ViewBuilder func widgetBackground(_ color: Color) -> some View {
        if #available(iOSApplicationExtension 17.0, *) {
            containerBackground(color, for: .widget)
        } else {
            padding().background(color)
        }
    }
}

@main
struct StreakHomeWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "HomeWidget", provider: Provider()) { entry in
            HomeWidgetView(entry: entry)
        }
        .configurationDisplayName(isBego ? "بگو چائو" : "PersianMeow")
        .description(isBego ? "روزهای پیاپی، XP امروز و کلمهٔ ایتالیایی روز" : "Your streak, today's XP and the Persian word of the day")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
