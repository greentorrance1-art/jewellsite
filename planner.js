/* =========================================================
   Jewel's Life OS — planner.js
   Today · Banners · Planner (9) · Calendar · Notebook · Fitness
   ========================================================= */

const D = () => Store.data;
const MOODS = ['🥰', '😊', '😌', '😐', '😔', '😤'];
const AFFIRMATIONS = [
  'You are doing better than you think. 💕',
  'Soft heart, strong mind, unstoppable you.',
  'Little steps still count. Bloom at your own pace. 🌷',
  'Today is a fresh page — write something lovely.',
  'You are allowed to rest and still be amazing.',
  'Main character energy, all day. ✨',
  'Be proud of how far you’ve come.',
  'Kindness to yourself is productivity too.',
  'Good things are coming your way. 🌸',
  'You glow differently when you’re happy.'
];
const GRADIENTS = [
  'linear-gradient(120deg,#FBD3E0 0%,#F7B5CB 45%,#E5C6F5 100%)',
  'linear-gradient(135deg,#FFDDE1 0%,#EE9CA7 100%)',
  'linear-gradient(120deg,#FAD0C4 0%,#FFD1FF 100%)',
  'linear-gradient(135deg,#E0C3FC 0%,#F9C5D1 60%,#FFE5EC 100%)',
  'linear-gradient(120deg,#FFE5EC 0%,#FFC2D1 40%,#FB6F92 100%)',
  'linear-gradient(135deg,#FEE1C7 0%,#FAB1C5 50%,#C8B6FF 100%)'
];
const CATS = [
  { id: 'financial', name: 'Financial', emoji: '💰' },
  { id: 'health', name: 'Health & Self-Care', emoji: '🧘‍♀️' },
  { id: 'career', name: 'Career & Growth', emoji: '🌱' },
  { id: 'family', name: 'Family & Personal', emoji: '💞' }
];
const REFLECT = [
  ['right', 'What went right? 🌷'],
  ['wrong', 'What went wrong? 🥀'],
  ['learned', 'What did I learn? 📚'],
  ['change', 'What will I change next time? 🦋']
];
const YEAR_Q = [
  ['proud', 'What am I most proud of this year? 🏆'],
  ['hard', 'What challenged me? 🌧'],
  ['learned', 'What did I learn about myself? 🪞'],
  ['become', 'Who do I want to become next? 🦋']
];

/* ---------- Shared helpers ---------- */
const weekStart = s => { const d = parseYmd(s); d.setDate(d.getDate() - d.getDay()); return ymd(d); };
const weekDays = s => { const a = weekStart(s); return [...Array(7)].map((_, i) => addDays(a, i)); };
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate();
const monthDays = (y, m) => [...Array(daysInMonth(y, m))].map((_, i) => ymd(new Date(y, m, i + 1)));
const fitLog = (date, create) => {
  const L = D().fitness.log;
  if (!L[date] && create) L[date] = { done: {}, care: {}, meals: {}, water: 0, notes: '', complete: false };
  return L[date];
};
const anyWorkout = date => { const l = D().fitness.log[date]; return !!l && (l.complete || Object.values(l.done || {}).some(Boolean)); };
const habitDone = (h, date) => (h.link === 'workout' ? anyWorkout(date) : !!(h.log && h.log[date]));
const tasksOn = date => D().tasks[date] || [];
const fmt12 = t => { if (!t) return ''; const [h, m] = t.split(':').map(Number); return `${(h % 12) || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const dayOfYear = () => { const n = new Date(); return Math.floor((n - new Date(n.getFullYear(), 0, 0)) / 864e5); };
const affirmation = () => AFFIRMATIONS[dayOfYear() % AFFIRMATIONS.length];

/* ---------- Daily inspiration: verse / affirmation / her own quotes ---------- */
const VCACHE_KEY = 'jewelVerseCache';
const VCACHE = readJSON(VCACHE_KEY, {});
const quoteCfg = () => {
  const def = { mode: 'verse', cats: VERSE_CATS.map(c => c.id), custom: [], shuffle: 0 };
  if (!D().quote) D().quote = def;
  const Q = D().quote;
  for (const k in def) if (Q[k] === undefined) Q[k] = def[k];
  return Q;
};
function quotePick() {
  const Q = quoteCfg(), n = dayOfYear() + (Q.shuffle || 0);
  const pickIdx = len => (n * 7919) % len;
  if (Q.mode === 'custom' && Q.custom.length) return { kind: 'custom', text: Q.custom[pickIdx(Q.custom.length)].text };
  if (Q.mode !== 'verse') return { kind: 'affirm', text: AFFIRMATIONS[pickIdx(AFFIRMATIONS.length)] };
  const cats = Q.cats.length ? Q.cats : VERSE_CATS.map(c => c.id);
  const pool = VERSES.filter(v => cats.includes(v.c));
  const v = pool[pickIdx(pool.length)];
  return { kind: 'verse', v, text: VCACHE[v.r] || '', tr: VCACHE[v.r] ? 'WEB' : '' };
}
function quoteHTML() {
  const q = quotePick();
  const tools = `<button type="button" class="icon" title="Show another" data-act="quote-shuffle">🔀</button><button type="button" class="icon" title="Customize" data-act="quote-open">✏️</button>`;
  if (q.kind !== 'verse') return `<div class="affirm quote"><span>${esc(q.text)}</span>${tools}</div>`;
  const cat = VERSE_CATS.find(c => c.id === q.v.c);
  return `<div class="affirm quote"><span><span class="quote-text" data-ref="${esc(q.v.r)}">${q.text ? '“' + esc(q.text) + '”' : '…'}</span>
    <span class="quote-ref">— ${esc(q.v.r)} <span class="quote-tr">${q.tr}</span> · ${cat.emoji} ${cat.name}</span></span>${tools}</div>`;
}
async function ensureVerse() {
  const el = $('.quote-text'); if (!el || VCACHE[el.dataset.ref]) return;
  const ref = el.dataset.ref, v = VERSES.find(x => x.r === ref);
  let text = '', tr = 'WEB';
  try {
    const r = await fetch(`https://bible-api.com/${encodeURIComponent(ref)}?translation=web`);
    if (r.ok) { const j = await r.json(); text = (j.text || '').replace(/\s+/g, ' ').trim(); }
  } catch {}
  if (text) { VCACHE[ref] = text; writeJSON(VCACHE_KEY, VCACHE); } else { text = v.t; tr = 'KJV'; }
  const cur = $('.quote-text');
  if (cur && cur.dataset.ref === ref) { cur.textContent = '“' + text + '”'; const t = $('.quote-tr'); if (t) t.textContent = tr; }
}
function quoteModalHTML() {
  const Q = quoteCfg();
  const opt = (m, label) => `<label class="chip ${Q.mode === m ? 'on' : ''}"><input type="radio" name="qmode" value="${m}" data-ch="quote-mode" ${Q.mode === m ? 'checked' : ''} hidden>${label}</label>`;
  return `
    <div class="card-head"><h2>✨ Daily inspiration</h2><button type="button" class="icon" data-act="modal-close">✕</button></div>
    <div class="eyebrow">Show me</div>
    <div class="chips">${opt('verse', '📖 Bible verse')}${opt('affirm', '💕 Affirmation')}${opt('custom', '✍️ My own quotes')}</div>
    ${Q.mode === 'verse' ? `
      <div class="eyebrow">Verse topics</div>
      <div class="chips">${VERSE_CATS.map(c => `<span class="chip ${Q.cats.includes(c.id) ? 'on' : ''}" data-act="quote-cat" data-id="${c.id}">${c.emoji} ${c.name}</span>`).join('')}</div>
      <p class="small muted">A new verse each day from the topics you pick. 🔀 shows another one.</p>` : ''}
    ${Q.mode === 'custom' ? `
      <div class="eyebrow">My quotes (one shows each day)</div>
      <ul class="list">${Q.custom.map(c => `<li class="item"><span style="flex:1">${esc(c.text)}</span><button type="button" class="icon" data-act="quote-del" data-id="${c.id}">✕</button></li>`).join('') || '<li class="empty">Add your first quote below</li>'}</ul>
      <form class="add-row" data-form="quote-add"><input type="text" name="text" placeholder="Type a quote, verse or reminder…" required autocomplete="off"><button class="btn accent">Add</button></form>` : ''}`;
}
const refreshQuote = () => { $('#modalCard').innerHTML = quoteModalHTML(); if (UI.page === 'today') render(); };
ACT['quote-open'] = () => openModal(quoteModalHTML());
ACT['quote-shuffle'] = () => { const Q = quoteCfg(); Q.shuffle = (Q.shuffle || 0) + 1; Store.save(); render(); };
CHANGE['quote-mode'] = el => { quoteCfg().mode = el.value; Store.save(); refreshQuote(); };
ACT['quote-cat'] = el => {
  const Q = quoteCfg(), id = el.dataset.id;
  Q.cats = Q.cats.includes(id) ? Q.cats.filter(x => x !== id) : [...Q.cats, id];
  if (!Q.cats.length) { Q.cats = [id]; toast('Keep at least one topic 🌸'); }
  Store.save(); refreshQuote();
};
FORM['quote-add'] = (f, v) => { quoteCfg().custom.push({ id: uid(), text: v.text.trim() }); Store.save(); refreshQuote(); $('#modalCard input[name=text]')?.focus(); };
ACT['quote-del'] = el => { const Q = quoteCfg(); Q.custom = Q.custom.filter(c => c.id !== el.dataset.id); Store.save(); refreshQuote(); };

function dayProgress(date) {
  let done = 0, total = 0;
  const t = tasksOn(date); total += t.length; done += t.filter(x => x.done).length;
  const w = D().fitness.workouts, l = fitLog(date) || {};
  total += w.length; done += w.filter(x => (l.done || {})[x.id]).length;
  const hs = D().habits.filter(h => h.type === 'daily'); total += hs.length; done += hs.filter(h => habitDone(h, date)).length;
  total += 1; if (D().mood[date]) done += 1;
  return total ? Math.round(done / total * 100) : 0;
}

function cardHead(title, extra = '') { return `<div class="card-head"><h3>${title}</h3>${extra}</div>`; }
function progressBar(pct, slim) { return `<div class="progress ${slim ? 'slim' : ''}"><span style="width:${Math.max(0, Math.min(100, pct))}%"></span></div>`; }

function taskListHTML(date, opts = {}) {
  const list = tasksOn(date);
  return `
    <ul class="list">${list.map(t => `
      <li class="item ${t.done ? 'done' : ''}">
        <label><input type="checkbox" data-act="task-toggle" data-date="${date}" data-id="${t.id}" ${t.done ? 'checked' : ''}>
          <span>${esc(t.text)}${t.time ? ` <em class="muted">(${esc(fmt12(t.time))})</em>` : ''}</span></label>
        <button type="button" class="icon" title="Add to Apple Calendar" data-act="task-ics" data-date="${date}" data-id="${t.id}">📅</button>
        <button type="button" class="icon" title="Delete" data-act="task-del" data-date="${date}" data-id="${t.id}">✕</button>
      </li>`).join('') || `<li class="empty">${opts.empty || 'Nothing here yet — add something lovely ✿'}</li>`}
    </ul>
    <form class="add-row" data-form="task-add" data-date="${date}">
      <input type="text" name="text" placeholder="Add a task…" autocomplete="off" required>
      <input type="time" name="time" style="max-width:110px" title="Optional time">
      <button class="btn accent">Add</button>
    </form>`;
}

function dateBar(actPrefix, label) {
  return `<div class="bar">
    <div class="nav-arrows"><button type="button" class="icon" data-act="${actPrefix}-prev">‹</button>
      <span class="title">${label}</span>
      <button type="button" class="icon" data-act="${actPrefix}-next">›</button></div>
    <button type="button" class="btn sm" data-act="${actPrefix}-today">Today</button>
  </div>`;
}

/* ---------- Task actions (shared) ---------- */
ACT['task-toggle'] = (el, e) => {
  const t = tasksOn(el.dataset.date).find(x => x.id === el.dataset.id); if (!t) return;
  t.done = el.checked; if (t.done) burst(e.clientX, e.clientY);
  Store.save(); render();
};
ACT['task-del'] = el => {
  D().tasks[el.dataset.date] = tasksOn(el.dataset.date).filter(x => x.id !== el.dataset.id);
  Store.save(); render();
};
FORM['task-add'] = (f, v) => {
  const text = v.text.trim(); if (!text) return;
  const d = f.dataset.date; (D().tasks[d] = D().tasks[d] || []).push({ id: uid(), text, time: v.time || '', done: false });
  Store.save(); render();
  const inp = $(`form[data-form="task-add"][data-date="${d}"] input[name=text]`); if (inp) inp.focus();
};
ACT['task-ics'] = el => {
  const t = tasksOn(el.dataset.date).find(x => x.id === el.dataset.id); if (!t) return;
  downloadICS([icsEvent({ title: t.text, date: el.dataset.date, time: t.time, alarm: t.time ? '-PT10M' : 'PT9H' })], 'task');
};

/* =========================================================
   BANNERS
   ========================================================= */
function activeBanner() {
  const B = Store.banners;
  if (!B.list.length) return null;
  if (B.rotate) return B.list[dayOfYear() % B.list.length];
  return B.list.find(b => b.id === B.active) || B.list[0];
}
function bannerBg(b) {
  if (!b) return `background:${GRADIENTS[0]}`;
  if (b.type === 'grad') return `background:${b.src}`;
  return `background-image:url(${JSON.stringify(b.src)});background-position:center ${b.pos ?? 50}%`;
}
function sparkles(n = 9) {
  let s = ''; for (let i = 0; i < n; i++) {
    const x = (i * 37 + 11) % 96, y = (i * 53 + 7) % 80;
    s += `<i style="left:${x}%;top:${y}%;animation-delay:${(i * .37) % 2.6}s;font-size:${10 + (i % 3) * 4}px">${i % 3 ? '✦' : '✧'}</i>`;
  }
  return `<div class="sparkles">${s}</div>`;
}
function bannerHTML() {
  const b = activeBanner(), B = Store.banners;
  const caption = b ? b.caption : 'Add a banner that makes you smile 🌸';
  return `<section class="banner" style="${esc(bannerBg(b))}">
    ${(!b || b.type === 'grad') ? sparkles() : ''}
    <div class="banner-caption">${esc(caption || '')}</div>
    <div class="banner-tools">
      ${B.list.length > 1 && !B.rotate ? `<button type="button" class="glass" data-act="banner-step" data-dir="-1">‹</button><button type="button" class="glass" data-act="banner-step" data-dir="1">›</button>` : ''}
      <button type="button" class="glass" data-act="banner-open">🖼 ${b ? 'Banners' : 'Add banner'}</button>
    </div>
  </section>`;
}
function bannerModalHTML() {
  const B = Store.banners, act = activeBanner();
  const thumbs = B.list.map(b => `
    <div class="banner-thumb ${act && act.id === b.id ? 'active' : ''}" style="${esc(bannerBg(b))}" data-act="banner-pick" data-id="${b.id}" title="${esc(b.caption || '')}">
      <button type="button" class="x" data-act="banner-del" data-id="${b.id}" title="Delete">×</button>
    </div>`).join('');
  const editing = act;
  return `
    <div class="card-head"><h2>🖼 Your banners</h2><button type="button" class="icon" data-act="modal-close">✕</button></div>
    ${B.list.length ? `<div class="banner-gallery">${thumbs}</div>` : '<p class="muted">No banners yet — add your first one below ✨</p>'}
    ${editing ? `
      <h4>Edit selected banner</h4>
      <label class="field">Caption<input type="text" value="${esc(editing.caption || '')}" data-in="banner-caption" data-id="${editing.id}" placeholder="e.g. Soft life era 🌸"></label>
      ${editing.type === 'img' ? `<label class="field">Photo position<input type="range" min="0" max="100" value="${editing.pos ?? 50}" data-in="banner-pos" data-id="${editing.id}"></label>` : ''}
      <div class="item" style="padding:0"><label><input type="checkbox" data-ch="banner-rotate" ${B.rotate ? 'checked' : ''}><span>Rotate through my banners daily</span></label></div>
    ` : ''}
    <h4>Add a new banner</h4>
    <label class="btn accent" style="text-align:center">📷 Upload a photo<input type="file" accept="image/*" data-ch="banner-upload" hidden></label>
    <form class="add-row" data-form="banner-url"><input type="url" name="url" placeholder="…or paste an image link (https://…)" required><button class="btn">Add</button></form>
    <div class="eyebrow">…or pick a dreamy gradient</div>
    <div class="grad-swatches">${GRADIENTS.map((g, i) => `<button type="button" style="background:${g}" data-act="banner-grad" data-i="${i}" title="Gradient ${i + 1}"></button>`).join('')}</div>
    <p class="small muted">Photos are resized automatically so they save quickly.</p>`;
}
function refreshBannerModal() { $('#modalCard').innerHTML = bannerModalHTML(); }
function addBanner(b) {
  b.id = uid(); b.caption = b.caption ?? '';
  Store.banners.list.push(b); Store.banners.active = b.id; Store.banners.rotate = false;
  Store.save('banners'); refreshBannerModal(); render(); toast('Banner saved 💖');
}
function compressImage(file, maxW = 1600, q = 0.8) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, maxW / img.width), c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad image')); };
    img.src = url;
  });
}
ACT['banner-open'] = () => openModal(bannerModalHTML());
ACT['banner-pick'] = (el, e) => {
  if (e.target.closest('.x')) return;
  Store.banners.active = el.dataset.id; Store.banners.rotate = false; Store.save('banners'); refreshBannerModal(); render();
};
ACT['banner-del'] = el => {
  if (!confirm('Delete this banner?')) return;
  const B = Store.banners; B.list = B.list.filter(b => b.id !== el.dataset.id);
  if (B.active === el.dataset.id) B.active = B.list[0]?.id || null;
  Store.save('banners'); refreshBannerModal(); render();
};
ACT['banner-step'] = el => {
  const B = Store.banners, i = B.list.findIndex(b => b.id === (activeBanner() || {}).id);
  B.active = B.list[(i + Number(el.dataset.dir) + B.list.length) % B.list.length].id; Store.save('banners'); render();
};
ACT['banner-grad'] = el => addBanner({ type: 'grad', src: GRADIENTS[el.dataset.i] });
FORM['banner-url'] = (f, v) => addBanner({ type: 'img', src: v.url.trim(), pos: 50 });
CHANGE['banner-upload'] = async el => {
  const f = el.files[0]; if (!f) return;
  toast('Saving your photo…');
  try { addBanner({ type: 'img', src: await compressImage(f), pos: 50 }); }
  catch { toast('That image could not be loaded'); }
};
CHANGE['banner-rotate'] = el => { Store.banners.rotate = el.checked; Store.save('banners'); render(); refreshBannerModal(); };
INPUT['banner-caption'] = el => {
  const b = Store.banners.list.find(x => x.id === el.dataset.id); if (!b) return;
  b.caption = el.value; Store.save('banners'); const c = $('.banner-caption'); if (c) c.textContent = el.value;
};
INPUT['banner-pos'] = el => {
  const b = Store.banners.list.find(x => x.id === el.dataset.id); if (!b) return;
  b.pos = Number(el.value); Store.save('banners'); const bn = $('.banner'); if (bn) bn.style.backgroundPosition = `center ${b.pos}%`;
};

/* =========================================================
   TODAY
   ========================================================= */
function weekStripHTML(sel) {
  const today = todayStr();
  return `<div class="pl-week">${weekDays(sel).map(d => {
    const dt = parseYmd(d), hasT = tasksOn(d).length, hasW = anyWorkout(d);
    return `<div class="day-chip ${d === sel ? 'sel' : ''} ${d === today ? 'today' : ''}" data-act="pick-day" data-date="${d}">
      <div class="dn">${DOW[dt.getDay()]}</div><div class="dd">${dt.getDate()}</div>
      <div class="dots">${hasT ? '<span class="dot"></span>' : ''}${hasW ? '<span class="dot fit"></span>' : ''}</div></div>`;
  }).join('')}</div>`;
}
ACT['pick-day'] = el => { UI.sel = el.dataset.date; render(); };
ACT['week-prev'] = () => { UI.sel = addDays(UI.sel, -7); render(); };
ACT['week-next'] = () => { UI.sel = addDays(UI.sel, 7); render(); };

function workoutChecklist(date) {
  const l = fitLog(date) || {}, w = D().fitness.workouts;
  return `<ul class="list">${w.map(x => `
    <li class="item ${(l.done || {})[x.id] ? 'done' : ''}"><label>
      <input type="checkbox" data-act="fit-toggle" data-date="${date}" data-id="${x.id}" ${(l.done || {})[x.id] ? 'checked' : ''}>
      <span>${esc(x.name)} ${x.target ? `<em class="muted">· ${esc(x.target)}</em>` : ''}</span></label></li>`).join('') || '<li class="empty">Add workouts on the Fitness page</li>'}</ul>`;
}
function habitChecklist(date) {
  return `<ul class="list">${D().habits.map(h => {
    const done = habitDone(h, date);
    const wk = h.type === 'weekly' ? ` <em class="muted">${weekDays(date).filter(d => habitDone(h, d)).length}/${h.target} this week</em>` : '';
    return `<li class="item ${done ? 'done' : ''}"><label>
      <input type="checkbox" data-act="habit-toggle" data-date="${date}" data-id="${h.id}" ${done ? 'checked' : ''} ${h.link === 'workout' ? 'disabled title="Checks itself when you log a workout"' : ''}>
      <span>${h.emoji || '✿'} ${esc(h.name)}${wk}${h.link === 'workout' ? ' <em class="muted">(auto)</em>' : ''}</span></label></li>`;
  }).join('') || '<li class="empty">Add habits in Planner → Habit Tracker</li>'}</ul>`;
}
function remindersHTML(date) {
  const today = todayStr();
  const list = D().reminders.filter(r => r.date === date || (!r.done && r.date < today && date === today))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return `<ul class="list">${list.map(r => `
    <li class="item ${r.done ? 'done' : ''}"><label>
      <input type="checkbox" data-act="rem-toggle" data-id="${r.id}" ${r.done ? 'checked' : ''}>
      <span>${esc(r.text)} <em class="muted">${r.date !== date ? fmtDate(r.date, { month: 'short', day: 'numeric' }) + ' · ' : ''}${fmt12(r.time)}</em></span></label>
      <button type="button" class="icon" data-act="rem-del" data-id="${r.id}">✕</button></li>`).join('') || '<li class="empty">No reminders 🌙</li>'}</ul>
    <form class="stack" data-form="rem-add" data-date="${date}" style="gap:6px">
      <input type="text" name="text" placeholder="Remind me to…" required autocomplete="off">
      <div class="add-row"><input type="date" name="date" value="${date}"><input type="time" name="time"><button class="btn accent">Add</button></div>
    </form>`;
}
ACT['fit-toggle'] = (el, e) => {
  const l = fitLog(el.dataset.date, true); l.done[el.dataset.id] = el.checked;
  if (el.checked) burst(e.clientX, e.clientY); Store.save(); render();
};
ACT['habit-toggle'] = (el, e) => {
  const h = D().habits.find(x => x.id === el.dataset.id); if (!h || h.link) return;
  h.log = h.log || {}; if (el.checked) { h.log[el.dataset.date] = true; burst(e.clientX, e.clientY); } else delete h.log[el.dataset.date];
  Store.save(); render();
};
ACT['rem-toggle'] = el => { const r = D().reminders.find(x => x.id === el.dataset.id); if (r) r.done = el.checked; Store.save(); render(); };
ACT['rem-del'] = el => { D().reminders = D().reminders.filter(x => x.id !== el.dataset.id); Store.save(); render(); };
FORM['rem-add'] = (f, v) => {
  if (!v.text.trim()) return;
  D().reminders.push({ id: uid(), text: v.text.trim(), date: v.date || f.dataset.date, time: v.time || '', done: false });
  Store.save(); render(); toast('Reminder added ⏰');
};
ACT.mood = el => { const d = el.dataset.date; D().mood[d] = D().mood[d] === el.dataset.m ? '' : el.dataset.m; Store.save(); render(); };

PAGES.today = {
  label: '🌷 Today',
  render() {
    const d = UI.sel, today = todayStr();
    const h = new Date().getHours();
    const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    const pct = dayProgress(d);
    const isToday = d === today;
    return `
      ${bannerHTML()}
      <section class="card hero">
        <div class="hero-top">
          <div>
            <p class="eyebrow">${fmtDate(today, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
            <h2 class="greet">${greet}, <em class="greet-name">${esc(D().profile.name || CONFIG.name)}</em> <span class="sparkle">✨</span></h2>
            ${quoteHTML()}
          </div>
          <div class="progress-wrap">
            <div class="progress-label"><span>${isToday ? 'Today' : fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}'s progress</span><span>${pct}% ${pct === 100 ? '🎀' : '💗'}</span></div>
            ${progressBar(pct)}
          </div>
        </div>
        <div class="row" style="justify-content:space-between">
          <button type="button" class="icon" data-act="week-prev">‹</button>
          <span class="small muted" style="text-align:center">${isToday ? 'Tap a day to plan ahead' : `<a href="#" data-act="pick-day" data-date="${today}">Back to today</a>`}</span>
          <button type="button" class="icon" data-act="week-next">›</button>
        </div>
        ${weekStripHTML(d)}
      </section>
      <div class="pl-grid">
        <div class="card span-2">${cardHead(`📝 ${isToday ? "Today's" : fmtDate(d, { weekday: 'long' }) + "'s"} tasks`, `<span class="badge">${tasksOn(d).filter(t => t.done).length}/${tasksOn(d).length}</span>`)}${taskListHTML(d)}</div>
        <div class="card">${cardHead('💭 Mood')}
          <div class="moods">${MOODS.map(m => `<button type="button" class="mood ${D().mood[d] === m ? 'sel' : ''}" data-act="mood" data-date="${d}" data-m="${m}">${m}</button>`).join('')}</div>
          <p class="small muted">${D().mood[d] ? 'Feeling ' + D().mood[d] + ' — noted, love.' : 'How are you feeling?'}</p>
        </div>
        <div class="card">${cardHead('🩰 Workout', `<button type="button" class="btn sm" data-act="go" data-page="fitness">Open</button>`)}${workoutChecklist(d)}</div>
        <div class="card">${cardHead('🌱 Habits')}${habitChecklist(d)}</div>
        <div class="card">${cardHead('⏰ Reminders')}${remindersHTML(d)}</div>
      </div>`;
  },
  after() { ensureVerse(); }
};

/* =========================================================
   PLANNER SUB-PAGES
   ========================================================= */

/* 1 · Day & List */
ACT['day-prev'] = () => { UI.sel = addDays(UI.sel, -1); render(); };
ACT['day-next'] = () => { UI.sel = addDays(UI.sel, 1); render(); };
ACT['day-today'] = () => { UI.sel = todayStr(); render(); };
SUBS.day = {
  label: 'Day & List',
  render() {
    const d = UI.sel, b = D().dayBlocks[d] || {};
    const block = (k, label, ph) => `<label class="field">${label}<textarea rows="4" data-in="bind" data-path="dayBlocks.${d}.${k}" placeholder="${ph}">${esc(b[k] || '')}</textarea></label>`;
    return `${dateBar('day', fmtDate(d))}
      <div class="pl-grid">
        <div class="card span-2">${cardHead('🗒 Plan my day')}
          ${block('morning', '☀️ Morning', 'Coffee, gym, emails…')}
          ${block('afternoon', '🌤 Afternoon', 'Errands, deep work…')}
          ${block('evening', '🌙 Evening', 'Dinner, skincare, unwind…')}
        </div>
        <div class="card">${cardHead('✅ To-do list')}${taskListHTML(d)}</div>
      </div>`;
  }
};

/* 2 · Weekly */
const weekRec = key => { const w = D().weekly; if (!w[key]) w[key] = { goals: [], wins: '', drained: '', next: '' }; return w[key]; };
SUBS.weekly = {
  label: 'Weekly',
  render() {
    const key = weekStart(UI.sel), w = D().weekly[key] || { goals: [] }, days = weekDays(UI.sel);
    const label = `Week of ${fmtDate(key, { month: 'long', day: 'numeric' })}`;
    const all = days.flatMap(d => tasksOn(d)); const done = all.filter(t => t.done).length;
    return `${dateBar('wk', label)}
      <div class="pl-grid">
        <div class="card">${cardHead('🎯 This week’s goals')}
          <ul class="list">${(w.goals || []).map(g => `<li class="item ${g.done ? 'done' : ''}"><label><input type="checkbox" data-act="wgoal-toggle" data-week="${key}" data-id="${g.id}" ${g.done ? 'checked' : ''}><span>${esc(g.text)}</span></label><button type="button" class="icon" data-act="wgoal-del" data-week="${key}" data-id="${g.id}">✕</button></li>`).join('') || '<li class="empty">Set 1–3 goals for the week</li>'}</ul>
          <form class="add-row" data-form="wgoal-add" data-week="${key}"><input type="text" name="text" placeholder="New goal…" required autocomplete="off"><button class="btn accent">Add</button></form>
        </div>
        <div class="card span-2">${cardHead('📋 The week’s tasks', `<span class="badge">${done}/${all.length} done</span>`)}
          ${progressBar(all.length ? done / all.length * 100 : 0, true)}
          <div class="pl-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">
            ${days.map(d => `<div class="inner"><div class="eyebrow" style="cursor:pointer" data-act="open-day" data-date="${d}">${fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}</div>
              <ul class="list">${tasksOn(d).map(t => `<li class="item ${t.done ? 'done' : ''}" style="padding:3px 0"><label><input type="checkbox" data-act="task-toggle" data-date="${d}" data-id="${t.id}" ${t.done ? 'checked' : ''}><span class="small">${esc(t.text)}</span></label></li>`).join('') || '<li class="small muted">—</li>'}</ul></div>`).join('')}
          </div>
        </div>
        <div class="card span-3">${cardHead('🪞 Weekly review')}
          <div class="pl-grid">
            ${[['wins', 'Wins this week 🏆'], ['drained', 'What drained me 🫠'], ['next', 'Next week I will… 🌷']].map(([k, l]) =>
              `<label class="field">${l}<textarea rows="4" data-in="week" data-week="${key}" data-key="${k}">${esc(w[k] || '')}</textarea></label>`).join('')}
          </div>
        </div>
      </div>`;
  }
};
ACT['wk-prev'] = () => { UI.sel = addDays(UI.sel, -7); render(); };
ACT['wk-next'] = () => { UI.sel = addDays(UI.sel, 7); render(); };
ACT['wk-today'] = () => { UI.sel = todayStr(); render(); };
ACT['open-day'] = el => { UI.sel = el.dataset.date; UI.sub = 'day'; localStorage.setItem(KEYS.sub, 'day'); render(); };
FORM['wgoal-add'] = (f, v) => { weekRec(f.dataset.week).goals.push({ id: uid(), text: v.text.trim(), done: false }); Store.save(); render(); };
ACT['wgoal-toggle'] = (el, e) => { const g = weekRec(el.dataset.week).goals.find(x => x.id === el.dataset.id); g.done = el.checked; if (g.done) burst(e.clientX, e.clientY); Store.save(); render(); };
ACT['wgoal-del'] = el => { const w = weekRec(el.dataset.week); w.goals = w.goals.filter(x => x.id !== el.dataset.id); Store.save(); render(); };
INPUT.week = el => { weekRec(el.dataset.week)[el.dataset.key] = el.value; Store.save(); };

/* 3 · Monthly */
UI.mCur = UI.mCur || todayStr().slice(0, 7);
function monthStats(y, m) {
  const days = monthDays(y, m).filter(d => d <= todayStr());
  const trained = days.filter(anyWorkout).length;
  const logged = days.reduce((s, d) => s + Object.values((fitLog(d) || {}).done || {}).filter(Boolean).length, 0);
  const daily = D().habits.filter(h => h.type === 'daily');
  const possible = daily.length * days.length;
  const hit = days.reduce((s, d) => s + daily.filter(h => habitDone(h, d)).length, 0);
  const all = monthDays(y, m).flatMap(tasksOn);
  const prefix = `${y}-${pad(m + 1)}`;
  const finished = D().books.filter(b => b.end && b.end.startsWith(prefix)).length;
  const pages = D().books.reduce((s, b) => s + Object.entries(b.log || {}).filter(([d]) => d.startsWith(prefix)).reduce((a, [, n]) => a + num(n), 0), 0);
  return { trained, logged, habitPct: possible ? Math.round(hit / possible * 100) : 0, tDone: all.filter(t => t.done).length, tAll: all.length, finished, pages };
}
SUBS.monthly = {
  label: 'Monthly',
  render() {
    const [y, mm] = UI.mCur.split('-').map(Number), m = mm - 1, id = `m-${UI.mCur}`, p = Store.plans[id] || {};
    const s = monthStats(y, m), f = budgetTotals(y, m);
    const past = Object.keys(Store.plans).filter(k => k.startsWith('m-') && k !== id && REFLECT.some(([q]) => (Store.plans[k][q] || '').trim())).sort().reverse();
    return `${dateBar('mon', `${MONTHS[m]} ${y}`)}
      <div class="stats" style="margin-top:12px">
        <div class="stat"><div class="v">${s.trained}</div><div class="l">🩰 Days trained</div></div>
        <div class="stat"><div class="v">${s.logged}</div><div class="l">💪 Workouts logged</div></div>
        <div class="stat"><div class="v">${s.habitPct}%</div><div class="l">🌱 Habit consistency</div></div>
      </div>
      <div class="pl-grid">
        <div class="card">${cardHead('💸 Financial progress', `<button type="button" class="btn sm" data-act="go" data-page="budget">Budget</button>`)}
          <div class="kv"><span>Income</span><b>${money(f.income)}</b></div>
          <div class="kv"><span>Expenses</span><b>${money(f.expenses)}</b></div>
          <div class="kv"><span>Left over</span><b class="${f.left >= 0 ? 'pos' : 'neg'}">${money(f.left)}</b></div>
        </div>
        <div class="card">${cardHead('✅ Tasks completed')}<div class="big">${s.tDone}<span class="muted" style="font-size:16px"> / ${s.tAll}</span></div>${progressBar(s.tAll ? s.tDone / s.tAll * 100 : 0, true)}</div>
        <div class="card">${cardHead('📚 Reading')}
          <div class="kv"><span>Books finished</span><b>${s.finished}</b></div>
          <div class="kv"><span>Pages read</span><b>${s.pages}</b></div>
        </div>
        <div class="card span-3">${cardHead('🏆 Monthly accomplishments')}<textarea rows="3" data-in="plan" data-plan="${id}" data-key="wins" placeholder="Big or small — they all count 💕">${esc(p.wins || '')}</textarea></div>
        ${REFLECT.map(([k, l]) => `<div class="card ${k === 'change' ? 'span-3' : ''}">${cardHead(l)}<textarea rows="4" data-in="plan" data-plan="${id}" data-key="${k}">${esc(p[k] || '')}</textarea></div>`).join('')}
        <div class="card span-3">${cardHead('🗂 Past reflections')}
          <div class="chips">${past.map(k => `<span class="chip" data-act="mon-go" data-m="${k.slice(2)}">${MONTHS[Number(k.slice(7)) - 1]} ${k.slice(2, 6)}</span>`).join('') || '<span class="muted">Your past months will show up here.</span>'}</div>
        </div>
      </div>`;
  }
};
const shiftMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
ACT['mon-prev'] = () => { UI.mCur = shiftMonth(UI.mCur, -1); render(); };
ACT['mon-next'] = () => { UI.mCur = shiftMonth(UI.mCur, 1); render(); };
ACT['mon-today'] = () => { UI.mCur = todayStr().slice(0, 7); render(); };
ACT['mon-go'] = el => { UI.mCur = el.dataset.m; render(); };

/* 4 · Quarterly */
UI.qCur = UI.qCur || { y: new Date().getFullYear(), q: Math.floor(new Date().getMonth() / 3) + 1 };
SUBS.quarterly = {
  label: 'Quarterly',
  render() {
    const { y, q } = UI.qCur, id = `q-${y}-Q${q}`, p = Store.plans[id] || {};
    const months = [0, 1, 2].map(i => MONTHS[(q - 1) * 3 + i]).join(' · ');
    return `${dateBar('qtr', `Q${q} ${y} <span class="small muted">${months}</span>`)}
      <div class="pl-grid">
        ${CATS.map(c => `<div class="card ${c.id === 'family' ? '' : ''}">${cardHead(`${c.emoji} ${c.name} focus`)}<textarea rows="3" data-in="plan" data-plan="${id}" data-key="focus_${c.id}" placeholder="What I’m focusing on this quarter…">${esc(p['focus_' + c.id] || '')}</textarea></div>`).join('')}
        <div class="card span-2">${cardHead('🏆 Quarter highlights')}<textarea rows="3" data-in="plan" data-plan="${id}" data-key="wins">${esc(p.wins || '')}</textarea></div>
        ${REFLECT.map(([k, l]) => `<div class="card">${cardHead(l)}<textarea rows="4" data-in="plan" data-plan="${id}" data-key="${k}">${esc(p[k] || '')}</textarea></div>`).join('')}
        <div class="card span-2">${cardHead('🔗 This year’s goals')}<p class="muted small">Your yearly goals live in Yearly — each quarter, check what moved forward.</p><button type="button" class="btn sm" data-act="sub" data-sub="yearly">Open ${y} goals</button></div>
      </div>`;
  }
};
ACT['qtr-prev'] = () => { let { y, q } = UI.qCur; q--; if (q < 1) { q = 4; y--; } UI.qCur = { y, q }; render(); };
ACT['qtr-next'] = () => { let { y, q } = UI.qCur; q++; if (q > 4) { q = 1; y++; } UI.qCur = { y, q }; render(); };
ACT['qtr-today'] = () => { UI.qCur = { y: new Date().getFullYear(), q: Math.floor(new Date().getMonth() / 3) + 1 }; render(); };

/* 5 · Yearly */
UI.yCur = UI.yCur || new Date().getFullYear();
const yPlan = y => { const p = Store.plan(`y-${y}`); p.goals = p.goals || {}; CATS.forEach(c => { p.goals[c.id] = p.goals[c.id] || []; }); return p; };
SUBS.yearly = {
  label: 'Yearly',
  render() {
    const y = UI.yCur, id = `y-${y}`, p = Store.plans[id] || { goals: {} };
    const cat = c => {
      const goals = (p.goals || {})[c.id] || [];
      const done = goals.filter(g => g.done).length;
      return `<div class="card">${cardHead(`${c.emoji} ${c.name}`, `<span class="badge">${done}/${goals.length}</span>`)}
        ${goals.map(g => `<div class="ygoal">
          <div class="item ${g.done ? 'done' : ''}" style="padding:0"><label><input type="checkbox" data-act="yg-toggle" data-cat="${c.id}" data-id="${g.id}" ${g.done ? 'checked' : ''}><span><b>${esc(g.text)}</b></span></label>
            <button type="button" class="icon" data-act="yg-del" data-cat="${c.id}" data-id="${g.id}">✕</button></div>
          <ul class="list ms">${(g.ms || []).map(m => `<li class="item ${m.done ? 'done' : ''}"><label><input type="checkbox" data-act="ym-toggle" data-cat="${c.id}" data-gid="${g.id}" data-id="${m.id}" ${m.done ? 'checked' : ''}><span>${esc(m.text)}</span></label><button type="button" class="icon" data-act="ym-del" data-cat="${c.id}" data-gid="${g.id}" data-id="${m.id}">✕</button></li>`).join('')}</ul>
          <form class="add-row ms" data-form="ym-add" data-cat="${c.id}" data-gid="${g.id}"><input type="text" name="text" placeholder="+ milestone or task" required autocomplete="off"></form>
        </div>`).join('') || '<p class="empty">No goals yet</p>'}
        <form class="add-row" data-form="yg-add" data-cat="${c.id}"><input type="text" name="text" placeholder="New ${c.name.toLowerCase()} goal…" required autocomplete="off"><button class="btn accent">Add</button></form>
      </div>`;
    };
    return `${dateBar('yr', `${y} ✨`)}
      <div class="pl-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">${CATS.map(cat).join('')}</div>
      <div class="pl-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
        ${YEAR_Q.map(([k, l]) => `<div class="card">${cardHead(l)}<textarea rows="4" data-in="plan" data-plan="${id}" data-key="${k}">${esc(p[k] || '')}</textarea></div>`).join('')}
      </div>`;
  }
};
const findYG = (cat, gid) => (yPlan(UI.yCur).goals[cat] || []).find(g => g.id === gid);
ACT['yr-prev'] = () => { UI.yCur--; render(); };
ACT['yr-next'] = () => { UI.yCur++; render(); };
ACT['yr-today'] = () => { UI.yCur = new Date().getFullYear(); render(); };
FORM['yg-add'] = (f, v) => { yPlan(UI.yCur).goals[f.dataset.cat].push({ id: uid(), text: v.text.trim(), done: false, ms: [] }); Store.savePlan(`y-${UI.yCur}`); render(); };
ACT['yg-toggle'] = (el, e) => { const g = findYG(el.dataset.cat, el.dataset.id); g.done = el.checked; if (g.done) burst(e.clientX, e.clientY); Store.savePlan(`y-${UI.yCur}`); render(); };
ACT['yg-del'] = el => { if (!confirm('Delete this goal?')) return; const p = yPlan(UI.yCur); p.goals[el.dataset.cat] = p.goals[el.dataset.cat].filter(g => g.id !== el.dataset.id); Store.savePlan(`y-${UI.yCur}`); render(); };
FORM['ym-add'] = (f, v) => { const g = findYG(f.dataset.cat, f.dataset.gid); (g.ms = g.ms || []).push({ id: uid(), text: v.text.trim(), done: false }); Store.savePlan(`y-${UI.yCur}`); render(); };
ACT['ym-toggle'] = (el, e) => { const m = findYG(el.dataset.cat, el.dataset.gid).ms.find(x => x.id === el.dataset.id); m.done = el.checked; if (m.done) burst(e.clientX, e.clientY); Store.savePlan(`y-${UI.yCur}`); render(); };
ACT['ym-del'] = el => { const g = findYG(el.dataset.cat, el.dataset.gid); g.ms = g.ms.filter(x => x.id !== el.dataset.id); Store.savePlan(`y-${UI.yCur}`); render(); };

/* 6 · Goals */
SUBS.goals = {
  label: 'Goals',
  render() {
    const sg = Store.budget.savingsGoals || [];
    const cur = sg.reduce((s, g) => s + num(g.current), 0), tgt = sg.reduce((s, g) => s + num(g.target), 0);
    return `<div class="pl-grid">
      <div class="card">${cardHead('🐷 Savings goals', `<button type="button" class="btn sm" data-act="go" data-page="budget">Open</button>`)}
        <div class="goal-top"><span class="big">${money(cur)}</span><span class="muted">of ${money(tgt)}</span></div>
        ${progressBar(tgt ? cur / tgt * 100 : 0)}
        <p class="small muted">${sg.length} savings goal${sg.length === 1 ? '' : 's'} from your Budget</p>
      </div>
      ${D().goals.map(g => {
        const pct = num(g.target) ? num(g.current) / num(g.target) * 100 : 0;
        return `<div class="card">
          <div class="goal-top"><span class="goal-name">${esc(g.emoji || '🎯')} ${esc(g.name)}</span><button type="button" class="icon" data-act="goal-del" data-id="${g.id}">✕</button></div>
          <div class="goal-top"><span class="big">${Math.round(pct)}%</span><span class="muted">${esc(g.current)} / ${esc(g.target)} ${esc(g.unit || '')}</span></div>
          ${progressBar(pct)}
          <div class="nums">
            <label class="field">Current<input type="number" value="${esc(g.current)}" data-ch="goal-field" data-id="${g.id}" data-f="current"></label>
            <label class="field">Target<input type="number" value="${esc(g.target)}" data-ch="goal-field" data-id="${g.id}" data-f="target"></label>
            <label class="field">Unit<input type="text" value="${esc(g.unit || '')}" data-ch="goal-field" data-id="${g.id}" data-f="unit"></label>
          </div>
        </div>`;
      }).join('')}
      <div class="card">${cardHead('✨ New goal')}
        <form class="stack" data-form="goal-add" style="gap:6px">
          <div class="add-row"><input type="text" name="emoji" placeholder="🎯" style="max-width:56px"><input type="text" name="name" placeholder="Goal name" required></div>
          <div class="nums"><input type="number" name="current" placeholder="Now" value="0"><input type="number" name="target" placeholder="Target" required><input type="text" name="unit" placeholder="Unit"></div>
          <button class="btn accent">Add goal</button>
        </form>
      </div>
    </div>`;
  }
};
FORM['goal-add'] = (f, v) => { D().goals.push({ id: uid(), name: v.name.trim(), emoji: v.emoji.trim() || '🎯', current: num(v.current), target: num(v.target), unit: v.unit.trim() }); Store.save(); render(); };
CHANGE['goal-field'] = el => {
  const g = D().goals.find(x => x.id === el.dataset.id); if (!g) return;
  const before = num(g.current) >= num(g.target);
  g[el.dataset.f] = el.dataset.f === 'unit' ? el.value : num(el.value); Store.save(); render();
  if (!before && num(g.current) >= num(g.target) && num(g.target)) { const r = $('.page').getBoundingClientRect(); burst(r.width / 2, 200); toast('Goal reached! 🎉'); }
};
ACT['goal-del'] = el => { if (!confirm('Delete this goal?')) return; D().goals = D().goals.filter(x => x.id !== el.dataset.id); Store.save(); render(); };

/* 7 · Habit Tracker */
UI.hMonth = UI.hMonth || todayStr().slice(0, 7);
function habitStreak(h) {
  const today = todayStr();
  if (h.type === 'weekly') {
    let n = 0, ws = weekStart(today);
    if (weekDays(ws).filter(d => habitDone(h, d)).length < h.target) ws = addDays(ws, -7);
    while (weekDays(ws).filter(d => habitDone(h, d)).length >= h.target) { n++; ws = addDays(ws, -7); if (n > 520) break; }
    return `${n} wk`;
  }
  let d = habitDone(h, today) ? today : addDays(today, -1), n = 0;
  while (habitDone(h, d)) { n++; d = addDays(d, -1); if (n > 3650) break; }
  return `${n} day${n === 1 ? '' : 's'}`;
}
function habit30(h) {
  const today = todayStr(); let hit = 0;
  for (let i = 0; i < 30; i++) if (habitDone(h, addDays(today, -i))) hit++;
  return h.type === 'weekly' ? Math.min(100, Math.round(hit / (h.target * 30 / 7) * 100)) : Math.round(hit / 30 * 100);
}
SUBS.habits = {
  label: 'Habit Tracker',
  render() {
    const [y, mm] = UI.hMonth.split('-').map(Number), m = mm - 1;
    const daily = D().habits.filter(h => h.type === 'daily'), first = new Date(y, m, 1).getDay();
    const today = todayStr();
    const cells = DOW.map(d => `<div class="cal-head">${d}</div>`).join('') +
      '<div class="heat blank"></div>'.repeat(first) +
      monthDays(y, m).map(d => {
        const share = daily.length ? daily.filter(h => habitDone(h, d)).length / daily.length : 0;
        return `<div class="heat" style="--o:${d > today ? 0 : (share * .85).toFixed(2)}" title="${Math.round(share * 100)}%"><span>${parseYmd(d).getDate()}</span></div>`;
      }).join('');
    return `<div class="pl-grid">
      <div class="card span-2">${cardHead('🌱 My habits')}
        <div class="table-wrap"><table class="table"><thead><tr><th>Habit</th><th>Type</th><th>Streak</th><th>30-day</th><th></th></tr></thead><tbody>
          ${D().habits.map(h => `<tr>
            <td>${esc(h.emoji || '✿')} ${esc(h.name)}${h.link === 'workout' ? ' <span class="badge">auto · workout</span>' : ''}</td>
            <td>${h.type === 'weekly' ? `${h.target}× / week` : 'Daily'}</td>
            <td>🔥 ${habitStreak(h)}</td>
            <td style="min-width:110px">${progressBar(habit30(h), true)}<span class="small muted">${habit30(h)}%</span></td>
            <td><button type="button" class="icon" data-act="habit-del" data-id="${h.id}">✕</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No habits yet</td></tr>'}
        </tbody></table></div>
      </div>
      <div class="card">${cardHead('✨ New habit')}
        <form class="stack" data-form="habit-add" style="gap:6px">
          <div class="add-row"><input type="text" name="emoji" placeholder="🌸" style="max-width:56px"><input type="text" name="name" placeholder="Habit name" required></div>
          <select name="type"><option value="daily">Daily</option><option value="weekly">Weekly</option></select>
          <label class="field">Times per week (weekly habits)<input type="number" name="target" min="1" max="7" value="3"></label>
          <div class="item" style="padding:0"><label><input type="checkbox" name="link" value="workout"><span>Auto-check when I log a workout</span></label></div>
          <button class="btn accent">Add habit</button>
        </form>
      </div>
      <div class="card span-3">${cardHead(`🗓 ${MONTHS[m]} ${y} heatmap`, `<div class="nav-arrows"><button type="button" class="icon" data-act="hm-prev">‹</button><button type="button" class="icon" data-act="hm-next">›</button></div>`)}
        <p class="small muted">Deeper pink = more daily habits done that day.</p>
        <div class="pl-cal">${cells}</div>
      </div>
    </div>`;
  }
};
FORM['habit-add'] = (f, v) => {
  D().habits.push({ id: uid(), name: v.name.trim(), emoji: v.emoji.trim() || '🌸', type: v.type, target: v.type === 'weekly' ? Math.max(1, Math.min(7, num(v.target) || 1)) : 7, link: v.link || undefined, log: {} });
  Store.save(); render(); toast('Habit added 🌱');
};
ACT['habit-del'] = el => { if (!confirm('Delete this habit and its history?')) return; D().habits = D().habits.filter(h => h.id !== el.dataset.id); Store.save(); render(); };
ACT['hm-prev'] = () => { UI.hMonth = shiftMonth(UI.hMonth, -1); render(); };
ACT['hm-next'] = () => { UI.hMonth = shiftMonth(UI.hMonth, 1); render(); };

/* 8 · Reading */
UI.bookResults = UI.bookResults || [];
const SHELVES = [['want', '💭 Want to read'], ['reading', '📖 Reading'], ['done', '✅ Done']];
function bookCard(b) {
  const pct = num(b.total) ? Math.min(100, num(b.read) / num(b.total) * 100) : 0;
  return `<div class="book">
    ${b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : '<div class="nocover">📕</div>'}
    <div><div class="t">${esc(b.title)}</div><div class="a">${esc(b.author || '')}</div>
      <div class="stars">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="${n <= (b.rating || 0) ? 'on' : ''}" data-act="book-rate" data-id="${b.id}" data-n="${n}">★</button>`).join('')}</div>
      ${b.shelf !== 'want' ? `${progressBar(pct, true)}<span class="small muted">${num(b.read)} / ${num(b.total) || '?'} pages</span>` : ''}
    </div>
    <div class="ctrls">
      <div class="add-row">
        <select data-ch="book-shelf" data-id="${b.id}">${SHELVES.map(([k, l]) => `<option value="${k}" ${b.shelf === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button type="button" class="icon" data-act="book-del" data-id="${b.id}">✕</button>
      </div>
      ${b.shelf === 'reading' ? `<form class="add-row" data-form="book-log" data-id="${b.id}"><input type="number" name="pages" placeholder="+ pages today" min="1" required><button class="btn sm accent">Log</button></form>` : ''}
      ${b.shelf !== 'want' ? `<div class="add-row">
        <input type="number" placeholder="Total pages" value="${esc(b.total || '')}" data-ch="book-field" data-id="${b.id}" data-f="total" title="Total pages">
        <input type="date" value="${esc(b.start || '')}" data-ch="book-field" data-id="${b.id}" data-f="start" title="Started">
        ${b.shelf === 'done' ? `<input type="date" value="${esc(b.end || '')}" data-ch="book-field" data-id="${b.id}" data-f="end" title="Finished">` : ''}
      </div>` : ''}
    </div>
  </div>`;
}
SUBS.reading = {
  label: 'Reading',
  render() {
    const R = UI.bookResults;
    return `<div class="card">${cardHead('🔎 Find a book')}
        <form class="add-row" data-form="book-search"><input type="text" name="q" placeholder="Title or author…" value="${esc(UI.bookQ || '')}" required><button class="btn dark">Search</button></form>
        ${UI.bookLoading ? '<p class="muted">Searching the library… 📚</p>' : ''}
        ${R.length ? `<div class="results">${R.map((r, i) => `<div class="result">
          ${r.cover ? `<img src="${esc(r.cover)}" alt="">` : '<div class="nocover"></div>'}
          <div><b>${esc(r.title)}</b>${esc(r.author || '')}${r.pages ? ` · ${r.pages}p` : ''}</div>
          <button type="button" class="btn sm accent" data-act="book-add" data-i="${i}">+ Add</button></div>`).join('')}</div>
          <button type="button" class="btn sm ghost" data-act="book-clear">Clear results</button>` : ''}
        <form class="add-row" data-form="book-manual"><input type="text" name="title" placeholder="…or add one by hand: title" required><input type="text" name="author" placeholder="Author"><button class="btn">Add</button></form>
      </div>
      <div class="shelves" style="margin-top:12px">
        ${SHELVES.map(([k, l]) => { const list = D().books.filter(b => b.shelf === k); return `<div class="card">${cardHead(l, `<span class="badge">${list.length}</span>`)}${list.map(bookCard).join('') || '<p class="empty">Empty shelf</p>'}</div>`; }).join('')}
      </div>`;
  }
};
FORM['book-search'] = async (f, v) => {
  UI.bookQ = v.q; UI.bookLoading = true; UI.bookResults = []; render();
  try {
    const r = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(v.q)}&limit=8&fields=title,author_name,cover_i,number_of_pages_median`);
    const j = await r.json();
    UI.bookResults = (j.docs || []).map(d => ({ title: d.title, author: (d.author_name || [])[0] || '', cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : '', pages: d.number_of_pages_median || '' }));
    if (!UI.bookResults.length) toast('No books found — try another search');
  } catch { toast('Search is unavailable right now'); }
  UI.bookLoading = false; render();
};
ACT['book-add'] = el => {
  const r = UI.bookResults[el.dataset.i]; if (!r) return;
  D().books.unshift({ id: uid(), title: r.title, author: r.author, cover: r.cover, total: r.pages || '', read: 0, shelf: 'want', rating: 0, start: '', end: '', log: {} });
  Store.save(); render(); toast('Added to Want to read 💭');
};
ACT['book-clear'] = () => { UI.bookResults = []; UI.bookQ = ''; render(); };
FORM['book-manual'] = (f, v) => { D().books.unshift({ id: uid(), title: v.title.trim(), author: v.author.trim(), cover: '', total: '', read: 0, shelf: 'want', rating: 0, start: '', end: '', log: {} }); Store.save(); render(); };
const findBook = id => D().books.find(b => b.id === id);
ACT['book-rate'] = el => { const b = findBook(el.dataset.id); b.rating = b.rating === Number(el.dataset.n) ? 0 : Number(el.dataset.n); Store.save(); render(); };
ACT['book-del'] = el => { if (!confirm('Remove this book?')) return; D().books = D().books.filter(b => b.id !== el.dataset.id); Store.save(); render(); };
CHANGE['book-shelf'] = el => {
  const b = findBook(el.dataset.id); b.shelf = el.value;
  if (b.shelf === 'reading' && !b.start) b.start = todayStr();
  if (b.shelf === 'done') { if (!b.end) b.end = todayStr(); if (num(b.total)) b.read = num(b.total); const r = el.getBoundingClientRect(); burst(r.left + 40, r.top); toast('Another one done! 📚✨'); }
  Store.save(); render();
};
CHANGE['book-field'] = el => { const b = findBook(el.dataset.id); b[el.dataset.f] = el.dataset.f === 'total' ? num(el.value) : el.value; Store.save(); render(); };
FORM['book-log'] = (f, v) => {
  const b = findBook(f.dataset.id), n = num(v.pages); if (!n) return;
  b.read = num(b.read) + n; b.log = b.log || {}; b.log[todayStr()] = num(b.log[todayStr()]) + n;
  Store.save(); render(); toast(`+${n} pages 📖`);
};

/* 9 · Bucket list */
SUBS.bucket = {
  label: 'Bucket List',
  render() {
    const B = D().bucket, done = B.filter(x => x.done).length;
    return `<div class="pl-grid">
      <div class="card span-2">${cardHead('🌍 Life bucket list', `<span class="badge">${done}/${B.length}</span>`)}
        ${progressBar(B.length ? done / B.length * 100 : 0, true)}
        <ul class="list">${B.map(x => `<li class="item ${x.done ? 'done' : ''}"><label><input type="checkbox" data-act="bucket-toggle" data-id="${x.id}" ${x.done ? 'checked' : ''}><span>${esc(x.text)}</span></label><button type="button" class="icon" data-act="bucket-del" data-id="${x.id}">✕</button></li>`).join('') || '<li class="empty">Dream big — Paris? A puppy? Learn to surf? 🌊</li>'}</ul>
        <form class="add-row" data-form="bucket-add"><input type="text" name="text" placeholder="Someday I will…" required autocomplete="off"><button class="btn accent">Add</button></form>
      </div>
      <div class="card">${cardHead('💫 Little reminder')}<p class="affirm">Life is meant to be lived, not just planned. Check one off this year.</p></div>
    </div>`;
  }
};
FORM['bucket-add'] = (f, v) => { D().bucket.push({ id: uid(), text: v.text.trim(), done: false }); Store.save(); render(); };
ACT['bucket-toggle'] = (el, e) => { const x = D().bucket.find(b => b.id === el.dataset.id); x.done = el.checked; if (x.done) burst(e.clientX, e.clientY); Store.save(); render(); };
ACT['bucket-del'] = el => { D().bucket = D().bucket.filter(b => b.id !== el.dataset.id); Store.save(); render(); };

PAGES.planner = { label: '📒 Planner', render: () => '' };

/* =========================================================
   CALENDAR (+ Apple Calendar .ics + Telegram placeholder)
   ========================================================= */
UI.calM = UI.calM || todayStr().slice(0, 7);
UI.calSel = UI.calSel || todayStr();
function icsDate(d) { return d.replace(/-/g, ''); }
function icsEvent({ title, date, time, mins = 60, alarm }) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  let start, end;
  if (time) {
    const [h, m] = time.split(':').map(Number), s = parseYmd(date); s.setHours(h, m);
    const e = new Date(s.getTime() + mins * 60000);
    const f = dt => `${ymd(dt).replace(/-/g, '')}T${pad(dt.getHours())}${pad(dt.getMinutes())}00`;
    start = `DTSTART:${f(s)}`; end = `DTEND:${f(e)}`;
  } else { start = `DTSTART;VALUE=DATE:${icsDate(date)}`; end = `DTEND;VALUE=DATE:${icsDate(addDays(date, 1))}`; }
  const clean = String(title).replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, ' ');
  return ['BEGIN:VEVENT', `UID:${uid()}@jewel-lifeos`, `DTSTAMP:${stamp}`, start, end, `SUMMARY:${clean}`,
    ...(alarm ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean}`, `TRIGGER:${alarm}`, 'END:VALARM'] : []), 'END:VEVENT'].join('\r\n');
}
function downloadICS(events, name) {
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jewel Life OS//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' }));
  a.download = `${name}.ics`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1500); toast('Calendar file ready 📅');
}
PAGES.calendar = {
  label: '🗓 Calendar',
  render() {
    const [y, mm] = UI.calM.split('-').map(Number), m = mm - 1, first = new Date(y, m, 1).getDay(), today = todayStr(), sel = UI.calSel;
    const cells = DOW.map(d => `<div class="cal-head">${d}</div>`).join('') + '<div class="cal-cell blank"></div>'.repeat(first) +
      monthDays(y, m).map(d => {
        const t = tasksOn(d).length, w = anyWorkout(d), r = D().reminders.some(x => x.date === d);
        return `<div class="cal-cell ${d === today ? 'today' : ''} ${d === sel ? 'sel' : ''}" data-act="cal-pick" data-date="${d}">
          <span class="n">${parseYmd(d).getDate()}</span><div class="dots">${t ? '<span class="dot"></span>' : ''}${w ? '<span class="dot fit"></span>' : ''}${r ? '<span class="dot rem"></span>' : ''}</div></div>`;
      }).join('');
    const T = D().telegram || {};
    return `${dateBar('cal', `${MONTHS[m]} ${y}`)}
      <div class="pl-grid">
        <div class="card span-2"><div class="pl-cal">${cells}</div>
          <div class="row small muted" style="flex:none;gap:14px"><span><span class="dot"></span> Tasks</span><span><span class="dot fit"></span> Workout</span><span><span class="dot rem"></span> Reminder</span></div>
        </div>
        <div class="card">${cardHead(`📍 ${fmtDate(sel, { weekday: 'long', month: 'short', day: 'numeric' })}`, `<button type="button" class="btn sm" data-act="cal-open" data-date="${sel}">Open day</button>`)}
          ${taskListHTML(sel)}
          ${D().reminders.filter(r => r.date === sel).map(r => `<div class="kv"><span>⏰ ${esc(r.text)}</span><b>${fmt12(r.time)}</b></div>`).join('')}
          ${anyWorkout(sel) ? '<p class="small pos">🩰 Workout logged</p>' : ''}
        </div>
        <div class="card">${cardHead('🍎 Apple Calendar')}
          <p class="small muted">Makes a calendar file — on iPhone, tap it and choose “Add All”.</p>
          <form class="stack" data-form="ics-make" style="gap:6px">
            <input type="text" name="title" placeholder="Event title" required>
            <div class="add-row"><input type="date" name="date" value="${sel}" required><input type="time" name="time"></div>
            <select name="alarm"><option value="">No reminder</option><option value="PT0M">At start</option><option value="-PT10M" selected>10 min before</option><option value="-PT1H">1 hour before</option><option value="-P1D">1 day before</option></select>
            <button class="btn accent">Download event</button>
          </form>
          <button type="button" class="btn" data-act="ics-week">📤 Export this week’s tasks</button>
        </div>
        <div class="card span-2">${cardHead('💬 Telegram reminders', '<span class="badge">Coming soon</span>')}
          <p class="small muted">Text-message check-ins and reminders get switched on after the cloud setup. Save the connection details here once the bot is ready.</p>
          <div class="row">
            <label class="field">Worker URL<input type="url" value="${esc(T.url || '')}" data-in="bind" data-path="telegram.url" placeholder="https://…workers.dev"></label>
            <label class="field">Sync key<input type="password" value="${esc(T.key || '')}" data-in="bind" data-path="telegram.key" placeholder="••••••"></label>
          </div>
        </div>
      </div>`;
  }
};
ACT['cal-prev'] = () => { UI.calM = shiftMonth(UI.calM, -1); render(); };
ACT['cal-next'] = () => { UI.calM = shiftMonth(UI.calM, 1); render(); };
ACT['cal-today'] = () => { UI.calM = todayStr().slice(0, 7); UI.calSel = todayStr(); render(); };
ACT['cal-pick'] = el => { UI.calSel = el.dataset.date; render(); };
ACT['cal-open'] = el => { UI.sel = el.dataset.date; go('today'); };
FORM['ics-make'] = (f, v) => downloadICS([icsEvent({ title: v.title, date: v.date, time: v.time, alarm: v.alarm })], v.title.slice(0, 30).replace(/[^\w ]/g, '') || 'event');
ACT['ics-week'] = () => {
  const ev = weekDays(UI.calSel).flatMap(d => tasksOn(d).filter(t => !t.done).map(t => icsEvent({ title: t.text, date: d, time: t.time, alarm: t.time ? '-PT10M' : 'PT9H' })));
  if (!ev.length) return toast('No open tasks this week 🌸');
  downloadICS(ev, `week-of-${weekStart(UI.calSel)}`);
};

/* =========================================================
   NOTEBOOK
   ========================================================= */
PAGES.notebook = {
  label: '📝 Notebook',
  render() {
    const N = D().notes.slice().sort((a, b) => b.updated - a.updated);
    if (!UI.noteId || !N.find(n => n.id === UI.noteId)) UI.noteId = N[0]?.id;
    const n = N.find(x => x.id === UI.noteId);
    return `<div class="notebook">
      <div class="card">${cardHead('📒 Pages', `<button type="button" class="btn sm accent" data-act="note-new">New page +</button>`)}
        <div class="list" id="noteList">${N.map(x => `<button type="button" class="note-link ${x.id === UI.noteId ? 'active' : ''}" data-act="note-open" data-id="${x.id}"><span class="nt">${esc(x.title || 'Untitled')}</span><small>${new Date(x.updated).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></button>`).join('') || '<p class="empty">No pages yet</p>'}</div>
      </div>
      <div class="card">${n ? `
        <div class="card-head"><input type="text" class="note-title" value="${esc(n.title)}" placeholder="Untitled" data-in="note" data-f="title"><button type="button" class="btn sm danger" data-act="note-del">Delete page</button></div>
        <textarea class="note-body" data-in="note" data-f="body" placeholder="Write anything… ✍️">${esc(n.body)}</textarea>
        <p class="small muted">Autosaves as you type 💾</p>` : '<p class="empty">Create a page to start writing ✨</p>'}
      </div>
    </div>`;
  }
};
ACT['note-new'] = () => { const n = { id: uid(), title: '', body: '', updated: Date.now() }; D().notes.push(n); UI.noteId = n.id; Store.save(); render(); $('.note-title')?.focus(); };
ACT['note-open'] = el => { UI.noteId = el.dataset.id; render(); };
ACT['note-del'] = () => { if (!confirm('Delete this page?')) return; D().notes = D().notes.filter(n => n.id !== UI.noteId); UI.noteId = null; Store.save(); render(); };
INPUT.note = el => {
  const n = D().notes.find(x => x.id === UI.noteId); if (!n) return;
  n[el.dataset.f] = el.value; n.updated = Date.now(); Store.save();
  if (el.dataset.f === 'title') { const l = $(`.note-link[data-id="${n.id}"] .nt`); if (l) l.textContent = el.value || 'Untitled'; }
};

/* =========================================================
   FITNESS
   ========================================================= */
PAGES.fitness = {
  label: '🧘‍♀️ Fitness',
  render() {
    const F = D().fitness, d = UI.sel, l = fitLog(d) || { done: {}, care: {}, meals: {}, water: 0 };
    const dayN = Math.floor((parseYmd(d) - parseYmd(F.start || d)) / 864e5) + 1;
    const water = num(F.targets.water) || 8;
    const tgt = (k, label, ph) => `<label class="field">${label}<input type="text" value="${esc(F.targets[k] ?? '')}" data-in="bind" data-path="fitness.targets.${k}" placeholder="${ph}"></label>`;
    const meal = (k, label) => `<label class="field">${label}<textarea rows="2" data-in="fitday" data-date="${d}" data-path="meals.${k}" placeholder="What did you have?">${esc((l.meals || {})[k] || '')}</textarea></label>`;
    return `<div class="card">
        <div class="hero-top">
          <div><p class="eyebrow">${dayN > 0 ? `Day ${dayN}` : `Starts in ${1 - dayN} day${dayN === 0 ? '' : 's'}`}</p>
            <input type="text" class="note-title" value="${esc(F.program)}" data-in="bind" data-path="fitness.program"></div>
          <label class="field" style="max-width:180px">Program start<input type="date" value="${esc(F.start)}" data-ch="fit-start"></label>
        </div>
      </div>
      <div style="margin-top:12px">${dateBar('fday', fmtDate(d))}</div>
      <div class="pl-grid">
        <div class="card">${cardHead('🩰 Workouts')}
          <ul class="list">${F.workouts.map(x => `<li class="item ${(l.done || {})[x.id] ? 'done' : ''}"><label><input type="checkbox" data-act="fit-toggle" data-date="${d}" data-id="${x.id}" ${(l.done || {})[x.id] ? 'checked' : ''}><span>${esc(x.name)} ${x.target ? `<em class="muted">· ${esc(x.target)}</em>` : ''}</span></label><button type="button" class="icon" data-act="wo-del" data-id="${x.id}">✕</button></li>`).join('') || '<li class="empty">Add your first workout</li>'}</ul>
          <form class="add-row" data-form="wo-add"><input type="text" name="name" placeholder="Workout" required><input type="text" name="target" placeholder="30 min" style="max-width:90px"><button class="btn accent">Add</button></form>
        </div>
        <div class="card">${cardHead('🧴 Self-care & supplements')}
          <ul class="list">${F.care.map(x => `<li class="item ${(l.care || {})[x.id] ? 'done' : ''}"><label><input type="checkbox" data-act="care-toggle" data-date="${d}" data-id="${x.id}" ${(l.care || {})[x.id] ? 'checked' : ''}><span>${esc(x.name)}</span></label><button type="button" class="icon" data-act="care-del" data-id="${x.id}">✕</button></li>`).join('')}</ul>
          <form class="add-row" data-form="care-add"><input type="text" name="name" placeholder="Add item…" required><button class="btn accent">Add</button></form>
        </div>
        <div class="card">${cardHead('💧 Water', `<span class="badge">${num(l.water)}/${water}</span>`)}
          <div class="water">${[...Array(water)].map((_, i) => `<button type="button" class="${i < num(l.water) ? 'on' : ''}" data-act="water" data-date="${d}" data-n="${i + 1}">🩷</button>`).join('')}</div>
          <p class="small muted">Tap a heart for each glass.</p>
        </div>
        <div class="card span-2">${cardHead('🥗 Meals')}
          <div class="pl-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">${meal('breakfast', 'Breakfast')}${meal('lunch', 'Lunch')}${meal('dinner', 'Dinner')}${meal('snack', 'Snacks')}</div>
        </div>
        <div class="card">${cardHead('🎯 Daily targets')}
          ${tgt('calories', 'Calories', 'e.g. 1,900')}${tgt('protein', 'Protein', 'e.g. 120g')}${tgt('steps', 'Steps', 'e.g. 8,000')}
          <label class="field">Glasses of water<input type="number" min="1" max="16" value="${water}" data-ch="water-target"></label>
        </div>
        <div class="card span-2">${cardHead('📝 Notes')}<textarea rows="4" data-in="fitday" data-date="${d}" data-path="notes" placeholder="How did your body feel today?">${esc(l.notes || '')}</textarea></div>
        <div class="card">${cardHead('🎀 Day complete')}
          <div class="toggle-big ${l.complete ? 'on' : ''}" data-act="fit-complete" data-date="${d}">${l.complete ? '✨ Done — so proud of you!' : 'Tap when you’ve finished today'}</div>
        </div>
      </div>`;
  }
};
ACT['fday-prev'] = () => { UI.sel = addDays(UI.sel, -1); render(); };
ACT['fday-next'] = () => { UI.sel = addDays(UI.sel, 1); render(); };
ACT['fday-today'] = () => { UI.sel = todayStr(); render(); };
CHANGE['fit-start'] = el => { D().fitness.start = el.value || todayStr(); Store.save(); render(); };
FORM['wo-add'] = (f, v) => { D().fitness.workouts.push({ id: uid(), name: v.name.trim(), target: v.target.trim() }); Store.save(); render(); };
ACT['wo-del'] = el => { D().fitness.workouts = D().fitness.workouts.filter(x => x.id !== el.dataset.id); Store.save(); render(); };
FORM['care-add'] = (f, v) => { D().fitness.care.push({ id: uid(), name: v.name.trim() }); Store.save(); render(); };
ACT['care-del'] = el => { D().fitness.care = D().fitness.care.filter(x => x.id !== el.dataset.id); Store.save(); render(); };
ACT['care-toggle'] = el => { const l = fitLog(el.dataset.date, true); l.care = l.care || {}; l.care[el.dataset.id] = el.checked; Store.save(); render(); };
ACT.water = (el, e) => { const l = fitLog(el.dataset.date, true), n = Number(el.dataset.n); l.water = num(l.water) === n ? n - 1 : n; if (l.water >= (num(D().fitness.targets.water) || 8)) burst(e.clientX, e.clientY); Store.save(); render(); };
CHANGE['water-target'] = el => { D().fitness.targets.water = Math.max(1, Math.min(16, num(el.value) || 8)); Store.save(); render(); };
INPUT.fitday = el => { const l = fitLog(el.dataset.date, true); setPath(l, el.dataset.path, el.value); Store.save(); };
ACT['fit-complete'] = (el, e) => { const l = fitLog(el.dataset.date, true); l.complete = !l.complete; if (l.complete) { burst(e.clientX, e.clientY); toast('Day complete 🎀'); } Store.save(); render(); };
