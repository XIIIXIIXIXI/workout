# Workout app: instructions for Claude

A personal workout web app for the user and their girlfriend (iPhone, Home Screen web app, not the
App Store). Read `README.md` first. It has the status, the next steps, the file map and how to test.
Then read `DECISIONS.md`, `ROADMAP.md` and `EXERCISES.md` before changing anything.

## How to work on this project

- **Phase by phase.** Follow `ROADMAP.md`. Get the user's OK before starting a phase, and check each
  phase's "Done when" before calling it done.
- **Write decisions down.** When something is decided, update `DECISIONS.md`, and `ROADMAP.md` or
  `EXERCISES.md` where it fits. Don't re-ask what those files already settle.
- **Science first.** Training choices follow research, and the user asked for that explicitly. When
  recommending something, say what the evidence says. `EXERCISES.md` lists the studies used so far.
- **Recommend, don't survey.** Ask the user only about real decisions. Otherwise pick the sensible
  option and say so.
- **Test before saying it works,** and say what was tested.
- **Language:** English, in the app and in replies.

## Settled technical choices

- Plain HTML, CSS and JavaScript, with no build tools and no libraries. Hosted free on GitHub Pages,
  it works over 5G with the computer off.
- Must load offline (gym basement). `sw.js` does that, and it also brings new versions to the phone.
- **Phase 2:** data is stored on the phone, with export and import. **Phase 3:** Firebase on the
  free plan, Google sign-in, offline-first sync.
- **Look:** the approved Clean list design. Exact colours, sizes and behaviour are in
  `design/clean-list/Main.dc.html` (inline styles and the logic class) and the screenshots in
  `design/clean-list/screenshots/`. That file is in Claude's Design canvas format, so read it as a
  spec instead of trying to run it.

## Changing the app

- **Rules go in `js/logic.js`,** which has no screen code, with a test in `tests/logic.test.mjs`.
  Screens are in `js/app.js`, storage in `js/store.js`, exercise data in `data/exercises.json`.
- **Run both tests before saying it works:** `node --test tests/logic.test.mjs`, and the
  click-through `tests/e2e.mjs` (how to run it is in `README.md`). Look at its screenshots when the
  look changed.
- **A new file of the app must be added to `FILES` in `sw.js`,** or it is missing offline.
- **Set `VERSION` in `js/app.js`** with every change that goes to the phone.
- **Keep old data readable.** The stored data and the backup file have `version: 1`. If the shape
  changes, convert old data in `tidy()` in `js/store.js`. Years of workouts depend on it.
- **The repository is public.** Put no names, e-mail addresses or computer paths in any file.
- **The user commits and pushes himself.** Leave changes for him to review.
