# Workout app: decisions

Last updated: 2026-12-21. Based on `idea.txt` and the Q&A that followed. The build order is in
`ROADMAP.md`. What was decided while building the app is under "Phase 2 build" and "Phase 3 build"
at the end.

## Goal

A workout app for me and my girlfriend, not for the App Store.

- Every session is different, so the gym never gets boring.
- Never forget what weight I used last time.
- Track progressive overload over several years.

## Why build it instead of using an existing app

I checked on 2026-12-20. No free app combines both halves of the idea: a balanced session generated
for the area you pick, and showing last time's kg × reps.

| App | What it lacks |
|---|---|
| Fitbod | Does it all, but costs about $16 a month after a short trial. No free version. |
| Hevy, Strong | Show last time's numbers, but don't generate sessions. Free plans allow only 4 and 3 saved routines. |
| Stak Fit (free, iPhone) | Random workouts by muscle and set logging. Unclear whether it shows last time's numbers. |
| JEFIT | Generates workouts by muscle group, but has ads and paid features. |
| workout.lol / workout.cool | Free and open source, but users say the exercise choice and order don't make sense. |

## Platform and access

- **A web app**, added to the iPhone Home Screen so it opens like an app.
  - Why not a native iPhone app: without a paid Apple Developer account ($99 a year), apps you
    install yourself stop working after 7 days.
- **Free static hosting** (GitHub Pages planned), so it works over 5G with my computer turned off.
- **Must load offline**, for the gym basement with no signal.
- **Language:** English.
- **Units:** kg.

## Data

- **Must be kept safe for years.** Saved in an online database (Firebase, free plan), with a copy on
  the phone that works offline and syncs when there's signal.
- **"Export all data" button** that saves a backup file, as an extra safety net. Firebase's free
  plan doesn't make automatic backups.
- Always open the app from the Home Screen icon. Safari can delete data for websites you haven't
  opened in 7 days, but Home Screen apps are exempt.

## Users

- Two users. Each has their own phone, their own Google login and their own history.
- Each person has their own list of areas.

## Choosing today's area

- **No weekly schedule.** It keeps rotating, with one focus per day. Three workouts a week doesn't
  mean training everything each week.
- **Suggests the area that has gone longest without training.**
- **Skips areas whose muscles are still tired.** Example: no Shoulders & arms the day after Chest &
  triceps, because the triceps were just worked.
- I can always pick a different area, and the next suggestion adjusts.
- **My areas:** Chest & triceps, Back & biceps, Legs, Shoulders & arms.
  - At 3 sessions a week, each area comes up about every 9 days.
  - Shoulders & arms is there because chest and back days barely work the side and rear shoulders.
- **My girlfriend's areas:** fewer and more specific, e.g. glutes and back. She picks her own from a
  menu of areas.

## Generating a session

- 4–5 exercises, lasting 45–60 minutes.
- Uses a full commercial gym: barbells, dumbbells, cables and machines.
- **Built by rules, not pure chance.** Heavy compound lift first, then exercises that hit the muscle
  from different angles, then isolation. Balanced according to research.
- **Replace with:** tap an exercise to see alternatives that train the same muscles, like Fitbod
  does.

## Design

- **Clean list** was chosen from the 5 designs on 2026-12-20: light, iPhone-like lists, one blue
  colour.
- **Prototype:** screenshots of every screen are in `design/clean-list/screenshots/`, with the
  source in `design/clean-list/`. The clickable version is at
  https://claude.ai/artifact/CVPCitQV2pZMkeMDoYtqME, but only the old Claude account can open it.

## Muscle info

- **An "i" button on the session** shows a body figure with every muscle today's exercises train. It
  follows the exercises, so replacing one changes the figure.
- **An "i" button on each exercise** shows what that exercise trains. It's also in Replace with and
  in saved workouts.
- **Two shades:** dark blue for main muscles, light blue for muscles that also work.
- **The figure** comes from react-native-body-highlighter (MIT licence), in a male and a female
  version. Files are in `assets/muscle-figure/`.
- **Which muscles each exercise trains** is in `data/exercises.json`.

## Changing today's workout

- **Add exercise:** a button under the last exercise adds one at the end, e.g. a 6th when one
  workout needs more. It lists this area's other exercises by slot, and exercises from other areas
  on request.
- **Remove:** "Remove from this workout" is in the ⇄ sheet, next to Replace with. An Undo bar
  appears straight after removing.
- **Replace with** works as before, also on added exercises, using the slot the exercise belongs to.
- **Time estimate** follows the number of exercises: about 10 minutes each.

## Saved workouts

- After finishing a workout I can **save it with a name** and pick the exact same workout again
  later.
- **What is saved:** the exercises (including added ones), their order and the number of sets. The
  kg × reps shown are always from the last time I did each exercise, not from the day I saved it.

## Logging

- Each exercise starts with 3 sets, or 4 for side shoulders and calves. I type kg and reps for each
  set.
- Pull-ups and dips are logged as added kg (0 = bodyweight).
- **Each exercise shows the kg × reps from the last time I did it.**
- Extra: **flexible sets**, to add or remove a set.
- Extra: **progression hint**, e.g. "You hit 12 reps on every set: try +2.5 kg".

## Rejected or postponed

- **Picking from 5 fixed programs per area:** rejected in favour of generated sessions, plus saved
  workouts.
- **Rest timer and history graphs:** not in the first version.
- **Native iPhone app or App Store:** rejected.
- **Saving data only on the phone:** fine for the proof of concept, but not for the real version.

## Exercise rules

The full list and the research behind it are in `EXERCISES.md`. Agreed 2026-12-20:

- **Heavy lift:** the first exercise of an area stays the same for 3 sessions of that area, then
  changes. The other exercises change every time.
- **Every exercise stays in the list.** Unwanted ones are removed in the app with "Never suggest
  this again".
- **No abs exercises** for now. (Changed on 2026-12-23: cable crunch can be added by hand.)
- **No short-session option.** Exercises are added or removed in the app instead.

## Smaller rules (seen and approved in the prototype)

- **Replace with** swaps the exercise for today only. There's also a "never suggest this again"
  option.
- **Rep ranges:** about 6–10 for heavy compound lifts and 10–15 for isolation. Progression hints are
  based on these.
- **Ticking an empty set** copies last time's kg and reps.
- **Male or female figure** is picked once per person.
- **Recovery window:** don't suggest an area if one of its main muscles was trained in the last ~48
  hours.

## Phase 2 build (2026-12-21)

Decided while building the app. Each one can be changed if it feels wrong in use.

### Tech

- **Plain HTML, CSS and JavaScript,** with no build tools and no libraries. The app files are in the
  root of this folder. (Phase 3 adds one library, the Firebase SDK.)
- **Hosting:** GitHub Pages. It needs a public repository on the free plan. Only code and notes are
  in it: the workouts stay on the phone.
- **The Inter font is part of the app.** The prototype loaded it from Google, which doesn't work
  offline.
- **Storage:** the browser's storage on the phone, as one JSON object. The backup file is the same
  object.

### Offline and updates

- **The app always starts from the copy on the phone,** so it opens at once in the basement and with
  a weak signal.
- **A new version is downloaded in the background** as a complete set, and used from the next start.
  Old and new files are never mixed, also when the download stops halfway.
- **Today says when a new version is downloaded,** and the version is shown under Backup & settings.

### Rules, where EXERCISES.md left a choice

- **The 48 hours are counted in days,** as in the prototype: an area is tired on the day its muscles
  were trained and on the day after. With exact hours, Wednesday 17:00 would still be blocked after
  Monday 18:00.
- **Tired follows what I actually did:** the main muscles of every exercise with a ticked set, also
  one added from another area. A chest day where only the presses were done doesn't block Shoulders
  & arms.
- **A workout counts for the day of its last ticked set,** not the day I tapped Done. Finishing a
  forgotten workout a day late doesn't move it.
- **The heavy lift stays 3 sessions.** If I replace it during a workout, the replacement is the
  heavy lift from then on and gets its own 3 sessions.
- **Seated leg curl twice as often:** two sessions seated, then one lying. For this slot that
  overrules "different every time".
- **"Same movement" on back day** means machine row with seated cable row, and barbell row with
  one-arm dumbbell row. After a chest-supported row, every slot 3 exercise is allowed.
- **When the rules leave nothing to pick,** they are dropped in this order: avoid the arm exercises
  of other days, different from last time, different movement. "Never suggest again" and "not twice
  in one session" always hold. A slot with nothing left is skipped.

### Brought forward from Phase 4

- **The progression hint and "Never suggest this again"** are in the app now. Both were already in
  the approved prototype.
- **Hidden exercises** are listed under Backup & settings, with "Suggest again". They can still be
  added by hand with "+ Add exercise".
- **Dumbbell hints** say "try the next dumbbell up" and don't name a weight, because the steps
  differ between gyms.

### Logging

- **A new exercise needs its kg typed once.** A ticked set with an empty kg field takes the kg of
  the set above, when there is no number from last time.
- **"Remove set"** only shows for sets beyond the third, as in the prototype. A set I skip is simply
  left unticked.
- **Pull-ups and dips have a switch, "Added weight" or "Assisted".** The iPhone number keyboard has
  no minus key, so assistance is typed as a plain number and saved as a minus.
- **Typed numbers are saved at once,** also on sets that aren't ticked yet. Closing the app in the
  middle of a workout loses nothing, and it opens in the workout again.

### Backup

- **A new screen, Backup & settings,** opened from the bottom of Today: export, import, the figure,
  hidden exercises, the version. It wasn't in the prototype.
- **Export** makes a file `workout-backup-<date>.json`. On the iPhone it goes through the share
  sheet, to save it in Files or iCloud Drive.
- **Import replaces everything on the phone,** after showing what the file contains and asking.
- **Today reminds me** when there is no backup yet, or when the last one is a week old and workouts
  were added since.
- **"Remove from saved"** needs two taps, like "Discard this workout".
- **If the phone can't save,** a red warning shows on every screen.

## Phase 2 closed (2026-12-21)

- **I tried the app and approved it the same day** ("it feels very good"), and moved on to Phase 3
  without the 2–3 weeks of use the roadmap asked for.
- **One request from using it:** a search in "Add exercise". It looks through every exercise, also
  the ones of areas that aren't mine. All typed words must be in the name, the slot or the main
  muscles. Exercises that are already in the workout are named below the results.

## Phase 3 build (2026-12-21)

Decided while building the account. What has been tried on the real account is under "Tested on
the real account" below.

### The phone and the account

- **The phone stays the working copy.** The app reads and writes the data on the phone, as in Phase
  2, and uploads and downloads in the background. It is as fast as before, works in the basement,
  and without a Firebase project it behaves exactly like Phase 2.
- **A workout never changes after it is finished,** so merging is simple: a workout that is missing
  on one side is copied to the other.
- **Areas, figure, hidden exercises and saved workouts** are kept as one profile. The newer one
  wins. The first time a phone and an account meet, the lists of both are joined and the account's
  settings win, so nothing is thrown away.
- **The first sign-in adopts what is on the phone.** That is how my Phase 2 workouts get into my
  account: sign in, and they are uploaded. No export and import is needed for that.
- **A workout in progress** stays on the phone until it is finished.
- **Signing out takes the workouts off the phone,** and is refused while something isn't uploaded.
- **Another account on a phone with workouts still waiting** is turned away, so the workouts of two
  people are never mixed.
- **Import while signed in adds** the file's workouts to the account. Signed out, it replaces what
  is on the phone, as before.
- **The backup button stays.** Signed in, a backup file is an extra copy and Today no longer nags
  about it.

### Signing in

- **Signing in sends the whole page to Google and back.** A pop-up, the usual way, is unreliable in
  an iPhone Home Screen app. Firebase's own redirect needs the app to be hosted by Firebase.
- **Hosting stays on GitHub Pages.** The address, the Home Screen icon and the data on my phone stay
  as they are.
- **The risk:** Google calls using its sign-in address directly "discouraged" and steers new apps
  to its own library, which works with pop-ups. There is no end date, and people who are signed in
  stay signed in. If Google ever stops it, or it doesn't work on the iPhone, the fallback is to
  move the app to Firebase Hosting (free) and use Firebase's redirect. The app's address would
  change, and the phones would sign in again at the new address.
- **Anyone with a Google account could sign in** and would get their own empty account. The rules
  in the Firebase console can limit the project to our two addresses. The addresses are kept in the
  console, not in this public repository.
- **The Firebase values in `js/firebase-config.js` are public by design.** They say which project
  the app talks to. The rules decide who may read and write what: everyone only their own data.

### Tech

- **Firebase SDK:** three files of version 13.5.1 are kept in `vendor/firebase/`, so the app loads
  offline. It is the only library in the app.
- **The small database part of the SDK** (Firestore Lite) is used. The big one brings its own
  offline store, which the app doesn't need because the phone already has all the data.
- **`js/cloud.js` is the only file that touches Firebase.** What to upload and how to merge is in
  `js/sync.js`, which is tested without Firebase.

### Two people

- **A welcome screen on a new phone:** choose the areas and the figure, or sign in to get everything
  back. Someone who already has workouts never sees it.
- **The menu of areas is the five in the exercise list:** my four and Glutes. Each person ticks
  their own. "My areas" in the settings changes it later, and at least one must stay.
- **Glutes and Legs share the glutes,** so one blocks the other for the 48 hours.

### The Firebase project (set up 2026-12-22)

- **Project `workout-59a4f`,** on the free plan, with the database in Europe (`eur3`). The
  location cannot be changed later.
- **Any Google account can sign in** and gets its own empty account. Limiting the project to our
  two addresses is still open. It is done in the rules in the Firebase console.
- **The four values of the project are in `js/firebase-config.js`,** the apiKey too. I asked
  whether the key could stay out of the public repository. It can't: the app needs it to sign in,
  and GitHub Pages serves what is in the repository. So it is published, and limited in the Google
  Cloud console to requests from the app's address and from `http://localhost:8080`.
- **The tests never touch the real project.** The test server leaves it out (`--no-account`), and
  the account click-through uses a stand-in.

### Tested on the real account

- **Signing in from the iPhone Home Screen app works** (2026-12-22, my phone). The trip to Google
  and back was the biggest risk of this design, and it holds.
- **Still to check:** that the workouts arrive in the account, that everything comes back after the
  app is deleted and added again, and a second Google account on the other phone.
- **The automatic tests still use a stand-in** for Google and Firebase. Java isn't installed on this
  computer, so Firebase's own test server can't be used. A change to the sign-in or to
  `js/cloud.js` has to be tried by hand on the real account.

## Phase 4: the workout clock (2026-12-22)

I asked for a timer at the top that shows how long the current session has been going, and no rest
timer yet.

- **The clock starts when the workout is started** and shows the time since then, as 23:41, or
  1:05:09 after an hour. It goes by the start time, so it is right again after the app was closed
  or in the background.
- **It is in the middle of the workout's top bar,** between "Today" and "… of … done". That bar now
  stays in view while the page scrolls, so the clock can always be seen. In the prototype the bar
  scrolled away.
- **"Workout complete" says how long it took,** from the start to the last ticked set.
- **Nothing new is stored.** A finished workout already had its start time and the time of its last
  set.
- **No rest timer, no pause.** Both can be added to the clock later.

Found while testing this: a set ticked without numbers ringed its empty fields in blue instead of
red when it was the current set. Fixed.

## Phase 4: body weight, back extension and cable crunch (2026-12-23)

I asked for the back extension and cable crunches, and for the app to work out the real weight of
exercises like the back extension: I type the weight in my hand as usual, and the app adds the part
of my body weight that the exercise lifts.

- **Body weight is a setting,** asked for in the card of the first exercise that needs it, and
  changed under settings. It is part of the profile, so each of us has our own.
- **The share of the body weight** is 60% for back extensions and 100% for pull-ups and dips. The
  60% comes from measurements of body parts: head, trunk and arms are 60% of the body in men and 58%
  in women. The app uses 60% for both of us.
- **The real weight is shown under the kg field** of each set, and on "Workout complete". What is
  typed and stored stays the weight in the hand, so the progression hint and "last time" work as
  before.
- **The body weight of the day is stored with the exercise,** because it changes over the years.
- **Squats, lunges and calf raises are left as they are:** logged by the weight on the bar or in
  the hands, which is how they are usually logged.
- **The back extension already existed** as "Weighted 45° back extension" in the Legs hip hinge
  slot. It is renamed "Back extension", and is also found by searching "hyperextension". Its
  history is kept.
- **Extras:** a group "Abs & lower back" with cable crunch and the back extension. It is always
  listed in "+ Add exercise", is in no generated session, and is not an area to choose.
- **Not decided:** whether abs should get a place in the generated sessions.

## Open questions

- **My girlfriend's exact areas.** She can pick from the five now. Open is whether she wants an
  area that doesn't exist yet, e.g. glutes & hamstrings, or back without biceps.
