import Foundation

enum PorchMood: String, CaseIterable, Codable, Hashable, Identifiable {
    case steady = "Steady"
    case mixed = "Mixed"
    case struggling = "Struggling"
    case notSure = "Not sure"

    var id: Self { self }
}

struct PorchCheckIn: Codable {
    let mood: PorchMood
    let date: Date
}

enum LocalPorchStore {
    private static func file() throws -> URL {
        let manager = FileManager.default
        let root = try manager.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        var directory = root.appendingPathComponent("PorchLocalOnly", isDirectory: true)
        try manager.createDirectory(at: directory, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        try directory.setResourceValues(values)
        return directory.appendingPathComponent("latest-check-in.json")
    }

    static func save(_ checkIn: PorchCheckIn) throws {
        let data = try JSONEncoder().encode(checkIn)
        try data.write(to: file(), options: [.atomic, .completeFileProtection])
    }

    static func load() throws -> PorchCheckIn? {
        let item = try file()
        guard FileManager.default.fileExists(atPath: item.path) else { return nil }
        return try JSONDecoder().decode(PorchCheckIn.self, from: Data(contentsOf: item))
    }

    static func delete() throws {
        let item = try file()
        if FileManager.default.fileExists(atPath: item.path) { try FileManager.default.removeItem(at: item) }
    }
}
