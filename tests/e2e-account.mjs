// Clicks through everything that has to do with the account, in a headless browser at iPhone size.
//
//   node tools/serve.mjs 8765 --no-account   (in another terminal)
//   node tests/e2e-account.mjs http://localhost:8765/ <folder for screenshots>
//
// Google and Firebase are not contacted. js/firebase-config.js and js/cloud.js are swapped for
// stand-ins while the test runs: signing in is instant, and the "account" is a list kept by this
// script. That tests the app and sync.js. The real sign-in and database are tried by hand, see README.md.
// One part at the end does load the real js/cloud.js, to see that the Firebase files start up.
//
// Needs puppeteer-core and Microsoft Edge: set PUPPETEER_DIR to a folder that has puppeteer-core
// in node_modules (and EDGE if Edge is somewhere else).

import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const url = process.argv[2] || 'http://localhost:8765/';
const shots = process.argv[3] || path.join(os.tmpdir(), 'workout-e2e');
if (!process.env.PUPPETEER_DIR) { console.log('Set PUPPETEER_DIR to a folder that has puppeteer-core in node_modules.'); process.exit(2); }
const require = createRequire(path.resolve(process.env.PUPPETEER_DIR) + path.sep);
const puppeteer = require('puppeteer-core');
fs.mkdirSync(shots, { recursive: true });

let failed = 0, passed = 0;
const check = (name, ok, detail = '') => { if (ok) passed++; else { failed++; console.log('FAIL  ' + name + (detail ? '  -> ' + detail : '')); } };
const equal = (name, got, want) => check(name, JSON.stringify(got) === JSON.stringify(want), 'got ' + JSON.stringify(got) + ', want ' + JSON.stringify(want));

// ---------- The stand-ins ----------

const FAKE_CONFIG = 'export default { fake: true };';
const FAKE_CLOUD = `
export async function connect(config, arrived, onUser) {
  let user = JSON.parse(localStorage.getItem('fake.user') || 'null');
  setTimeout(() => onUser(user), 0);
  return {
    problem: '',
    signIn() { localStorage.setItem('fake.user', localStorage.getItem('fake.next')); location.reload(); },
    async signOut() { localStorage.removeItem('fake.user'); user = null; onUser(null); },
    pull: (uid, since) => window.fakeServer('pull', uid, since),
    push: (uid, out) => window.fakeServer('push', uid, JSON.parse(JSON.stringify(out))),
  };
}`;
const accounts = {};                 // uid -> { profile, workouts: Map(id -> { w, at }) }
let clock = 1000, down = false;
const account = (uid) => accounts[uid] || (accounts[uid] = { profile: null, workouts: new Map() });
const server = (op, uid, arg) => {
  if (down) throw new Error('unavailable');
  const acc = account(uid);
  if (op === 'pull') {
    const list = [...acc.workouts.values()].filter((x) => x.at > (arg || 0));
    return { profile: acc.profile, workouts: list.map((x) => x.w), stamp: Math.max(arg || 0, ...list.map((x) => x.at)) };
  }
  for (const w of arg.workouts) acc.workouts.set(w.id, { w, at: ++clock });
  if (arg.profile) acc.profile = arg.profile;
  return null;
};
const ONE = { uid: 'u1', name: 'Test One', email: 'one@example.com' }, TWO = { uid: 'u2', name: 'Test Two', email: 'two@example.com' };

const browser = await puppeteer.launch({ executablePath: process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await page.setBypassServiceWorker(true);
await page.setRequestInterception(true);
page.on('request', (req) => {
  const js = { status: 200, contentType: 'text/javascript' };
  if (req.url().endsWith('/js/firebase-config.js')) req.respond({ ...js, body: FAKE_CONFIG });
  else if (req.url().endsWith('/js/cloud.js')) req.respond({ ...js, body: FAKE_CLOUD });
  else req.continue();
});
await page.exposeFunction('fakeServer', server);
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !/unavailable/.test(m.text())) errors.push(m.text()); });

const shot = (name, fullPage = false) => page.screenshot({ path: path.join(shots, name + '.png'), fullPage });
const text = (sel) => page.$eval(sel, (el) => el.innerText.trim()).catch(() => null);
const texts = (sel) => page.$$eval(sel, (els) => els.map((el) => el.innerText.trim()));
const count = (sel) => page.$$eval(sel, (els) => els.length);
const tap = async (sel, nth = 0) => { const els = await page.$$(sel); if (!els[nth]) throw new Error('nothing to tap: ' + sel + ' #' + nth); await els[nth].evaluate((el) => el.click()); };
const tapText = async (sel, label) => { const done = await page.$$eval(sel, (els, label) => { const el = els.find((x) => x.innerText.trim().startsWith(label)); if (el) el.click(); return !!el; }, label); if (!done) throw new Error('no ' + sel + ' with text ' + label); };
const type = async (sel, nth, value) => { const els = await page.$$(sel); await els[nth].click({ clickCount: 3 }); await els[nth].type(value); };
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('workout.v1')));
const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));
const until = async (test) => { for (let i = 0; i < 40; i++) { if (await test()) return true; await wait(100); } return false; };
const reload = async () => { await page.reload({ waitUntil: 'networkidle0' }); await wait(); };
const iso = (daysBack, hour = 18) => { const d = new Date(); d.setDate(d.getDate() - daysBack); d.setHours(hour, 0, 0, 0); return d.toISOString(); };
// Signing in sends the page away and back, which here is a reload: wait until the app is there again
const signIn = async (who, button) => {
  await page.evaluate((u) => localStorage.setItem('fake.next', JSON.stringify(u)), who);
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle0' }), tap(button)]);
  await wait();
};
const rowStatus = () => text('.rowbtn:last-of-type .status');
const accountLines = () => texts('.settings .card:first-of-type .small');
// One whole workout: start the suggested area, do the first set, finish
const train = async () => {
  await tap('.hero .btn');
  await type('.sets input', 0, '50'); await type('.sets input', 1, '10');
  await tap('.tick', 0);
  await tap('.btn.finish');
  await tapText('.finish .btn', 'Done');
};

// ---------- 1. A phone that was used in Phase 2 signs in ----------
const w = (id, area, daysBack, ex) => ({ id, area, date: iso(daysBack), items: [{ id: ex, slot: [area, 0], sets: [[60, 8], [60, 7], [60, 6]] }] });
const phase2 = {
  app: 'workout', version: 1, settings: { sex: 'male', areas: ['chest', 'back', 'legs', 'shoulders'] }, never: ['seatcalf'], current: null, lastExport: null,
  workouts: [w(1, 'chest', 12, 'bench'), w(2, 'back', 9, 'latwide'), w(3, 'legs', 6, 'squat'), w(4, 'shoulders', 3, 'dbohp')],
  saved: [{ id: 11, name: 'Heavy legs', area: 'legs', ex: ['squat', 'rdl'], sets: [3, 3], lastDone: iso(6) }, { id: 12, name: 'Chest day', area: 'chest', ex: ['bench', 'incdb'], sets: [3, 3], lastDone: iso(12) }],
};
await page.goto(url, { waitUntil: 'networkidle0' });
await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('workout.v1', JSON.stringify(s)); }, phase2);
await reload();
equal('phase 2 phone: goes straight to Today', await text('.home h1'), 'Today');
equal('phase 2 phone: the row is now about the account', await text('.rowbtn:last-of-type .txt > span:first-child'), 'Account & settings');
equal('phase 2 phone: says what is at stake', await rowStatus(), 'Not signed in. 4 workouts on this phone only.');
await shot('30-today-not-signed-in');
await tapText('.rowbtn', 'Account');
equal('settings: title', await text('.settings h1'), 'Account & settings');
equal('settings: sign-in card', [await text('.settings .card h2'), (await accountLines())[1], await text('.settings .card .btn')], ['Account', '4 workouts on this phone only.', 'Sign in with Google']);
await shot('31-settings-signed-out', true);
await signIn(ONE, '.settings .card .btn');
check('first sign-in: everything on the phone is uploaded', await until(() => account('u1').workouts.size === 4 && !!account('u1').profile));
equal('first sign-in: the profile too', [account('u1').profile.saved.map((s) => s.name), account('u1').profile.never, account('u1').profile.setup], [['Heavy legs', 'Chest day'], ['seatcalf'], true]);
let d = await stored();
equal('first sign-in: the phone knows whose data it is', [d.owner, d.account, d.unsynced, d.profileDirty], ['u1', { name: 'Test One', email: 'one@example.com' }, [], false]);
equal('first sign-in: the workouts are still on the phone', d.workouts.length, 4);
await until(async () => (await rowStatus()) === 'Everything is in your account');
equal('today: all safe', await rowStatus(), 'Everything is in your account');
check('today: and not shown as a warning', await page.$eval('.rowbtn:last-of-type .status', (el) => el.classList.contains('quiet')));
await tapText('.rowbtn', 'Account');
equal('settings: who is signed in', (await text('.who')).replace(/\s+/g, ' '), 'Test One one@example.com');
equal('settings: state', (await accountLines())[0], 'All 4 workouts are stored in your account.');
equal('settings: the backup is now an extra', (await texts('.settings .card:nth-of-type(2) .small'))[0].slice(0, 54), 'A backup file is an extra copy outside your account. K');
await shot('32-settings-signed-in', true);
await tap('.back');

// ---------- 2. A finished workout goes to the account by itself ----------
await train();
check('a new workout is uploaded', await until(() => account('u1').workouts.size === 5));
equal('and nothing is left waiting', (await stored()).unsynced, []);

// ---------- 3. Without a connection ----------
down = true;
await train();
await wait(1500);
equal('no connection: the workout is kept on the phone', [(await stored()).workouts.length, (await stored()).unsynced.length, account('u1').workouts.size], [6, 1, 5]);
equal('no connection: Today says so', await rowStatus(), '1 workout not uploaded yet');
await tapText('.rowbtn', 'Account');
equal('no connection: the settings say why', (await accountLines())[0], 'Your account could not be reached (unavailable). 1 workout not uploaded yet. The app keeps trying.');
await shot('33-settings-waiting', true);
await tapText('.settings .btn', 'Sign out');
await wait(600);
equal('no connection: signing out is refused, so nothing is lost', [(await accountLines()).pop(), (await stored()).workouts.length], ['Not everything is uploaded yet. Try again with a connection, so nothing is lost.', 6]);
await reload();
equal('no connection: still waiting after closing the app', [(await stored()).unsynced.length, account('u1').workouts.size], [1, 5]);
down = false;
await page.evaluate(() => window.dispatchEvent(new Event('online')));
check('connection back: uploaded by itself', await until(() => account('u1').workouts.size === 6));
await until(async () => (await rowStatus()) === 'Everything is in your account');
equal('connection back: Today is calm again', await rowStatus(), 'Everything is in your account');

// ---------- 4. Settings travel too ----------
await tapText('.rowbtn', 'Account');
await tapText('.settings .seg button', 'Female');
check('the figure choice is uploaded', await until(() => account('u1').profile.settings.sex === 'female'));
await type('.settings .bodyrow input', 0, '78');
check('the body weight is uploaded', await until(() => account('u1').profile.settings.bodyKg === 78));
await tap('.back');
await tap('.rowbtn');
await tap('.savedrow', 1);
await tap('.sheet.pre .textbtn'); await tap('.sheet.pre .textbtn');
check('removing a saved workout is uploaded', await until(() => account('u1').profile.saved.length === 1));
await tap('.back');

// ---------- 5. A new phone, or the app deleted and added again ----------
await page.evaluate(() => localStorage.clear());
await reload();
equal('new phone: welcome', await text('.welcome h1'), 'Welcome');
equal('new phone: offers to sign in', [await text('.welcome .card h2'), await text('.welcome .card .btn')], ['Used the app before?', 'Sign in with Google']);
await shot('34-welcome-with-account', true);
await signIn(ONE, '.welcome .card .btn');
check('new phone: everything comes back', await until(async () => ((await stored()) || {}).workouts && (await stored()).workouts.length === 6));
await until(async () => (await text('.home h1')) === 'Today');
equal('new phone: no welcome, straight to Today', await text('.home h1'), 'Today');
d = await stored();
equal('new phone: profile restored', [d.settings.sex, d.settings.bodyKg, d.never, d.saved.map((s) => s.name), d.setup, d.unsynced], ['female', 78, ['seatcalf'], ['Heavy legs'], true, []]);
equal('new phone: last time\'s numbers are back', d.workouts[2].items[0].sets, [[60, 8], [60, 7], [60, 6]]);
check('new phone: the suggestion knows the history', (await text('.hero .sub')).startsWith('Last trained '), await text('.hero .sub'));
equal('new phone: nothing was uploaded twice', account('u1').workouts.size, 6);

// ---------- 6. Signing out ----------
await tapText('.rowbtn', 'Account');
await tapText('.settings .btn', 'Sign out');
await wait(600);
equal('sign out asks twice and says what happens', [await text('.settings .card:first-of-type .btn'), (await accountLines())[1]], ['Tap again to sign out', 'Your workouts stay in your account and are taken off this phone.']);
await tap('.settings .card:first-of-type .btn');
await until(async () => (await text('.welcome h1')) === 'Welcome');
d = await stored();
equal('signed out: the phone is empty again', [await text('.welcome h1'), d.workouts.length, d.owner, d.saved.length], ['Welcome', 0, null, 0]);
equal('signed out: the account still has everything', [account('u1').workouts.size, account('u1').profile.saved.length], [6, 1]);

// ---------- 7. A second person with her own areas ----------
await signIn(TWO, '.welcome .card .btn');
await until(async () => /^Signed in as two@example\.com\. This account is new/.test((await text('.welcome .card')) || ''));
equal('second person: signed in, asked to choose', await text('.welcome .card'), 'Signed in as two@example.com. This account is new: choose your areas and start.');
for (const name of ['Chest', 'Back', 'Shoulders', 'Glutes']) await tapText('.choose', name);
equal('second person: her areas', await page.$$eval('.choose', (els) => els.filter((e) => e.getAttribute('aria-pressed') === 'true').map((e) => e.querySelector('.txt span').innerText)), ['Legs', 'Glutes']);
await tapText('.welcome .seg button', 'Female');
await shot('35-welcome-second-person', true);
await tapText('.welcome .btn', 'Start');
equal('second person: Today uses her areas', [await text('.hero h2'), await texts('.area .txt > span:first-child')], ['Legs', ['Glutes']]);
check('second person: her choices are uploaded', await until(() => !!account('u2').profile && account('u2').profile.setup === true));
equal('second person: profile', account('u2').profile.settings, { sex: 'female', areas: ['legs', 'glutes'], bodyKg: null });
await tapText('.area', 'Glutes');
d = await stored();
equal('glutes session: one exercise per glutes slot', d.current.items.map((it) => it.slot), [0, 1, 2, 3, 4].map((i) => ['glutes', i]));
check('glutes session: starts with a hip thrust', ['hipthrust', 'machthrust', 'smiththrust'].includes(d.current.items[0].id), d.current.items[0].id);
await shot('36-glutes-session', true);
await type('.sets input', 0, '80'); await type('.sets input', 1, '10');
await tap('.tick', 0);
await tap('.btn.finish');
await tapText('.finish .btn', 'Done');
check('second person: her workout is in her account', await until(() => account('u2').workouts.size === 1));
equal('second person: glutes and legs share muscles', [await text('.hero h2'), await texts('.area .status')], ['Legs', ['Trained today. Recovering.']]);
check('second person: and Legs is only suggested because everything is tired', (await text('.hero .reason')).startsWith('Everything is still recovering'), await text('.hero .reason'));
equal('the first account is untouched', [account('u1').workouts.size, account('u1').profile.settings.areas.length], [6, 4]);

// ---------- 8. Areas in the settings, and importing a backup into an account ----------
await tapText('.rowbtn', 'Account');
equal('settings: my areas', await page.$$eval('.settings .choose', (els) => els.map((e) => e.getAttribute('aria-pressed'))), ['false', 'false', 'true', 'false', 'true']);
await tapText('.settings .choose', 'Legs');
await tapText('.settings .choose', 'Glutes');
equal('settings: the last area cannot be removed', (await stored()).settings.areas, ['glutes']);
await tapText('.settings .choose', 'Back');
equal('settings: areas keep the order of the menu', (await stored()).settings.areas, ['back', 'glutes']);
check('settings: the change is uploaded', await until(() => JSON.stringify(account('u2').profile.settings.areas) === '["back","glutes"]'));
const file = path.join(shots, 'older-backup.json');
fs.writeFileSync(file, JSON.stringify({ app: 'workout', version: 1, settings: { sex: 'male', areas: ['chest'] }, never: ['dip'], saved: [{ id: 21, name: 'From the file', area: 'legs', ex: ['squat'], sets: [3], lastDone: null }], workouts: [w(101, 'legs', 30, 'squat'), w(102, 'back', 28, 'latwide')] }));
await (await page.$('#file')).uploadFile(file);
await wait();
check('import: asks to add, not to replace', (await text('.ask p')).startsWith('Add this backup to your account? It has 2 workouts'), await text('.ask p'));
equal('import: button', (await texts('.ask .btn'))[1], 'Add');
await tapText('.ask .btn', 'Add');
check('import: the workouts of the file are uploaded', await until(() => account('u2').workouts.size === 3));
d = await stored();
equal('import: added to what was there', [d.workouts.length, d.saved.map((s) => s.name), d.never, d.settings.areas], [3, ['From the file'], ['dip'], ['back', 'glutes']]);
await (await page.$('#file')).uploadFile(file);
await wait();
await tapText('.ask .btn', 'Add');
equal('import: a second time adds nothing', [(await texts('.settings .card:nth-of-type(2) .small')).pop(), (await stored()).workouts.length], ['Backup added: 0 new workouts.', 3]);
await tap('.back');

// ---------- 9. Another account on a phone that still has workouts waiting ----------
down = true;
await train();
await wait(1500);
equal('waiting workout', (await stored()).unsynced.length, 1);
await page.evaluate((u) => localStorage.setItem('fake.user', JSON.stringify(u)), ONE);      // as if the first person signed in on this phone
await reload();
d = await stored();
equal('other account: the waiting workouts are not mixed into it', [d.owner, d.workouts.length, d.unsynced.length, await page.evaluate(() => localStorage.getItem('fake.user'))], ['u2', 4, 1, null]);
equal('other account: Today explains', await rowStatus(), 'Signed out. Sign in again to keep your workouts safe.');
await tapText('.rowbtn', 'Account');
check('other account: the settings say which account to use', (await accountLines()).some((t) => t === 'You are signed out. Sign in again as two@example.com to keep uploading.'), (await accountLines()).join(' | '));
down = false;
await signIn(TWO, '.settings .card:first-of-type .btn');
check('right account again: the waiting workout is uploaded', await until(() => account('u2').workouts.size === 4));
equal('and the first account never saw it', account('u1').workouts.size, 6);

// ---------- 10. The real cloud.js and the Firebase files start up ----------
const real = await browser.newPage();
const realErrors = [];
real.on('pageerror', (e) => realErrors.push(String(e)));
await real.goto(url, { waitUntil: 'networkidle0' });
const started = await real.evaluate(async () => {
  localStorage.setItem('workout.signin', JSON.stringify({ state: 'S1', nonce: 'N1' }));
  const cloud = await import('./js/cloud.js');
  let seen = 'not called';
  const c = await cloud.connect({ apiKey: 'test-key', projectId: 'demo-test', appId: '1:1:web:1', clientId: 'abc.apps.googleusercontent.com' }, '#state=S1&error=server_error', (user) => { seen = user; });
  await new Promise((r) => setTimeout(r, 800));
  return [typeof c.signIn, typeof c.signOut, typeof c.pull, typeof c.push, seen, c.problem, localStorage.getItem('workout.signin')];
});
equal('real cloud.js: starts, nobody signed in, and reads a refused sign-in', started, ['function', 'function', 'function', 'function', null, 'Google did not sign you in (server_error).', null]);
const configFile = fs.readFileSync(new URL('../js/firebase-config.js', import.meta.url), 'utf8');
check('js/firebase-config.js names the project, the app and the sign-in client', /projectId: '[\w-]+'/.test(configFile) && /appId: '\d+:\d+:web:\w+'/.test(configFile) && /clientId: '[\w-]+\.apps\.googleusercontent\.com'/.test(configFile));
equal('served with --no-account, the app has no project', await real.evaluate(async () => (await import('./js/firebase-config.js')).default), null);
if (realErrors.length) { failed++; console.log('Errors with the real cloud.js:\n  ' + realErrors.join('\n  ')); }

await browser.close();
if (errors.length) { failed++; console.log('Page errors:\n  ' + errors.join('\n  ')); }
console.log(`\n${passed} passed, ${failed} failed. Screenshots in ${shots}`);
process.exit(failed ? 1 : 0);
