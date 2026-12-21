# Clean list prototype

The approved design (Phase 1, 2026-12-20). It uses sample data: the history and dates are invented, and the date is fixed at Sunday 20 December.

## Screenshots

| File | Shows |
|---|---|
| `01-home` | Today: suggested area with the reason, saved workouts, other areas with their recovery status |
| `02-session-full` | A whole session: set table (Set, Previous, kg, Reps, Done), hints, "+ Add set", "+ Add exercise" |
| `03-session-ticking` | Ticked sets, and the current set with a blue ring |
| `04-muscles-workout` | "i" on the workout: figure plus sets per muscle |
| `05-muscles-workout-female` | The same, with the female figure |
| `06-muscles-one-exercise` | "i" on one exercise |
| `07-replace-or-remove` | ⇄ sheet: alternatives from the same slot, "Remove from this workout", "Never suggest … again" |
| `08-info-on-top-of-replace` | "i" opened from a replacement option |
| `09-removed-undo-bar` | Undo bar after removing an exercise |
| `10-add-exercise` | "+ Add exercise": this area's exercises by slot |
| `11-add-from-other-areas` | The same, after "Show exercises from other areas" |
| `12-six-exercises` | A 6th exercise added, and Finish disabled until a set is ticked |
| `13-home-in-progress` | Today while a workout is in progress, with "Discard this workout" |
| `14-finish-and-save` | Finish: comparison with last time, and the save form |
| `15-finish-saved` | After saving, with Undo |
| `16-home-after-workout` | Today after finishing: the next suggestion, and trained areas recovering |
| `17-saved-workouts` | Saved workouts with their status |
| `18-saved-workout-preview` | A saved workout opened, with "Start this workout" |
| `19-saved-workout-started` | A saved workout running, with set counts kept |
| `20-saved-empty` | No saved workouts yet |
| `21-new-exercise-needs-numbers` | Ticking a never-done exercise without typing numbers: red rings |

## Source files

- `Main.dc.html` holds the whole prototype:
  - the markup with exact colours, sizes and fonts in inline styles (Inter, blue `#0062CC`, background `#F2F2F7`)
  - the logic in the `class Component` script: suggestion, recovery, hints, replace, add, remove, save
- `Figure.dc.html` draws the muscle figure.
- The `s1`–`s8` files and `canvas.json` only arrange the screens on the canvas.

The files are in Claude's Design canvas format and need that canvas to run. For Phase 2, read them as a spec and build the app in plain HTML, CSS and JavaScript.
