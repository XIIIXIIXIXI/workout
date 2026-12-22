# Firebase JavaScript SDK

The three parts of the Firebase web SDK that the app uses, kept in the project so that the app
loads offline: the app core, sign-in (Auth), and the database without its own offline store
(Firestore Lite).

- **Version:** 13.5.1
- **Source:** `https://www.gstatic.com/firebasejs/13.5.1/<file>`, the ready-made browser modules.
- **Licence:** Apache 2.0, see `LICENSE`. © Google LLC.
- **Changes:** in `firebase-auth.js` and `firebase-firestore-lite.js` the import of
  `https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js` points to `./firebase-app.js`, and
  the source map comments are removed. Nothing else.

To update: download the same three files of a newer version, make the same change, set the
version here, and run both tests.
