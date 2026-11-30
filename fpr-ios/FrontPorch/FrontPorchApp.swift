import SwiftUI

@main
struct FrontPorchApp: App {
    var body: some Scene {
        WindowGroup { PorchHome() }
    }
}

private let pine = Color(red: 0.15, green: 0.25, blue: 0.19)
private let paper = Color(red: 0.98, green: 0.96, blue: 0.91)
private let ink = Color(red: 0.17, green: 0.13, blue: 0.10)

enum PorchPage: Hashable { case ground, checkIn }

struct PorchHome: View {
    var body: some View {
        NavigationStack {
            PorchScreen {
                HStack(spacing: 12) {
                    Image(systemName: "house.lodge.fill")
                        .font(.title2).frame(width: 48, height: 48)
                        .background(pine, in: RoundedRectangle(cornerRadius: 13))
                        .foregroundStyle(.white).accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 3) {
                        Text("Front Porch Recovery").font(.headline)
                        Text("One Honest Day at a Time").font(.subheadline)
                    }
                }
                Text("Simple view").font(.largeTitle.bold()).accessibilityAddTraits(.isHeader)
                Text("You don’t have to figure out everything right now. Pick one thing.").font(.body)
                NavigationLink(value: PorchPage.ground) {
                    PorchRow(title: "Get grounded", detail: "Take a moment to notice what’s around you.", icon: "leaf.fill")
                }.buttonStyle(.plain).accessibilityIdentifier("porch.openGrounding")
                NavigationLink(value: PorchPage.checkIn) {
                    PorchRow(title: "Check in", detail: "Notice how you’re doing. No pressure.", icon: "checkmark.circle.fill")
                }.buttonStyle(.plain).accessibilityIdentifier("porch.openCheckIn")
                Text("These tools work offline. No account needed.")
                    .font(.footnote).padding(.top, 4)
            }
            .navigationBarTitleDisplayMode(.inline)
            .navigationDestination(for: PorchPage.self) { page in
                switch page {
                case .ground: GroundingView()
                case .checkIn: CheckInView()
                }
            }
        }.tint(pine).preferredColorScheme(.light)
    }
}

struct PorchScreen<Content: View>: View {
    @ViewBuilder let content: () -> Content
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18, content: content)
                .frame(maxWidth: 600, alignment: .leading)
                .padding(24)
                .frame(maxWidth: .infinity, alignment: .center)
        }.foregroundStyle(ink).background(paper.ignoresSafeArea())
    }
}

struct PorchRow: View {
    let title: String
    let detail: String
    let icon: String
    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            Image(systemName: icon).font(.title3).foregroundStyle(pine)
                .frame(width: 28).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 5) {
                Text(title).font(.headline)
                Text(detail).font(.subheadline)
            }
            Spacer(minLength: 0)
            Image(systemName: "chevron.right").font(.footnote).accessibilityHidden(true)
        }.padding(17).frame(minHeight: 66)
            .background(Color.white, in: RoundedRectangle(cornerRadius: 17))
            .accessibilityElement(children: .combine)
    }
}

struct GroundingView: View {
    @State private var step = 0
    static let prompts = [
        ("Notice five things you can see.", "Take your time. A color, a shadow, or an ordinary object counts."),
        ("Notice four things you can feel.", "Maybe the floor beneath your feet, or your hands resting in your lap."),
        ("Notice three sounds.", "If it’s quiet, notice what you can. There’s no right answer."),
        ("Notice two smells.", "You can also think of a familiar smell you like."),
        ("Notice one taste.", "A sip of water is fine. It’s okay to skip any step.")
    ]
    var body: some View {
        PorchScreen {
            Text("Get grounded").font(.largeTitle.bold()).accessibilityAddTraits(.isHeader)
            if step < Self.prompts.count {
                Text("Step \(step + 1) of \(Self.prompts.count)").font(.subheadline).foregroundStyle(pine)
                Text(Self.prompts[step].0).font(.title2.bold()).accessibilityAddTraits(.isHeader)
                Text(Self.prompts[step].1)
                Button("Next") { step += 1 }.buttonStyle(PorchButtonStyle())
                if step > 0 { Button("Previous step") { step -= 1 }.padding(.vertical, 10) }
            } else {
                Text("You took a moment for yourself.").font(.title2.bold()).accessibilityAddTraits(.isHeader)
                Text("You can stay here, start again, or head back to the porch.")
                Button("Start again") { step = 0 }.buttonStyle(PorchButtonStyle())
            }
        }.navigationBarTitleDisplayMode(.inline)
    }
}

struct PorchButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.headline).padding(14).frame(maxWidth: .infinity, minHeight: 50)
            .foregroundStyle(.white)
            .background(pine.opacity(configuration.isPressed ? 0.78 : 1), in: RoundedRectangle(cornerRadius: 14))
    }
}

struct CheckInView: View {
    @State private var chosen: PorchMood?
    @State private var saved: PorchCheckIn?
    @State private var status = ""
    @State private var showDelete = false

    var body: some View {
        PorchScreen {
            Text("Check in").font(.largeTitle.bold()).accessibilityAddTraits(.isHeader)
            Text("What feels closest right now?")
            ForEach(PorchMood.allCases) { mood in
                Button {
                    chosen = mood
                    status = ""
                } label: {
                    HStack {
                        Text(mood.rawValue)
                        Spacer()
                        if chosen == mood { Image(systemName: "checkmark.circle.fill").accessibilityHidden(true) }
                    }.padding(15).frame(minHeight: 48)
                        .background(Color.white, in: RoundedRectangle(cornerRadius: 12))
                        .overlay(RoundedRectangle(cornerRadius: 12).stroke(pine, lineWidth: chosen == mood ? 2 : 0))
                }.buttonStyle(.plain)
                    .accessibilityAddTraits(chosen == mood ? .isSelected : [])
            }
            Button("Save on this iPhone") {
                guard let chosen else { return }
                let next = PorchCheckIn(mood: chosen, date: Date())
                do {
                    try LocalPorchStore.save(next)
                    saved = next
                    status = "Saved on this iPhone."
                } catch {
                    status = "Couldn’t save. Your choice is still on screen."
                }
            }.buttonStyle(PorchButtonStyle()).disabled(chosen == nil).opacity(chosen == nil ? 0.45 : 1)
            if !status.isEmpty { Text(status).font(.callout).accessibilityAddTraits(.updatesFrequently) }
            if let saved {
                Text("Last check-in: \(saved.mood.rawValue)").font(.callout.bold())
                Button("Delete last check-in", role: .destructive) { showDelete = true }.padding(.vertical, 9)
            }
            Text("Only your latest check-in is kept. It isn’t sent anywhere.")
                .font(.footnote)
        }
        .task {
            do { saved = try LocalPorchStore.load() }
            catch { status = "Couldn’t read the previous check-in." }
        }
        .confirmationDialog("Delete your last check-in?", isPresented: $showDelete, titleVisibility: .visible) {
            Button("Delete check-in", role: .destructive) {
                do {
                    try LocalPorchStore.delete()
                    saved = nil
                    chosen = nil
                    status = "Last check-in deleted."
                } catch { status = "Couldn’t delete the check-in. Try again." }
            }
        }
    }
}
