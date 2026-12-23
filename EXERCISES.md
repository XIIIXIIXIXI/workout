# Exercise library and session rules

Agreed (Phase 0, 2026-12-20). The research behind each rule is at the bottom, and the decisions are
at the end.

## How a session is built

### 1. Pick today's area

- **Days since trained:** for each area, the app counts the days since you last trained it. An area
  never trained counts as the longest.
- **Still tired:** an area is skipped if one of its main muscles was a main muscle in a session less
  than 48 hours ago. The app counts this in days: tired on the day of that session and the day
  after.
- **The suggestion** is the area, not still tired, that has gone longest without training.
- **If every area is still tired,** it suggests the longest-rested one anyway, with "Everything is
  still recovering. Consider a rest day".

Which areas share main muscles:

| Area | Main muscles | Overlaps with |
|---|---|---|
| Chest & triceps | chest, triceps (front shoulders work too) | Shoulders & arms (triceps, front shoulders) |
| Back & biceps | lats, upper back, biceps (rear shoulders work too) | Shoulders & arms (biceps, rear shoulders) |
| Legs | quads, hamstrings, glutes, calves | none |
| Shoulders & arms | front, side and rear shoulders, biceps, triceps | Chest & triceps, Back & biceps |

Example: you train Chest & triceps on Monday. On Tuesday, Shoulders & arms is blocked because of the
triceps, but Back & biceps and Legs can be suggested.

### 2. Fill the slots in order

- **Each area has 5 slots,** always in the same order: heavy compound lift first, then other angles,
  then isolation.
- **One exercise per slot,** picked from that slot's list (below).
- **Default:** 5 exercises with 3 sets each, or 4 for side shoulders and calves. That's 15–16 sets,
  about 50–55 minutes including warm-up.
- **In the app** you can add or remove exercises for that day, so there's no separate short-session
  option.

### 3. Pick an exercise within a slot

- **Random, but:**
  - not the exercise you did in this slot the last time you trained this area, so each session
    differs
  - never an exercise marked "never suggest again"
  - never the same exercise twice in one session
  - on Shoulders & arms, the arm exercises avoid the ones used in your most recent Chest & triceps
    and Back & biceps sessions
- **Heavy lift:** slot 1 stays the same for 3 sessions of that area before it changes, about 4
  weeks. That gives you one lift where progress is easy to see.

### 4. Sets, effort and rest

- **Warm-up:** 1–2 light warm-up sets before the first exercise. They aren't logged.
- **3 working sets per exercise.** The exception is side shoulders and calves, which get 4 because
  they get the fewest sets per week (see below). "+ Add set" adds more.
- **Effort:** stop each set when you could have done 0–2 more reps.
- **Rest:** about 2–3 minutes after heavy compound sets, and 1–2 minutes after isolation sets.

### 5. Progression hint (double progression)

- **Each exercise has a rep range,** e.g. 8–12.
- **Stay at the same weight** until every set reaches the top of the range.
- **Then go up:**
  - +2.5 kg on barbells, machines and cables
  - the next dumbbell up
- **If you fell below the bottom of the range on 2 or more sets,** stay at that weight.
- **Hint examples:**
  - "You hit 12 on every set: try 57.5 kg"
  - "Below range last time: stay at 60 kg"

### 6. Replace with

- **The alternatives** are the other exercises in the same slot that aren't already in today's
  session.
- **Each alternative shows** last time's numbers, or "never done".
- **Option:** "Never suggest this again".

---

## Chest & triceps

| # | Slot | Options (reps) |
|---|---|---|
| 1 | Heavy chest press | Barbell bench press (6–10) · Dumbbell bench press (6–10) · Machine chest press (6–10) · Smith machine bench press (6–10) |
| 2 | Press from a higher angle | Incline dumbbell press (8–12) · Incline barbell press (6–10) · Incline machine press (8–12) · Incline Smith press (8–12) · Weighted dip* (6–10) |
| 3 | Chest fly | Cable fly, mid height (10–15) · Low-to-high cable fly (10–15) · Pec deck (10–15) · Dumbbell fly (10–15) |
| 4 | Triceps, arm overhead | Overhead cable extension, rope (10–15) · Overhead dumbbell extension (10–15) · Seated EZ-bar overhead extension (10–15) |
| 5 | Triceps, arm at side | Rope pushdown (10–15) · Straight-bar pushdown (10–15) · EZ-bar skull crusher (8–12) · Close-grip bench press (6–10) · Triceps dip machine (10–15) |

## Back & biceps

| # | Slot | Options (reps) |
|---|---|---|
| 1 | Vertical pull | Lat pulldown, wide grip (6–10) · Lat pulldown, close neutral grip (6–10) · Machine pulldown (6–10) · Pull-up* (6–10) |
| 2 | Heavy row | Barbell row (6–10) · Chest-supported T-bar row (6–10) · Chest-supported dumbbell row (8–12) · Machine row (8–12) · Seal row (8–12) |
| 3 | Back from another angle | Seated cable row, close grip (8–12) · One-arm dumbbell row (8–12) · One-arm cable pulldown (10–15) · Straight-arm cable pulldown (10–15) · Pullover machine (10–15) |
| 4 | Biceps, stretched | Incline dumbbell curl (10–15) · Bayesian cable curl (10–15) · Preacher curl, EZ bar or machine (8–12) |
| 5 | Biceps or forearms | EZ-bar curl (8–12) · Hammer curl (10–15) · Cable curl (10–15) · Dumbbell curl (10–15) |

Slot 3 rule: it can't be the same movement as slot 2. For example, no seated cable row right after a
machine row. In the app: machine row and seated cable row count as one movement, and so do barbell
row and one-arm dumbbell row.

## Legs

| # | Slot | Options (reps) |
|---|---|---|
| 1 | Heavy squat | Back squat (6–10) · Hack squat (6–10) · Leg press (8–12) · Smith machine squat (6–10) |
| 2 | Hip hinge | Romanian deadlift (6–10) · Dumbbell Romanian deadlift (8–12) · Stiff-leg deadlift (6–10) · Back extension* (10–15) |
| 3 | Single leg or quad isolation | Bulgarian split squat (8–12 per leg) · Walking lunge (10–12 per leg) · Leg extension (10–15) · Step-up (8–12 per leg) |
| 4 | Hamstring curl | Seated leg curl (10–15) · Lying leg curl (10–15) |
| 5 | Calves | Standing calf raise (10–15) · Seated calf raise (12–20) · Calf press on the leg press (10–15) · Smith machine calf raise (10–15) |

- **Seated leg curl** is picked twice as often as lying leg curl, because it grows the hamstrings
  more. In the app: two sessions seated, then one lying.
- **Calves:** pause 1–2 seconds in the stretched bottom position.

## Shoulders & arms

| # | Slot | Options (reps) |
|---|---|---|
| 1 | Overhead press | Seated dumbbell shoulder press (6–10) · Standing barbell overhead press (6–10) · Machine shoulder press (8–12) · Seated Smith press (6–10) |
| 2 | Side shoulders | Dumbbell lateral raise (12–20) · Cable lateral raise (12–20) · Machine lateral raise (12–20) · Lean-away dumbbell lateral raise (12–20) |
| 3 | Rear shoulders | Reverse pec deck (12–20) · Cable rear-delt fly (12–20) · Face pull (12–20) · Bent-over dumbbell rear-delt fly (12–20) |
| 4 | Biceps | EZ-bar curl (8–12) · Cable curl (10–15) · Hammer curl (10–15) · Bayesian cable curl (10–15) · Preacher curl (8–12) |
| 5 | Triceps | Overhead cable extension (10–15) · EZ-bar skull crusher (8–12) · Rope pushdown (10–15) · Triceps dip machine (10–15) |

## Glutes (draft for your girlfriend)

| # | Slot | Options (reps) |
|---|---|---|
| 1 | Hip thrust | Barbell hip thrust (8–12) · Hip thrust machine (8–12) · Smith machine hip thrust (8–12) |
| 2 | Squat or lunge | Bulgarian split squat (8–12 per leg) · Leg press, feet high and wide (10–15) · Smith machine squat (8–12) · Walking lunge (10–12 per leg) · Hack squat (8–12) |
| 3 | Hip hinge | Romanian deadlift, barbell or dumbbell (8–12) · Glute-focused back extension* (10–15) · Cable pull-through (12–15) |
| 4 | Hip abduction | Hip abduction machine, leaning forward (12–20) · Cable hip abduction (12–20) |
| 5 | Kickback | Cable glute kickback (12–15 per leg) · Glute kickback machine (12–15) |

\* These lift the body. The kg is what is added or held: 0 means nothing extra. See "Exercises that
lift the body" below. Pull-ups and dips on an assisted machine are switched to "Assisted", and the
help is typed as a plain number.

---

## Abs & lower back (extras)

These are in no generated session. They are added by hand with "+ Add exercise", on any day.

| Group | Exercises (reps) |
|---|---|
| Abs | Cable crunch (10–15) |
| Lower back | Back extension* (10–15), the same exercise as in the Legs hip hinge slot |

## Exercises that lift the body

Marked with * above. The kg typed is what is held or added, and 0 means nothing extra. With the
body weight filled in, the app adds the part of the body that the exercise lifts and shows the real
weight under the kg field.

| Exercise | Share of the body weight | Why |
|---|---|---|
| Back extension, glute-focused back extension | 60% | Head, trunk and arms turn around the hips. They are 60% of the body in men and 58% in women. |
| Pull-up, weighted dip | 100% | The whole body hangs from the hands. |

- **Example:** at 80 kg, a back extension with a 10 kg plate is 48 + 10 = 58 kg.
- **On an assisted machine** the help is taken off: 80 − 20 = 60 kg.
- **Other exercises** where the body adds to the load, such as squats, lunges and calf raises, are
  logged as the weight on the bar or in the hands only. That is the usual way to log them.

## Sample sessions

The examples show two sessions in a row for each area. Slot 1 stays the same, following the
heavy-lift rule. All other slots change.

| Area | Session A | Session B (next time) |
|---|---|---|
| Chest & triceps | Barbell bench press · Incline dumbbell press · Cable fly · Overhead cable extension · Rope pushdown | Barbell bench press · Incline machine press · Pec deck · Overhead dumbbell extension · EZ-bar skull crusher |
| Back & biceps | Lat pulldown (wide) · Chest-supported dumbbell row · Straight-arm cable pulldown · Incline dumbbell curl · Hammer curl | Lat pulldown (wide) · Barbell row · One-arm cable pulldown · Bayesian cable curl · EZ-bar curl |
| Legs | Hack squat · Romanian deadlift · Bulgarian split squat · Seated leg curl · Standing calf raise | Hack squat · Dumbbell Romanian deadlift · Leg extension · Lying leg curl · Seated calf raise |
| Shoulders & arms | Seated dumbbell shoulder press · Cable lateral raise · Reverse pec deck · Cable curl · EZ-bar skull crusher | Seated dumbbell shoulder press · Dumbbell lateral raise · Face pull · Preacher curl · Rope pushdown |
| Glutes (draft) | Barbell hip thrust · Bulgarian split squat · Romanian deadlift · Hip abduction machine · Cable glute kickback | Barbell hip thrust · Leg press (feet high) · Back extension · Cable hip abduction · Glute kickback machine |

## How much each muscle gets

You train 3 times a week across 4 areas, so each area comes up about every 9 days, about 0.75 times
a week.

| Muscle | Hard sets per week (approx.) | Comment |
|---|---|---|
| Chest | 7 | Good |
| Back (lats and upper back) | 7 | Good |
| Biceps | 7 | 6 on Back & biceps day + 3 on Shoulders & arms day |
| Triceps | 7 | 6 on Chest & triceps day + 3 on Shoulders & arms day |
| Glutes | 7 | From squats, hinges and lunges |
| Quads | 4–5 | Okay |
| Hamstrings | 4–5 | Okay |
| Front shoulders | plenty | From all the pressing |
| Side shoulders | 3 | Low, so 4 sets per session instead of 3 |
| Rear shoulders | 2, plus rows | Low, but rows work them too |
| Calves | 3 | Low, so 4 sets per session instead of 3 |

- **In the studies,** more weekly sets give more growth. 10 or more sets a week clearly beats fewer
  than 5.
- **Most muscles land in the middle** at about 7 sets.
- **Side shoulders and calves are the weak spots.** 4 sets per session raises them from about 2 to 3
  sets a week. To get closer to the research target, add a lateral raise or a calf raise on another
  day with "+ Add exercise".
- **How often you train a muscle matters little** once total weekly sets are equal, so one focus per
  day is fine.

## Research basis

- **Compound lifts first:** exercises done earlier in a session get more reps and better progress
  (Simão et al., 2012).
- **Weekly sets drive growth:** 10 or more sets per muscle per week beat fewer than 5 (Schoenfeld,
  Ogborn & Krieger, 2017).
- **Training frequency:** once weekly sets are equal, training a muscle once or twice a week grows
  it about the same (Schoenfeld, Grgic & Krieger, 2019).
- **Many rep ranges work:** heavy and light loads grow muscle about equally when sets are taken
  close to failure (Schoenfeld et al., 2017). That's why heavy lifts use 6–10 reps and isolation
  uses 10–20.
- **Effort:** growth improves the closer sets get to failure (Refalo et al., 2023). Hence "stop when
  you could do 0–2 more".
- **Rest:** about 3 minutes between sets beat 1 minute for growth (Schoenfeld et al., 2016). Hence
  2–3 minutes on heavy lifts.
- **Train muscles in a stretched position.** This is why each area has a "stretched" slot:
  - seated leg curl beat lying leg curl (Maeo et al., 2021)
  - overhead triceps extension beat pushdown (Maeo et al., 2023)
  - leg extensions in the stretched part of the movement (Pedrosa et al., 2022)
  - calf raises in the stretched part of the movement (Kassiano et al., 2023)
- **Glutes:** squats grew the glutes about as much as hip thrusts (Plotkin et al., 2023). That's why
  the Glutes area has both.
- **Back extension:** on a 45° bench it worked the hamstrings more than a Romanian deadlift, the
  glutes about as much, and the lower back the same ("Comparison of Muscle Activity in Three
  Single-Joint, Hip Extension Exercises in Resistance-Trained Women", Journal of Sports Science and
  Medicine, 2021). That's why it is a hip hinge with the lower back working too.
- **How much of the body a back extension lifts:** head 6.9%, trunk 43.5% and each arm 4.9% of the
  body mass in men, together 60%. In women 58% (de Leva, 1996).

---

## Decisions (2026-12-20)

1. **Heavy lift:** slot 1 stays the same for 3 sessions of that area, then changes.
2. **Exercise list:** every exercise stays in. Ones you don't want can be removed in the app with
   "Never suggest this again".
3. **Pull-ups and dips:** logged as added kg (0 = bodyweight).
4. **Abs:** none in the generated sessions. Cable crunch was added on 2026-12-23 as an extra to add
   by hand.
5. **Side shoulders and calves:** 4 sets by default, because the research favours more weekly sets.
6. **Session length:** no short-session option. You add or remove exercises in the app instead.
7. **Your girlfriend's areas:** she ticks her own from the five areas in the app (Phase 3). Still
   open: whether she wants an area that doesn't exist yet.
