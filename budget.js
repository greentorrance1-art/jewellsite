/* =========================================================
   Jewel's Life OS — budget.js
   Overview · Income · Expenses · Cash flow · Paycheck splitter
   Savings & Goals · 12-month summary (Chart.js)
   Data: Store.budget = { years:{ [year]:{ [monthIndex]:{income:[], expenses:[]} } }, savingsGoals:[], paycheck:{} }
   ========================================================= */

const EXP_CATS = ['🏠 Housing', '💡 Utilities', '🚗 Transportation', '🛒 Groceries', '🍽 Dining out', '💅 Beauty & self-care', '🛍 Shopping', '📱 Subscriptions', '🩺 Health', '🎁 Gifts', '✈️ Travel', '💳 Debt', '🐷 Savings', '✨ Other'];
const now0 = new Date();
UI.bYear = UI.bYear || now0.getFullYear();
UI.bMonth = UI.bMonth ?? now0.getMonth();
let budgetChart = null;

function bRec(y = UI.bYear, m = UI.bMonth, create = true) {
  const B = Store.budget;
  if (!B.years[y] && create) B.years[y] = {};
  if (B.years[y] && !B.years[y][m] && create) B.years[y][m] = { income: [], expenses: [] };
  return (B.years[y] || {})[m] || { income: [], expenses: [] };
}
const bSave = () => Store.save('budget');

PAGES.budget = {
  label: '💸 Budget',
  render() {
    const y = UI.bYear, m = UI.bMonth, r = bRec(y, m, false), t = budgetTotals(y, m);
    const rate = t.income ? Math.round(t.left / t.income * 100) : 0;
    const years = [...new Set([y - 1, y, y + 1, ...Object.keys(Store.budget.years).map(Number)])].sort();
    const P = Store.budget.paycheck || { amount: 0, bills: 50, fun: 30, save: 20 };
    const pAmt = num(P.amount), pTot = num(P.bills) + num(P.fun) + num(P.save);

    // category totals
    const cats = {};
    (r.expenses || []).forEach(e => { cats[e.category || '✨ Other'] = (cats[e.category || '✨ Other'] || 0) + num(e.amount); });
    const catMax = Math.max(1, ...Object.values(cats));
    const paid = (r.expenses || []).filter(e => e.paid).reduce((s, e) => s + num(e.amount), 0);

    const sg = Store.budget.savingsGoals;
    const scenario = rate >= 20 ? '🟢 THRIVING' : rate >= 5 ? '🟡 NORMAL' : t.income ? '🔴 TIGHT' : '⚪ NO DATA';

    return `
      <div class="bar">
        <div class="nav-arrows">
          <button type="button" class="icon" data-act="b-prev">‹</button>
          <select data-ch="b-month" style="width:auto">${MONTHS.map((n, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <select data-ch="b-year" style="width:auto">${years.map(v => `<option ${v === y ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <button type="button" class="icon" data-act="b-next">›</button>
        </div>
        <button type="button" class="btn sm" data-act="b-copy">📋 Copy last month</button>
      </div>

      <div class="stats four" style="margin-top:12px">
        <div class="stat"><div class="l">💰 Total income</div><div class="v">${money(t.income)}</div></div>
        <div class="stat"><div class="l">🧾 Total expenses</div><div class="v">${money(t.expenses)}</div></div>
        <div class="stat"><div class="l">🐷 Left to save</div><div class="v ${t.left >= 0 ? 'pos' : 'neg'}">${money(t.left)}</div></div>
        <div class="stat"><div class="l">📈 Savings rate</div><div class="v">${rate}%</div><span class="badge">${scenario}</span></div>
      </div>

      <div class="pl-grid">
        <div class="card">${cardHead('💰 Income')}
          <div class="table-wrap"><table class="table"><thead><tr><th>#</th><th>Description</th><th>Amount</th><th></th></tr></thead><tbody>
            ${(r.income || []).map((x, i) => `<tr><td>${i + 1}</td>
              <td><input type="text" value="${esc(x.desc)}" data-ch="b-field" data-list="income" data-id="${x.id}" data-f="desc"></td>
              <td><input type="number" step="0.01" value="${esc(x.amount)}" data-ch="b-field" data-list="income" data-id="${x.id}" data-f="amount"></td>
              <td><button type="button" class="icon" data-act="b-del" data-list="income" data-id="${x.id}">✕</button></td></tr>`).join('') || '<tr><td colspan="4" class="empty">No income added</td></tr>'}
          </tbody><tfoot><tr><td></td><td>Total</td><td>${money(t.income)}</td><td></td></tr></tfoot></table></div>
          <form class="add-row" data-form="b-add" data-list="income"><input type="text" name="desc" placeholder="Paycheck, side hustle…" required><input type="number" step="0.01" name="amount" placeholder="$" style="max-width:110px" required><button class="btn accent">Add</button></form>
        </div>

        <div class="card span-2">${cardHead('🧾 Expenses', `<span class="badge">${money(paid)} paid · ${money(t.expenses - paid)} to go</span>`)}
          <div class="table-wrap"><table class="table"><thead><tr><th>Paid</th><th>Description</th><th>Category</th><th>Due</th><th>Amount</th><th></th></tr></thead><tbody>
            ${(r.expenses || []).map(x => `<tr>
              <td><input type="checkbox" data-ch="b-field" data-list="expenses" data-id="${x.id}" data-f="paid" ${x.paid ? 'checked' : ''}></td>
              <td><input type="text" value="${esc(x.desc)}" data-ch="b-field" data-list="expenses" data-id="${x.id}" data-f="desc"></td>
              <td><select data-ch="b-field" data-list="expenses" data-id="${x.id}" data-f="category">${EXP_CATS.map(c => `<option ${c === x.category ? 'selected' : ''}>${c}</option>`).join('')}</select></td>
              <td><input type="number" min="1" max="31" value="${esc(x.due || '')}" placeholder="day" style="width:64px" data-ch="b-field" data-list="expenses" data-id="${x.id}" data-f="due"></td>
              <td><input type="number" step="0.01" value="${esc(x.amount)}" data-ch="b-field" data-list="expenses" data-id="${x.id}" data-f="amount"></td>
              <td><button type="button" class="icon" data-act="b-del" data-list="expenses" data-id="${x.id}">✕</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">No expenses added</td></tr>'}
          </tbody><tfoot><tr><td></td><td colspan="3">Total</td><td>${money(t.expenses)}</td><td></td></tr></tfoot></table></div>
          <form class="add-row" data-form="b-add" data-list="expenses" style="flex-wrap:wrap">
            <input type="text" name="desc" placeholder="Rent, phone, nails…" required style="min-width:140px">
            <select name="category" style="max-width:170px">${EXP_CATS.map(c => `<option>${c}</option>`).join('')}</select>
            <input type="number" name="due" min="1" max="31" placeholder="Due day" style="max-width:90px">
            <input type="number" step="0.01" name="amount" placeholder="$" style="max-width:100px" required>
            <button class="btn accent">Add</button>
          </form>
        </div>

        <div class="card span-2">${cardHead('🌊 Cash flow summary')}
          ${Object.keys(cats).length ? Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => `
            <div class="cat-bar"><span>${esc(c)}</span>${progressBar(v / catMax * 100, true)}<b style="text-align:right">${money(v)}</b></div>`).join('') : '<p class="empty">Add expenses to see where your money goes</p>'}
          <div class="kv" style="margin-top:6px"><span>Income − expenses</span><b class="${t.left >= 0 ? 'pos' : 'neg'}">${money(t.left)}</b></div>
        </div>

        <div class="card">${cardHead('⚡ Paycheck splitter')}
          <label class="field">Paycheck amount<input type="number" step="0.01" value="${esc(P.amount || '')}" placeholder="$" data-ch="pay" data-f="amount"></label>
          <div class="nums">
            <label class="field">Bills %<input type="number" value="${esc(P.bills)}" data-ch="pay" data-f="bills"></label>
            <label class="field">Fun %<input type="number" value="${esc(P.fun)}" data-ch="pay" data-f="fun"></label>
            <label class="field">Save %<input type="number" value="${esc(P.save)}" data-ch="pay" data-f="save"></label>
          </div>
          <div class="inner">
            <div class="kv"><span>🏠 Bills</span><b>${money(pAmt * num(P.bills) / 100)}</b></div>
            <div class="kv"><span>💅 Fun money</span><b>${money(pAmt * num(P.fun) / 100)}</b></div>
            <div class="kv"><span>🐷 Savings</span><b>${money(pAmt * num(P.save) / 100)}</b></div>
          </div>
          ${pTot !== 100 ? `<p class="small neg">Your percentages add up to ${pTot}% (should be 100%)</p>` : ''}
        </div>

        <div class="card span-3">${cardHead('🐷 Savings & goals')}
          <div class="pl-grid">
            ${sg.map(g => { const pct = num(g.target) ? num(g.current) / num(g.target) * 100 : 0; return `<div class="inner stack" style="gap:6px">
              <div class="goal-top"><span class="goal-name">${esc(g.name)}</span><button type="button" class="icon" data-act="sg-del" data-id="${g.id}">✕</button></div>
              <div class="goal-top"><b>${money(g.current)}</b><span class="muted small">of ${money(g.target)} · ${Math.round(pct)}%</span></div>
              ${progressBar(pct, true)}
              <div class="add-row"><input type="number" step="0.01" placeholder="Saved" value="${esc(g.current)}" data-ch="sg-field" data-id="${g.id}" data-f="current"><input type="number" step="0.01" placeholder="Goal" value="${esc(g.target)}" data-ch="sg-field" data-id="${g.id}" data-f="target"></div>
            </div>`; }).join('')}
            <form class="inner stack" data-form="sg-add" style="gap:6px">
              <b>✨ New savings goal</b>
              <input type="text" name="name" placeholder="Emergency fund, vacation…" required>
              <div class="add-row"><input type="number" step="0.01" name="current" placeholder="Saved so far"><input type="number" step="0.01" name="target" placeholder="Goal" required></div>
              <button class="btn accent">Add</button>
            </form>
          </div>
        </div>

        <div class="card span-3">${cardHead(`📊 ${y} — 12 month summary`)}
          <div class="chart-box"><canvas id="budgetChart"></canvas></div>
          <div class="table-wrap"><table class="table"><thead><tr><th>Month</th><th>Income</th><th>Expenses</th><th>Left over</th></tr></thead><tbody>
            ${MONTHS.map((n, i) => { const x = budgetTotals(y, i); return (x.income || x.expenses) ? `<tr style="cursor:pointer" data-act="b-goto" data-m="${i}"><td>${n}</td><td>${money(x.income)}</td><td>${money(x.expenses)}</td><td class="${x.left >= 0 ? 'pos' : 'neg'}">${money(x.left)}</td></tr>` : ''; }).join('') || '<tr><td colspan="4" class="empty">No months filled in for this year yet</td></tr>'}
          </tbody></table></div>
        </div>

        <div class="card span-3">${cardHead('💡 Why this plan works')}
          <p class="muted">Every dollar gets a job before the month starts. Bills are covered first, fun money is guilt-free because it’s planned, and savings happen automatically — so your goals grow quietly in the background. 🌸</p>
        </div>
      </div>`;
  },
  after() { drawBudgetChart(); }
};

function drawBudgetChart() {
  const c = document.getElementById('budgetChart'); if (!c || !window.Chart) return;
  if (budgetChart) budgetChart.destroy();
  const cs = getComputedStyle(document.body);
  const accent = cs.getPropertyValue('--accent-color').trim() || '#E58FAE';
  const pill = cs.getPropertyValue('--pill-bg').trim() || '#8C3A5E';
  const text = cs.getPropertyValue('--text-muted').trim() || '#A5808F';
  const grid = cs.getPropertyValue('--border-color').trim() || '#F0CFDA';
  const data = MONTHS.map((_, i) => budgetTotals(UI.bYear, i));
  budgetChart = new Chart(c, {
    type: 'bar',
    data: {
      labels: MONTHS.map(n => n.slice(0, 3)),
      datasets: [
        { label: 'Income', data: data.map(d => d.income), backgroundColor: accent, borderRadius: 8, maxBarThickness: 26 },
        { label: 'Expenses', data: data.map(d => d.expenses), backgroundColor: pill, borderRadius: 8, maxBarThickness: 26 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: text, usePointStyle: true, pointStyle: 'circle' } }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${money(ctx.raw)}` } } },
      scales: {
        x: { ticks: { color: text }, grid: { display: false } },
        y: { ticks: { color: text, callback: v => '$' + Number(v).toLocaleString() }, grid: { color: grid } }
      }
    }
  });
}

/* ---------- Budget actions ---------- */
function bShift(n) { let m = UI.bMonth + n, y = UI.bYear; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } UI.bMonth = m; UI.bYear = y; render(); }
ACT['b-prev'] = () => bShift(-1);
ACT['b-next'] = () => bShift(1);
ACT['b-goto'] = el => { UI.bMonth = Number(el.dataset.m); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
CHANGE['b-month'] = el => { UI.bMonth = Number(el.value); render(); };
CHANGE['b-year'] = el => { UI.bYear = Number(el.value); render(); };
FORM['b-add'] = (f, v) => {
  const r = bRec(), list = f.dataset.list;
  const row = { id: uid(), desc: v.desc.trim(), amount: num(v.amount) };
  if (list === 'expenses') Object.assign(row, { category: v.category, due: v.due || '', paid: false });
  r[list].push(row); bSave(); render();
  $(`form[data-form="b-add"][data-list="${list}"] input[name=desc]`)?.focus();
};
CHANGE['b-field'] = el => {
  const row = bRec()[el.dataset.list].find(x => x.id === el.dataset.id); if (!row) return;
  const f = el.dataset.f;
  row[f] = f === 'paid' ? el.checked : f === 'amount' ? num(el.value) : el.value;
  bSave(); render();
};
ACT['b-del'] = el => { const r = bRec(); r[el.dataset.list] = r[el.dataset.list].filter(x => x.id !== el.dataset.id); bSave(); render(); };
ACT['b-copy'] = () => {
  let m = UI.bMonth - 1, y = UI.bYear; if (m < 0) { m = 11; y--; }
  const prev = bRec(y, m, false);
  if (!prev.income.length && !prev.expenses.length) return toast('Last month is empty');
  const cur = bRec();
  if ((cur.income.length || cur.expenses.length) && !confirm('Add last month’s items to this month?')) return;
  cur.income.push(...prev.income.map(x => ({ ...x, id: uid() })));
  cur.expenses.push(...prev.expenses.map(x => ({ ...x, id: uid(), paid: false })));
  bSave(); render(); toast('Copied from ' + MONTHS[m] + ' 📋');
};
CHANGE.pay = el => { Store.budget.paycheck = Store.budget.paycheck || {}; Store.budget.paycheck[el.dataset.f] = num(el.value); bSave(); render(); };
FORM['sg-add'] = (f, v) => { Store.budget.savingsGoals.push({ id: uid(), name: v.name.trim(), current: num(v.current), target: num(v.target) }); bSave(); render(); };
CHANGE['sg-field'] = el => {
  const g = Store.budget.savingsGoals.find(x => x.id === el.dataset.id); if (!g) return;
  const was = num(g.current) >= num(g.target);
  g[el.dataset.f] = num(el.value); bSave(); render();
  if (!was && num(g.target) && num(g.current) >= num(g.target)) toast('Savings goal reached! 🎉🐷');
};
ACT['sg-del'] = el => { if (!confirm('Delete this savings goal?')) return; Store.budget.savingsGoals = Store.budget.savingsGoals.filter(x => x.id !== el.dataset.id); bSave(); render(); };
