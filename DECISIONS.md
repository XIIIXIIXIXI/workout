# Workout app: decisions

Last updated: 2026-12-21. Based on `idea.txt` and the Q&A that followed. The build order is in
`ROADMAP.md`. What was decided while building the app is under "Phase 2 build" at the end.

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
- **No abs exercises** for now.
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
  root of this folder.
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

## Open questions

- **My girlfriend's exact areas,** e.g. glutes alone, or glutes & hamstrings.
