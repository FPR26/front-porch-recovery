import XCTest

final class PorchFlows: XCTestCase {
    override func setUpWithError() throws {
        continueAfterFailure = false
    }

    private func open(_ identifier: String, in app: XCUIApplication) {
        let link = app.descendants(matching: .any).matching(identifier: identifier).firstMatch
        XCTAssertTrue(link.waitForExistence(timeout: 8))
        link.tap()
    }

    func testGroundingProgressBackAndRestart() {
        let app = XCUIApplication()
        app.launch()
        XCTAssertTrue(app.staticTexts["Simple view"].waitForExistence(timeout: 8))
        open("porch.openGrounding", in: app)
        XCTAssertTrue(app.staticTexts["Step 1 of 5"].waitForExistence(timeout: 8))
        app.buttons["Next"].tap()
        XCTAssertTrue(app.staticTexts["Step 2 of 5"].exists)
        app.buttons["Previous step"].tap()
        XCTAssertTrue(app.staticTexts["Step 1 of 5"].exists)
        for step in 1...5 {
            XCTAssertTrue(app.staticTexts["Step \(step) of 5"].exists)
            app.buttons["Next"].tap()
        }
        XCTAssertTrue(app.staticTexts["You took a moment for yourself."].exists)
        app.buttons["Start again"].tap()
        XCTAssertTrue(app.staticTexts["Step 1 of 5"].exists)
    }

    func testCheckInSavesLatestAcrossRelaunchAndDeletes() {
        let app = XCUIApplication()
        app.launch()
        open("porch.openCheckIn", in: app)
        let save = app.buttons["Save on this iPhone"]
        XCTAssertTrue(save.waitForExistence(timeout: 8))
        XCTAssertFalse(save.isEnabled)
        app.buttons["Steady"].tap()
        save.tap()
        XCTAssertTrue(app.staticTexts["Last check-in: Steady"].waitForExistence(timeout: 5))
        app.buttons["Mixed"].tap()
        save.tap()
        XCTAssertTrue(app.staticTexts["Last check-in: Mixed"].waitForExistence(timeout: 5))
        XCTAssertFalse(app.staticTexts["Last check-in: Steady"].exists)
        app.terminate()
        app.launch()
        open("porch.openCheckIn", in: app)
        XCTAssertTrue(app.staticTexts["Last check-in: Mixed"].waitForExistence(timeout: 8))
        app.buttons["Delete last check-in"].tap()
        app.buttons["Delete check-in"].tap()
        XCTAssertTrue(app.staticTexts["Last check-in deleted."].waitForExistence(timeout: 5))
        app.terminate()
        app.launch()
        open("porch.openCheckIn", in: app)
        XCTAssertTrue(app.buttons["Save on this iPhone"].waitForExistence(timeout: 8))
        XCTAssertFalse(app.buttons["Delete last check-in"].exists)
    }
}
