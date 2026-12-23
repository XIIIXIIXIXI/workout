# Workout app: roadmap

Get the core idea right first, then add accounts, syncing and extras. Each phase ends with a check
("Done when"), and the next phase starts only once that check passes. The decisions behind this are
in `DECISIONS.md`.

## Phase 0: Exercise library and rules, on paper

**Status: done (2026-12-20).** All questions in `EXERCISES.md` are answered, except my girlfriend's
areas, which move to Phase 3.

**Goal:** agree on what the app will suggest before writing any code. The biggest risk is sessions
that don't make sense.

- **Exercise list for my 4 areas.** For each exercise:
  - main and secondary muscles
  - compound or isolation
  - movement or angle (e.g. vertical pull, horizontal row)
  - equipment
  - rep range
- **Session rules for each area**, as a list of slots. Examples:
  - Back & biceps: vertical pull → row → back from another angle → 1–2 biceps
  - Chest & triceps: heavy press → incline press → fly → 1–2 triceps, one of them overhead
  - Legs: squat pattern → hip hinge → single-leg or quad isolation → hamstring curl → calves
  - Shoulders & arms: overhead press → lateral raise → rear delts → biceps → triceps
- **Replace with:** the alternatives are the other exercises that fit the same slot.
- **The area suggestion and the "still tired" rule**, written out in plain words.
- **A few sample sessions per area**, so the rules can be judged by what they produce.

**Deliverable:** `EXERCISES.md`, which I review and adjust.

**Done when:** the sample sessions look like workouts I'd actually do.

## Phase 1: Proof of concept, a UI check (5 designs)

**Status: done (2026-12-20).** Clean list is chosen, with muscle info, saved workouts, and adding
and removing exercises. Screenshots are in `design/clean-list/screenshots/`.

**Goal:** agree on how the app looks and feels before any real code is written.

- **5 different design directions** as clickable phone mockups on a design canvas. They differ in
  layout and interaction, not just colour.
- **Each design has 3 screens:**
  - Home: the suggested area and the reason, plus a way to pick another area
  - Session: exercises with kg/reps sets, last time's numbers, "+ Add set", and a progression hint
  - Replace with
- **All 5 use the same sample data**, so they're easy to compare.
- No working logic yet: sample data only.

**Done when:** I've picked one design, or a mix of several ("the session from 3, the colours from
2"), and the final screens are agreed.

## Phase 2: Working app, tried at the gym (still no login)

**Status: done (2026-12-21).** Built, put online, tried on my phone and approved the same day. I
moved on without the 2–3 weeks of use. One request came out of it, a search in "Add exercise", and
that is built. The choices made while building are in `DECISIONS.md` under "Phase 2 build".

**Goal:** the chosen design working for real on my phone.

- **The core logic,** built from `EXERCISES.md`:
  - area suggestion and the "still tired" rule
  - session generation
  - logging kg and reps
  - last time's numbers
  - Replace with
  - muscle figure for the session and for each exercise
  - saved workouts
- **Data saved in the browser** on the phone.
- **Host it on GitHub Pages** (free), open it over 5G, and add it to the Home Screen.
- **Offline loading**, for the basement.
- **Export and import a data file**, so test data is never lost and can be moved into the real
  version later.
- **Flexible sets** (add or remove a set), which I'll likely want once I'm actually training.
- **Fix what feels wrong** in real use: exercise choices, how fast logging is.

**Note:** in this phase the data lives only on the phone, so export it regularly.

**You need:** a GitHub account.

**Tech:** plain HTML/CSS/JavaScript, no build tools.

**Done when:** I've used it for 2–3 weeks and I'm happy with the sessions and how logging works.

## Phase 3: Accounts and safe storage (the real version)

**Status: online, and I am signed in on my phone (2026-12-22).** The Firebase project is set up
and version 3.0 is pushed. Not done yet: the "Done when" below asks for both of us using it and for
the data surviving a delete and reinstall. Open are three checks: the workouts are in the account,
everything comes back after the app is deleted and added again, and my girlfriend's phone. The
steps are in `README.md`, and the choices made while building are in `DECISIONS.md` under "Phase 3
build".

**Goal:** data kept safe for years, and two users.

- **A free Firebase project** with Google sign-in.
- **Syncing:** data is saved on the phone first and uploaded when there's signal, so it keeps
  working offline.
- **Import** the Phase 2 export into my account. (As built: the first sign-in uploads what is on
  the phone, so no export is needed. Importing a backup file into an account also works.)
- **My girlfriend signs in** and sets up her own list of areas from a menu that includes glutes.
- **An "Export all data" backup button** stays in the app.

**You need:** a Google account to create the Firebase project.

**Done when:** we both use it on our own phones, and our data is still there after the app is
deleted and reinstalled.

## Phase 4: Extras

Both extras planned here were built in Phase 2, because the approved prototype already had them:

- **Progression hint**, e.g. "try 57.5 kg". It starts to show once an exercise has history.
- **"Never suggest this again"** for exercises I dislike.

Phase 4 is kept for what comes up while using the app:

- **A clock for the workout** in the top bar, showing how long the session has been going. Built
  on 2026-12-22 (version 3.1). Open: try it at the gym.
- **A rest timer** is not wanted yet. It can be added to the clock later.
- **Real weight for exercises that lift the body:** with the body weight filled in, a back
  extension counts 60% of it and a pull-up or dip all of it, on top of the weight typed. Built on
  2026-12-23 (version 3.2).
- **Cable crunch and back extension** can be added by hand on any day, from a group of extras.
  Built on 2026-12-23.

## Later or maybe

- History and graphs for each exercise
- Rest timer (asked about on 2026-12-22: not yet)
- Nicer design
