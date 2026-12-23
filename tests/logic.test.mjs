// Run with:  node --test tests/
// Checks the rules in js/logic.js against EXERCISES.md and the data in data/exercises.json.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rules, daysAgo, clockText, durationText } from '../js/logic.js';

const root = new URL('..', import.meta.url);
const db = JSON.parse(fs.readFileSync(new URL('data/exercises.json', root), 'utf8'));
const L = rules(db), EX = db.exercises, AREAS = db.areas;
const MINE = ['chest', 'back', 'legs', 'shoulders'];

// A repeatable random number source
const seeded = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
// 18:00 on a day counted from 1 December 2026
const at = (dayOfMonth, hour = 18) => new Date(2026, 11, dayOfMonth, hour).toISOString();
// Train a generated session of an area on a given day, with every set done at 50 kg x 10
const train = (workouts, area, dayOfMonth, random = seeded(dayOfMonth)) => {
  const picks = L.generate(area, workouts, [], random);
  workouts.push({ id: workouts.length + 1, area, date: at(dayOfMonth), items: picks.map((p) => ({ id: p.id, slot: p.slot, sets: Array.from({ length: p.sets }, () => [50, 10]) })) });
  return picks;
};

test('data: every slot exercise exists, and every muscle has a name', () => {
  for (const [a, area] of Object.entries(AREAS)) {
    for (const m of area.main) assert.ok(db.muscles[m], a + ' main muscle ' + m);
    for (const s of area.slots) for (const id of s.exercises) assert.ok(EX[id], a + ' / ' + s.name + ' / ' + id);
    if (area.extra) continue;                       // a group of exercises to add by hand, not a training area
    assert.equal(area.slots.length, 5, a + ' has 5 slots');
    assert.equal(area.slots[0].stay, 3, a + ' keeps its heavy lift for 3 sessions');
    for (const m of area.main) assert.ok(db.muscles[m], a + ' main muscle ' + m);
    for (const s of area.slots) for (const id of s.exercises) assert.ok(EX[id], a + ' / ' + s.name + ' / ' + id);
  }
  for (const [id, e] of Object.entries(EX)) {
    for (const m of [...e.main, ...e.helps]) assert.ok(db.muscles[m], id + ' muscle ' + m);
    assert.equal(L.range(id).length, 2, id + ' has a rep range');
    assert.ok(Object.values(AREAS).some((a) => a.slots.some((s) => s.exercises.includes(id))), id + ' is in a slot');
  }
  assert.equal(Object.keys(EX).length, 83);
});

test('data: extras, and exercises that lift part of the body', () => {
  assert.deepEqual(Object.keys(AREAS).filter((a) => AREAS[a].extra), ['core']);
  assert.deepEqual(AREAS.core.slots.map((s) => s.exercises), [['cablecrunch'], ['backext']]);
  assert.deepEqual([EX.cablecrunch.main, EX.cablecrunch.helps], [['abs'], ['obliques']]);
  // The share of the body weight that is lifted: head, trunk and arms are about 60% of the body (de Leva 1996)
  assert.deepEqual(Object.entries(EX).filter(([, e]) => e.body).map(([id, e]) => id + ' ' + e.body).sort(), ['backext 0.6', 'dip 1', 'gluteext 0.6', 'pullup 1']);
  assert.ok(EX.backext.also.includes('hyperextension'));
  // They are never part of a generated session of another area, and legs keep the back extension as a hip hinge
  assert.ok(AREAS.legs.slots[1].exercises.includes('backext'));
  for (const a of MINE) assert.ok(!AREAS[a].slots.some((s) => s.exercises.includes('cablecrunch')));
  assert.deepEqual(L.slotOf('cablecrunch', 'chest', undefined, MINE), ['core', 0]);
  assert.deepEqual(L.slotOf('backext', 'back', undefined, MINE), ['legs', 1]);
});

test('data: 4 sets for side shoulders and calves, 3 for everything else', () => {
  for (const a of MINE) for (const s of AREAS[a].slots) assert.equal(s.sets, ['Side shoulders', 'Calves'].includes(s.name) ? 4 : 3, s.name);
});

test('data: every muscle of every exercise is drawn in the figure', () => {
  for (const sex of ['male', 'female']) {
    const drawn = new Set();
    for (const view of ['front', 'back']) {
      const svg = fs.readFileSync(new URL(`assets/muscle-figure/${sex}-${view}.svg`, root), 'utf8');
      for (const m of svg.matchAll(/data-muscle="([^"]+)"/g)) drawn.add(m[1]);
    }
    for (const [id, e] of Object.entries(EX)) for (const m of [...e.main, ...e.helps]) assert.ok(drawn.has(m), `${sex} figure lacks ${m} (${id})`);
  }
});

test('days are calendar days', () => {
  assert.equal(daysAgo(new Date(2026, 11, 20, 23, 30), new Date(2026, 11, 21, 0, 30)), 1);
  assert.equal(daysAgo(new Date(2026, 11, 21, 6), new Date(2026, 11, 21, 22)), 0);
  assert.equal(daysAgo(new Date(2026, 2, 27, 18), new Date(2026, 3, 5, 7)), 9, 'across the clock change');
});

test('suggestion: with no history it follows the order of the area list', () => {
  const s = L.suggest(MINE, [], at(1));
  assert.equal(s.pick, 'chest');
  assert.deepEqual(s.others, ['back', 'legs', 'shoulders']);
  assert.equal(s.allTired, false);
  assert.equal(s.days.chest, null);
});

test('still tired: the EXERCISES.md example (chest on Monday)', () => {
  const w = [];
  train(w, 'chest', 7);                                   // Monday 7 December
  const tue = L.suggest(MINE, w, at(8, 7));
  assert.equal(tue.tired.chest, 'Recovering');
  assert.equal(tue.tired.shoulders, 'Triceps still recovering from yesterday. Available tomorrow.');
  assert.equal(tue.tired.back, '');
  assert.equal(tue.tired.legs, '');
  assert.equal(tue.pick, 'back');
  const sameDay = L.suggest(MINE, w, at(7, 22));
  assert.equal(sameDay.tired.chest, 'Trained today. Recovering.');
  assert.equal(sameDay.tired.shoulders, 'Triceps still recovering from today. Available in 2 days.');
  const wed = L.suggest(MINE, w, at(9, 7));
  assert.equal(wed.tired.shoulders, '', 'ready again two days later, also early in the morning');
  assert.equal(wed.tired.chest, '');
});

test('still tired: back blocks shoulders through the biceps, shoulders block chest and back, legs block nothing', () => {
  let w = []; train(w, 'back', 7);
  assert.match(L.tired('shoulders', w, at(8)), /^Biceps still recovering/);
  assert.equal(L.tired('chest', w, at(8)), '');
  w = []; train(w, 'shoulders', 7);
  assert.match(L.tired('chest', w, at(8)), /^Triceps still recovering/);
  assert.match(L.tired('back', w, at(8)), /^Biceps still recovering/);
  assert.equal(L.tired('legs', w, at(8)), '');
  w = []; train(w, 'legs', 7);
  for (const a of ['chest', 'back', 'shoulders']) assert.equal(L.tired(a, w, at(8)), '');
});

test('still tired: an exercise added from another area counts too', () => {
  const w = []; train(w, 'chest', 7);
  w[0].items.push({ id: 'standcalf', slot: ['legs', 4], sets: [[70, 12]] });
  assert.equal(L.tired('legs', w, at(8)), 'Calves still recovering from yesterday. Available tomorrow.');
});

test('suggestion: the longest rest of the areas that are ready', () => {
  const w = [];
  train(w, 'chest', 1); train(w, 'back', 4); train(w, 'legs', 6); train(w, 'shoulders', 9);
  const s = L.suggest(MINE, w, at(10));                   // shoulders yesterday: chest and back are blocked
  assert.equal(s.pick, 'legs');
  assert.equal(s.longestOfAll, false);
  assert.deepEqual(s.others, ['chest', 'back', 'shoulders'], 'tired ones last, each group longest rest first');
  assert.equal(s.days.legs, 4);
  const later = L.suggest(MINE, w, at(11));
  assert.equal(later.pick, 'chest');
  assert.equal(later.longestOfAll, true);
});

test('suggestion: when everything is tired it still suggests the longest rested', () => {
  const w = [];
  w.push({ id: 8, area: 'legs', date: at(9, 8), items: [{ id: 'squat', slot: ['legs', 0], sets: [[90, 8]] }] });
  train(w, 'shoulders', 9);
  w.push({ id: 9, area: 'chest', date: at(9, 20), items: [{ id: 'bench', slot: ['chest', 0], sets: [[60, 8]] }] });
  w.push({ id: 10, area: 'back', date: at(9, 21), items: [{ id: 'latwide', slot: ['back', 0], sets: [[60, 8]] }] });
  const s = L.suggest(MINE, w, at(10));
  assert.equal(s.allTired, true);
  assert.equal(s.pick, 'legs');
});

test('session: one exercise per slot in slot order, with the default sets', () => {
  for (const a of MINE) for (let seed = 1; seed <= 50; seed++) {
    const picks = L.generate(a, [], [], seeded(seed));
    assert.equal(picks.length, 5);
    picks.forEach((p, i) => {
      assert.ok(AREAS[a].slots[i].exercises.includes(p.id));
      assert.deepEqual(p.slot, [a, i]);
      assert.equal(p.sets, AREAS[a].slots[i].sets);
    });
    assert.equal(new Set(picks.map((p) => p.id)).size, 5, 'no exercise twice');
  }
});

test('session: every exercise can come up', () => {
  for (const a of MINE) {
    const seen = new Set(), w = [];
    for (let d = 1; d <= 200; d++) train(w, a, 1, seeded(d * 7)).forEach((p) => seen.add(p.id));
    for (const s of AREAS[a].slots) for (const id of s.exercises) assert.ok(seen.has(id), a + ' never picks ' + id);
  }
});

test('session: the heavy lift stays for 3 sessions, then changes; the other slots change every time', () => {
  for (const a of MINE) {
    const w = [], runs = [];
    for (let n = 0; n < 12; n++) {
      const picks = train(w, a, 1, seeded(n * 31 + 5));
      runs.push(picks);
      if (!n) continue;
      const prev = runs[n - 1];
      assert.equal(picks[0].id === prev[0].id, n % 3 !== 0, `${a} session ${n + 1}: heavy lift`);
      for (let i = 1; i < 5; i++) if (!(a === 'legs' && i === 3)) assert.notEqual(picks[i].id, prev[i].id, `${a} session ${n + 1} slot ${i + 1}`);
    }
  }
});

test('session: seated leg curl comes up twice as often as lying leg curl', () => {
  const w = [];
  for (let n = 0; n < 30; n++) train(w, 'legs', 1, seeded(n + 3));
  const curls = w.map((x) => x.items[3].id);
  assert.equal(curls.filter((id) => id === 'seatedcurl').length, 20);
  assert.equal(curls.filter((id) => id === 'lyingcurl').length, 10);
  assert.ok(!curls.join().includes('lyingcurl,lyingcurl'));
});

test('session: back slot 3 is never the same movement as slot 2', () => {
  const w = [];
  let rows = 0;
  for (let n = 0; n < 300; n++) {
    const picks = train(w, 'back', 1, seeded(n * 13 + 1));
    const a = EX[picks[1].id].move, b = EX[picks[2].id].move;
    if (b) { rows++; assert.notEqual(a, b, picks[1].id + ' then ' + picks[2].id); }
  }
  assert.ok(rows > 20, 'the rows in slot 3 still come up');
});

test('session: Shoulders & arms avoids the arm exercises of the latest chest and back sessions', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const w = [], random = seeded(seed);
    const chest = train(w, 'chest', 1, random), back = train(w, 'back', 3, random);
    const used = new Set([...chest, ...back].map((p) => p.id));
    const picks = L.generate('shoulders', w, [], random);
    for (const p of picks) assert.ok(!used.has(p.id), p.id + ' was used in the latest chest or back session');
  }
});

test('session: "never suggest again" is respected, and an emptied slot is left out', () => {
  const never = ['bench', 'dbbench', 'machpress', 'seatedcurl', 'lyingcurl'];
  for (let seed = 1; seed <= 50; seed++) {
    const chest = L.generate('chest', [], never, seeded(seed));
    assert.equal(chest[0].id, 'smithbench');
    const legs = L.generate('legs', [], never, seeded(seed));
    assert.equal(legs.length, 4);
    assert.ok(legs.every((p) => !never.includes(p.id)));
  }
});

test('session: a hidden heavy lift is replaced straight away', () => {
  const w = []; train(w, 'chest', 1);
  const first = w[0].items[0].id;
  assert.notEqual(L.generate('chest', w, [first], seeded(4))[0].id, first);
});

test('rotation: three sessions a week brings every area round about every 9 days', () => {
  const w = [], gaps = [];
  for (let week = 0; week < 12; week++) for (const offset of [0, 2, 4]) {       // Monday, Wednesday, Friday
    const dayOfMonth = 1 + week * 7 + offset, now = at(dayOfMonth, 17);
    const s = L.suggest(MINE, w, now);
    assert.equal(s.tired[s.pick], '', 'never suggests a tired area on a Mon/Wed/Fri rhythm');
    if (s.days[s.pick] != null) gaps.push(s.days[s.pick]);
    train(w, s.pick, dayOfMonth);
  }
  const average = gaps.reduce((t, g) => t + g, 0) / gaps.length;
  assert.ok(average > 8.5 && average < 10, 'average gap ' + average);
  for (const a of MINE) assert.equal(w.filter((x) => x.area === a).length, 9);
});

test('slot of an exercise: same position first, then this area, then another area', () => {
  assert.deepEqual(L.slotOf('ezcurl', 'shoulders', 3, MINE), ['shoulders', 3]);
  assert.deepEqual(L.slotOf('ezcurl', 'back', 4, MINE), ['back', 4]);
  assert.deepEqual(L.slotOf('ezcurl', 'back', 0, MINE), ['back', 4]);
  assert.deepEqual(L.slotOf('standcalf', 'chest', undefined, MINE), ['legs', 4]);
  assert.deepEqual(L.slotOf('hipthrust', 'chest', undefined, MINE), ['glutes', 0]);
});

test('progression hint (double progression)', () => {
  const sets = (...s) => ({ sets: s });
  assert.deepEqual(L.hint('straightarm'), { text: 'First time: pick a weight for 10–15 reps', bold: '', blue: false });
  assert.deepEqual(L.hint('cablerow', sets([55, 12], [55, 12], [55, 12])), { text: 'You hit 12 on every set:', bold: 'try 57.5 kg', blue: true });
  assert.equal(L.hint('cablerow', sets([55, 12], [55, 12], [55, 11])), null);
  assert.equal(L.hint('cablerow', sets([55, 12], [57.5, 12], [55, 12])), null, 'mixed weights: no hint');
  assert.equal(L.hint('incdb', sets([28, 12], [28, 13], [28, 12])).bold, 'try the next dumbbell up');
  assert.deepEqual(L.hint('bench', sets([60, 6], [60, 5], [60, 5])), { text: 'Below 6 reps last time:', bold: 'stay at 60 kg', blue: true });
  assert.equal(L.hint('bench', sets([60, 8], [60, 6], [60, 5])), null, 'one set below the range is fine');
  assert.equal(L.hint('pullup', sets([-20, 10], [-20, 10], [-20, 10])).bold, 'try −17.5 kg');
  assert.equal(L.hint('bss', sets([18, 12], [18, 12], [18, 12])).text, 'You hit 12 on every set:');
});

test('finish: comparison with last time', () => {
  const last = { sets: [[60, 10], [60, 9], [60, 8]] };
  assert.deepEqual(L.compare([[60, 10], [60, 10], [60, 9]], last), { text: '+2 reps', up: true });
  assert.deepEqual(L.compare([[60, 10], [60, 9], [60, 9]], last), { text: '+1 rep', up: true });
  assert.deepEqual(L.compare([[62.5, 8], [62.5, 7], [62.5, 6]], last), { text: '+2.5 kg', up: true });
  assert.deepEqual(L.compare([[60, 10], [60, 9], [60, 7]], last), { text: '−1 rep', up: false });
  assert.deepEqual(L.compare([[57.5, 12], [57.5, 12], [57.5, 12]], last), { text: '−2.5 kg', up: false });
  assert.deepEqual(L.compare([[60, 10], [60, 9], [60, 8]], last), { text: 'Same as last', up: false });
  assert.deepEqual(L.compare([[60, 10], [60, 9], [60, 8], [60, 8]], last), { text: 'Same as last', up: false }, 'an extra set has nothing to compare with');
  assert.deepEqual(L.compare([[20, 14]], undefined), { text: 'First time', up: false });
  assert.deepEqual(L.compare([], last), { text: '', up: false });
  assert.deepEqual(L.compare([[-15, 8]], { sets: [[-20, 8]] }), { text: '+5 kg', up: true }, 'less help on an assisted pull-up is progress');
});

test('muscles of a workout: sets per main muscle, and the ones that also work', () => {
  const m = L.muscles(['latwide', 'csdbrow', 'cablerow', 'straightarm', 'inccurl'].map((id) => ({ id, sets: 3 })));
  assert.deepEqual(m.main, ['lats', 'upperBack', 'biceps']);
  assert.deepEqual(m.count.lats, { sets: 12, exercises: 4 });
  assert.deepEqual(m.count.upperBack, { sets: 6, exercises: 2 });
  assert.deepEqual(m.count.biceps, { sets: 3, exercises: 1 });
  assert.deepEqual(m.helps, ['rearDelt', 'triceps', 'forearms']);
});

test('the clock of a workout, and its length in words', () => {
  const s = 1000, min = 60 * s, h = 60 * min;
  assert.deepEqual([0, 7 * s, 59 * s, min, 23 * min + 41 * s, 59 * min + 59 * s + 999].map(clockText), ['0:00', '0:07', '0:59', '1:00', '23:41', '59:59']);
  assert.deepEqual([h, h + 5 * min + 9 * s, 21 * h + 14 * min + 5 * s].map(clockText), ['1:00:00', '1:05:09', '21:14:05']);
  assert.equal(clockText(-5000), '0:00', 'a clock that was set back does not show a minus');
  assert.deepEqual([0, 20 * s, 52 * min, 59 * min + 40 * s, h, h + 5 * min, 2 * h + 30 * min].map(durationText), ['1 min', '1 min', '52 min', '1 h', '1 h', '1 h 5 min', '2 h 30 min']);
});

test('last time: the newest numbers win', () => {
  const w = [
    { id: 1, area: 'chest', date: at(1), items: [{ id: 'bench', slot: ['chest', 0], sets: [[60, 8]] }] },
    { id: 2, area: 'chest', date: at(9), items: [{ id: 'bench', slot: ['chest', 0], sets: [[62.5, 7]] }, { id: 'rope', slot: ['chest', 4], sets: [[25, 12]] }] },
  ];
  assert.deepEqual(L.lastTime(w).bench, { date: at(9), sets: [[62.5, 7]] });
  assert.deepEqual(L.lastTrained(w), { chest: at(9) });
});
