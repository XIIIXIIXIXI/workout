// Everything the app remembers, kept in the phone's browser storage (Phase 2).
// The backup file is the same data as JSON, so Phase 3 can import it.

const KEY = 'workout.v1';

export const empty = () => ({
  app: 'workout', version: 1,
  settings: { sex: 'male', areas: ['chest', 'back', 'legs', 'shoulders'], bodyKg: null },     // bodyKg: for exercises that lift part of the body
  never: [],        // exercise ids hidden with "Never suggest again"
  workouts: [],     // finished workouts, oldest first (the shape is described in logic.js)
  saved: [],        // saved workouts: { id, name, area, ex: [ids], sets: [counts], lastDone }
  current: null,    // the workout in progress
  lastExport: null,
  setup: false,     // the first-run choice of areas has been made
  // The account (Phase 3, see sync.js). These are about this phone, so they are not part of a backup file.
  owner: null,          // id of the account this data belongs to, from the first sign-in on
  account: null,        // { name, email } of that account, to show it without a connection
  unsynced: [],         // ids of finished workouts that are not uploaded yet
  pulled: 0,            // the account's clock at the last download
  profileRev: 0,        // when the areas, figure, hidden exercises or saved workouts last changed
  profileDirty: false,  // that change is not uploaded yet
  profileSynced: false, // the phone's profile and the account's have been merged once
});
const onThisPhone = () => ({ current: null, owner: null, account: null, unsynced: [], pulled: 0, profileRev: 0, profileDirty: false, profileSynced: false });

// Fill in what is missing and put the workouts in date order. Throws when it is not workout data.
export function tidy(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.workouts)) throw new Error('This is not a workout backup file.');
  if (raw.version > 1) throw new Error('This backup comes from a newer version of the app.');
  const d = { ...empty(), ...raw, settings: { ...empty().settings, ...raw.settings } };
  const list = (v) => Array.isArray(v) ? v : [];
  d.never = list(d.never);
  d.unsynced = list(d.unsynced);
  d.saved = list(d.saved).filter((w) => w && Array.isArray(w.ex) && Array.isArray(w.sets));
  d.workouts = d.workouts.filter((w) => w && w.area && w.date && Array.isArray(w.items)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  // Data from before the first-run screen existed: someone who has trained has chosen their areas
  d.setup = !!d.setup || d.workouts.length > 0 || !!d.current;
  return d;
}

export function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    if (raw) return tidy(JSON.parse(raw));
  } catch (err) {
    // Never overwrite data that could not be read: keep a copy next to it
    try { if (raw) localStorage.setItem(KEY + '.unreadable.' + Date.now(), raw); } catch (e) { /* storage full or blocked */ }
  }
  return empty();
}

export function save(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); return true; } catch (err) { return false; }
}

// The backup file: everything except the workout in progress and what is about this phone
export const exportText = (data) => JSON.stringify({ ...data, ...onThisPhone(), exported: new Date().toISOString() });

export const importText = (text) => {
  let raw;
  try { raw = JSON.parse(text); } catch (err) { throw new Error('This file could not be read as a backup.'); }
  if (!raw || raw.app !== 'workout') throw new Error('This is not a workout backup file.');
  const d = { ...tidy(raw), ...onThisPhone() };
  delete d.exported;
  return d;
};
