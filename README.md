# Strike Live

Live golf swing feedback on your phone: tempo, over-the-top path, head and posture, measured with on-device pose tracking (MediaPipe). Video never leaves the device.

Open https://alabdullakn.github.io/strike-live/ on your phone, put it on a stick behind you, tap **Start camera**.

## Credits
Pro tempo benchmarks come from the GolfDB annotations (1,400 tour swings): W. McNally et al., "GolfDB: A Video Database for Golf Swing Sequencing", CVPR Workshops 2019, licensed CC BY-NC 4.0. This project is non-commercial.

## Practice

Choose a club and focus. Tempo uses the middle 80% of the selected tour benchmark. Hand path compares the downswing hand position with the backswing at matching heights in a behind-view recording. The ±3 cm band is a practice target. The camera cannot measure clubhead path or ball flight directly. Set your height in Settings for scale.

Each five measured reps makes one set. The next valid rep starts another set. Switching clubs or drills preserves your place in each one. Session shows target counts, including imported swings. Free swing keeps the original overall feedback. Starting a new session resets the sets and keeps long-term history on this device.

## Test locally

Run `python -m http.server 8075` from the project root. With Python Playwright and Chromium installed, run `python tests/practice.py` in another terminal. The test feeds synthetic landmarks through the swing detector. Use HTTPS for camera access on a phone.
