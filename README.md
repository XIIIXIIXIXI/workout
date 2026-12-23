# Workout app: start here

A workout app for me and my girlfriend, used on our iPhones. It suggests what to train today and
builds a balanced session from research-based rules. It shows the kg × reps from last time on every
exercise, so we never forget and can keep progressing. It isn't for the App Store: it's a web app
added to the Home Screen.

**Status (2026-12-22):**

| Phase | What | Status |
|---|---|---|
| 0 | Exercise list and rules | Done |
| 1 | Design (UI check) | Done: the Clean list design was chosen |
| 2 | Working app on my phone, no login | Done: online since 2026-12-21, tried and approved the same day |
| 3 | Login and online storage, my girlfriend's profile | **Online, and I am signed in on my phone (2026-12-22). Next: the three checks below, then it is done** |
| 4 | Extras | Built: a clock for the workout (3.1), and real weight with the body weight, cable crunch and back extension (3.2). Next: push, and try them at the gym |

**The app:** https://xiiixiixixi.github.io/workout/ (repository:
https://github.com/XIIIXIIXIXI/workout)

## Next steps for Phase 3

Pushed on 2026-12-22 (version 3.0), and signing in from the Home Screen app on my iPhone works.
Three checks are left before Phase 3 counts as done:

1. **The upload:** Account & settings says "All … workouts are stored in your account".
2. **Delete and add again:** export a backup first, then delete the app from the Home Screen, add
   it again and sign in. Everything is back. This is the "Done when" of Phase 3.
3. **My girlfriend:** she opens the address on her iPhone, adds it to the Home Screen, signs in with
   her own Google account, and chooses her areas on the welcome screen.

To try the sign-in on the computer: `node tools/serve.mjs`, open http://localhost:8080, then
Account & settings › Sign in with Google. It has to be port 8080: the sign-in and the apiKey only
accept that address and the app's own.

## The Firebase project

Set up on 2026-12-22, on the free plan:

- **Project** `workout-59a4f` in the Firebase console (console.firebase.google.com).
- **Sign-in:** Google is switched on, and people see the name "Workout" on Google's page. The app's
  domain is on the list of authorised domains.
- **Database:** Firestore, standard edition, location `eur3` (Europe). The location cannot be
  changed. The rules of `firestore.rules` are published: everyone signed in can read and write
  their own data, and nothing else.
- **Web app** "Workout" is registered. Its values are in `js/firebase-config.js`.
- **The apiKey is in this public repository on purpose.** The app cannot sign in without it, and
  every browser that opens the app receives it anyway. It only names the project. It is limited to
  requests from `https://xiiixiixixi.github.io/*` and `http://localhost:8080/*` (Google Cloud
  console › APIs & Services › Credentials › Browser key). Checked on 2026-12-22: from another
  website, or from none, Google refuses it. If GitHub or Google send a warning that a key was found
  in the repository, this is that key.
- **Google's sign-in client** ("Web client (auto created by Google Service)" in the Google Cloud
  console under Google Auth Platform › Clients) accepts the app's address and
  `http://localhost:8080/` as places to return to.
- **Publishing status** is "In production", so any Google account can sign in. Everyone gets only
  their own, empty account.

**Still open, if wanted:** let only our two Google accounts in. In the Firebase console under
Firestore Database › Rules, replace `return true` as the comment there says, and Publish. Not in
`firestore.rules` in this folder: this repository is public.

### If it has to be set up again

Use the Google account that should own the data.

1. **Project:** on console.firebase.google.com, create a project, for example `workout`. Google
   Analytics is not needed.
2. **Sign-in:** Build › Authentication › Get started › Sign-in method › Google › Enable, choose the
   support e-mail, Save. Then under Settings › Authorized domains, add `xiiixiixixi.github.io`.
3. **Database:** Build › Firestore Database › Create database. Choose a location in Europe (it
   cannot be changed later) and start in production mode. Then open the Rules tab, paste the
   content of `firestore.rules`, and Publish. To let only the two of us in, replace the marked line
   as the comment in that file says, with our two Google addresses. Do that in the console only:
   this repository is public.
4. **The web app:** Project settings (the gear) › General › Your apps › the web icon `</>`. Give it
   a nickname, leave Firebase Hosting unticked, Register. The page shows a `firebaseConfig`. Three
   of its values are needed: `apiKey`, `projectId` and `appId`.
5. **The Web client ID:** Authentication › Sign-in method › Google › Web SDK configuration › Web
   client ID.
6. **Allow the app's address:** on console.cloud.google.com, choose the same project, then APIs &
   Services › Credentials. Under OAuth 2.0 Client IDs open "Web client (auto created by Google
   Service)" and add:
   - under Authorized redirect URIs: `https://xiiixiixixi.github.io/workout/` (exactly, with the
     slash at the end), and `http://localhost:8080/` for trying it on the computer
   - under Authorized JavaScript origins: `https://xiiixiixixi.github.io` and
     `http://localhost:8080`

   Save. It can take a few minutes before Google accepts the new addresses.
7. **Put the four values in `js/firebase-config.js`.** Commit and push. These values are not secret:
   they only say which project the app talks to, and the rules from step 3 decide who may read what.

If Google says the app is blocked or still being tested when signing in: in the Google Cloud
console under Google Auth Platform › Audience, either add both Google accounts as test users or set
the publishing status to "In production". Signing in with only name and e-mail needs no review by
Google.

## Phone checklist

**Phase 3.** None of this could be tested on the computer, because it needs the real Google and
Firebase:

- **Sign in from the Home Screen app.** Google's page opens, I choose my account, and the app comes
  back signed in. This is the step most likely to need a fix: if it comes back signed out, or stays
  in Safari, the notes in `DECISIONS.md` under "Signing in" say what to try next.
- Afterwards Account & settings says "All … workouts are stored in your account", and the Firebase
  console shows them under Firestore Database › Data › `users`.
- **Flight mode on:** log a workout. Today says "1 workout not uploaded yet". Flight mode off: it
  is uploaded by itself.
- **Delete the app from the Home Screen and add it again,** then sign in: everything is back.
- **A second Google account** on the other phone gets its own, empty account and its own areas.

**Phase 2.** Checked on the phone on 2026-12-21:

- The icon and the name "Workout" on the Home Screen, and the app opens without Safari's bars.
- The date line at the top is clear of the clock, and the buttons at the bottom are clear of the
  home bar.
- The kg field brings up the number keyboard with a decimal key, and the reps field the one with
  digits only.
- **Flight mode on:** the app still opens, and a workout can be logged and finished.
- **Export backup** opens the share sheet with "Save to Files", and **Import backup** can pick that
  file again.
- Switching to another app in the middle of a workout and coming back keeps every set.

## Try it on the computer

```
node tools/serve.mjs
```

Then open http://localhost:8080 in a browser. Press F12 and switch to the phone view to see it at
iPhone size. Workouts typed here stay in that browser and have nothing to do with the phone. Once
the Firebase project is set up, signing in works here too, with the same account as on the phone.

## Sending a change to the phone

1. Change the files, and run the tests (below).
2. Set `VERSION` at the top of `js/app.js`. It is shown at the bottom of the settings screen, so I
   can see which version the phone runs.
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
| `js/sync.js` | What goes up to the account and what comes down, and how the two are merged. No screen code. |
| `js/cloud.js` | The only file that talks to Firebase: signing in, reading and writing the account |
| `js/google.js` | The Google sign-in by sending the page to Google and back |
| `js/firebase-config.js` | Which Firebase project the app uses. `null` until the project exists. |
| `firestore.rules` | The security rules to paste into the Firebase console |
| `vendor/firebase/` | The Firebase web SDK (three files), kept here so the app loads offline. Apache 2.0 licence. |
| `sw.js` | Service worker: offline loading and updates |
| `manifest.webmanifest`, `icons/` | Name and icon for the Home Screen (`icons/icon.svg` is the drawing) |
| `data/exercises.json` | The exercise list as data: 82 exercises with the muscles each one trains, and the areas with their slots |
| `assets/muscle-figure/` | Body figures (male and female, front and back) with each muscle as its own shape. MIT licence. |
| `assets/fonts/` | The Inter font, so the app looks the same offline. SIL Open Font License. |
| `tools/serve.mjs` | Shows the app on the computer |
| `tests/` | Tests of the rules and of the sync, and two click-throughs of the whole app |
| `idea.txt` | My original idea |
| `DECISIONS.md` | **Everything agreed, and why.** The main reference. |
| `ROADMAP.md` | The phases, what each one includes, and when each is done |
| `EXERCISES.md` | Exercise list, how a session is built, and the research behind it |
| `design/clean-list/` | The approved prototype: 21 screenshots and its source, which is a spec to read (see its README) |
| `CLAUDE.md` | Instructions for Claude Code |

## Tests

```
node --test tests/logic.test.mjs tests/sync.test.mjs
```

- `logic.test.mjs` checks the rules against `EXERCISES.md`: the suggestion, the 48-hour rule, the
  heavy lift staying for 3 sessions, the hints, and that 12 weeks of 3 sessions bring every area
  round about every 9 days.
- `sync.test.mjs` checks what goes up to the account and what comes down: a first sign-in, a new
  phone, a used phone meeting a used account, a failed upload, importing a backup. It also checks
  the Google sign-in address, and that Phase 2 data still loads.

```
node tools/serve.mjs 8765 --no-account
$env:PUPPETEER_DIR = "<a folder with puppeteer-core in node_modules>"
node tests/e2e.mjs http://localhost:8765/ <folder for screenshots>
node tests/e2e-account.mjs http://localhost:8765/ <folder for screenshots>
```

- `e2e.mjs` clicks through the whole app in a headless Edge at iPhone size: the welcome screen, a
  first workout, replace, remove and undo, add and search, save, saved workouts, pull-up
  assistance, backup and restore, opening offline, and getting a new version.
- `e2e-account.mjs` clicks through everything about the account: a Phase 2 phone signing in,
  uploads, working without a connection, a new phone, signing out, a second person with her own
  areas, and importing a backup into an account. It uses a stand-in for Google and Firebase, so it
  does not show that the real sign-in works. It only loads the real `js/cloud.js` to see that the
  Firebase files start up.

Both need `puppeteer-core`, which is not part of this project. `--no-account` makes the test server
leave out the Firebase project, so the tests never contact the real account.

## How the account works

- **The phone is the working copy.** The app reads and writes the data on the phone, exactly as in
  Phase 2, so it is as fast as before and works in the basement. The account is the safe copy.
- **Uploading and downloading** happen in the background: after a workout is finished, after a
  setting changes, when the app is opened, and when the connection comes back.
- **In the account** each person has their own part: `users/<id>` with the areas, figure, hidden
  exercises and saved workouts, and `users/<id>/workouts/<id>` with one finished workout each.
- **A workout in progress** stays on the phone until it is finished.
- **Signing out** takes the workouts off the phone. It is refused while something is not uploaded.

## How the app differs from the prototype

The prototype used fixed sample sessions and invented history. The app builds sessions from the
rules and starts with no history. Everything the prototype showed is in the app. These things are
new or different (the reasons are in `DECISIONS.md`):

- **A welcome screen** on a new phone: choose the areas and the figure, or sign in to get everything
  back.
- **Account & settings** is a new screen, opened from the bottom of Today: the account, export and
  import, my areas, the figure, hidden exercises, the version.
- **Today says where the workouts are kept:** in the account, waiting to be uploaded, or only on
  the phone.
- **"Add exercise" has a search field.** It looks through every exercise, by name, slot or muscle.
- **A clock in the top bar of a workout** shows how long the session has been going. The bar stays
  in view while the page scrolls, and "Workout complete" says how long it took.
- **Pull-ups and dips** have a switch "Added weight / Assisted", because the iPhone number keyboard
  has no minus key.
- **Exercises that lift the body show the real weight.** With the body weight filled in (in the
  exercise's card the first time, later in the settings), a back extension adds 60% of it and a
  pull-up or dip all of it to the weight typed.
- **"Abs & lower back" in "+ Add exercise":** cable crunch and back extension, to add by hand on
  any day. They are in no generated session.
- **Dumbbell hints** say "try the next dumbbell up" instead of naming a weight.
- **A new exercise** needs its kg typed once: the next sets take the kg of the set above when
  ticked.
- **"Remove from saved"** needs two taps.
- **Recovery counts in days:** an area is tired on the day its muscles were trained and the day
  after.

## How it was put online (GitHub Pages)

Done on 2026-12-21. Kept here in case it has to be done again.

1. **Create a repository** on github.com, for example `workout`. It must be **public**: GitHub Pages
   is only free for public repositories. That makes the app's code and these notes readable by
   anyone. The workouts are not in it.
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
- **Firebase JavaScript SDK:** © Google LLC, Apache License 2.0 (`vendor/firebase/LICENSE`).
