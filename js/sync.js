// Keeping the phone and the account the same. The phone is always the working copy: the app reads
// and writes the data in store.js, and this file decides what goes up to the account and what comes down.
// No screen and no Firebase code here, so tests/sync.test.mjs can run it in Node.
//
// In the account:
//   users/<uid>                  the profile: areas, figure, hidden exercises, saved workouts
//   users/<uid>/workouts/<id>    one finished workout each. They never change after they are finished.

const byDate = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
const plain = (x) => JSON.parse(JSON.stringify(x));          // also drops "undefined", which the database refuses

// The part of the data that is the profile. profileText() is used to notice a change to it.
export const profileOf = (D) => plain({ rev: D.profileRev || 0, setup: !!D.setup, settings: D.settings, never: D.never, saved: D.saved });
export const profileText = (D) => JSON.stringify([!!D.setup, D.settings, D.never, D.saved]);

// Call after every change on the phone. before = profileText() from before the change.
export function noteChange(D, before, now) {
  if (profileText(D) === before) return false;
  D.profileRev = now;
  D.profileDirty = true;
  return true;
}

// The first sign-in on a phone: everything on it becomes this account's and is uploaded
export function adopt(D, user) {
  D.owner = user.uid;
  D.account = { name: user.name, email: user.email };
  D.unsynced = D.workouts.map((w) => w.id);
  D.profileDirty = true;
  D.profileRev = D.profileRev || 1;
  D.profileSynced = false;      // the phone's profile and the account's have not met yet
  D.pulled = 0;
}

// Take in what the account has. remote = { profile or null, workouts, stamp }. Returns true when the phone's data changed.
export function mergePull(D, remote, now) {
  let changed = false;
  const have = new Set(D.workouts.map((w) => w.id));
  for (const w of remote.workouts) if (!have.has(w.id)) { D.workouts.push(w); have.add(w.id); changed = true; }
  if (changed) D.workouts.sort(byDate);
  const p = remote.profile, mine = D.profileRev || 0;
  if (!p) {
    // The account has no profile yet: ours goes up
    D.profileDirty = true;
    D.profileRev = mine || 1;
  } else {
    const theirs = { saved: p.saved || [], never: p.never || [] };
    if (!D.profileSynced || (p.rev > mine && D.profileDirty)) {
      // The first meeting of this phone and the account, or a change on both sides.
      // Nothing is thrown away: the lists are joined, the account's settings win, and the result goes up.
      const ids = new Set(theirs.saved.map((s) => s.id));
      D.saved = [...theirs.saved, ...D.saved.filter((s) => !ids.has(s.id))];
      D.never = [...new Set([...theirs.never, ...D.never])];
      D.settings = { ...D.settings, ...p.settings };
      D.setup = D.setup || !!p.setup;
      D.profileRev = Math.max(now, p.rev + 1);
      D.profileDirty = true;
      changed = true;
    } else if (p.rev > mine) {
      // Changed elsewhere, for example on a second phone
      D.saved = theirs.saved;
      D.never = theirs.never;
      D.settings = { ...D.settings, ...p.settings };
      D.setup = D.setup || !!p.setup;
      D.profileRev = p.rev;
      changed = true;
    } else if (p.rev < mine) {
      D.profileDirty = true;
    }
    D.profileSynced = true;
  }
  D.pulled = Math.max(D.pulled || 0, remote.stamp || 0);
  return changed;
}

// What still has to be uploaded
export function outbox(D) {
  const waiting = new Set(D.unsynced);
  return { workouts: D.workouts.filter((w) => waiting.has(w.id)), profile: D.profileDirty ? profileOf(D) : null };
}

// Call when an upload worked. A profile that changed again during the upload stays marked.
export function markPushed(D, sent) {
  const gone = new Set(sent.workouts.map((w) => w.id));
  D.unsynced = D.unsynced.filter((id) => !gone.has(id));
  if (sent.profile) D.profileSynced = true;
  if (sent.profile && sent.profile.rev === D.profileRev) D.profileDirty = false;
}

// Importing a backup file while signed in adds to the account instead of replacing it
export function mergeImport(D, file) {
  const have = new Set(D.workouts.map((w) => w.id)), saved = new Set(D.saved.map((s) => s.id));
  const fresh = file.workouts.filter((w) => !have.has(w.id));
  D.workouts = [...D.workouts, ...fresh].sort(byDate);
  D.unsynced = [...D.unsynced, ...fresh.map((w) => w.id)];
  D.saved = [...D.saved, ...file.saved.filter((s) => !saved.has(s.id))];
  D.never = [...new Set([...D.never, ...file.never])];
  return fresh.length;
}

// The database cannot store a list of lists, so the sets [[kg, reps], ...] travel as [{ kg, reps }, ...]
export const toWire = (w) => plain({ ...w, items: w.items.map((it) => ({ ...it, sets: it.sets.map(([kg, reps]) => ({ kg, reps })) })) });
export const fromWire = (d) => ({ ...d, items: d.items.map((it) => ({ ...it, sets: it.sets.map((s) => [s.kg, s.reps]) })) });
