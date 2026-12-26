# EazyBee Science • Android and browser preview

Preview 7 opens on a compact science path. The live sign-in, parent dashboard, server grades and original story player remain separate. No production keys or accounts are required.

## Open it

- Open `dist/EazyBee.html` in a current browser, or install `dist/EazyBee-Science.apk` on an Android test device. The APK is debug signed and uses `in.eazybee.app.science`. It installs separately from the production app. The preferred experience is Android with an up-to-date WebView. There is no native iOS build.
- In a configured checkout the welcome screen has **Try science offline**. The same source is available at `/science.html`. Tap **Class 6** or the chapter title to pick the chapter you are studying.
- Finish six questions. Miss one on purpose and try the different question about the same idea at the end. A score of at least 60% before retries opens the next lesson in the chapter. Chapters can be chosen independently in this guest course. A lab can be explored any time. Its completion never changes graded progress.
- In Practice, try correcting a previously missed item without a hint. Use Progress to choose a daily target and Settings to reduce motion, enlarge text or clear the active student’s history. Anyone using the same guest profile can see its history. Data stays in the browser or app and may be lost when the app is removed or the browser clears storage.
- Class 6 lessons and practice work offline. Live voice is an opt-in feature for a private test device.

## Students and teachers

The portrait in the header measures 31 CSS pixels inside a 44-pixel button. The same crop appears in the student list, character picker and questions. Long names shorten on the header. Open Students to see the full name.

Tap the portrait next to XP or use **Progress → Switch student**. Choose **Add a student**, pick a character, and select **Start learning**. You can also edit the active profile. Choose a short nickname. The first profile inherits the previous guest's progress. Switching students clears the optional live voice connection. A reset clears only the active student's course history.

Each profile keeps its own teacher, round, review dates, chapter, daily goal and preferences. Profiles are local and open to everyone sharing the device. A nickname is a label, never a password. Changing the browser, clearing app storage or moving the standalone file may make local history unavailable.

## Web experiment

The website opens on a side-by-side comparison from Chapter 6. Students can add sand and sugar in either order and hear Prof. Mira explain the result. The same two speech clips play in Mix it up. The public web build hides key setup. The existing signed Android release and QR code are under Android.

Run `npm run pages` and serve `dist/site` on port 8931. Check with `python3 test/science_site.py`. To refresh the recording, run `python3 scripts/record-lab.py` against the local site and rebuild Pages. The script triggers both real controls and advances the browser clock between frames. It mixes the same MP3 files at the corresponding playback times. An optional `EB_RECORDING=1` build permits the first local run before a recording exists.

## Rebuild

Use Node 22 or later at the repository root. The runtime file and audio assets are included. No design software is needed to compile the app.

```sh
npm ci
npm test
npm run science
python3 test/science_mobile.py
python3 test/science_motion.py
python3 test/science_students.py
python3 test/science_speech.py
python3 test/science_routing.py
python3 test/science_layout.py
```

The mobile integration check uses a new Playwright profile with network requests disabled. It requires Python Playwright and Chrome. Set EB_CHROME to a different installed Chromium channel if needed.

For Android, use JDK 21, Android SDK platform 36, Build Tools 35.0.0, platform-tools and the repository Gradle wrapper. Set ANDROID_HOME and JAVA_HOME. Run `npm run science:apk`. The isolated package has its own application ID and excludes the account links and updater. It is signed with a debug certificate.

## Animation and live explanations

The path prioritises a saved round, then due review, then the next unfinished stop. The chapter picker searches titles and topic notes. Field labs puts the current chapter first and offers separate filters. Tap the professor’s name to preview and select Hexa, Flora, Orbit, Mira or Jay. The saved teacher follows the learner across screens. Tap **Talk** in the navigation bar to type or speak an English question about Class 6 science. Use **Tell me more** or **Give me an example** while a topic is active. The course first looks for a matching concept. Its coverage is limited to the 83 concepts, and broad or ambiguous questions can select the wrong topic. The answer names the chapter. Select **Try two questions** to practise the current idea.

- **Device mode** uses the local notes and 240 bundled English clips, 48 for each professor. They cover the greeting, both sample conversations, all 29 guided lab observations and 12 successful placements. Other replies use device speech synthesis where available. System dictation may use an online service. Typing and captions remain available.
- **Live voice** is optional. An adult can open **Settings → Set up live voice** on a private test device. Use a dedicated, limited access key. It stays in app memory for up to 30 minutes and clears on disconnect or reload. Never distribute a personal key to students. No shared credentials are shipped. The online service receives recorded or typed questions and the relevant course notes. It may charge for use. A follow-up uses the current topic. The app stores no chat history. Provider processing and retention rules still apply.
- Tap **Tap to talk**, allow microphone access and choose **Send question**. Capture ends after 12 seconds. The online tutor uses the matched lesson facts. Check generated answers against the textbook. If the service fails, look for the local explanation or type a question. On Android the preview asks for microphone access only during live voice input. The manifest also permits network access and audio controls.
- For a classroom deployment, move live requests to an authenticated, rate-limited server and follow school consent and privacy requirements. The adult setup is intended for a personal test device.
- Select **Labs → Mix it up**, **Magnet hunt** or **Separate a mixture**. Predict by dragging a piece or by tapping the piece and a box. Tap your professor for a clue. These demonstrations cover materials, magnets and separation methods. They are ungraded. Use **Explain** in any chapter experiment to play a narrated sequence. All settings remain usable by hand.

## Editable animation

Open **EazyBee-Field-Club.blend** in Blender 5.3. Select one of the five professor scenes, return to frame 1 and press Space. Each scene has its greeting audio packed in the sequencer. The sixth scene holds the telescope and wind turbines. The mouth object is called **jaw**. Its two scale channels drive the opening and width. The action list holds 240 named speech actions. The other recordings are in `public/science/voice`.

The app uses flat original drawings and a small Canvas 2D player. It reads `animation.js`, generated from the same art source and sampled Blender speech actions. The standalone HTML and Android package have no Rive player or Rive splash screen. The separate Rive export retains its plan's splash. Open the editable .rev for the alternative artboards. The Professor board has independent jaw and lipWidth controls in the Explain pose.

Speech tracks follow the recording clock at 30 samples per second. Audio energy drives opening, and spectral balance estimates rounding. This gives audio-driven movement. Exact phoneme transcription was outside this preview. For new online replies the browser decodes the returned audio locally. OS voices use word boundaries when available and estimated mouth timing otherwise. Reduced motion keeps a still character and captions.

To regenerate from the Python drawings, use the dependencies in the comments of the scripts. Save hand edits separately before regenerating. The build reads the Python sources, so edits in the Blender UI need to be reflected in them to survive a rebuild. From the repository root on macOS with NumPy, imageio-ffmpeg and Playwright installed, run

```sh
python3 scripts/science-cues.py
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python-exit-code 1 --python scripts/science-studio.py
python3 scripts/science-posters.py
npm run science
```

## Section sizes and personalised rounds

Each lesson covers 2–4 ideas in six main questions. The first answer to each counts. After every answer the app selects the remaining questions again. It keeps every idea in the lesson, favours a new example after independent success and reserves a different question for review. A separate review covers up to two missed ideas. It has its own progress bar and cannot change the first score, concept estimates or review dates. Earlier saved four-question rounds finish in their original format. Chapter challenges still use four scored items, including a two-part case.

Each idea has a short check and two additional questions, one guided and one about applying the idea. The 166 new questions are in `public/science/variants.js` with textbook references for editors. They await subject-teacher review. Each lesson also has three flashcards.

The internal estimate is per student and per concept. A hint or error keeps the idea in focus until the student answers independently at least ten minutes later. Two distinct independent answers and a mastery estimate of at least 0.6 can lead to more application work. The strongest internal category also requires evidence of application, a different successful question at least a day later, a mastery estimate of 0.8 or more and activity in the past 30 days. These are provisional routing rules. The app never displays a permanent student level.

Practice prioritises due questions, then weaker ideas and their prerequisites. The existing predicted success target of 75% helps break ties after topic, variety and recent exposure. The student can set the maximum to 4, 7 or 10 questions. A short queue stays short. The daily goal is independent of round length. To check a specific idea, use Progress or open Talk and ask about it.

## What changed

- `public/science.html`, `public/science/` and the welcome link in `public/app.js` add the guest experience. The native package opens it directly.
- `content/assign.mjs`, `content/ch07-09.mjs`, `content/concepts-b.mjs` and the regenerated content bundle correct the temperature explanation and make thermometer instructions device-specific. No question IDs, answer keys or scoring contracts changed. Any future online publication should refresh the associated narration.
- `scripts/science*.{mjs,sh,py}`, `design/hexa` and `package.json` cover the render and build. `test/science.test.mjs` and `test/science_mobile.py` cover the offline path.

## Learning limits

The local practice session uses the existing BKT, Elo, prerequisite routing, item selection and FSRS helpers. First answers update local estimates. An immediate correction can add XP but cannot inflate first-pass accuracy or cancel the later review. The offline bundle does not include calibrated server item difficulties. Estimates are provisional, not a validated placement score. A classroom pilot and independent subject review are needed before drawing conclusions about learning or retention.
