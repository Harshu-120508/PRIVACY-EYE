# Privacy Eye Mobile — Master Context & Hard Constraints

## Setup (Section 2)
- **Website repo folder**: `C:\Users\harsh\PRIVACY-EYE` (GitHub: `Harshu-120508/PRIVACY-EYE`)
- **Mobile repo folder**: `C:\Users\harsh\privacy-eye-mobile`
- **Where website models live**: `C:\Users\harsh\PRIVACY-EYE\models\manifest.json`, `C:\Users\harsh\PRIVACY-EYE\backend\app\ml\weights\`, and Hugging Face repo `<username>/privacy-eye-models` (via `tools/upload_to_huggingface.py` / `backend/app/services/model_manager.py`)
- **Test phone(s), model and Android version**: unknown — discover in Phase 0 Human Checkpoint
- **Call apps to support first**: WhatsApp (`com.whatsapp`), WhatsApp Business (`com.whatsapp.w4b`), Google Meet (`com.google.android.apps.tachyon`) (later: Zoom, Teams, Telegram)
- **App name**: Privacy Eye
- **Package name**: `com.privacyeye.mobile`
- **Optional backend host**: Local FastAPI (`http://localhost:8000`) / Render / Railway (frontend deployed static/Vercel)

## Product
Privacy Eye Mobile is an Android app (installable APK, Kotlin) that detects AI-generated or face-swapped faces during live video calls: WhatsApp, WhatsApp Business and Google Meet first. It reuses the face models trained for the Privacy Eye website (`C:\Users\harsh\PRIVACY-EYE`), converted to run only on the phone. It behaves like a call plugin: when a video call starts it asks "Start detecting?". If accepted, a small floating badge shows the risk level during the call, and detection stops when the call ends.

## Target User Flow
1. A call signal is detected (an incoming-call notification from a supported app, or camera in use plus call audio mode). Privacy Eye shows a heads-up prompt: **Start detecting / Not now / Never for this app**.
2. Start -> Android's screen-capture consent dialog -> a foreground service starts with a persistent notification that has a Stop button.
3. Frames are sampled from the screen at a low rate -> face detection -> face tracking -> crop and preprocess identically to the website -> on-device model -> smoothed verdict per face.
4. A draggable badge shows Scanning / Likely real / Uncertain / AI suspected. Tapping it expands per-face details. A gentle haptic alert fires if AI suspected persists.
5. The call ends or user taps Stop -> capture stops -> a session summary is saved locally (scores only, never images).

## Hard Constraints (NEVER VIOLATE)
1. **On-device only.** Frames, face crops and embeddings live in memory and are dropped. They are never written to disk, logs, crash reports or the network. Only derived numbers (scores, timestamps, app name, duration) may be stored, and only locally.
2. **No microphone, no camera, no audio capture.** The only sensor is the screen, via `MediaProjection`, with per-session consent and a visible ongoing notification. No hidden operation, ever.
3. **The website's models, datasets and training code are read-only.** Create converted copies under `mobile/models/`. Never modify, retrain or overwrite the originals.
4. **Conservative verdicts.** Calling a real person "AI" is worse than missing a fake. Keep a mandatory `Uncertain` / `Not-enough-signal` state, require persistence over time before `AI suspected`, and tune against false-flag rate on real people (BPCER) first.
5. **Honesty protocol.** Never invent test results. If a test cannot run (a real phone, a real WhatsApp or Meet call, hardware benchmarks), state so plainly, mark it `UNVERIFIED`, and write exact manual steps. If something is impossible or blocked, show evidence and propose alternatives instead of working around it silently.
6. **No guessed APIs.** Before using an Android API or library, read current official docs (`MediaProjection`, foreground-service types, `NotificationListenerService`, overlay permission, `CameraManager`, `AudioManager`, LiteRT / ONNX Runtime, ML Kit / MediaPipe) and record the URL and version-specific behaviour in the ADR or code comment.
7. **No secrets in git** (keystores, passwords, tokens, API keys). Use CI secrets and local environment files.
8. **Stay inside the current phase.** When its acceptance criteria are met, write `docs/phase-reports/PHASE-<n>.md` and stop.

## Stack Defaults (change only through an ADR in `docs/adr/` with reasons and measurements)
Kotlin · Jetpack Compose + Material 3 · MVVM with unidirectional data flow · Hilt · Coroutines + Flow · Room with encryption · DataStore · Gradle Kotlin DSL + version catalog · `minSdk` 29 · `compileSdk` and `targetSdk` = latest stable (verify) · LiteRT (TensorFlow Lite) or ONNX Runtime Mobile (choose in Phase 2) · ML Kit Face Detection or MediaPipe Face Detector (choose by benchmark in Phase 3) · Timber · JUnit, MockK, Turbine · Compose UI tests · Macrobenchmark · detekt + ktlint.

## Operating Protocol (Every Phase)
1. Start in Planning mode. Read the repo, `docs/` and the previous phase report. Write the Implementation Plan and wait for approval.
2. Implement in small increments; build and test after each one.
3. Run the project check and show real output.
4. Write `docs/phase-reports/PHASE-<n>.md` (what was built, commands run & results, ADRs, UNVERIFIED items, known issues, questions, readiness for next phase).
5. Stop. Do not begin the next phase.
