# Strike Lab

## Impact studio for Windows

Open [Strike Lab](https://alabdullakn.github.io/strike-live/) in desktop Chrome or Edge and choose **Impact studio**. Use **Install app** to launch it from your desktop. For local use, extract the ZIP and double-click **Strike Lab.cmd**. Keep the folder in one place and use the same browser profile. No app install or GSPro connector change is required. If local file permissions block a feature, serve the folder on localhost using the instructions below, then visit /studio/index.html. Different origins have separate shot libraries.

### Try it without a camera

Choose **Try demo**. The orange marker follows a simulated −4.2° straight path. Step through the trace or clear it and mark the clubhead yourself. The demo stays out of your shot history. For your own footage, choose **Import clip**, pause near contact and select the saved video's frame rate. The importer samples about half a second. Use **Video review** for full-swing timing.

### First session with the Spika

1. Place the camera level, face-on, perpendicular to the target line. Keep the camera mount out of the swing and clear of the Spika sensors. Start the camera and choose the Anker. Compare negotiated fps with buffered fps. Frames are stored as JPEGs up to 960 pixels wide. Slow hardware or a background tab may drop frames.
2. Choose the actual club. Set a ball down, move the club away, press **Set ball position** and click the ball centre. Wait for Ready. The detector watches for a brightness change at that spot. It can miss shots or trigger on shadows. Check the first few results. Use **Save last swing** immediately after contact if required.
3. Optional **Link GSPro** uses the browser's window picker. Select only GSPro and keep it visible. Each trigger schedules a single window snapshot after 10 seconds. Leave time between shots. Unlink cancels pending snapshots. Verify the shot and manually copy its values in metric units. This is independent of the GolfJoy connector. No OCR or direct telemetry is included.
4. Open a shot in the library. Locate the first frame with ball movement and choose **Set impact**. Mark the same point on the clubhead in 3–6 nearby pre-impact frames. For a distinct coloured marker, try **Follow colour**. Check the points visually. The number is a projected average slope in the image, sensitive to camera tilt, perspective and blur. It cannot establish true attack angle, face angle or lie.
5. Save verified strike labels and any available measurements. Leave missing values blank. The experimental estimator uses five nearest neighbours from the same club, based on club speed, smash and spin. It needs at least 30 earlier labelled shots with both speeds and spin. It checks later shots against earlier ones and withholds guesses unless it beats the majority baseline and passes agreement and distance checks. This does not validate real-world accuracy. Never train on its guesses.

Recordings, snapshots and results stay in browser IndexedDB. Camera history spans up to 1.7 seconds before and 0.5 seconds after a trigger. Each clip can occupy many megabytes. Export CSV and save favourite replays before clearing storage. Replay WebM exports show frames at about 30 fps and are unsuitable for timing analysis. CSV contains metrics only. Click × to remove an unwanted shot. Stop camera and unlink the shared window when done.

### Studio checks

Run a local server on port 8095. Run `python tests/studio.py` with Playwright and Chromium installed, and `node tests/model.js`. These checks use simulated inputs.

## Phone app

Live golf swing feedback on your phone: tempo, over-the-top path, head and posture, measured with on-device pose tracking (MediaPipe). Video never leaves the device.

Open https://alabdullakn.github.io/strike-live/ on your phone, put it on a stick behind you, tap **Start camera**.

## Credits
Pro tempo benchmarks come from the GolfDB annotations (1,400 tour swings): W. McNally et al., "GolfDB: A Video Database for Golf Swing Sequencing", CVPR Workshops 2019, licensed CC BY-NC 4.0. This project is non-commercial.

## Practice

Choose a club and focus. Tempo uses the middle 80% of the selected tour benchmark. Hand path compares the downswing hand position with the backswing at matching heights in a behind-view recording. The ±3 cm band is a practice target. The camera cannot measure clubhead path or ball flight directly. Set your height in Settings for scale.

Each five measured reps makes one set. The next valid rep starts another set. Switching clubs or drills preserves your place in each one. Session shows target counts, including imported swings. Free swing keeps the original overall feedback. Starting a new session resets the sets and keeps long-term history on this device.

## Test locally

Run `python -m http.server 8075` from the project root. With Python Playwright and Chromium installed, run `python tests/practice.py` in another terminal. The test feeds synthetic landmarks through the swing detector. Use HTTPS for camera access on a phone.

## Standalone swing review

Choose **Video review** in the app navigation. The page has no external dependencies. If your browser restricts local files, use the localhost instructions above and visit /review.html. Mark three moments in a saved clip and export the timing as CSV before changing clips. Use constant-speed footage.

Test webcam requests 120 fps and shows the negotiated mode and, when supported, browser frame delivery over five seconds. The count can include duplicate frames. It does not validate exposure, measure attack angle or connect to GSPro.
