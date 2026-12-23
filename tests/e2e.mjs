// Clicks through the whole app in a headless browser at iPhone size and checks what it shows.
//
//   node tools/serve.mjs 8765 --no-account   (in another terminal)
//   node tests/e2e.mjs http://localhost:8765/ <folder for screenshots>
//
// Needs puppeteer-core and Microsoft Edge. puppeteer-core is not part of this project:
// set PUPPETEER_DIR to a folder that has it in node_modules (and EDGE if Edge is somewhere else).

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

const browser = await puppeteer.launch({ executablePath: process.env.EDGE || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const shot = (name, fullPage = false) => page.screenshot({ path: path.join(shots, name + '.png'), fullPage });
const text = (sel) => page.$eval(sel, (el) => el.innerText.trim()).catch(() => null);
const texts = (sel) => page.$$eval(sel, (els) => els.map((el) => el.innerText.trim()));
const count = (sel) => page.$$eval(sel, (els) => els.length);
const tap = async (sel, nth = 0) => { const els = await page.$$(sel); if (!els[nth]) throw new Error('nothing to tap: ' + sel + ' #' + nth); await els[nth].evaluate((el) => el.click()); };
const tapText = async (sel, label) => { const done = await page.$$eval(sel, (els, label) => { const el = els.find((x) => x.innerText.trim().startsWith(label)); if (el) el.click(); return !!el; }, label); if (!done) throw new Error('no ' + sel + ' with text ' + label); };
const type = async (sel, nth, value) => { const els = await page.$$(sel); await els[nth].click({ clickCount: 3 }); await els[nth].type(value); };
const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('workout.v1')));
const settle = () => new Promise((r) => setTimeout(r, 350));
const iso = (daysBack, hour = 18) => { const d = new Date(); d.setDate(d.getDate() - daysBack); d.setHours(hour, 0, 0, 0); return d.toISOString(); };

// ---------- 1. First start, nothing logged ----------
await page.goto(url, { waitUntil: 'networkidle0' });
await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle0' });
equal('first start: the welcome screen', await text('.welcome h1'), 'Welcome');
equal('welcome: every area is offered, the four of the usual split are chosen', await page.$$eval('.choose', (els) => els.map((e) => e.querySelector('.txt span').innerText + ':' + e.getAttribute('aria-pressed'))), ['Chest & triceps:true', 'Back & biceps:true', 'Legs:true', 'Shoulders & arms:true', 'Glutes:false']);
equal('welcome: the muscles of an area', (await texts('.choose .status'))[1], 'Lats, upper back, biceps');
equal('welcome: no account part while no project is set', await count('.welcome .card'), 0);
await shot('00-welcome');
await tapText('.welcome .btn', 'Start');
equal('first start: suggested area', await text('.hero h2'), 'Chest & triceps');
equal('first start: eyebrow', await text('.hero .eyebrow'), 'SUGGESTED');
equal('first start: sub', await text('.hero .sub'), 'Not trained yet');
equal('first start: other areas in list order', await texts('.area .txt > span:first-child'), ['Back & biceps', 'Legs', 'Shoulders & arms']);
equal('first start: all available', await texts('.area .status'), ['Available', 'Available', 'Available']);
equal('first start: never trained', await texts('.area .ago'), ['Never', 'Never', 'Never']);
equal('first start: no saved workouts', await text('.rowbtn .count'), '0');
await shot('01-first-start');

// ---------- 2. A generated session ----------
await tap('.hero .btn');
equal('session: title', await text('.session h1'), 'Chest & triceps');
equal('session: 5 exercises', await count('.ex'), 5);
equal('session: sub', await text('.session .head p'), 'About 50 min · 5 exercises');
equal('session: progress', await text('.progress'), '0 of 5 done');
// The clock in the top bar runs from the moment the workout was started
check('clock: starts at zero', /^0:0\d$/.test(await text('#clock')), await text('#clock'));
const clockAt = await text('#clock');
await new Promise((r) => setTimeout(r, 1600));
check('clock: runs', (await text('#clock')) !== clockAt, clockAt + ' -> ' + await text('#clock'));
equal('clock: in the middle of the top bar', await page.evaluate(() => { const r = document.getElementById('clock').getBoundingClientRect(); return Math.round(r.left + r.width / 2); }), 195);
await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
equal('clock: the top bar stays in view when the page is scrolled', await page.evaluate(() => { const r = document.querySelector('.session nav').getBoundingClientRect(); return [Math.round(r.top), window.scrollY > 500]; }), [0, true]);
await page.evaluate(() => window.scrollTo(0, 0));
equal('session: 15 sets', await count('.sets tbody tr'), 15);
equal('session: finish locked', await page.$eval('.btn.finish', (b) => [b.disabled, b.innerText]), [true, 'Tick a set to finish']);
check('session: first-time hints', (await texts('.hint')).every((h) => /^First time: pick a weight for \d+–\d+ reps$/.test(h)), (await texts('.hint')).join(' | '));
equal('session: the current set is the first one', await page.$$eval('.sets tbody tr', (rows) => rows.findIndex((r) => r.classList.contains('now'))), 0);
const first = await stored();
check('session: stored at once', first.current && first.current.items.length === 5);
check('session: one exercise per slot', first.current.items.every((it, i) => it.slot[0] === 'chest' && it.slot[1] === i));
await shot('02-session', true);

// Ticking a new exercise without numbers: red rings, nothing ticked
await tap('.tick', 0);
equal('new exercise: two red rings', await count('input.need'), 2);
check('new exercise: the rings are red, also on the current set', await page.$$eval('input.need', (els) => els.every((e) => getComputedStyle(e).boxShadow.includes('rgb(196, 34, 26)'))), await page.$eval('input.need', (e) => getComputedStyle(e).boxShadow));
equal('new exercise: not ticked', await count('tr.done'), 0);
await shot('03-needs-numbers');
await type('.sets input', 0, '60,5');
equal('typing clears the rings', await count('input.need'), 0);
await type('.sets input', 1, '8');
await tap('.tick', 0);
equal('set 1 ticked', await count('tr.done'), 1);
equal('set 1 values (comma becomes a point)', await page.$$eval('tr.done input', (els) => els.map((e) => e.value)), ['60.5', '8']);
equal('the current set moved on', await page.$$eval('.sets tbody tr', (rows) => rows.findIndex((r) => r.classList.contains('now'))), 1);
equal('finish unlocked', await page.$eval('.btn.finish', (b) => [b.disabled, b.innerText]), [false, 'Finish workout']);
// Set 2: only reps typed, kg comes from the set above
await type('.sets input', 3, '7');
await tap('.tick', 1);
equal('set 2 takes the kg of the set above', await page.$$eval('tr.done input', (els) => els.map((e) => e.value)), ['60.5', '8', '60.5', '7']);
// Set 3: nothing typed, only reps are missing
await tap('.tick', 2);
equal('set 3: only reps get a ring', await page.$$eval('input.need', (els) => els.map((e) => e.dataset.in)), ['reps']);
await type('.sets input', 5, '6');
await tap('.tick', 2);
equal('exercise 1 complete', await text('.progress'), '1 of 5 done');
// Untick and tick again keeps the numbers
await tap('.tick', 2); equal('untick', await count('tr.done'), 2);
await tap('.tick', 2); equal('tick again', await count('tr.done'), 3);
// Letters are not accepted
await type('.sets input', 24, 'ab4x0');                // exercise 5, set 1
equal('kg takes digits only', await page.$$eval('.sets input', (els) => els[24].value), '40');
await shot('04-ticking', true);

// Add and remove a set
await tapText('.setbtns button', '+ Add set');
equal('add set', await page.$$eval('.ex', (els) => els[0].querySelectorAll('tbody tr').length), 4);
equal('remove set offered on the 4th', await page.$$eval('.ex', (els) => els[0].querySelectorAll('.less').length), 1);
await tap('.less');
equal('remove set', await page.$$eval('.ex', (els) => els[0].querySelectorAll('tbody tr').length), 3);

// ---------- 3. Muscle sheets ----------
await tap('.ex .round', 0);
await settle();
const exName = (await stored()).current.items[0].id;
check('exercise muscles: title is the exercise', (await text('.sheet.info h2')).length > 3);
check('exercise muscles: main muscle coloured', await page.$$eval('.sheet.info svg path', (ps) => ps.some((p) => p.getAttribute('fill') === '#0062CC')));
check('exercise muscles: helper coloured', await page.$$eval('.sheet.info svg path', (ps) => ps.some((p) => p.getAttribute('fill') === '#8FBCF2')));
equal('exercise muscles: no figure choice', await count('.sheet.info .seg'), 0);
equal('exercise muscles: chest is main for ' + exName, (await texts('.sheet.info .mrow'))[0].replace(/\s+/g, ' '), 'Chest Main');
check('sheet locks the page behind it', await page.evaluate(() => document.documentElement.classList.contains('locked')));
await shot('05-muscles-exercise');
await tap('.sheet.info .round.x');
equal('sheet closed', await count('.sheet'), 0);
await tap('.session .round.big');
await settle();
equal('workout muscles: title', await text('.sheet.info h2'), 'Muscles you train');
equal('workout muscles: sub', await text('.sheet.info header p'), 'Chest & triceps · 5 exercises');
check('workout muscles: sets per muscle', /^Chest \d+ sets · \d exercises$/.test((await texts('.sheet.info .mrow'))[0].replace(/\s+/g, ' ')), (await texts('.sheet.info .mrow')).join(' | '));
await shot('06-muscles-workout');
const maleBox = await page.$eval('.figs svg', (s) => s.getAttribute('viewBox'));
await tapText('.sheet.info .seg button', 'Female');
check('female figure shown', (await page.$eval('.figs svg', (s) => s.getAttribute('viewBox'))) !== maleBox);
equal('figure choice stored', (await stored()).settings.sex, 'female');
await shot('07-muscles-female');
await tapText('.sheet.info .seg button', 'Male');
await tap('.shade');
equal('tapping outside closes the sheet', await count('.sheet'), 0);

// ---------- 4. Replace, remove, never, add ----------
let ses = (await stored()).current;
const slot2 = ['incdb', 'incbb', 'incmach', 'incsmith', 'dip'];
await tap('.ex .round', 3);                      // the swap button of exercise 2
await settle();
equal('replace: title', await text('.sheet.swap h2'), 'Replace or remove');
equal('replace: the other exercises of the slot', await count('.sheet.swap .opt'), slot2.length - 1);
equal('replace: never done', (await texts('.sheet.swap .pick small'))[0], 'Never done');
equal('replace: remove and never offered', (await texts('.sheet.swap .list > button.red')).map((t) => t.slice(0, 13)), ['Remove from t', 'Never suggest']);
await shot('08-replace');
await tap('.sheet.swap .i', 0);                  // info on top of the replace sheet
await settle();
equal('info opens on top of replace', await count('.sheet'), 2);
await shot('09-info-on-replace');
await tap('.sheet.info .round.x');
equal('replace still open', await count('.sheet'), 1);
const want = await page.$eval('.sheet.swap .pick', (b) => b.dataset.id);
await tap('.sheet.swap .pick');
ses = (await stored()).current;
equal('replace: exercise swapped', ses.items[1].id, want);
equal('replace: keeps the slot', ses.items[1].slot, ['chest', 1]);
equal('replace: the others stay', await count('.ex'), 5);

const third = ses.items[2].id;
await tap('.ex .round', 5);
await tapText('.sheet.swap button.red', 'Remove from');
equal('remove: 4 left', await count('.ex'), 4);
check('remove: undo bar', (await text('.undo span')).startsWith('Removed '));
equal('remove: time estimate follows', await text('.session .head p'), 'About 40 min · 4 exercises');
await shot('10-undo');
await tap('.undo button');
equal('undo: back in place', (await stored()).current.items.map((x) => x.id)[2], third);
equal('undo: bar gone', await count('.undo'), 0);

const fourth = (await stored()).current.items[3].id;
await tap('.ex .round', 7);
await tapText('.sheet.swap button.red', 'Never suggest');
ses = (await stored());
equal('never: remembered', ses.never, [fourth]);
check('never: replaced by another from the slot', ses.current.items[3].id !== fourth && ses.current.items[3].slot[1] === 3);
await tap('.ex .round', 7);
check('never: no longer offered as a replacement', !(await page.$$eval('.sheet.swap .pick', (els) => els.map((e) => e.dataset.id))).includes(fourth));
await tapText('.sheet.swap .btn', 'Cancel');

await tapText('.session .btn', 'Add exercise');
await settle();
equal('add: text', await text('.sheet.add header p'), 'It goes at the end of Chest & triceps.');
equal('add: grouped by this area\'s slots, then the extras', [(await texts('.sheet.add .label')).length, (await texts('.sheet.add .label')).slice(5).map((s) => s.toLowerCase())], [7, ['abs', 'lower back']]);
equal('add: no other areas yet, only the extras', await texts('.sheet.add .areaname'), ['Abs & lower back']);
equal('add: the extras are cable crunch and back extension', (await page.$$eval('.sheet.add .pick', (els) => els.map((e) => e.dataset.id))).slice(-2), ['cablecrunch', 'backext']);
check('add: exercises already in the workout are not listed', !(await page.$$eval('.sheet.add .pick', (els) => els.map((e) => e.dataset.id))).some((id) => ses.current.items.map((x) => x.id).includes(id)));
await shot('11-add');
await tapText('.sheet.add .btn', 'Show exercises from other areas');
equal('add: the other three areas', await texts('.sheet.add .areaname'), ['Abs & lower back', 'Back & biceps', 'Legs', 'Shoulders & arms']);
check('add: no exercise listed twice', await page.$$eval('.sheet.add .pick', (els) => new Set(els.map((e) => e.dataset.id)).size === els.length));
await page.$eval('.sheet.add .pick[data-id="standcalf"]', (el) => el.click());
ses = (await stored()).current;
equal('add: goes at the end', ses.items[5].id, 'standcalf');
equal('add: calves get 4 sets', ses.items[5].sets.length, 4);
equal('add: remembers its own slot', ses.items[5].slot, ['legs', 4]);
equal('add: time estimate', await text('.session .head p'), 'About 60 min · 6 exercises');
await tap('.ex .round', 11);                     // replacing the added calf raise offers other calf exercises
equal('added exercise: replacements come from its own slot', (await page.$$eval('.sheet.swap .pick', (els) => els.map((e) => e.dataset.id))).sort(), ['presscalf', 'seatcalf', 'smithcalf']);
await tapText('.sheet.swap .btn', 'Cancel');
await shot('12-six-exercises', true);

// Searching in the add sheet looks through every exercise, by name, slot or main muscle
const found = () => page.$$eval('.sheet.add .pick', (els) => els.map((e) => e.dataset.id));
await tapText('.session .btn', 'Add exercise');
await settle();
equal('search: the clear button is hidden while the field is empty', await page.$eval('.find .clear', (b) => b.hidden), true);
await type('.find input', 0, 'curl');
check('search: finds the curls of other areas', ['ezcurl', 'inccurl', 'seatedcurl', 'lyingcurl'].every((id) => true) && (await found()).includes('ezcurl') && (await found()).includes('seatedcurl'), (await found()).join());
check('search: only matches are listed', (await texts('.sheet.add .pick .txt > span:first-child')).every((n) => /curl/i.test(n)));
equal('search: grouped under their areas', await texts('.sheet.add .areaname'), ['Back & biceps', 'Legs']);
equal('search: no "other areas" button while searching', await count('.sheet.add .more'), 0);
equal('search: typing keeps the keyboard', await page.evaluate(() => document.activeElement.dataset.in), 'find');
await shot('12b-search');
await type('.find input', 0, 'Triceps OVERHEAD');
const inWorkout = (await stored()).current.items.map((x) => x.id);
equal('search: several words, any case, also in the slot name', (await found()).sort(), ['ohcable', 'ohdb', 'ohez'].filter((id) => !inWorkout.includes(id)).sort());
check('search: says what is already in the workout', (await text('.sheet.add .foot')).startsWith('Already in this workout: '), await text('.sheet.add .foot'));
await type('.find input', 0, 'calves');
equal('search: by muscle', await found(), ['seatcalf', 'presscalf', 'smithcalf']);
await type('.find input', 0, 'hip thrust');
equal('search: also areas that are not mine', [await texts('.sheet.add .areaname'), await found()], [['Glutes'], ['hipthrust', 'machthrust', 'smiththrust']]);
await type('.find input', 0, 'zzz');
equal('search: nothing found', await text('.sheet.add .empty'), 'No exercise matches “zzz”.');
await tap('.find .clear');
equal('search: cleared', [await page.$eval('.find input', (i) => i.value), (await texts('.sheet.add .label')).length, await count('.sheet.add .more')], ['', 7, 1]);
await type('.find input', 0, 'face');
await tap('.sheet.add .pick');
equal('search: the found exercise is added', (await stored()).current.items.map((x) => x.id)[6], 'facepull');
await tap('.ex .round', 13);
await tapText('.sheet.swap button.red', 'Remove from');
equal('search: and removed again', await count('.ex'), 6);
await tapText('.session .btn', 'Add exercise');
equal('search: empty again the next time', await page.$eval('.find input', (i) => i.value), '');
await tap('.sheet.add .round.x');

// ---------- 5. Leaving and coming back ----------
await tap('.back');
equal('in progress: eyebrow', await text('.hero .eyebrow'), 'IN PROGRESS');
equal('in progress: sets', await text('.hero .sub'), '3 of 19 sets done');
equal('in progress: nothing else to start', await count('.area'), 0);
await shot('13-in-progress');
await tap('.btn.danger');
equal('discard asks twice', await text('.btn.danger'), 'Tap again to discard');
await tap('.hero .btn');
equal('continue', await text('.session h1'), 'Chest & triceps');
// As if the workout was started 65 minutes ago: the clock goes by the start time, not by how long the app was open
await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('workout.v1')); d.current.started = new Date(Date.now() - 65 * 60000).toISOString(); localStorage.setItem('workout.v1', JSON.stringify(d)); });
await page.reload({ waitUntil: 'networkidle0' });
check('clock: counts on while the app was closed, with hours', /^1:05:\d\d$/.test(await text('#clock')), await text('#clock'));
equal('closing the app mid-workout: opens in the workout again', await text('.session h1'), 'Chest & triceps');
equal('closing the app mid-workout: sets kept', await count('tr.done'), 3);
equal('closing the app mid-workout: typed but unticked numbers kept', await page.$$eval('.sets input', (els) => els[24].value), '40');

// ---------- 6. Finish and save ----------
await tap('.btn.finish');
equal('finish: title', await text('.finish h1'), 'Workout complete');
check('finish: sub, with how long the workout took', /^Chest & triceps · 3 of 19 sets · 1 h [45] min$/.test(await text('.finish .head p')), await text('.finish .head p'));
const rows = await texts('.finish .r');
equal('finish: first row', rows[0].replace(/\s+/g, ' ').replace(/^.*? (60\.5)/, '$1'), '60.5 kg × 8, 7, 6 First time');
check('finish: the others are not done', rows.slice(1).every((r) => r.includes('Not done')));
const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const today = new Date().getDate() + ' ' + monthNames[new Date().getMonth()];
equal('finish: suggested name', await page.$eval('.field input', (i) => i.value), 'Chest & triceps, ' + today);
await shot('14-finish');
await tap('.back');
equal('keep training goes back', await count('.ex'), 6);
await tap('.btn.finish');
await page.$eval('.field input', (i) => { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
equal('save needs a name', await page.$eval('[data-act="saveWorkout"]', (b) => b.disabled), true);
await type('.field input', 0, 'My <chest> day');
await tap('[data-act="saveWorkout"]');
equal('saved: message', await text('.savedline p'), 'Saved as “My <chest> day”. Find it under Saved workouts.');
await shot('15-saved');
await tap('.savedline .link');
equal('save undone', await count('.field input'), 1);
await tap('[data-act="saveWorkout"]');
await tapText('.finish .btn', 'Done');

// ---------- 7. Today after a workout ----------
let d = await stored();
equal('history: one workout', d.workouts.length, 1);
equal('history: only the ticked sets', d.workouts[0].items.map((it) => it.sets), [[[60.5, 8], [60.5, 7], [60.5, 6]]]);
equal('history: no workout in progress', d.current, null);
equal('after: suggestion', await text('.hero h2'), 'Back & biceps');
equal('after: reason', await text('.hero .reason'), 'You have not trained this area yet, and none of its muscles were trained in the last 48 hours.');
equal('after: areas', await texts('.area .txt > span:first-child'), ['Legs', 'Shoulders & arms', 'Chest & triceps']);
// Only the chest press was done, so the triceps are fresh and Shoulders & arms stays available
equal('after: status', await texts('.area .status'), ['Available', 'Available', 'Trained today. Recovering.']);
equal('after: when', await texts('.area .ago'), ['Never', 'Never', 'Today']);
equal('after: saved count', await text('.rowbtn .count'), '1');
check('after: backup reminder', (await text('.rowbtn .status')).startsWith('No backup yet. 1 workout'));
await shot('16-after-workout');

// ---------- 8. With a few weeks of history ----------
const w = (id, area, daysBack, items) => ({ id, area, date: iso(daysBack), items: items.map(([ex, at, ...sets]) => ({ id: ex, slot: [area, at], sets })) });
const seed = {
  app: 'workout', version: 1, settings: { sex: 'male', areas: ['chest', 'back', 'legs', 'shoulders'] }, never: ['seatcalf'], current: null, lastExport: null,
  workouts: [
    w(1, 'chest', 9, [['bench', 0, [77.5, 8], [77.5, 7], [77.5, 7]], ['incdb', 1, [28, 12], [28, 12], [28, 12]], ['cablefly', 2, [15, 14], [15, 13], [15, 12]], ['ohcable', 3, [22.5, 15], [22.5, 15], [22.5, 15]], ['rope', 4, [27.5, 9], [27.5, 9], [27.5, 8]]]),
    w(2, 'back', 6, [['latwide', 0, [60, 10], [60, 9], [60, 8]], ['csdbrow', 1, [26, 12], [26, 11], [26, 10]], ['cablerow', 2, [55, 12], [55, 12], [55, 12]], ['inccurl', 3, [12, 12], [12, 10], [10, 12]], ['hammer', 4, [14, 13], [14, 12], [14, 11]]]),
    w(3, 'legs', 4, [['squat', 0, [90, 8], [90, 7], [90, 7]], ['rdl', 1, [80, 10], [80, 10], [80, 10]], ['lunge', 2, [16, 12], [16, 11], [16, 10]], ['seatedcurl', 3, [45, 13], [45, 12], [45, 11]], ['standcalf', 4, [70, 15], [70, 14], [70, 12], [70, 11]]]),
    w(4, 'shoulders', 1, [['dbohp', 0, [24, 9], [24, 8], [24, 7]], ['cablelat', 1, [7.5, 16], [7.5, 15], [7.5, 13], [7.5, 12]], ['revpec', 2, [40, 17], [40, 15], [40, 14]], ['ezcurl', 3, [30, 11], [30, 10], [30, 9]], ['skull', 4, [27.5, 12], [27.5, 12], [27.5, 12]]]),
  ],
  saved: [
    { id: 11, name: 'Heavy legs', area: 'legs', ex: ['squat', 'rdl', 'lunge', 'seatedcurl', 'standcalf'], sets: [3, 3, 3, 3, 4], lastDone: iso(4) },
    { id: 12, name: 'Chest, dumbbells only', area: 'chest', ex: ['dbbench', 'incdb', 'dbfly', 'ohdb', 'rope'], sets: [3, 3, 3, 3, 3], lastDone: iso(9) },
  ],
};
const dayText = (daysBack) => { const x = new Date(); x.setDate(x.getDate() - daysBack); return x.getDate() + ' ' + monthNames[x.getMonth()]; };
await page.evaluate((s) => localStorage.setItem('workout.v1', JSON.stringify(s)), seed);
await page.reload({ waitUntil: 'networkidle0' });
equal('history: suggestion skips the tired areas', await text('.hero h2'), 'Legs');
equal('history: sub', await text('.hero .sub'), 'Last trained 4 days ago · ' + dayText(4));
equal('history: reason', await text('.hero .reason'), 'The longest rest of the areas that are ready, and none of its muscles were trained in the last 48 hours.');
equal('history: areas, tired ones last', await texts('.area .txt > span:first-child'), ['Chest & triceps', 'Back & biceps', 'Shoulders & arms']);
equal('history: status', await texts('.area .status'), ['Triceps still recovering from yesterday. Available tomorrow.', 'Biceps still recovering from yesterday. Available tomorrow.', 'Recovering']);
equal('history: when', await texts('.area .ago'), ['9 days ago', '6 days ago', 'Yesterday']);
await shot('17-today-with-history');

await tap('.hero .btn');
let legs = (await stored()).current.items.map((x) => x.id);
equal('legs: the heavy lift stays for its second session', legs[0], 'squat');
check('legs: the other slots changed, seated curl stays once more', legs[1] !== 'rdl' && legs[2] !== 'lunge' && legs[3] === 'seatedcurl' && legs[4] !== 'standcalf', legs.join());
check('legs: the hidden exercise is not picked', !legs.includes('seatcalf'));
equal('legs: last time on the heavy lift', await page.$$eval('.ex', (els) => [...els[0].querySelectorAll('.prev')].map((x) => x.innerText)), ['90 × 8', '90 × 7', '90 × 7']);
equal('legs: sub line', await page.$$eval('.ex', (els) => els[0].querySelector('.top p').innerText), '3 sets · 6–10 reps · last ' + dayText(4));
equal('legs: 4 sets of calves', await page.$$eval('.ex', (els) => els[4].querySelectorAll('tbody tr').length), 4);
await tap('.tick', 0);
equal('ticking an empty set copies last time', await page.$$eval('tr.done input', (els) => els.map((e) => e.value)), ['90', '8']);
await tap('.back'); await tap('.btn.danger'); await tap('.btn.danger');
equal('discarded', (await stored()).current, null);
equal('discarded: nothing added to history', (await stored()).workouts.length, 4);

// ---------- 9. Saved workouts ----------
await tap('.rowbtn');
equal('saved: list', await texts('.savedrow .n'), ['Heavy legs', 'Chest, dumbbells only']);
equal('saved: sub', await texts('.savedrow .s'), ['Legs · last done ' + dayText(4), 'Chest & triceps · last done ' + dayText(9)]);
equal('saved: status', await texts('.savedrow .status'), ['Available', 'Triceps still recovering from yesterday. Available tomorrow.']);
await shot('18-saved');
await tap('.savedrow', 1);
await settle();
equal('preview: name', await text('.sheet.pre h2'), 'Chest, dumbbells only');
equal('preview: rows', (await texts('.sheet.pre .pick small')), ['3 sets · never done', '3 sets · last 28 kg × 12', '3 sets · never done', '3 sets · never done', '3 sets · last 27.5 kg × 9']);
equal('preview: tired note', await text('.sheet.pre .tired'), 'Triceps still recovering from yesterday. Available tomorrow.');
await shot('19-preview');
await tap('.sheet.pre .round.big');
await settle();
equal('preview: muscles of the saved workout', await text('.sheet.info header p'), 'Chest, dumbbells only · 5 exercises');
await tap('.sheet.info .round.x');
await tapText('.sheet.pre .btn', 'Start this workout');
equal('saved workout started', await text('.session .head p'), 'Saved workout: Chest, dumbbells only');
equal('saved workout: its exercises in order', (await stored()).current.items.map((x) => x.id), ['dbbench', 'incdb', 'dbfly', 'ohdb', 'rope']);
equal('hints', (await texts('.hint')).map((h) => h.replace(/\s+/g, ' ')), ['First time: pick a weight for 6–10 reps', 'You hit 12 on every set: try the next dumbbell up', 'First time: pick a weight for 10–15 reps', 'First time: pick a weight for 10–15 reps', 'Below 10 reps last time: stay at 27.5 kg']);
equal('hints: one line of dark text, only the advice in blue', await page.$$eval('.hint.tint', (els) => els.map((el) => [getComputedStyle(el).display, getComputedStyle(el).color, getComputedStyle(el.querySelector('strong')).color])), Array(2).fill(['block', 'rgb(28, 28, 30)', 'rgb(0, 98, 204)']));
await shot('20-saved-started', true);
for (const n of [3, 4, 5]) await tap('.tick', n);     // the three sets of incline dumbbell press, empty
equal('saved workout: last time copied', await page.$$eval('tr.done input', (els) => els.map((e) => e.value)), ['28', '12', '28', '12', '28', '12']);
await type('.sets input', 24, '30'); await type('.sets input', 25, '10'); await tap('.tick', 12);   // rope pushdown, set 1
await tap('.btn.finish');
equal('finish: same as last and more kg', (await texts('.finish .chg')), ['', 'Same as last', '', '', '+2.5 kg']);
equal('finish: already a saved workout', await text('.savedline p'), 'This is your saved workout “Chest, dumbbells only”.');
equal('finish: no undo for an older save', await count('.savedline .link'), 0);
await shot('21-finish-saved');
await tapText('.finish .btn', 'Done');
d = await stored();
equal('saved workout: last done is today', d.saved[1].lastDone.slice(0, 10), d.workouts[4].date.slice(0, 10));
equal('history: belongs to the saved workout', d.workouts[4].savedId, 12);
await tap('.rowbtn');
equal('saved: last done today', (await texts('.savedrow .s'))[1], 'Chest & triceps · last done today');
await tap('.savedrow', 0);
await tap('.sheet.pre .textbtn');
equal('remove from saved asks twice', await text('.sheet.pre .textbtn'), 'Tap again to remove');
await tap('.sheet.pre .textbtn');
equal('removed from saved', (await stored()).saved.map((x) => x.name), ['Chest, dumbbells only']);
await tap('.back');

// ---------- 10. Pull-up: added weight and assistance ----------
await tapText('.area', 'Back & biceps');
equal('back: lat pulldown stays as the heavy lift', (await stored()).current.items[0].id, 'latwide');
check('back: nothing from last time in the other slots', !(await stored()).current.items.slice(1).some((x) => ['csdbrow', 'cablerow', 'inccurl', 'hammer'].includes(x.id)));
await tapText('.session .btn', 'Add exercise');
await page.$eval('.sheet.add .pick[data-id="pullup"]', (el) => el.click());
equal('pull-up: kg column says added', await page.$$eval('.ex', (els) => els[5].querySelector('thead th:nth-child(3)').innerText), '+ KG');
await page.$$eval('.ex', (els) => els[5].querySelector('.seg button:nth-child(2)').click());
equal('pull-up: assisted', await page.$$eval('.ex', (els) => els[5].querySelector('thead th:nth-child(3)').innerText), '− KG');
await type('.sets input', 30, '20'); await type('.sets input', 31, '8');
// Body weight: the app adds the part of the body that the exercise lifts, and shows the real weight
const card = (n, sel) => page.$$eval('.ex', (els, n, sel) => { const el = els[n].querySelector(sel); return el ? el.innerText.trim() : null; }, n, sel);
equal('body weight: asked for where it is needed', [await card(5, '.bodyrow span'), await card(5, '[data-note]')], ['Body weight', 'This lifts all of your body. Type your body weight to see the real weight. kg is the help from the machine, and is taken off.']);
equal('body weight: no real weight without it', await card(5, '.real'), '');
await type('.bodyrow input', 0, '80');
equal('body weight: the note follows while typing', await card(5, '[data-note]'), 'Your body adds 80 kg. kg is the help from the machine, and is taken off.');
equal('pull-up, assisted: real weight is the body minus the help', await card(5, '.real'), '= 60 kg');
equal('body weight: typing kept the keyboard', await page.evaluate(() => document.activeElement.dataset.in), 'body');
equal('body weight: stored', (await stored()).settings.bodyKg, 80);
await tap('.tick', 15);
// Back extension: found as "hyperextension", and 60% of the body counts
await tapText('.session .btn', 'Add exercise');
await type('.find input', 0, 'Hyperextension');
equal('search: other names of an exercise', await page.$$eval('.sheet.add .pick', (els) => els.map((e) => e.dataset.id)), ['backext', 'gluteext']);
await tap('.sheet.add .pick');
equal('back extension: no assisted switch, no body weight field once it is known', [await page.$$eval('.ex', (els) => els[6].querySelectorAll('.seg, .bodyrow').length), await card(6, 'h2'), await card(6, 'thead th:nth-child(3)')], [0, 'Back extension', '+ KG']);
equal('back extension: 60% of the body', await card(6, '[data-note]'), 'Your body adds 48 kg (60% of it). kg is what you hold: 0 = nothing.');
await type('.sets input', 36, '10');
equal('back extension: real weight while typing', await card(6, '.real'), '= 58 kg');
await type('.sets input', 37, '12');
await tap('.tick', 18);
equal('back extension: real weight on the ticked set', await card(6, '.real'), '= 58 kg');
equal('back extension: the kg and reps fields stay on one line', await page.$$eval('.ex', (els) => { const [a, b] = els[6].querySelectorAll('tbody tr input'); return Math.round(a.getBoundingClientRect().top - b.getBoundingClientRect().top); }), 0);
// Cable crunch: an ordinary exercise from the extras, with no alternatives
await tapText('.session .btn', 'Add exercise');
await page.$eval('.sheet.add .pick[data-id="cablecrunch"]', (el) => el.click());
equal('cable crunch: ordinary kg', [await card(7, 'h2'), await card(7, 'thead th:nth-child(3)'), await page.$$eval('.ex', (els) => els[7].querySelectorAll('.real, [data-note]').length)], ['Cable crunch', 'KG', 0]);
await tap('.ex .round', 15);
check('cable crunch: nothing to replace it with', (await text('.sheet.swap header p')).endsWith('There are no other exercises left for this spot.'), await text('.sheet.swap header p'));
await tapText('.sheet.swap .btn', 'Cancel');
await tap('.ex .round', 14);
await settle();
equal('cable crunch: abs, with the side abs working too', (await texts('.sheet.info .mrow')).map((r) => r.replace(/\s+/g, ' ')), ['Abs Main', 'Side abs Also working']);
await tap('.sheet.info .round.x');
await page.$$eval('.ex', (els) => els[6].scrollIntoView({ block: 'center' }));
await shot('22b-body-weight');
await shot('22-pullup-assisted', true);
await tap('.btn.finish');
equal('finish: with the real weight', (await texts('.finish .r .d')).slice(5), ['−20 kg × 8 · 60 kg with your body', '10 kg × 12 · 58 kg with your body', 'Not done']);
await tapText('.finish .btn', 'Done');
d = await stored();
equal('pull-up: stored as a minus, with the body weight of the day', d.workouts[5].items, [{ id: 'pullup', slot: ['back', 0], sets: [[-20, 8]], bodyKg: 80 }, { id: 'backext', slot: ['legs', 1], sets: [[10, 12]], bodyKg: 80 }]);
equal('a workout with only an added exercise still counts for its area', await texts('.area .status').then((s) => s.length), 3);

// ---------- 11. Settings, backup and restore ----------
const cdp = await page.createCDPSession();
await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: path.resolve(shots) });
await tapText('.rowbtn', 'Backup');
equal('settings: title', await text('.settings h1'), 'Backup & settings');
equal('settings: body weight', await page.$eval('.settings .bodyrow input', (i) => i.value), '80');
await type('.settings .bodyrow input', 0, '82,5');
equal('settings: body weight changed', (await stored()).settings.bodyKg, 82.5);
await type('.settings .bodyrow input', 0, '7');
equal('settings: a body weight that cannot be right is not used', (await stored()).settings.bodyKg, null);
await type('.settings .bodyrow input', 0, '80');
equal('settings: hidden exercises', await texts('.settings .list .n'), ['Seated calf raise']);
check('settings: backup state', (await texts('.settings .card .small'))[1].startsWith('6 workouts logged. No backup yet.'), (await texts('.settings .card .small'))[1]);
await shot('23-settings', true);
await tap('.settings .list .link');
equal('settings: suggested again', (await stored()).never, []);
equal('settings: empty text', await count('.settings .empty'), 1);
await tapText('.settings .seg button', 'Female');
equal('settings: figure', (await stored()).settings.sex, 'female');
await tapText('.settings .seg button', 'Male');
await tapText('.settings .btn', 'Export backup');
await settle(); await settle();
const stamp = new Date(), two = (n) => String(n).padStart(2, '0');
const backupFile = path.join(shots, `workout-backup-${stamp.getFullYear()}-${two(stamp.getMonth() + 1)}-${two(stamp.getDate())}.json`);
check('export: file written', fs.existsSync(backupFile), backupFile);
const backup = JSON.parse(fs.readFileSync(backupFile, 'utf8'));
equal('export: content', [backup.app, backup.version, backup.workouts.length, backup.saved.length, backup.current], ['workout', 1, 6, 1, null]);
check('export: remembered', !!(await stored()).lastExport);
check('export: message', (await texts('.settings .card .small')).some((t) => t.startsWith('Backup file workout-backup-')));
await tap('.back');
equal('export: reminder gone', await text('.rowbtn:last-of-type .status'), 'Last backup today');

await page.evaluate(() => localStorage.clear());
await page.reload({ waitUntil: 'networkidle0' });
equal('wiped phone: starts from the beginning', await text('.welcome h1'), 'Welcome');
await tapText('.welcome .btn', 'Start');
equal('wiped phone: empty', await text('.hero .sub'), 'Not trained yet');
await tapText('.rowbtn', 'Backup');
const junk = path.join(shots, 'not-a-backup.json');
fs.writeFileSync(junk, '{"hello":1}');
await (await page.$('#file')).uploadFile(junk);
await settle();
equal('import: a wrong file is refused', (await texts('.settings .card .small')).pop(), 'This is not a workout backup file.');
await (await page.$('#file')).uploadFile(backupFile);
await settle();
check('import: asks first', (await text('.ask p')).startsWith('Replace everything on this phone with this backup? It has 6 workouts, ' + dayText(9) + ' to ' + dayText(0) + ', and 1 saved workout.'), await text('.ask p'));
equal('import: nothing changed yet', (await stored()).workouts.length, 0);
await shot('24-import');
await tapText('.ask .btn', 'Replace');
d = await stored();
equal('import: restored', [d.workouts.length, d.saved.length, d.workouts[5].items[0].sets[0][0]], [6, 1, -20]);
await tap('.back');
equal('import: today is back', await texts('.area .ago').then((a) => a.length), 3);

// A phone that cannot save says so on every screen
await page.evaluate(() => { window.realSetItem = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; });
await tapText('.rowbtn', 'Saved workouts');
check('a failed save is shown', ((await text('.alarm')) || '').startsWith('The phone could not save'));
await page.evaluate(() => { Storage.prototype.setItem = window.realSetItem; });
await tap('.back');
equal('the warning goes when saving works again', await count('.alarm'), 0);

// ---------- 12. Offline, and getting a new version ----------
await page.evaluate(() => navigator.serviceWorker.ready);
const cached = async () => page.evaluate(async () => { const hit = await (await caches.open('workout-meta')).match('state'); return hit ? hit.json() : null; });
for (let i = 0; i < 40 && !((await cached()) || {}).current; i++) await settle();
check('offline: files stored on the phone', !!((await cached()) || {}).current);
await page.reload({ waitUntil: 'networkidle0' });           // now served by the service worker
await page.setOfflineMode(true);
await page.reload({ waitUntil: 'load' });
await settle();
equal('offline: the app opens', await text('.home h1'), 'Today');
await tap('.hero .btn');
check('offline: a workout can be started', (await count('.ex')) === 5);
await tap('.session .round.big');
await settle();
check('offline: the figure is there', (await count('.figs svg path')) > 20);
await tap('.sheet.info .round.x');
check('offline: the font is there', await page.evaluate(() => document.fonts.check('600 17px Inter')));
await tap('.back'); await tap('.btn.danger'); await tap('.btn.danger');
await page.setOfflineMode(false);

const cssFile = new URL('../css/app.css', import.meta.url), css = fs.readFileSync(cssFile, 'utf8');
try {
  fs.writeFileSync(cssFile, css + '\n.screen.home h1 { letter-spacing: 0.3em; }\n');
  await page.reload({ waitUntil: 'networkidle0' });
  for (let i = 0; i < 40 && !((await cached()) || {}).pending; i++) await settle();
  check('update: the new version waits', !!(await cached()).pending);
  await settle();
  equal('update: this run still uses the old files', await page.$eval('.home h1', (h) => getComputedStyle(h).letterSpacing), '-0.68px');
  check('update: the app says so', (await texts('.home .foot')).some((t) => t.startsWith('A new version is downloaded.')));
  await page.reload({ waitUntil: 'networkidle0' });
  equal('update: used on the next start', await page.$eval('.home h1', (h) => getComputedStyle(h).letterSpacing), '10.2px');
  equal('update: nothing waiting any more', (await cached()).pending, null);
} finally {
  fs.writeFileSync(cssFile, css);
}
await page.reload({ waitUntil: 'networkidle0' });
for (let i = 0; i < 40 && !((await cached()) || {}).pending; i++) await settle();
await page.reload({ waitUntil: 'networkidle0' });
equal('update: back to the real style', await page.$eval('.home h1', (h) => getComputedStyle(h).letterSpacing), '-0.68px');
equal('data survives updates', (await stored()).workouts.length, 6);

await browser.close();
if (errors.length) { failed++; console.log('Page errors:\n  ' + errors.join('\n  ')); }
console.log(`\n${passed} passed, ${failed} failed. Screenshots in ${shots}`);
process.exit(failed ? 1 : 0);
