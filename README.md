# Workout app: start here

A workout app for me and my girlfriend, used on our iPhones. It suggests what to train today and
builds a balanced session from research-based rules. It shows the kg × reps from last time on every
exercise, so we never forget and can keep progressing. It isn't for the App Store: it's a web app
added to the Home Screen.

**Status (2026-12-21):**

| Phase | What | Status |
|---|---|---|
| 0 | Exercise list and rules | Done |
| 1 | Design (UI check) | Done: the Clean list design was chosen |
| 2 | Working app on my phone, no login | **Built and tested on the computer. Next: put it online and use it for 2–3 weeks** |
| 3 | Login and online storage, my girlfriend's profile | Later |
| 4 | Extras | Later |

## Next steps for Phase 2

1. **Try it on the computer** (below) and say what looks wrong.
2. **Put it online** on GitHub Pages (below). This needs a free GitHub account, and I do the commit
   and push myself.
3. **Add it to the Home Screen** on the iPhone and go through the phone checklist (below).
4. **Use it for 2–3 weeks** and note what feels wrong: exercise choices, how fast logging is. That
   is the "Done when" of Phase 2.

## Try it on the computer

```
node tools/serve.mjs
```

Then open http://localhost:8080 in a browser. Press F12 and switch to the phone view to see it at
iPhone size. Workouts typed here stay in that browser and have nothing to do with the phone.

## Put it online (GitHub Pages)

1. **Create a repository** on github.com, for example `workout`. It must be **public**: GitHub Pages
   is only free for public repositories. That makes the app's code and these notes readable by
   anyone. The workouts are not in it: they stay on the phone.
2. **Push this folder** to it. In PowerShell, in this folder (`<user>` is the GitHub user name):

   ```
   git init -b main
   git config user.name "<user>"
   git config user.email "<the noreply address from GitHub>"
   git add .
   git commit -m "Workout app, Phase 2"
   git remote add origin https://github.com/<user>/workout.git
   git push -u origin main
   ```

   The two `git config` lines matter on a work computer: without them the commits carry the work
   name and e-mail address, and in a public repository everyone can read those. GitHub shows the
   noreply address under Settings › Emails, when "Keep my email addresses private" is ticked.
3. **Switch Pages on:** in the repository, Settings › Pages › Source "Deploy from a branch" › Branch
   `main`, folder `/ (root)` › Save. After about a minute the app is at
   `https://<user>.github.io/workout/`.
4. **On the iPhone:** open that address in Safari, then Share › Add to Home Screen. From then on,
   always open it from the icon. Safari and the Home Screen app each keep their own data, so a
   workout logged in Safari does not show up in the app.

## Phone checklist

These could not be tested on the computer:

- The icon and the name "Workout" on the Home Screen, and the app opens without Safari's bars.
- The date line at the top is clear of the clock, and the buttons at the bottom are clear of the
  home bar.
- The kg field brings up the number keyboard with a decimal key, and the reps field the one with
  digits only.
- **Flight mode on:** the app still opens, and a workout can be logged and finished.
- **Export backup** opens the share sheet with "Save to Files", and **Import backup** can pick that
  file again.
- Switching to another app in the middle of a workout and coming back keeps every set.

## Sending a change to the phone

1. Change the files, and run the tests (below).
2. Set `VERSION` at the top of `js/app.js`. It is shown under Backup & settings, so I can see which
   version the phone runs.
3. Commit and push. GitHub Pages is updated about a minute later.
4. The phone downloads the new version in the background the next time the app is opened with a
   connection, and Today says "A new version is downloaded". It is used from the next start.

A new file of the app must also be added to the `FILES` list in `sw.js`, or it is missing offline.

## What's in the folder

| File | What it is |
|---|---|
| `index.html`, `css/app.css` | **The app:** the page and the Clean list look |
| `js/logic.js` | The rules from `EXERCISES.md`: suggestion, still tired, session building, hints. No screen code, so the tests can run it. |
| `js/app.js` | The screens and what the buttons do |
| `js/store.js` | Saving on the phone, backup export and import |
| `sw.js` | Service worker: offline loading and updates |
| `manifest.webmanifest`, `icons/` | Name and icon for the Home Screen (`icons/icon.svg` is the drawing) |
| `data/exercises.json` | The exercise list as data: 82 exercises with the muscles each one trains, and the areas with their slots |
| `assets/muscle-figure/` | Body figures (male and female, front and back) with each muscle as its own shape. MIT licence. |
| `assets/fonts/` | The Inter font, so the app looks the same offline. SIL Open Font License. |
| `tools/serve.mjs` | Shows the app on the computer |
| `tests/` | Tests of the rules, and a click-through of the whole app |
| `idea.txt` | My original idea |
| `DECISIONS.md` | **Everything agreed, and why.** The main reference. |
| `ROADMAP.md` | The phases, what each one includes, and when each is done |
| `EXERCISES.md` | Exercise list, how a session is built, and the research behind it |
| `design/clean-list/` | The approved prototype: 21 screenshots and its source, which is a spec to read (see its README) |
| `CLAUDE.md` | Instructions for Claude Code |

## Tests

```
node --test tests/logic.test.mjs
```

checks the rules against `EXERCISES.md`: the suggestion, the 48-hour rule, the heavy lift staying
for 3 sessions, the hints, and that 12 weeks of 3 sessions bring every area round about every 9
days.

```
node tools/serve.mjs 8765
$env:PUPPETEER_DIR = "<a folder with puppeteer-core in node_modules>"
node tests/e2e.mjs http://localhost:8765/ <folder for screenshots>
```

clicks through the whole app in a headless Edge at iPhone size: a first workout, replace, remove and
undo, add, save, saved workouts, pull-up assistance, backup and restore, opening offline, and
getting a new version. It needs `puppeteer-core`, which is not part of this project.

## How the app differs from the prototype

The prototype used fixed sample sessions and invented history. The app builds sessions from the
rules and starts with no history, so the first suggestion is the first area in my list. Everything
the prototype showed is in the app. These things are new or different (the reasons are in
`DECISIONS.md`):

- **Backup & settings** is a new screen, opened from the bottom of Today: export and import, the
  figure, hidden exercises, the version.
- **Today reminds me to back up** when workouts are only on the phone.
- **Pull-ups and dips** have a switch "Added weight / Assisted", because the iPhone number keyboard
  has no minus key.
- **Dumbbell hints** say "try the next dumbbell up" instead of naming a weight.
- **A new exercise** needs its kg typed once: the next sets take the kg of the set above when
  ticked.
- **"Remove from saved"** needs two taps.
- **Recovery counts in days:** an area is tired on the day its muscles were trained and the day
  after.

## Notes for Phase 3

- **The stored data** is one JSON object under the key `workout.v1` in the browser's storage. The
  backup file is the same object. `js/store.js` describes the fields, and `js/logic.js` the shape of
  a finished workout.
- **Each finished workout** has its area, the date and time of its last ticked set, and per exercise
  the ticked sets as `[kg, reps]`. kg is negative for an assisted pull-up or dip.
- **Glutes** is in `data/exercises.json` as a draft area. The app only uses the areas in
  `settings.areas`, which is my four.
- **Import** of a Phase 2 backup into the account is the first thing Phase 3 needs.

## The prototype online

The clickable prototype is at https://claude.ai/artifact/CVPCitQV2pZMkeMDoYtqME, but **only the old
Claude account can open it**. The screenshots in `design/clean-list/screenshots/` show every screen.

## Credits

- **Muscle figure:** react-native-body-highlighter, © 2022 ELABBASSI Hicham, MIT licence
  (`assets/muscle-figure/LICENSE`).
- **Muscle mapping:** chosen by hand, then checked against the public-domain free-exercise-db
  (github.com/yuhonas/free-exercise-db).
- **Font:** Inter, © The Inter Project Authors, SIL Open Font License 1.1
  (`assets/fonts/LICENSE.txt`).
