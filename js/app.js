// The screens. Markup, colours and behaviour follow the approved prototype in design/clean-list/Main.dc.html.
// The rules live in logic.js and the stored data in store.js.

import { rules, daysAgo, num, kgText, many } from './logic.js';
import * as store from './store.js';

const VERSION = '2.0 · 21 Dec 2026';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

let L, EX, AREAS, MUSCLES;   // rules and exercise data, set in boot()
let FIGURE;                  // muscle shapes: FIGURE[sex][view] = { box, parts: [[muscle, path]] }
let D;                       // stored data (store.js)
let past = {};               // last time's numbers per exercise, refreshed on every render

// What is on screen right now. Not stored: only D survives closing the app.
const ui = {
  screen: 'home', swap: null, info: null, pre: null, adding: false, addAll: false,
  undo: null, nudge: null, sure: false, sureRemove: false, name: '', incoming: null, note: '', updated: false, unsaved: false,
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = (date) => { const d = new Date(date); return d.getDate() + ' ' + MONTHS[d.getMonth()] + (daysAgo(d, Date.now()) > 300 ? ' ' + d.getFullYear() : ''); };
const ago = (n) => n == null ? 'Never' : n === 0 ? 'Today' : n === 1 ? 'Yesterday' : n + ' days ago';
const repText = (id) => EX[id].reps + (/leg/.test(EX[id].reps) ? '' : ' reps');
const lastText = (id) => { const p = past[id]; return p ? 'Last ' + kgText(p.sets[0][0]) + ' kg × ' + p.sets[0][1] + ' · ' + day(p.date) : 'Never done'; };
const blank = () => ({ kg: '', reps: '', done: false });
const signedKg = (it, s) => it.assist && num(s.kg) ? -num(s.kg) : num(s.kg);
const isIphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isInstalled = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const ICON = {
  chevron: '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="#8E8E93" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 1l6 6-6 6"/></svg>',
  back: '<svg width="10" height="17" viewBox="0 0 10 17" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 1.5l-7 7 7 7"/></svg>',
  info: (size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.4v.1"/></svg>`,
  swap: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
  check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12"/></svg>',
  plusDot: '<svg width="22" height="22" viewBox="0 0 24 24" fill="#0062CC" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M12 7v10M7 12h10" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></svg>',
  close: '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M2.5 2.5l11 11M13.5 2.5l-11 11"/></svg>',
  bookmark: (w, h, line, fill) => `<svg width="${w}" height="${h}" viewBox="0 0 18 22" fill="${fill}" stroke="currentColor" stroke-width="${line}" stroke-linejoin="round" aria-hidden="true"><path d="M2 2h14v18l-7-5-7 5z"/></svg>`,
  backup: '<svg width="18" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 2v11M5.5 8.5L10 13l4.5-4.5M2 15v3a2 2 0 002 2h12a2 2 0 002-2v-3"/></svg>',
};
const backButton = (label, action) => `<button class="back" data-act="${action}">${ICON.back}${label}</button>`;
const infoButton = (kind, id, label, cls, size) => `<button class="${cls}" data-act="info" data-kind="${kind}" data-id="${id}" aria-label="${esc(label)}">${ICON.info(size)}</button>`;

// ---------- The workout in progress ----------

function newItem(id, area, at, sets) {
  const slot = L.slotOf(id, area, at, D.settings.areas), p = past[id];
  const n = sets || (slot ? AREAS[slot[0]].slots[slot[1]].sets : 0) || 3;
  return { id, slot, assist: !!(EX[id].addedKg && p && p.sets[0][0] < 0), sets: Array.from({ length: n }, blank) };
}

function startSession(area, picks, savedId) {
  picks = picks.filter((p) => EX[p.id]);
  D.current = {
    area, started: new Date().toISOString(), savedId: savedId || null, savedAs: null, open: true,
    from: picks.map((p) => p.id).join(), items: picks.map((p, i) => newItem(p.id, area, i, p.sets)),
  };
  go({ screen: 'session', pre: null, sure: false, undo: null, nudge: null });
}

// What ticking an empty field fills in: last time's number, or for kg the set above
function filled(it, j) {
  const p = past[it.id], prev = p && p.sets[j], s = it.sets[j];
  let kg = s.kg, reps = s.reps;
  if (prev && !reps) reps = String(prev[1]);
  // An assisted set and a weighted set are different things: only copy kg when last time was the same kind
  if (prev && !kg && (prev[0] === 0 || (prev[0] < 0) === !!it.assist)) kg = String(Math.abs(prev[0]));
  if (!kg && j > 0) kg = it.sets[j - 1].kg;
  return { kg, reps, kgOk: num(kg) >= 0, repsOk: num(reps) > 0 };
}

// The saved workout this session belongs to: saved just now, or started from one and left unchanged
function savedOf(ses) {
  const same = ses.items.map((x) => x.id).join() === ses.from;
  return D.saved.find((x) => x.id === (ses.savedAs || (same ? ses.savedId : 0)));
}

// ---------- Screens ----------

function homeScreen() {
  const now = Date.now(), today = new Date(now), ses = D.current;
  const s = L.suggest(D.settings.areas, D.workouts, now);
  let card;
  if (ses) {
    const all = ses.items.flatMap((x) => x.sets);
    card = { eyebrow: 'In progress', title: AREAS[ses.area].name, sub: all.filter((x) => x.done).length + ' of ' + all.length + ' sets done', reason: 'Your sets are kept. Continue where you left off.', button: 'Continue', attrs: 'data-act="resume"' };
  } else {
    const days = s.days[s.pick], rested = 'none of its muscles were trained in the last 48 hours.';
    const reason = s.allTired ? 'Everything is still recovering. Consider a rest day.'
      : !D.workouts.length ? 'Nothing is logged yet, so this starts with the first area in your list.'
      : days == null ? 'You have not trained this area yet, and ' + rested
      : (s.longestOfAll ? 'The longest rest of all your areas' : 'The longest rest of the areas that are ready') + ', and ' + rested;
    card = { eyebrow: 'Suggested', title: AREAS[s.pick].name, sub: days == null ? 'Not trained yet' : 'Last trained ' + ago(days).toLowerCase() + ' · ' + day(s.last[s.pick]), reason, button: 'Start session', attrs: `data-act="start" data-area="${s.pick}"` };
  }
  const areas = s.others.map((a) => `<button class="area" data-act="start" data-area="${a}">
<span class="txt"><span>${esc(AREAS[a].name)}</span><span class="status ${s.tired[a] ? 'wait' : 'ok'}">${s.tired[a] || 'Available'}</span></span>
<span class="ago">${ago(s.days[a])}</span>${ICON.chevron}</button>`).join('');
  const b = backupState(now);
  const idle = `
<button class="rowbtn" data-act="openSaved"><span class="blue">${ICON.bookmark(18, 22, 2, 'none')}</span><span class="grow">Saved workouts</span><span class="count">${D.saved.length}</span>${ICON.chevron}</button>
<section class="group">
<h2 class="label">Or choose another area</h2>
<div class="list">${areas}</div>
<p class="foot">Areas with tired muscles are skipped in the suggestion. You can still pick them.</p>
</section>
<button class="rowbtn" data-act="openSettings"><span class="blue">${ICON.backup}</span><span class="grow txt"><span>Backup &amp; settings</span>${b.text ? `<span class="status ${b.stale ? 'wait' : 'quiet'}">${b.text}</span>` : ''}</span>${ICON.chevron}</button>
${isIphone && !isInstalled ? '<p class="foot">Add this page to your Home Screen (Share, then Add to Home Screen) and always open it from there. Workouts logged in Safari stay in Safari.</p>' : ''}
${ui.updated ? '<p class="foot">A new version is downloaded. Close the app and open it again to use it.</p>' : ''}`;
  return `<main class="screen home">
<header><p class="eyebrow">${WEEKDAYS[today.getDay()]} ${today.getDate()} ${MONTHS_LONG[today.getMonth()]}</p><h1>Today</h1></header>
<section class="hero">
<div class="lead"><p class="eyebrow blue">${card.eyebrow}</p><h2>${esc(card.title)}</h2><p class="sub">${card.sub}</p></div>
<p class="reason">${card.reason}</p>
<button class="btn primary" ${card.attrs}>${card.button}</button>
</section>
${ses ? `<button class="btn danger" data-act="discard">${ui.sure ? 'Tap again to discard' : 'Discard this workout'}</button>` : idle}
</main>`;
}

function backupState(now) {
  if (!D.workouts.length) return { text: '', stale: false };
  if (!D.lastExport) return { text: 'No backup yet. ' + many(D.workouts.length, 'workout') + ' on this phone only.', stale: true };
  const days = daysAgo(D.lastExport, now), since = D.workouts.filter((w) => w.date > D.lastExport).length;
  return { text: 'Last backup ' + ago(days).toLowerCase() + (since ? ' · ' + many(since, 'workout') + ' since' : ''), stale: since > 0 && days >= 7 };
}

function setRow(it, i, s, j, now) {
  const p = past[it.id], prev = p && p.sets[j], name = esc(EX[it.id].name);
  const need = ui.nudge === i + '-' + j ? filled(it, j) : null;
  const at = `data-i="${i}" data-j="${j}"`, lock = s.done ? ' readonly' : '';
  return `<tr class="${s.done ? 'done' : now ? 'now' : ''}">
<th scope="row">${j + 1}</th>
<td class="prev">${prev ? kgText(prev[0]) + ' × ' + prev[1] : '–'}</td>
<td class="in"><input inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Set ${j + 1} kg, ${name}" value="${esc(s.kg)}" data-in="kg" ${at}${lock}${need && !need.kgOk ? ' class="need"' : ''}></td>
<td class="in"><input inputmode="numeric" autocomplete="off" enterkeyhint="done" aria-label="Set ${j + 1} reps, ${name}" value="${esc(s.reps)}" data-in="reps" ${at}${lock}${need && !need.repsOk ? ' class="need"' : ''}></td>
<td><button class="tick" data-act="tick" ${at} aria-label="Set ${j + 1} done, ${name}" aria-pressed="${s.done}"><span>${ICON.check}</span></button></td>
</tr>`;
}

function sessionScreen() {
  const ses = D.current;
  let current = true;
  const cards = ses.items.map((it, i) => {
    const e = EX[it.id], p = past[it.id], h = L.hint(it.id, p), name = esc(e.name);
    const rows = it.sets.map((s, j) => { const now = !s.done && current; if (now) current = false; return setRow(it, i, s, j, now); }).join('');
    const canRemove = it.sets.length > 3 && !it.sets[it.sets.length - 1].done;
    const added = !e.addedKg ? '' : `<div class="seg slim" role="group" aria-label="How the kg counts">
<button data-act="assist" data-i="${i}" data-on="0" aria-pressed="${!it.assist}">Added weight</button>
<button data-act="assist" data-i="${i}" data-on="1" aria-pressed="${!!it.assist}">Assisted</button>
</div><p class="fine">${it.assist ? 'kg is the help from the machine. It is saved as a minus.' : 'kg is the weight you add. 0 = bodyweight only.'}</p>`;
    return `<section class="ex">
<div class="top">
<div class="txt"><h2>${name}</h2><p>${many(it.sets.length, 'set')} · ${repText(it.id)} · ${p ? 'last ' + day(p.date) : 'new'}</p></div>
${infoButton('ex', it.id, 'Muscles in ' + e.name, 'round', 22)}
<button class="round" data-act="openSwap" data-i="${i}" aria-label="Replace ${name}">${ICON.swap}</button>
</div>
${h ? `<p class="hint${h.blue ? ' tint' : ''}">${h.text}${h.bold ? ` <strong>${h.bold}</strong>` : ''}</p>` : ''}
${added}
<table class="sets">
<thead><tr><th scope="col" style="width:12%">Set</th><th scope="col" style="width:32%">Previous</th><th scope="col" style="width:22%">${e.addedKg ? (it.assist ? '− kg' : '+ kg') : 'kg'}</th><th scope="col" style="width:20%">Reps</th><th scope="col" style="width:14%">Done</th></tr></thead>
<tbody>${rows}</tbody>
</table>
<div class="setbtns">
${canRemove ? `<button class="less" data-act="removeSet" data-i="${i}">Remove set</button>` : ''}
<button data-act="addSet" data-i="${i}">+ Add set</button>
</div>
</section>`;
  }).join('');
  const n = ses.items.length, any = ses.items.some((x) => x.sets.some((s) => s.done));
  const w = D.saved.find((x) => x.id === ses.savedId);
  return `<main class="screen session">
<nav>${backButton('Today', 'home')}<span class="progress">${ses.items.filter((x) => x.sets.every((s) => s.done)).length} of ${n} done</span></nav>
<header class="head">
<div class="txt"><h1>${esc(AREAS[ses.area].name)}</h1><p>${w ? 'Saved workout: ' + esc(w.name) : 'About ' + n * 10 + ' min · ' + many(n, 'exercise')}</p></div>
${infoButton('session', '', 'Show the muscles in this workout', 'round big', 26)}
</header>
${cards}
<button class="btn plain icon" data-act="openAdd">${ICON.plus}Add exercise</button>
<button class="btn primary finish" data-act="finish"${any ? '' : ' disabled'}>${any ? 'Finish workout' : 'Tick a set to finish'}</button>
</main>
${ui.undo ? `<div class="undo" role="status"><span>Removed ${esc(EX[ui.undo.item.id].name)}</span><button data-act="undo">Undo</button></div>` : ''}`;
}

function finishScreen() {
  const ses = D.current, all = ses.items.flatMap((x) => x.sets);
  const rows = ses.items.map((it) => {
    const did = it.sets.filter((s) => s.done).map((s) => [signedKg(it, s), num(s.reps)]);
    const c = L.compare(did, past[it.id]);
    const text = !did.length ? 'Not done'
      : did.every((s) => s[0] === did[0][0]) ? kgText(did[0][0]) + ' kg × ' + did.map((s) => s[1]).join(', ')
      : did.map((s) => kgText(s[0]) + ' kg × ' + s[1]).join(', ');
    return `<div class="r"><div class="txt"><span class="n">${esc(EX[it.id].name)}</span><span class="d">${text}</span></div><span class="chg${c.up ? ' up' : ''}">${c.text}</span></div>`;
  }).join('');
  const w = savedOf(ses);
  const save = w ? `<div class="savedline">
<span class="blue">${ICON.bookmark(18, 22, 2, 'currentColor')}</span>
<p role="status">${ses.savedAs ? 'Saved as “' + esc(w.name) + '”. Find it under Saved workouts.' : 'This is your saved workout “' + esc(w.name) + '”.'}</p>
${ses.savedAs ? '<button class="link" data-act="undoSave">Undo</button>' : ''}
</div>` : `<div class="lead"><h2>Save this workout</h2><p class="small">Do the same exercises again another day, with the kg and reps from your last time.</p></div>
<label class="field">Name<input value="${esc(ui.name)}" maxlength="40" autocomplete="off" enterkeyhint="done" data-in="name"></label>
<button class="btn soft icon" data-act="saveWorkout"${ui.name.trim() ? '' : ' disabled'}>${ICON.bookmark(14, 18, 2.4, 'none')}Save workout</button>`;
  return `<main class="screen finish">
<nav>${backButton('Keep training', 'keep')}</nav>
<header class="head"><div class="txt"><h1>Workout complete</h1><p>${esc(AREAS[ses.area].name)} · ${all.filter((s) => s.done).length} of ${all.length} sets</p></div></header>
<section class="list" aria-label="What you did">${rows}</section>
<section class="card">${save}</section>
<button class="btn primary" data-act="done">Done</button>
</main>`;
}

const savedWhen = (w) => esc(AREAS[w.area].name) + ' · ' + (w.lastDone ? 'last done ' + (daysAgo(w.lastDone, Date.now()) ? day(w.lastDone) : 'today') : 'not done yet');

function savedScreen() {
  const now = Date.now();
  const rows = D.saved.map((w) => {
    const t = L.tired(w.area, D.workouts, now);
    return `<button class="savedrow" data-act="openPre" data-id="${w.id}">
<span class="txt"><span class="n">${esc(w.name)}</span><span class="s">${savedWhen(w)}</span><span class="status ${t ? 'wait' : 'ok'}">${t || 'Available'}</span></span>${ICON.chevron}</button>`;
  }).join('');
  return `<main class="screen saved">
<nav>${backButton('Today', 'home')}</nav>
<h1>Saved workouts</h1>
${D.saved.length ? `<div class="list">${rows}</div>` : '<p class="empty">Nothing saved yet. Finish a workout, then tap Save workout to keep it here.</p>'}
</main>`;
}

function settingsScreen() {
  const male = D.settings.sex !== 'female', b = backupState(Date.now()), f = ui.incoming;
  const hidden = D.never.filter((id) => EX[id]).map((id) => `<div class="r"><div class="txt"><span class="n">${esc(EX[id].name)}</span></div><button class="link" data-act="allow" data-id="${id}">Suggest again</button></div>`).join('');
  const range = (list) => list.length ? ', ' + day(list[0].date) + ' to ' + day(list[list.length - 1].date) : '';
  return `<main class="screen settings">
<nav>${backButton('Today', 'home')}</nav>
<h1>Backup &amp; settings</h1>
<section class="card">
<div class="lead"><h2>Backup</h2><p class="small">Your workouts are stored on this phone only. Export a backup file now and then, and keep it outside the phone, for example in iCloud Drive.</p></div>
<p class="small${b.stale ? ' wait' : ''}">${D.workouts.length ? many(D.workouts.length, 'workout') + ' logged. ' + (D.lastExport ? b.text + '.' : 'No backup yet.') : 'No workouts logged yet.'}</p>
<button class="btn soft" data-act="exportData">Export backup</button>
<label class="btn outline" for="file">Import backup</label><input type="file" id="file" class="offscreen" accept=".json,application/json" tabindex="-1">
${f ? `<div class="ask"><p>Replace everything on this phone with this backup? It has ${many(f.workouts.length, 'workout')}${range(f.workouts)}, and ${many(f.saved.length, 'saved workout')}.</p>
<div class="pair"><button class="btn outline" data-act="importNo">Cancel</button><button class="btn primary" data-act="importYes">Replace</button></div></div>` : ''}
${ui.note ? `<p class="small" role="status">${esc(ui.note)}</p>` : ''}
</section>
<section class="group">
<h2 class="label">Figure</h2>
<div class="seg" role="group" aria-label="Figure">
<button data-act="sex" data-sex="male" aria-pressed="${male}">Male figure</button>
<button data-act="sex" data-sex="female" aria-pressed="${!male}">Female figure</button>
</div>
</section>
<section class="group">
<h2 class="label">Hidden exercises</h2>
${hidden ? `<div class="list">${hidden}</div>` : '<p class="empty">None. To hide an exercise, tap ⇄ on it during a workout and choose “Never suggest … again”.</p>'}
</section>
<p class="foot">Version ${VERSION}. Always open the app from the Home Screen icon: Safari can delete the data of websites that are not opened for 7 days, and Home Screen apps are exempt.</p>
</main>`;
}

// ---------- Sheets ----------

const sheet = (name, close, label, body) => `<button class="shade" data-act="${close}" aria-label="Close"></button>
<section class="sheet ${name}" data-sheet="${name}" role="dialog" aria-modal="true" aria-label="${esc(label)}">${body}</section>`;
const closeButton = (action) => `<button class="round x" data-act="${action}" aria-label="Close">${ICON.close}</button>`;

function swapSheet() {
  const ses = D.current;
  if (ui.swap === null || !ses || !ses.items[ui.swap]) return '';
  const it = ses.items[ui.swap], name = esc(EX[it.id].name), here = ses.items.map((x) => x.id);
  const ids = !it.slot ? [] : AREAS[it.slot[0]].slots[it.slot[1]].exercises.filter((x) => !here.includes(x) && !D.never.includes(x));
  const options = ids.map((x) => `<div class="opt"><button class="pick" data-act="pickSwap" data-id="${x}"><span>${esc(EX[x].name)}</span><small>${lastText(x)}</small></button>${infoButton('ex', x, 'Muscles in ' + EX[x].name, 'i', 22)}</div>`).join('');
  const more = (ses.items.length > 1 ? '<button class="red" data-act="removeItem">Remove from this workout</button>' : '')
    + (ids.length ? `<button class="red" data-act="never">Never suggest ${name} again</button>` : '');
  return sheet('swap', 'closeSwap', 'Replace exercise', `
<header class="lead pad"><h2>Replace or remove</h2><p>${name}. ${ids.length ? 'These fill the same spot in your workout.' : 'There are no other exercises left for this spot.'}</p></header>
${options ? `<div class="list">${options}</div>` : ''}
${more ? `<div class="list">${more}</div>` : ''}
<button class="btn plain bold" data-act="closeSwap">Cancel</button>`);
}

function preSheet() {
  const w = D.saved.find((x) => x.id === ui.pre);
  if (!w) return '';
  const t = L.tired(w.area, D.workouts, Date.now());
  const rows = w.ex.filter((id) => EX[id]).map((id, i) => {
    const p = past[id];
    return `<div class="opt"><div class="pick"><span class="n">${esc(EX[id].name)}</span><small>${many(w.sets[i], 'set')} · ${p ? 'last ' + kgText(p.sets[0][0]) + ' kg × ' + p.sets[0][1] : 'never done'}</small></div>${infoButton('ex', id, 'Muscles in ' + EX[id].name, 'i', 22)}</div>`;
  }).join('');
  return sheet('pre', 'closePre', 'Saved workout', `
<header class="sheethead"><div class="txt"><h2 class="wide">${esc(w.name)}</h2><p>${savedWhen(w)}</p></div>${infoButton('saved', w.id, 'Show the muscles in this workout', 'round big', 26)}</header>
<div class="list">${rows}</div>
${t ? `<p class="tired">${t === 'Recovering' ? esc(AREAS[w.area].name) + ' still recovering from yesterday.' : t}</p>` : ''}
<button class="btn primary" data-act="startSaved">Start this workout</button>
<button class="textbtn red" data-act="removeSaved">${ui.sureRemove ? 'Tap again to remove' : 'Remove from saved'}</button>`);
}

function addSheet() {
  const ses = D.current;
  if (!ui.adding || !ses) return '';
  const here = ses.items.map((x) => x.id), shown = new Set();
  const group = (slot) => {
    const rows = slot.exercises.filter((x) => !here.includes(x) && !shown.has(x)).map((x) => {
      shown.add(x);
      return `<div class="opt"><button class="pick add" data-act="pickAdd" data-id="${x}" aria-label="Add ${esc(EX[x].name)}">${ICON.plusDot}<span class="txt"><span>${esc(EX[x].name)}</span><small>${lastText(x)}</small></span></button>${infoButton('ex', x, 'Muscles in ' + EX[x].name, 'i', 22)}</div>`;
    }).join('');
    return rows ? `<h3 class="label">${esc(slot.name)}</h3><div class="list">${rows}</div>` : '';
  };
  let body = AREAS[ses.area].slots.map(group).join('');
  if (ui.addAll) for (const a of D.settings.areas) if (a !== ses.area) {
    const groups = AREAS[a].slots.map(group).join('');
    if (groups) body += `<h3 class="areaname">${esc(AREAS[a].name)}</h3>` + groups;
  }
  return sheet('add', 'closeAdd', 'Add exercise', `
<header class="sheethead"><div class="txt"><h2>Add exercise</h2><p>It goes at the end of ${esc(AREAS[ses.area].name)}.</p></div>${closeButton('closeAdd')}</header>
${body}
${ui.addAll ? '' : '<button class="btn plain more" data-act="showAll">Show exercises from other areas</button>'}`);
}

function figure(main, helps) {
  const shapes = FIGURE[D.settings.sex === 'female' ? 'female' : 'male'];
  const fill = (m) => main.includes(m) ? '#0062CC' : helps.includes(m) ? '#8FBCF2' : m === 'body' ? '#E9E9EE' : '#D3D3DA';
  const view = (v, word) => {
    const on = shapes[v].parts.map((p) => p[0]).filter((m) => main.includes(m) || helps.includes(m)).map((m) => MUSCLES[m]);
    return `<figure><svg viewBox="${shapes[v].box}" role="img" aria-label="${word} of the body. ${on.length ? 'Highlighted: ' + on.join(', ') : 'Nothing highlighted'}">${shapes[v].parts.map(([m, d]) => `<path d="${d}" fill="${fill(m)}"/>`).join('')}</svg><figcaption>${word}</figcaption></figure>`;
  };
  return `<div class="figs">${view('front', 'Front')}${view('back', 'Back')}</div>`;
}

function infoSheet() {
  const info = ui.info;
  if (!info) return '';
  const one = info.kind === 'ex' ? EX[info.id] : null;
  const w = info.kind === 'saved' ? D.saved.find((x) => x.id === info.id) : null;
  if (!one && !w && !D.current) return '';
  const list = one ? [{ id: info.id, sets: 0 }]
    : w ? w.ex.map((id, i) => ({ id, sets: w.sets[i] })).filter((x) => EX[x.id])
    : D.current.items.map((it) => ({ id: it.id, sets: it.sets.length }));
  const m = L.muscles(list);
  const row = (dot, name, note) => `<div class="mrow"><i style="background:${dot}"></i><span class="n">${name}</span><span class="note">${note}</span></div>`;
  let rows = m.main.map((x) => row('#0062CC', MUSCLES[x], one ? 'Main' : many(m.count[x].sets, 'set') + ' · ' + many(m.count[x].exercises, 'exercise'))).join('');
  if (one) rows += m.helps.map((x) => row('#8FBCF2', MUSCLES[x], 'Also working')).join('');
  else if (m.helps.length) rows += row('#8FBCF2', m.helps.map((x, i) => i ? MUSCLES[x].toLowerCase() : MUSCLES[x]).join(', '), 'Also working');
  const male = D.settings.sex !== 'female';
  const title = one ? one.name : 'Muscles you train';
  const sub = one ? repText(info.id) : esc(w ? w.name : AREAS[D.current.area].name) + ' · ' + many(list.length, 'exercise');
  return sheet('info', 'closeInfo', title, `
<header class="sheethead"><div class="txt"><h2>${esc(title)}</h2><p>${sub}</p></div>${closeButton('closeInfo')}</header>
<div class="figcard">${figure(m.main, m.helps)}
<div class="legend"><span><i style="background:#0062CC"></i>Main muscles</span><span><i style="background:#8FBCF2"></i>Also working</span></div>
</div>
<div class="list">${rows}</div>
${one ? '' : `<div class="seg" role="group" aria-label="Figure">
<button data-act="sex" data-sex="male" aria-pressed="${male}">Male figure</button>
<button data-act="sex" data-sex="female" aria-pressed="${!male}">Female figure</button>
</div>`}`);
}

// ---------- Drawing and saving ----------

const SCREENS = { home: homeScreen, session: sessionScreen, finish: finishScreen, saved: savedScreen, settings: settingsScreen };
let drawn = { screen: '', sheets: [] };

function render() {
  if ((ui.screen === 'session' || ui.screen === 'finish') && !D.current) ui.screen = 'home';
  past = L.lastTime(D.workouts);
  const root = document.getElementById('app'), scroll = {};
  root.querySelectorAll('.sheet').forEach((el) => { scroll[el.dataset.sheet] = el.scrollTop; });
  const alarm = ui.unsaved ? '<p class="alarm" role="alert">The phone could not save your last change. Check its free storage, and export a backup under Backup &amp; settings.</p>' : '';
  root.innerHTML = alarm + SCREENS[ui.screen]() + swapSheet() + preSheet() + addSheet() + infoSheet();
  const open = [];
  root.querySelectorAll('.sheet').forEach((el) => {
    const name = el.dataset.sheet;
    open.push(name);
    if (drawn.sheets.includes(name)) el.scrollTop = scroll[name] || 0;
    else { el.classList.add('enter'); el.previousElementSibling.classList.add('enter'); }
  });
  document.documentElement.classList.toggle('locked', open.length > 0);
  if (drawn.screen !== ui.screen) window.scrollTo(0, 0);
  drawn = { screen: ui.screen, sheets: open };
}

function go(patch) {
  Object.assign(ui, patch);
  ui.unsaved = !store.save(D);
  render();
}

// Bring the set you are on into view when coming back to a workout
function showCurrentSet() {
  const row = document.querySelector('tr.now');
  if (row && document.querySelector('tr.done')) row.scrollIntoView({ block: 'center' });
  else if (!row) window.scrollTo(0, document.body.scrollHeight);
}

// ---------- What the buttons do ----------

const item = (d) => D.current.items[+d.i];
const closeAll = { swap: null, info: null, pre: null, adding: false, addAll: false, undo: null, nudge: null, sure: false, sureRemove: false };

const act = {
  start: (d) => startSession(d.area, L.generate(d.area, D.workouts, D.never)),
  resume: () => { D.current.open = true; go({ screen: 'session', sure: false }); showCurrentSet(); },
  home: () => { if (D.current) D.current.open = false; go({ ...closeAll, screen: 'home', incoming: null, note: '' }); },
  discard: () => { if (!ui.sure) return go({ sure: true }); D.current = null; go({ sure: false }); },
  openSaved: () => go({ screen: 'saved' }),
  openSettings: () => go({ screen: 'settings', note: '', incoming: null }),

  // Ticking an empty set copies last time's numbers
  tick: (d) => {
    const it = item(d), j = +d.j, s = it.sets[j];
    if (s.done) { it.sets[j] = { kg: s.kg, reps: s.reps, done: false }; return go({ nudge: null, undo: null }); }
    const f = filled(it, j);
    if (!f.kgOk || !f.repsOk) return go({ nudge: d.i + '-' + j });
    it.sets[j] = { kg: String(num(f.kg)), reps: String(num(f.reps)), done: true, at: Date.now() };
    go({ nudge: null, undo: null });
  },
  addSet: (d) => { item(d).sets.push(blank()); go({ nudge: null, undo: null }); },
  removeSet: (d) => { item(d).sets.pop(); go({ nudge: null, undo: null }); },
  assist: (d) => { item(d).assist = d.on === '1'; go({ nudge: null }); },

  openSwap: (d) => go({ swap: +d.i }),
  closeSwap: () => go({ swap: null }),
  pickSwap: (d) => {
    const items = D.current.items, old = items[ui.swap];
    items[ui.swap] = { ...newItem(d.id, D.current.area, undefined, old.sets.length), slot: old.slot };
    go({ swap: null, nudge: null, undo: null });
  },
  removeItem: () => {
    const at = ui.swap, [gone] = D.current.items.splice(at, 1);
    go({ swap: null, nudge: null, undo: { item: gone, at } });
  },
  never: () => {
    const it = D.current.items[ui.swap], here = D.current.items.map((x) => x.id);
    const next = AREAS[it.slot[0]].slots[it.slot[1]].exercises.find((x) => !here.includes(x) && !D.never.includes(x));
    if (!D.never.includes(it.id)) D.never.push(it.id);
    act.pickSwap({ id: next });
  },
  undo: () => { D.current.items.splice(ui.undo.at, 0, ui.undo.item); go({ undo: null, nudge: null }); },

  openAdd: () => go({ adding: true, addAll: false, undo: null }),
  closeAdd: () => go({ adding: false, addAll: false }),
  showAll: () => go({ addAll: true }),
  pickAdd: (d) => { D.current.items.push(newItem(d.id, D.current.area)); go({ adding: false, addAll: false, nudge: null }); window.scrollTo(0, document.body.scrollHeight); },

  info: (d) => go({ info: { kind: d.kind, id: d.kind === 'saved' ? +d.id : d.id } }),
  closeInfo: () => go({ info: null }),
  sex: (d) => { D.settings.sex = d.sex; go({}); },

  finish: () => go({ ...closeAll, screen: 'finish', name: AREAS[D.current.area].name + ', ' + day(Date.now()) }),
  keep: () => { go({ screen: 'session' }); showCurrentSet(); },
  saveWorkout: () => {
    const ses = D.current, name = ui.name.trim(), id = Date.now();
    if (!name) return;
    D.saved.unshift({ id, name, area: ses.area, ex: ses.items.map((x) => x.id), sets: ses.items.map((x) => x.sets.length), lastDone: new Date().toISOString() });
    ses.savedAs = id;
    go({});
  },
  undoSave: () => { D.saved = D.saved.filter((x) => x.id !== D.current.savedAs); D.current.savedAs = null; go({}); },
  // Done: the ticked sets become history. The date is when the last set was ticked, so a workout closed a day late still counts for the right day.
  done: () => {
    const ses = D.current, w = savedOf(ses);
    const lastTick = Math.max(0, ...ses.items.flatMap((it) => it.sets).filter((s) => s.done).map((s) => s.at || 0));
    const date = new Date(lastTick || Date.now()).toISOString();
    const items = ses.items.map((it) => ({ id: it.id, slot: it.slot, sets: it.sets.filter((s) => s.done).map((s) => [signedKg(it, s), num(s.reps)]) })).filter((it) => it.sets.length);
    if (items.length) {
      D.workouts.push({ id: Date.now(), area: ses.area, date, started: ses.started, savedId: w ? w.id : null, items });
      D.workouts.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
      if (w) w.lastDone = date;
    }
    D.current = null;
    go({ ...closeAll, screen: 'home' });
  },

  openPre: (d) => go({ pre: +d.id, sureRemove: false }),
  closePre: () => go({ pre: null, sureRemove: false }),
  startSaved: () => { const w = D.saved.find((x) => x.id === ui.pre); startSession(w.area, w.ex.map((id, i) => ({ id, sets: w.sets[i] })), w.id); },
  removeSaved: () => {
    if (!ui.sureRemove) return go({ sureRemove: true });
    D.saved = D.saved.filter((x) => x.id !== ui.pre);
    go({ pre: null, sureRemove: false });
  },

  exportData: async () => {
    const stamp = new Date(), two = (n) => String(n).padStart(2, '0');
    const name = `workout-backup-${stamp.getFullYear()}-${two(stamp.getMonth() + 1)}-${two(stamp.getDate())}.json`;
    const file = new File([store.exportText(D)], name, { type: 'application/json' });
    try {
      // On the iPhone the share sheet has "Save to Files". Elsewhere the file is downloaded.
      if (isIphone && navigator.canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] });
      else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(file); a.download = name;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      }
    } catch (err) {
      return go({ note: err.name === 'AbortError' ? '' : 'The backup file could not be made: ' + err.message });
    }
    D.lastExport = stamp.toISOString();
    go({ note: 'Backup file ' + name + ' made. Keep it somewhere outside this phone.' });
  },
  importYes: () => {
    D = ui.incoming;
    go({ incoming: null, note: 'Backup loaded: ' + many(D.workouts.length, 'workout') + '.' });
  },
  importNo: () => go({ incoming: null, note: '' }),
  allow: (d) => { D.never = D.never.filter((x) => x !== d.id); go({}); },
};

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (el && act[el.dataset.act]) act[el.dataset.act](el.dataset);
});

// Typing does not redraw the screen, so the keyboard and the cursor stay where they are
document.addEventListener('input', (ev) => {
  const el = ev.target, key = el.dataset.in;
  if (!key) return;
  if (key === 'name') {
    ui.name = el.value;
    document.querySelector('[data-act="saveWorkout"]').disabled = !ui.name.trim();
    return;
  }
  const clean = key === 'kg' ? el.value.replace(/[^\d.,]/g, '').slice(0, 6) : el.value.replace(/\D/g, '').slice(0, 3);
  if (clean !== el.value) el.value = clean;
  D.current.items[+el.dataset.i].sets[+el.dataset.j][key] = clean;
  if (ui.nudge) { ui.nudge = null; document.querySelectorAll('input.need').forEach((x) => x.classList.remove('need')); }
  if (ui.undo) { ui.undo = null; document.querySelectorAll('.undo').forEach((x) => x.remove()); }
  if (store.save(D) === ui.unsaved) { ui.unsaved = !ui.unsaved; render(); }
});

// The keyboard's Done key closes the keyboard
document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.dataset && ev.target.dataset.in) ev.target.blur(); });

document.addEventListener('change', async (ev) => {
  if (ev.target.id !== 'file' || !ev.target.files[0]) return;
  try { go({ incoming: store.importText(await ev.target.files[0].text()), note: '' }); }
  catch (err) { go({ incoming: null, note: err.message }); }
});

// A new day may have started while the app was in the background
document.addEventListener('visibilitychange', () => { if (!document.hidden && ui.screen === 'home' && !drawn.sheets.length) render(); });

// ---------- Start ----------

function shapes(text) {
  const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
  return { box: svg.getAttribute('viewBox'), parts: [...svg.querySelectorAll('path')].map((p) => [p.getAttribute('data-muscle'), p.getAttribute('d')]) };
}

async function boot() {
  const get = async (url) => { const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status); return res; };
  const views = ['male-front', 'male-back', 'female-front', 'female-back'];
  try {
    const [db, ...svgs] = await Promise.all([get('data/exercises.json').then((r) => r.json()), ...views.map((v) => get(`assets/muscle-figure/${v}.svg`).then((r) => r.text()))]);
    L = rules(db); EX = db.exercises; AREAS = db.areas; MUSCLES = db.muscles;
    const [mf, mb, ff, fb] = svgs.map(shapes);
    FIGURE = { male: { front: mf, back: mb }, female: { front: ff, back: fb } };
  } catch (err) {
    document.getElementById('app').innerHTML = '<p class="empty load">The app could not load. Open it once with an internet connection, then it also works offline.</p>';
    return;
  }
  D = store.load();
  D.settings.areas = D.settings.areas.filter((a) => AREAS[a]);
  if (D.current && (!AREAS[D.current.area] || D.current.items.some((it) => !EX[it.id]))) D.current = null;
  if (D.current && D.current.open) ui.screen = 'session';
  render();
  if (ui.screen === 'session') showCurrentSet();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

// The service worker says when a new version has been downloaded. Listening starts before anything
// else, so the message is not missed while the app is still loading.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (ev) => {
    if (ev.data !== 'updated') return;
    ui.updated = true;
    if (D && ui.screen === 'home' && !drawn.sheets.length) render();
  });
}

boot();
