// The Firebase project that holds the accounts. README.md says where each value comes from.
//
// These values are not secret, and every browser that opens the app receives them. They only say
// which project the app talks to. Who may read and write what is decided by the security rules in
// the Firebase console (see firestore.rules). The apiKey is limited in the Google Cloud console to
// requests that come from the app's own address and from http://localhost:8080.

const config = {
  apiKey: 'AIzaSyClVyYU0osQAIR3rbi65ZXRakjp3HmQmNU',          // from the Firebase console: Project settings › Your apps › firebaseConfig
  projectId: 'workout-59a4f',
  appId: '1:932041073613:web:e578509c39f1efc38bda84',
  clientId: '932041073613-ucpn1rfsgi30sqse3dqh8km2g8et53br.apps.googleusercontent.com',     // the Web client ID of the Google sign-in
};

// While the apiKey is empty the app has no sign-in and keeps everything on the phone, as in Phase 2.
export default config.apiKey ? config : null;
