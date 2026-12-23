// Run with:  node --test tests/sync.test.mjs
// Checks what goes up to the account and what comes down (js/sync.js), the Google sign-in
// address (js/google.js) and the stored data across versions (js/store.js).

import test from 'node:test';
import assert from 'node:assert/strict';
import * as sync from '../js/sync.js';
import { signInUrl, readReturn, claims } from '../js/google.js';

// store.js uses the browser's storage: give it a stand-in before loading it
const kept = new Map();
globalThis.localStorage = { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
const store = await import('../js/store.js');

const workout = (id, day) => ({ id, area: 'chest', date: `2026-12-${String(day).padStart(2, '0')}T18:00:00.000Z`, savedId: null, items: [{ id: 'bench', slot: ['chest', 0], sets: [[60, 8], [60, 7]] }] });
const savedWorkout = (id, name) => ({ id, name, area: 'legs', ex: ['squat', 'rdl'], sets: [3, 3], lastDone: null });
const phone = (more = {}) => ({ ...store.empty(), ...more });
const user = { uid: 'u1', name: 'Test One', email: 'one@example.com' };
const jwt = (payload) => 'x.' + Buffer.from(JSON.stringify(payload)).toString('base64url') + '.y';

test('first sign-in: everything on the phone goes up to an empty account', () => {
  const D = phone({ setup: true, workouts: [workout(1, 1), workout(2, 3)], saved: [savedWorkout(11, 'Heavy legs')], never: ['seatcalf'] });
  sync.adopt(D, user);
  assert.equal(D.owner, 'u1');
  assert.deepEqual(D.account, { name: 'Test One', email: 'one@example.com' });
  assert.equal(sync.mergePull(D, { profile: null, workouts: [], stamp: 0 }, 5000), false);
  const out = sync.outbox(D);
  assert.deepEqual(out.workouts.map((w) => w.id), [1, 2]);
  assert.deepEqual(out.profile.saved.map((s) => s.name), ['Heavy legs']);
  assert.deepEqual(out.profile.never, ['seatcalf']);
  assert.equal(out.profile.setup, true);
  sync.markPushed(D, out);
  assert.deepEqual(sync.outbox(D), { workouts: [], profile: null });
  assert.equal(D.profileSynced, true);
});

test('a new phone: signing in brings everything back, in date order', () => {
  const D = phone();
  sync.adopt(D, user);
  const profile = { rev: 9000, setup: true, settings: { sex: 'female', areas: ['legs', 'glutes'] }, never: ['seatcalf'], saved: [savedWorkout(11, 'Heavy legs')] };
  assert.equal(sync.mergePull(D, { profile, workouts: [workout(2, 9), workout(1, 2)], stamp: 77 }, 10000), true);
  assert.deepEqual(D.workouts.map((w) => w.id), [1, 2]);
  assert.deepEqual(D.settings, { sex: 'female', areas: ['legs', 'glutes'], bodyKg: null }, 'what the account does not know yet keeps its value');
  assert.equal(D.setup, true);
  assert.deepEqual(D.saved.map((s) => s.id), [11]);
  assert.deepEqual(D.never, ['seatcalf']);
  assert.equal(D.pulled, 77);
  assert.deepEqual(sync.outbox(D).workouts, [], 'what came down is not sent up again');
});

test('first meeting of a used phone and a used account: nothing is thrown away', () => {
  // The phone was used before signing in, and its profile is even newer than the account's
  const D = phone({ setup: true, workouts: [workout(5, 20)], saved: [savedWorkout(21, 'Phone only')], never: ['dip'], profileRev: 99999, profileDirty: true });
  sync.adopt(D, user);
  const profile = { rev: 9000, setup: true, settings: { sex: 'female', areas: ['legs'] }, never: ['seatcalf'], saved: [savedWorkout(11, 'In the account')] };
  sync.mergePull(D, { profile, workouts: [workout(1, 2)], stamp: 50 }, 120000);
  assert.deepEqual(D.workouts.map((w) => w.id), [1, 5]);
  assert.deepEqual(D.saved.map((s) => s.name), ['In the account', 'Phone only']);
  assert.deepEqual(D.never.sort(), ['dip', 'seatcalf']);
  assert.equal(D.settings.sex, 'female', 'the settings of the account win');
  const out = sync.outbox(D);
  assert.deepEqual(out.workouts.map((w) => w.id), [5], 'only the phone\'s own workout goes up');
  assert.ok(out.profile.rev > 99999 && out.profile.saved.length === 2, 'the joined profile goes up as the newest');
});

test('later: a change on another phone comes down, and a change here goes up', () => {
  const D = phone({ owner: 'u1', setup: true, profileRev: 5000, profileSynced: true, saved: [savedWorkout(11, 'Old name')] });
  const before = sync.profileText(D);
  // Changed elsewhere
  assert.equal(sync.mergePull(D, { profile: { rev: 6000, setup: true, settings: D.settings, never: [], saved: [savedWorkout(11, 'New name')] }, workouts: [], stamp: 1 }, 7000), true);
  assert.equal(D.saved[0].name, 'New name');
  assert.equal(sync.outbox(D).profile, null, 'nothing to send back');
  // Changed here
  D.never.push('dip');
  assert.equal(sync.noteChange(D, sync.profileText({ ...D, never: [] }), 8000), true);
  assert.equal(D.profileRev, 8000);
  // The account still has the older one: ours stays and goes up
  assert.equal(sync.mergePull(D, { profile: { rev: 6000, setup: true, settings: D.settings, never: [], saved: [] }, workouts: [], stamp: 1 }, 8100), false);
  assert.deepEqual(sync.outbox(D).profile.never, ['dip']);
  assert.notEqual(before, sync.profileText(D));
});

test('nothing is marked as changed when the profile is the same', () => {
  const D = phone({ setup: true });
  assert.equal(sync.noteChange(D, sync.profileText(D), 1234), false);
  assert.equal(D.profileDirty, false);
  D.workouts.push(workout(1, 1));
  assert.equal(sync.noteChange(D, sync.profileText(D), 1234), false, 'a workout is not part of the profile');
});

test('an upload that fails leaves everything waiting, and a change during an upload is not lost', () => {
  const D = phone({ owner: 'u1', workouts: [workout(1, 1)], unsynced: [1], profileRev: 100, profileDirty: true, profileSynced: true });
  const out = sync.outbox(D);
  // ...the upload fails: markPushed is not called
  assert.deepEqual(sync.outbox(D).workouts.map((w) => w.id), [1]);
  // ...the next one works, but meanwhile the profile changed and a workout was finished
  D.profileRev = 200;
  D.workouts.push(workout(2, 2)); D.unsynced.push(2);
  sync.markPushed(D, out);
  assert.deepEqual(D.unsynced, [2]);
  assert.equal(D.profileDirty, true);
});

test('importing a backup into an account adds what is new', () => {
  const D = phone({ owner: 'u1', workouts: [workout(1, 1)], saved: [savedWorkout(11, 'Mine')], never: ['dip'] });
  const file = phone({ workouts: [workout(1, 1), workout(2, 5), workout(3, 3)], saved: [savedWorkout(11, 'Mine, older'), savedWorkout(12, 'From the file')], never: ['dip', 'seatcalf'] });
  assert.equal(sync.mergeImport(D, file), 2);
  assert.deepEqual(D.workouts.map((w) => w.id), [1, 3, 2]);
  assert.deepEqual(D.unsynced.sort(), [2, 3]);
  assert.deepEqual(D.saved.map((s) => s.name), ['Mine', 'From the file']);
  assert.deepEqual(D.never, ['dip', 'seatcalf']);
  assert.equal(sync.mergeImport(D, file), 0, 'a second time adds nothing');
});

test('workouts travel without lists inside lists, and come back the same', () => {
  const w = { ...workout(7, 7), started: undefined, items: [{ id: 'pullup', slot: ['back', 0], sets: [[-20, 8], [0, 6]] }, { id: 'bench', slot: null, sets: [[62.5, 5]] }] };
  const wire = sync.toWire(w);
  assert.deepEqual(wire.items[0].sets, [{ kg: -20, reps: 8 }, { kg: 0, reps: 6 }]);
  assert.ok(!('started' in wire), 'nothing undefined is sent');
  const nested = (v) => Array.isArray(v) ? v.some((x) => Array.isArray(x) || nested(x)) : !!v && typeof v === 'object' && Object.values(v).some(nested);
  assert.equal(nested(wire), false);
  assert.equal(nested(sync.profileOf(phone({ saved: [savedWorkout(1, 'a')] }))), false);
  const back = sync.fromWire(wire);
  assert.deepEqual(back.items, w.items);
});

test('Google sign-in: the address the page is sent to', () => {
  const url = new URL(signInUrl('abc.apps.googleusercontent.com', 'https://someone.github.io/workout/', 'S1', 'N1'));
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.deepEqual(Object.fromEntries(url.searchParams), { client_id: 'abc.apps.googleusercontent.com', redirect_uri: 'https://someone.github.io/workout/', response_type: 'id_token', scope: 'openid email profile', state: 'S1', nonce: 'N1', prompt: 'select_account' });
});

test('Google sign-in: reading the answer', () => {
  const expected = { state: 'S1', nonce: 'N1' };
  const token = jwt({ sub: '123', email: 'one@example.com', name: 'Zoë Ærø', nonce: 'N1' });
  assert.equal(readReturn('', expected), null);
  assert.equal(readReturn('#section', expected), null, 'an ordinary address is left alone');
  assert.deepEqual(readReturn('#state=S1&id_token=' + token + '&authuser=0', expected), { idToken: token });
  assert.equal(claims(token).name, 'Zoë Ærø');
  assert.match(readReturn('#state=OTHER&id_token=' + token, expected).error, /not started on this phone/);
  assert.match(readReturn('#state=S1&id_token=' + token, null).error, /not started on this phone/);
  assert.match(readReturn('#state=S1&id_token=' + jwt({ nonce: 'OTHER' }), expected).error, /did not match/);
  assert.match(readReturn('#state=S1&id_token=garbage', expected).error, /could not be read/);
  assert.deepEqual(readReturn('#state=S1&error=access_denied', expected), { error: '' }, 'cancelling is not an error to show');
  assert.match(readReturn('#state=S1&error=server_error', expected).error, /server_error/);
});

test('stored data: Phase 2 data still loads, and a backup carries nothing about this phone', () => {
  const phase2 = { app: 'workout', version: 1, settings: { sex: 'female', areas: ['legs'] }, never: ['dip'], workouts: [workout(2, 9), workout(1, 2)], saved: [savedWorkout(11, 'a')], current: null, lastExport: null };
  const D = store.tidy(JSON.parse(JSON.stringify(phase2)));
  assert.deepEqual(D.workouts.map((w) => w.id), [1, 2]);
  assert.equal(D.setup, true, 'someone who has trained has chosen their areas');
  assert.deepEqual([D.owner, D.unsynced, D.profileDirty], [null, [], false]);
  assert.equal(store.tidy({ app: 'workout', version: 1, workouts: [] }).setup, false);
  assert.throws(() => store.tidy({ app: 'workout', version: 2, workouts: [] }), /newer version/);

  Object.assign(D, { owner: 'u1', account: { name: 'n', email: 'e' }, unsynced: [1], pulled: 55, profileDirty: true, profileSynced: true, current: { area: 'legs' } });
  const file = JSON.parse(store.exportText(D));
  assert.deepEqual([file.owner, file.account, file.unsynced, file.pulled, file.profileDirty, file.current], [null, null, [], 0, false, null]);
  assert.equal(file.workouts.length, 2);
  const again = store.importText(JSON.stringify(file));
  assert.deepEqual(again.workouts, D.workouts);
  assert.equal(again.owner, null);
  assert.throws(() => store.importText('{"hello":1}'), /not a workout backup/);
  assert.throws(() => store.importText('not json'), /could not be read/);
});
