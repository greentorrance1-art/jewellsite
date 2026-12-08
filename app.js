/* =========================================================
   Jewel's Life OS — core (app.js)
   Config · helpers · storage · cloud sync · theme · router
   ========================================================= */

/* ---------- CONFIG: the only block you need to edit ---------- */
const CONFIG = {
  name: 'Jewel',                 // greeting name (can also be changed in ⚙️ Settings)
  firebaseEnabled: true,         // cloud sync + login ON
  firebaseConfig: {
    apiKey: 'AIzaSyAueAIZLSxt9iNrIr850y-KAdf5cRsU-9Y',
    authDomain: 'jewel-lifeos.firebaseapp.com',
    projectId: 'jewel-lifeos',
    storageBucket: 'jewel-lifeos.firebasestorage.app',
    messagingSenderId: '796894676876',
    appId: '1:796894676876:web:f9d36f8e8b356d9979b8a9'
  },
  household: 'jewel-household'   // Firestore: households/<household>/...
};

/* ---------- Helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const todayStr = () => ymd(new Date());
const fmtDate = (s, o) => parseYmd(s).toLocaleDateString(undefined, o || { weekday: 'long', month: 'long', day: 'numeric' });
const money = n => (Number(n) || 0).toLocaleString(undefined, { style: 'currency', currency: 'USD' });
const num = v => { const n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
function setPath(obj, path, val) {
  const k = path.split('.'); let o = obj;
  for (let i = 0; i < k.length - 1; i++) { if (typeof o[k[i]] !== 'object' || o[k[i]] === null) o[k[i]] = {}; o = o[k[i]]; }
  o[k[k.length - 1]] = val;
}
function getPath(obj, path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }

/* ---------- Default data ---------- */
function DEFAULTS() {
  return {
    profile: { name: CONFIG.name },
    tasks: {},          // { 'YYYY-MM-DD': [{id,text,done,time}] }
    dayBlocks: {},      // { date: {morning, afternoon, evening} }
    mood: {},           // { date: '🥰' }
    reminders: [],      // [{id,text,date,time,done}]
    habits: [
      { id: 'h1', name: 'Drink my water', emoji: '💧', type: 'daily', target: 7, log: {} },
      { id: 'h2', name: 'Skincare', emoji: '🧴', type: 'daily', target: 7, log: {} },
      { id: 'h3', name: 'Move my body', emoji: '🩰', type: 'daily', target: 7, link: 'workout', log: {} },
      { id: 'h4', name: 'Read 10 pages', emoji: '📖', type: 'daily', target: 7, log: {} },
      { id: 'h5', name: 'Self-care night', emoji: '🛁', type: 'weekly', target: 2, log: {} }
    ],
    weekly: {},         // { 'YYYY-MM-DD'(sunday): {goals:[], wins, drained, next} }
    goals: [],          // [{id,name,emoji,current,target,unit}]
    books: [],
    bucket: [],
    notes: [{ id: 'n1', title: 'Welcome 🌸', body: 'This is your notebook. Everything saves as you type.', updated: Date.now() }],
    fitness: {
      program: 'Glow Up Program',
      start: todayStr(),
      workouts: [
        { id: 'w1', name: 'Pilates / sculpt', target: '30 min' },
        { id: 'w2', name: 'Hot girl walk', target: '30 min' },
        { id: 'w3', name: 'Stretch', target: '10 min' }
      ],
      care: [
        { id: 'c1', name: 'Vitamins (AM)' },
        { id: 'c2', name: 'Skincare (AM)' },
        { id: 'c3', name: 'Skincare (PM)' }
      ],
      targets: { calories: '', protein: '', water: 8, steps: '' },
      log: {}           // { date: {done:{}, care:{}, meals:{}, water:0, notes:'', complete:false} }
    },
    theme: null,        // { light:{bg,card,accent,pill}, dark:{...} }
    quote: { mode: 'verse', cats: ['discipline', 'faith', 'family', 'overcoming', 'strength', 'peace', 'purpose', 'gratitude', 'love'], custom: [], shuffle: 0 },
    telegram: { url: '', key: '' }
  };
}
const BUDGET_DEFAULTS = () => ({ years: {}, savingsGoals: [], paycheck: { amount: 0, bills: 50, fun: 30, save: 20 } });
const BANNER_DEFAULTS = () => ({ list: [], active: null, rotate: false });

/* ---------- Local storage keys ---------- */
const KEYS = { data: 'jewelPlannerData', plans: 'jewelPlannerPlans', banners: 'jewelBanners', budget: 'jewelBudgetData', dark: 'jewelDark', page: 'jewelPage', sub: 'jewelSub' };
const readJSON = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? fb; } catch { return fb; } };
const writeJSON = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); return true; }
  catch (e) { toast('⚠️ Storage is full — try removing a banner image'); setSync('err', 'local storage full'); return false; }
};

/* ---------- Store ---------- */
const Store = {
  data: null, plans: {}, banners: null, budget: null, _t: null, _dirty: new Set(),
  load() {
    const d = readJSON(KEYS.data, {}); const def = DEFAULTS();
    this.data = Object.assign(def, d);
    this.data.fitness = Object.assign(def.fitness, d.fitness || {});
    this.data.fitness.targets = Object.assign(def.fitness.targets, (d.fitness || {}).targets || {});
    this.data.profile = Object.assign(def.profile, d.profile || {});
    this.plans = readJSON(KEYS.plans, {});
    this.banners = Object.assign(BANNER_DEFAULTS(), readJSON(KEYS.banners, {}));
    this.budget = Object.assign(BUDGET_DEFAULTS(), readJSON(KEYS.budget, {}));
  },
  /* which: 'data' | 'budget' | 'banners' */
  save(which = 'data') {
    this._dirty.add(which);
    clearTimeout(this._t);
    setSync('busy');
    this._t = setTimeout(() => this.flush(), 600);
  },
  flush() {
    let ok = true;
    if (this._dirty.has('data')) ok = writeJSON(KEYS.data, this.data) && ok;
    if (this._dirty.has('budget')) ok = writeJSON(KEYS.budget, this.budget) && ok;
    if (this._dirty.has('banners')) ok = writeJSON(KEYS.banners, this.banners) && ok;
    const dirty = [...this._dirty]; this._dirty.clear();
    if (!ok) return;
    if (Cloud.ready) Cloud.push(dirty); else setSync('local');
  },
  plan(id) { if (!this.plans[id]) this.plans[id] = {}; return this.plans[id]; },
  savePlan(id) {
    this.plan(id).updatedAt = Date.now();
    writeJSON(KEYS.plans, this.plans);
    clearTimeout(this['_p' + id]);
    this['_p' + id] = setTimeout(() => { if (Cloud.ready) Cloud.pushPlan(id); }, 600);
  }
};

/* ---------- Cloud sync (Firebase) — dormant until CONFIG.firebaseEnabled ---------- */
const Cloud = {
  ready: false, db: null, user: null,
  base() { return `households/${CONFIG.household}`; },
  init() {
    if (!CONFIG.firebaseEnabled || !window.firebase) { setSync('local'); return; }
    document.body.classList.add('auth-locked');
    try {
      firebase.initializeApp(CONFIG.firebaseConfig);
      firebase.auth().setPersistence(firebase.auth.Auth.Persistence.LOCAL);
      this.db = firebase.firestore();
      firebase.auth().onAuthStateChanged(async u => {
        this.user = u;
        if (!u) { this.ready = false; document.body.classList.add('auth-locked'); setSync('local'); openLogin(); return; }
        document.body.classList.remove('auth-locked');
        closeModal();
        await this.pull();
      });
    } catch (e) { setSync('err', 'init ' + (e.code || e.message)); }
  },
  async pull() {
    setSync('busy');
    try {
      const b = this.base();
      const [p, bu, bn, plans] = await Promise.all([
        this.db.doc(`${b}/data/planner`).get(),
        this.db.doc(`${b}/data/budget`).get(),
        this.db.doc(`${b}/data/banners`).get(),
        this.db.collection(`${b}/plans`).get()
      ]);
      if (p.exists && p.data().plannerData) { Store.data = Object.assign(DEFAULTS(), p.data().plannerData); writeJSON(KEYS.data, Store.data); }
      else await this.db.doc(`${b}/data/planner`).set({ plannerData: Store.data, updatedAt: Date.now() });
      if (bu.exists && bu.data().budgetData) { Store.budget = Object.assign(BUDGET_DEFAULTS(), bu.data().budgetData); writeJSON(KEYS.budget, Store.budget); }
      else await this.db.doc(`${b}/data/budget`).set({ budgetData: Store.budget, updatedAt: Date.now() });
      if (bn.exists && bn.data().bannerData) { Store.banners = Object.assign(BANNER_DEFAULTS(), bn.data().bannerData); writeJSON(KEYS.banners, Store.banners); }
      else await this.db.doc(`${b}/data/banners`).set({ bannerData: Store.banners, updatedAt: Date.now() });
      // plans: newer one wins
      const remote = {};
      plans.forEach(d => { remote[d.id] = d.data(); });
      for (const id in remote) if (!Store.plans[id] || (remote[id].updatedAt || 0) > (Store.plans[id].updatedAt || 0)) Store.plans[id] = remote[id];
      for (const id in Store.plans) if (!remote[id] || (Store.plans[id].updatedAt || 0) > (remote[id].updatedAt || 0)) await this.pushPlan(id, true);
      writeJSON(KEYS.plans, Store.plans);
      this.ready = true; setSync('ok'); applyTheme(); render();
    } catch (e) { setSync('err', 'pull ' + (e.code || e.message)); }
  },
  async push(which) {
    setSync('busy');
    const b = this.base(), now = Date.now();
    try {
      const jobs = [];
      if (which.includes('data')) jobs.push(this.db.doc(`${b}/data/planner`).set({ plannerData: Store.data, updatedAt: now }));
      if (which.includes('budget')) jobs.push(this.db.doc(`${b}/data/budget`).set({ budgetData: Store.budget, updatedAt: now }));
      if (which.includes('banners')) jobs.push(this.db.doc(`${b}/data/banners`).set({ bannerData: Store.banners, updatedAt: now }));
      await Promise.all(jobs); setSync('ok');
    } catch (e) { setSync('err', 'save ' + (e.code || e.message)); }
  },
  async pushPlan(id, silent) {
    try { await this.db.doc(`${this.base()}/plans/${id}`).set(Store.plans[id]); if (!silent) setSync('ok'); }
    catch (e) { setSync('err', 'plan ' + (e.code || e.message)); }
  }
};

function openLogin() {
  openModal(`
    <h2>Welcome back, ${esc(Store.data.profile.name)} 🌸</h2>
    <p class="muted">Sign in to sync your planner.</p>
    <form data-form="login" class="stack">
      <label class="field">Email<input type="email" name="email" required autocomplete="username"></label>
      <label class="field">Password<input type="password" name="password" required autocomplete="current-password"></label>
      <button class="btn dark">Sign in</button>
      <button type="button" class="btn ghost sm" data-act="forgot">Forgot password?</button>
      <p class="small muted" id="loginErr"></p>
    </form>`, { locked: true });
}

/* ---------- Sync chip ---------- */
function setSync(state, detail) {
  const c = $('#syncChip'); if (!c) return;
  c.className = 'sync-chip';
  if (state === 'local') c.textContent = 'Local only';
  else if (state === 'busy') { c.textContent = 'Saving…'; c.classList.add('busy'); }
  else if (state === 'ok') { c.textContent = 'Synced ✓'; c.classList.add('ok'); }
  else if (state === 'err') {
    const d = detail || 'unknown';
    c.textContent = /permission-denied/.test(d) ? '⚠️ Sync blocked — check Firestore rules' : /unavailable|network/.test(d) ? '⚠️ Offline — saved on this device' : 'Error: ' + d;
    c.title = d; c.classList.add('err');
  }
}

/* ---------- Toast + heart burst ---------- */
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
}
function burst(x, y) {
  const set = ['💖', '✨', '🌸', '💕', '🎀'];
  for (let i = 0; i < 8; i++) {
    const s = document.createElement('span'); s.className = 'burst'; s.textContent = set[i % set.length];
    s.style.left = x + 'px'; s.style.top = y + 'px';
    s.style.setProperty('--dx', (Math.random() * 90 - 45) + 'px');
    s.style.setProperty('--dy', (-40 - Math.random() * 70) + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 950);
  }
}

/* ---------- Modal ---------- */
function openModal(html, opts = {}) {
  $('#modalCard').innerHTML = html; $('#modal').hidden = false; $('#modal').dataset.locked = opts.locked ? '1' : '';
}
function closeModal() { $('#modal').hidden = true; $('#modalCard').innerHTML = ''; }

/* ---------- Theme ---------- */
const THEME_DEFAULTS = {
  light: { bg: '#F7E6EB', card: '#FFF9FB', accent: '#E58FAE', pill: '#8C3A5E' },
  dark: { bg: '#1C1318', card: '#2A1C24', accent: '#D9799C', pill: '#F9E7EE' }
};
const THEME_PRESETS = {
  'Blush':    { light: { bg: '#F7E6EB', card: '#FFF9FB', accent: '#E58FAE', pill: '#8C3A5E' }, dark: { bg: '#1C1318', card: '#2A1C24', accent: '#D9799C', pill: '#F9E7EE' } },
  'Lavender': { light: { bg: '#EEE8F8', card: '#FCFAFF', accent: '#B9A2EC', pill: '#5B3F8C' }, dark: { bg: '#17131F', card: '#231D2E', accent: '#9F86D9', pill: '#EFE8FB' } },
  'Peach':    { light: { bg: '#FBE9DF', card: '#FFFAF6', accent: '#F4A38A', pill: '#9A4A36' }, dark: { bg: '#1D1512', card: '#2B201B', accent: '#E08C72', pill: '#FBEDE6' } },
  'Barbie':   { light: { bg: '#FFE0EF', card: '#FFF7FB', accent: '#FF5FA8', pill: '#C2186B' }, dark: { bg: '#1E0F17', card: '#2E1422', accent: '#FF5FA8', pill: '#FFE0EF' } },
  'Mint':     { light: { bg: '#E6F2EC', card: '#FAFEFC', accent: '#E9A1B8', pill: '#3E6B57' }, dark: { bg: '#121A16', card: '#1C2621', accent: '#D98AA3', pill: '#E6F2EC' } }
};
function lum(hex) {
  const h = hex.replace('#', ''); const v = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
const isLight = hex => lum(hex) > 0.36;
const isDark = () => document.body.classList.contains('dark-mode');
function applyTheme() {
  const mode = isDark() ? 'dark' : 'light';
  const t = Object.assign({}, THEME_DEFAULTS[mode], (Store.data.theme || {})[mode] || {});
  const r = document.documentElement.style;
  const custom = !!((Store.data.theme || {})[mode]);
  const props = ['--bg-primary', '--bg-secondary', '--bg-tertiary', '--accent-color', '--on-accent', '--pill-bg', '--pill-fg', '--primary-color', '--text-primary', '--text-secondary', '--text-muted', '--border-color'];
  // custom vars live on <html>; dark-mode defaults live on <body>, so clear them when not customised
  props.forEach(p => r.removeProperty(p));
  if (custom) {
    const lightCard = isLight(t.card);
    const b = document.body.style;
    props.forEach(p => b.removeProperty(p));
    b.setProperty('--bg-primary', t.bg);
    b.setProperty('--bg-secondary', t.card);
    b.setProperty('--bg-tertiary', `color-mix(in srgb, ${t.card} 60%, ${t.bg})`);
    b.setProperty('--accent-color', t.accent);
    b.setProperty('--on-accent', isLight(t.accent) ? '#3A1F2B' : '#FFF5F8');
    b.setProperty('--pill-bg', t.pill);
    b.setProperty('--pill-fg', isLight(t.pill) ? '#2A1C24' : '#FFF5F8');
    b.setProperty('--primary-color', lightCard ? t.pill : t.accent);
    b.setProperty('--text-primary', lightCard ? '#3A1F2B' : '#FBEEF3');
    b.setProperty('--text-secondary', lightCard ? '#6B4656' : '#E6CDD8');
    b.setProperty('--text-muted', lightCard ? '#A5808F' : '#B4949F');
    b.setProperty('--border-color', `color-mix(in srgb, ${t.accent} 30%, ${t.card})`);
  } else {
    const b = document.body.style; props.forEach(p => b.removeProperty(p));
  }
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = t.bg;
}
function renderThemePanel() {
  const mode = isDark() ? 'dark' : 'light';
  const t = Object.assign({}, THEME_DEFAULTS[mode], (Store.data.theme || {})[mode] || {});
  const field = (k, label) => `<label class="field">${label}<input type="color" value="${t[k]}" data-in="theme" data-key="${k}"></label>`;
  $('#themePanel').innerHTML = `
    <div class="card-head"><h3>🎨 Theme · ${mode === 'dark' ? 'Dark' : 'Light'} mode</h3><button type="button" class="icon" data-act="theme-close">✕</button></div>
    <p class="small muted">Colors are saved separately for light and dark mode. Text color adjusts itself.</p>
    <div class="eyebrow">Presets</div>
    <div class="presets">${Object.entries(THEME_PRESETS).map(([n, p]) =>
      `<button type="button" class="preset" title="${n}" data-act="theme-preset" data-name="${n}" style="background:linear-gradient(135deg, ${p[mode].bg} 0 45%, ${p[mode].accent} 45% 75%, ${p[mode].pill} 75%)"></button>`).join('')}</div>
    <div class="color-grid">
      ${field('bg', 'Background')}${field('card', 'Cards')}${field('accent', 'Accent')}${field('pill', 'Nav pill')}
    </div>
    <button type="button" class="btn sm" data-act="theme-reset">↺ Reset ${mode} mode</button>`;
}

/* ---------- Dark mode ---------- */
function setDark(on) {
  document.body.classList.toggle('dark-mode', on);
  localStorage.setItem(KEYS.dark, on ? '1' : '0');
  $('#darkBtn').textContent = on ? '☀️ Light Mode' : '🌙 Dark Mode';
  applyTheme();
  if (!$('#themePanel').hidden) renderThemePanel();
  if (UI.page === 'budget' && window.drawBudgetChart) drawBudgetChart();
}

/* ---------- Router ---------- */
const PAGES = {};      // filled by planner.js / budget.js: { key: {label, render, after?} }
const SUBS = {};       // planner sub-pages
const ACT = {}, FORM = {}, INPUT = {}, CHANGE = {};
const UI = {
  page: localStorage.getItem(KEYS.page) || 'today',
  sub: localStorage.getItem(KEYS.sub) || 'day',
  sel: todayStr()
};
const NAV_ORDER = ['today', 'planner', 'calendar', 'notebook', 'fitness', 'budget'];

function renderNav() {
  $('#mainNav').innerHTML = NAV_ORDER.filter(k => PAGES[k]).map(k =>
    `<button type="button" class="pill ${UI.page === k ? 'active' : ''}" data-act="go" data-page="${k}">${PAGES[k].label}</button>`).join('');
  const sub = $('#subNav');
  if (UI.page === 'planner') {
    sub.hidden = false;
    sub.innerHTML = Object.entries(SUBS).map(([k, s]) =>
      `<button type="button" class="pill ${UI.sub === k ? 'active' : ''}" data-act="sub" data-sub="${k}">${s.label}</button>`).join('');
  } else sub.hidden = true;
  $('#brandTitle').textContent = `${Store.data.profile.name || CONFIG.name}'s Planner`;
}
function render() {
  if (!PAGES[UI.page]) UI.page = 'today';
  if (!SUBS[UI.sub]) UI.sub = 'day';
  renderNav();
  const p = UI.page === 'planner' ? SUBS[UI.sub] : PAGES[UI.page];
  const y = window.scrollY;
  $('#page').innerHTML = p.render();
  if (p.after) p.after();
  window.scrollTo(0, y);
}
function go(page) {
  UI.page = page; localStorage.setItem(KEYS.page, page); render(); window.scrollTo(0, 0);
}

/* ---------- Event delegation ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACT[el.dataset.act]; if (fn) fn(el, e);
});
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  const fn = FORM[f.dataset.form]; if (fn) fn(f, Object.fromEntries(new FormData(f)));
});
document.addEventListener('input', e => {
  const el = e.target.closest('[data-in]'); if (el && INPUT[el.dataset.in]) INPUT[el.dataset.in](el, e);
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-ch]'); if (el && CHANGE[el.dataset.ch]) CHANGE[el.dataset.ch](el, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('#modal').hidden && !$('#modal').dataset.locked) closeModal();
    $('#themePanel').hidden = true;
  }
});

/* ---------- Core actions ---------- */
ACT.go = el => go(el.dataset.page);
ACT.sub = el => { UI.sub = el.dataset.sub; localStorage.setItem(KEYS.sub, UI.sub); render(); };
ACT['modal-close'] = () => closeModal();
ACT['theme-close'] = () => { $('#themePanel').hidden = true; };
ACT['theme-preset'] = el => {
  const mode = isDark() ? 'dark' : 'light';
  Store.data.theme = Store.data.theme || {};
  Store.data.theme[mode] = { ...THEME_PRESETS[el.dataset.name][mode] };
  applyTheme(); renderThemePanel(); Store.save();
};
ACT['theme-reset'] = () => {
  const mode = isDark() ? 'dark' : 'light';
  if (Store.data.theme) delete Store.data.theme[mode];
  applyTheme(); renderThemePanel(); Store.save();
};
INPUT.theme = el => {
  const mode = isDark() ? 'dark' : 'light';
  Store.data.theme = Store.data.theme || {};
  Store.data.theme[mode] = Object.assign({}, THEME_DEFAULTS[mode], Store.data.theme[mode] || {}, { [el.dataset.key]: el.value });
  applyTheme(); Store.save();
};
// generic: data-in="bind" data-path="a.b.c" → Store.data
INPUT.bind = el => { setPath(Store.data, el.dataset.path, el.type === 'checkbox' ? el.checked : el.value); Store.save(); };
// generic: data-in="plan" data-plan="m-2026-12" data-key="right"
INPUT.plan = el => { Store.plan(el.dataset.plan)[el.dataset.key] = el.value; Store.savePlan(el.dataset.plan); };

FORM.login = async (f, v) => {
  $('#loginErr').textContent = 'Signing in…';
  try { await firebase.auth().signInWithEmailAndPassword(v.email.trim(), v.password); }
  catch (e) { $('#loginErr').textContent = 'That email or password didn’t work. Try again 💕'; }
};
ACT.forgot = async () => {
  const email = ($('#modalCard input[name=email]') || {}).value?.trim();
  if (!email) { $('#loginErr').textContent = 'Type your email first, then tap Forgot password.'; return; }
  try { await firebase.auth().sendPasswordResetEmail(email); $('#loginErr').textContent = 'Reset link sent — check your email 📬'; }
  catch (e) { $('#loginErr').textContent = 'Could not send a reset link to that email.'; }
};

/* ---------- ⚙️ Settings ---------- */
function openSettings() {
  openModal(`
    <div class="card-head"><h2>⚙️ Settings</h2><button type="button" class="icon" data-act="modal-close">✕</button></div>
    <h4>Profile</h4>
    <label class="field">Name in greeting<input type="text" value="${esc(Store.data.profile.name)}" data-in="name"></label>
    <h4>Data management</h4>
    <div class="row">
      <button type="button" class="btn" data-act="export">⬇️ Export backup</button>
      <label class="btn" style="text-align:center">⬆️ Import backup<input type="file" accept="application/json" data-ch="import" hidden></label>
    </div>
    <button type="button" class="btn danger" data-act="wipe">🗑 Clear all data on this device</button>
    <h4>Cloud sync</h4>
    <p class="small muted">${CONFIG.firebaseEnabled ? (Cloud.user ? 'Signed in as ' + esc(Cloud.user.email) : 'Not signed in') : 'Firebase is not connected yet. Everything is saved on this device only.'}</p>
    ${Cloud.user ? '<button type="button" class="btn sm" data-act="logout">Sign out</button>' : ''}
  `);
}
INPUT.name = el => { Store.data.profile.name = el.value; Store.save(); renderNav(); if (UI.page === 'today') { const g = $('.greet-name'); if (g) g.textContent = el.value; } };
ACT.export = () => {
  const blob = new Blob([JSON.stringify({ data: Store.data, plans: Store.plans, budget: Store.budget, banners: Store.banners, exported: new Date().toISOString() }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `jewel-lifeos-backup-${todayStr()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
CHANGE.import = el => {
  const f = el.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      if (j.data) Store.data = Object.assign(DEFAULTS(), j.data);
      if (j.plans) Store.plans = j.plans;
      if (j.budget) Store.budget = Object.assign(BUDGET_DEFAULTS(), j.budget);
      if (j.banners) Store.banners = Object.assign(BANNER_DEFAULTS(), j.banners);
      writeJSON(KEYS.plans, Store.plans);
      Store.save('data'); Store.save('budget'); Store.save('banners');
      closeModal(); applyTheme(); render(); toast('Backup restored 💖');
    } catch { toast('That file could not be read'); }
  };
  r.readAsText(f);
};
ACT.wipe = () => {
  if (!confirm('Clear ALL planner, budget and banner data on this device? This cannot be undone.')) return;
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));
  location.reload();
};
ACT.logout = async () => {
  if (!window.firebase) return;
  Store.flush();
  await firebase.auth().signOut();
  Object.values(KEYS).forEach(k => { if (k !== KEYS.dark) localStorage.removeItem(k); });
  location.reload();
};

/* ---------- Boot ---------- */
function boot() {
  Store.load();
  if (localStorage.getItem(KEYS.dark) === '1') document.body.classList.add('dark-mode');
  $('#darkBtn').textContent = isDark() ? '☀️ Light Mode' : '🌙 Dark Mode';
  applyTheme();
  $('#darkBtn').onclick = () => setDark(!isDark());
  $('#themeBtn').onclick = () => { const p = $('#themePanel'); p.hidden = !p.hidden; if (!p.hidden) renderThemePanel(); };
  $('#settingsBtn').onclick = openSettings;
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' && !$('#modal').dataset.locked) closeModal(); });
  render();
  Cloud.init();
  // refresh greeting when the day rolls over / tab comes back
  document.addEventListener('visibilitychange', () => { if (!document.hidden && UI.page === 'today' && !document.activeElement.matches('input,textarea')) render(); });
}
document.addEventListener('DOMContentLoaded', boot);

/* shared: budget totals for a month (used by Monthly page + Budget) */
function budgetMonth(y, m) {
  const yr = Store.budget.years[y] || {}; return yr[m] || { income: [], expenses: [] };
}
function budgetTotals(y, m) {
  const r = budgetMonth(y, m);
  const income = (r.income || []).reduce((s, x) => s + num(x.amount), 0);
  const expenses = (r.expenses || []).reduce((s, x) => s + num(x.amount), 0);
  return { income, expenses, left: income - expenses };
}
