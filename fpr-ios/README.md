# Front Porch Recovery • native iPhone prototype

This is a native SwiftUI project, not a Safari wrapper. First cut: Simple view, five-step grounding, and an optional one-tap check-in. No accounts, analytics, remote services, purchases, contacts, HealthKit, or new notifications. Only the most recent check-in is saved, in app-private storage with complete iOS file protection and a directory marked to exclude it from device backup. It does not share state with the website. There is a delete button. The prototype is not medical or emergency care.

## Status

This archive contains source and an unsigned simulator build script, not an installable iPhone app. Contents, project references and app icon were checked on Linux. Swift compilation and device behavior still need verification on macOS or an Apple device. No App Store entry, enrollment, upload or charge.

## First test

On an authorized Xcode 26+ Mac runner, unpack the project and run `./verify-simulator.sh`. This needs no signing identity. To install on a simulator, list simulator device identifiers with `xcrun simctl list devices booted`, then pass a booted iPhone device identifier to the script. Test the two paths and the back button, finish and restart the grounding flow, and check that a fictional check-in survives relaunch, can be deleted, and still works offline. Also test larger text and VoiceOver. Do not initially use real recovery information.

## Later TestFlight build

Use an Apple Developer team you control, an approved bundle ID, and signing on an authorized Mac build service. Create the App Store Connect record, then archive, validate, and upload to TestFlight before considering App Review. Confirm public seller identity before enrollment: Apple lists personal legal names for sole proprietors, and a DBA on its own does not qualify as an organization. This prototype deliberately excludes sign-in, purchases, and community so they can be reviewed separately rather than copied into the app.

Apple enrollment: https://developer.apple.com/help/account/membership/program-enrollment/
Apple TestFlight: https://developer.apple.com/testflight/
GitHub-hosted Mac runner options: https://docs.github.com/en/actions/reference/runners/github-hosted-runners

The existing installable web version remains live: https://fpr26.github.io/front-porch-recovery/
