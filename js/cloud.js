// The only file that talks to Firebase: who is signed in, and reading and writing the account.
// What to upload and how to merge is decided in sync.js. app.js loads this file only when
// firebase-config.js has a project in it. The click-through test swaps this file for a stand-in.

import { initializeApp } from '../vendor/firebase/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, signInWithCredential, GoogleAuthProvider, signOut } from '../vendor/firebase/firebase-auth.js';
import { getFirestore, doc, collection, getDoc, getDocs, query, where, writeBatch, serverTimestamp, Timestamp } from '../vendor/firebase/firebase-firestore-lite.js';
import { signInUrl, readReturn } from './google.js';
import { toWire, fromWire } from './sync.js';

const STARTED = 'workout.signin';     // remembers the sign-in that is on its way to Google and back
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

// arrived = the "#..." part of the address the app was opened with. onUser(user or null) is called now and on every change.
export async function connect(config, arrived, onUser) {
  const app = initializeApp(config);
  // No pop-up or redirect helper of Firebase is loaded: the sign-in goes through google.js
  const auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  const db = getFirestore(app);
  const workouts = (uid) => collection(db, 'users', uid, 'workouts');
  let problem = '';

  // Coming back from Google with a sign-in token in the address
  let expected = null;
  try { expected = JSON.parse(localStorage.getItem(STARTED)); } catch (err) { /* nothing was started */ }
  const back = readReturn(arrived, expected);
  if (back) {
    localStorage.removeItem(STARTED);
    if (back.idToken) {
      try { await signInWithCredential(auth, GoogleAuthProvider.credential(back.idToken)); }
      catch (err) { problem = 'Signing in did not work (' + (err.code || err.message) + ').'; }
    } else problem = back.error;
  }

  // Started a moment later, so that app.js has received what connect() returns before the first call
  setTimeout(() => onAuthStateChanged(auth, (user) => onUser(user ? { uid: user.uid, name: user.displayName || '', email: user.email || '' } : null)), 0);

  return {
    problem,
    signIn() {
      const pass = { state: random(), nonce: random() };
      localStorage.setItem(STARTED, JSON.stringify(pass));
      location.assign(signInUrl(config.clientId, new URL('./', location.href).href, pass.state, pass.nonce));
    },
    signOut: () => signOut(auth),

    // The profile, and the workouts that arrived in the account after "since" (the stamp of the last pull)
    async pull(uid, since) {
      const [profile, list] = await Promise.all([
        getDoc(doc(db, 'users', uid)),
        getDocs(since ? query(workouts(uid), where('at', '>', Timestamp.fromMillis(since))) : workouts(uid)),
      ]);
      let stamp = since || 0;
      const found = list.docs.map((d) => {
        const w = d.data();
        if (w.at) stamp = Math.max(stamp, w.at.toMillis());
        delete w.at;
        return fromWire(w);
      });
      const p = profile.exists() ? profile.data() : null;
      if (p) delete p.at;
      return { profile: p, workouts: found, stamp };
    },

    // out = { workouts, profile or null } from sync.outbox(). "at" is the server's clock, which pull() asks by.
    async push(uid, out) {
      const writes = out.workouts.map((w) => [doc(db, 'users', uid, 'workouts', String(w.id)), toWire(w)]);
      if (out.profile) writes.push([doc(db, 'users', uid), out.profile]);
      for (let i = 0; i < writes.length; i += 400) {
        const batch = writeBatch(db);
        for (const [ref, data] of writes.slice(i, i + 400)) batch.set(ref, { ...data, at: serverTimestamp() });
        await batch.commit();
      }
    },
  };
}
