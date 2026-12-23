// The rules from EXERCISES.md as plain functions. No screen and no storage here,
// so tests/logic.test.mjs can run them in Node.
//
// A finished workout looks like this, and the list of them is always oldest first:
//   { id, area, date, savedId, items: [{ id, slot: [area, index], sets: [[kg, reps], ...] }] }
// Only ticked sets are kept. kg is negative for an assisted pull-up or dip.

const DAY = 86400000;
const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

// Whole calendar days between two moments: 0 = same day, 1 = yesterday
export const daysAgo = (then, now) => Math.max(0, Math.round((startOfDay(now) - startOfDay(then)) / DAY));
export const num = (v) => parseFloat(String(v).replace(',', '.'));
export const kgText = (n) => String(Math.round(n * 100) / 100).replace('-', '−');
export const many = (n, word) => n + ' ' + word + (n === 1 ? '' : 's');

// A running clock for a stretch of time in milliseconds: 0:07, 23:41, 1:05:09
export function clockText(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), two = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return (h ? h + ':' + two(m) : m) + ':' + two(s % 60);
}
// The same stretch in words, for a finished workout: 1 min, 52 min, 1 h 5 min
export function durationText(ms) {
  const min = Math.max(1, Math.round(ms / 60000));
  return min < 60 ? min + ' min' : Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + (min % 60) + ' min' : '');
}

export function rules(db) {
  const EX = db.exercises, AREAS = db.areas, MUSCLES = db.muscles;
  const range = (id) => EX[id].reps.match(/\d+/g).map(Number);
  const findLast = (list, test) => { for (let i = list.length - 1; i >= 0; i--) if (test(list[i])) return list[i]; };

  // Last time's numbers for every exercise: id -> { date, sets }
  function lastTime(workouts) {
    const out = {};
    for (const w of workouts) for (const it of w.items) out[it.id] = { date: w.date, sets: it.sets };
    return out;
  }

  // When each area was last trained: area -> date
  function lastTrained(workouts) {
    const out = {};
    for (const w of workouts) out[w.area] = w.date;
    return out;
  }

  // Main muscles trained today or yesterday: muscle -> days ago (0 or 1).
  // The 48 hours are counted in calendar days, as in the prototype: tired today and tomorrow, ready the day after.
  function recentMuscles(workouts, now) {
    const out = {};
    for (const w of workouts) {
      const d = daysAgo(w.date, now);
      if (d > 1) continue;
      for (const it of w.items) for (const m of (EX[it.id] ? EX[it.id].main : [])) out[m] = Math.min(out[m] ?? 9, d);
    }
    return out;
  }

  // Why an area should rest, or '' when it is ready
  function tired(area, workouts, now) {
    const last = lastTrained(workouts)[area];
    if (last != null && daysAgo(last, now) < 2) return daysAgo(last, now) ? 'Recovering' : 'Trained today. Recovering.';
    const recent = recentMuscles(workouts, now);
    const hit = AREAS[area].main.filter((m) => m in recent).sort((a, b) => recent[a] - recent[b])[0];
    if (!hit) return '';
    return MUSCLES[hit] + ' still recovering from ' + (recent[hit] ? 'yesterday. Available tomorrow.' : 'today. Available in 2 days.');
  }

  // Today's suggestion: the area that has rested longest and is not tired.
  // An area never trained counts as the longest, and ties follow the order of the area list.
  function suggest(areas, workouts, now) {
    const last = lastTrained(workouts);
    const time = (a) => last[a] == null ? 0 : new Date(last[a]).getTime();
    const longestFirst = (list) => list.slice().sort((a, b) => time(a) - time(b));
    const why = Object.fromEntries(areas.map((a) => [a, tired(a, workouts, now)]));
    const ready = areas.filter((a) => !why[a]);
    const pick = longestFirst(ready.length ? ready : areas)[0];
    const others = longestFirst(areas.filter((a) => a !== pick)).sort((a, b) => !!why[a] - !!why[b]);
    return {
      pick, others, tired: why, allTired: !ready.length, longestOfAll: pick === longestFirst(areas)[0],
      days: Object.fromEntries(areas.map((a) => [a, last[a] == null ? null : daysAgo(last[a], now)])), last,
    };
  }

  // The slot an exercise fills: this area first (the same position if it fits), then any other area
  function slotOf(id, area, at, areas = Object.keys(AREAS)) {
    const own = AREAS[area].slots;
    if (own[at] && own[at].exercises.includes(id)) return [area, at];
    for (const a of [area, ...areas, ...Object.keys(AREAS)]) {
      const i = AREAS[a].slots.findIndex((s) => s.exercises.includes(id));
      if (i >= 0) return [a, i];
    }
    return null;
  }

  // Build a session: one exercise per slot, in slot order. Returns [{ id, slot, sets }].
  function generate(area, workouts, never = [], random = Math.random) {
    const mine = workouts.filter((w) => w.area === area);
    // Shoulders & arms: skip the arm exercises of the latest Chest & triceps and Back & biceps sessions
    const elsewhere = new Set();
    for (const other of AREAS[area].avoidRecentFrom || []) {
      const w = findLast(workouts, (x) => x.area === other);
      if (w) w.items.forEach((it) => elsewhere.add(it.id));
    }
    const picked = [];
    AREAS[area].slots.forEach((slot, at) => {
      const add = (id) => picked.push({ id, slot: [area, at], sets: slot.sets || 3 });
      // What filled this slot in earlier sessions of this area, oldest first
      const before = mine.map((w) => w.items.find((it) => it.slot && it.slot[0] === area && it.slot[1] === at)).filter(Boolean).map((it) => it.id);
      const last = before[before.length - 1];
      const free = slot.exercises.filter((id) => !never.includes(id) && !picked.some((p) => p.id === id));
      if (!free.length) return;
      // "stay": the heavy lift keeps its place for 3 sessions, and seated leg curl for 2 (twice as often as lying)
      if (free.includes(last)) {
        let run = 0;
        for (let k = before.length - 1; k >= 0 && before[k] === last; k--) run++;
        if (run < (slot.stay || EX[last].stay || 1)) return add(last);
      }
      const moves = picked.map((p) => EX[p.id].move).filter(Boolean);
      // From the firmest rule to the softest. When nothing is left, the softest is dropped first.
      const wanted = [(id) => !moves.includes(EX[id].move), (id) => id !== last, (id) => !elsewhere.has(id)];
      let pool = [];
      for (let n = wanted.length; n >= 0 && !pool.length; n--) pool = free.filter((id) => wanted.slice(0, n).every((ok) => ok(id)));
      const weight = (id) => slot.stay ? 1 : EX[id].stay || 1;
      let roll = random() * pool.reduce((t, id) => t + weight(id), 0);
      add(pool.find((id) => (roll -= weight(id)) < 0) || pool[pool.length - 1]);
    });
    return picked;
  }

  // Double progression. last = { sets } from lastTime(), or nothing for a new exercise.
  function hint(id, last) {
    const [lo, hi] = range(id);
    if (!last) return { text: 'First time: pick a weight for ' + lo + '–' + hi + ' reps', bold: '', blue: false };
    const sets = last.sets, kg = sets[0][0], same = sets.every((s) => s[0] === kg);
    if (same && sets.length > 2 && sets.every((s) => s[1] >= hi)) return { text: 'You hit ' + hi + ' on every set:', bold: EX[id].dumbbell ? 'try the next dumbbell up' : 'try ' + kgText(kg + 2.5) + ' kg', blue: true };
    if (sets.filter((s) => s[1] < lo).length > 1) return { text: 'Below ' + lo + ' reps last time:', bold: 'stay at ' + kgText(kg) + ' kg', blue: true };
    return null;
  }

  // Today's sets against last time's: more kg counts first, then more reps set by set
  function compare(did, last) {
    if (!did.length) return { text: '', up: false };
    if (!last) return { text: 'First time', up: false };
    const top = (list) => Math.max(...list.map((s) => s[0]));
    const kg = Math.round((top(did) - top(last.sets)) * 100) / 100;
    const reps = did.reduce((t, s, j) => t + (last.sets[j] ? s[1] - last.sets[j][1] : 0), 0), diff = kg || reps;
    if (!diff) return { text: 'Same as last', up: false };
    return { text: (diff > 0 ? '+' : '−') + (kg ? kgText(Math.abs(kg)) + ' kg' : many(Math.abs(reps), 'rep')), up: diff > 0 };
  }

  // Muscles for the figure. list = [{ id, sets }]. main is ordered by number of sets.
  function muscles(list) {
    const count = {}, also = new Set();
    for (const it of list) {
      for (const m of EX[it.id].main) { count[m] = count[m] || { sets: 0, exercises: 0 }; count[m].sets += it.sets; count[m].exercises++; }
      EX[it.id].helps.forEach((m) => also.add(m));
    }
    const main = Object.keys(count).sort((a, b) => count[b].sets - count[a].sets);
    return { main, helps: [...also].filter((m) => !count[m]), count };
  }

  return { range, lastTime, lastTrained, tired, suggest, slotOf, generate, hint, compare, muscles };
}
