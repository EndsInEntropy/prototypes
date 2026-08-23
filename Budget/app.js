/* Envelope — app logic (vanilla JS, no framework, no build step) */

const MONTHS_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const ICONS = {
  home: '<path d="M4 11 12 4l8 7"/><path d="M6 10v9a1 1 0 0 0 1 1h3v-6h4v6h3a1 1 0 0 0 1-1v-9"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><rect x="13" y="13" width="7" height="7" rx="1.6"/>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18"/><circle cx="16.2" cy="14.5" r="1.3" fill="currentColor" stroke="none"/>',
  sliders: '<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2.1" fill="var(--surface)"/><line x1="4" y1="12.5" x2="20" y2="12.5"/><circle cx="15" cy="12.5" r="2.1" fill="var(--surface)"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="11" cy="18" r="2.1" fill="var(--surface)"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="1.6"/><path d="M8 20h8M12 16v4"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/>',
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  chevronLeft: '<polyline points="15 6 9 12 15 18"/>',
  chevronRight: '<polyline points="9 6 15 12 9 18"/>',
  close: '<line x1="6" y1="6" x2="18" y2="18"/><line x1="6" y1="18" x2="18" y2="6"/>',
  download: '<path d="M12 3v12"/><polyline points="7 11 12 16 17 11"/><path d="M5 19h14"/>',
  upload: '<path d="M12 21V9"/><polyline points="7 13 12 8 17 13"/><path d="M5 19h14"/>',
};

function icon(name, cls) {
  return `<svg viewBox="0 0 24 24" class="ic ${cls || ''}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ''}</svg>`;
}

const ENVELOPE_META = {
  expense: { label: 'Expenses', cls: 'env-expense' },
  guiltFree: { label: 'Guilt-Free', cls: 'env-guiltfree' },
  save: { label: 'Savings', cls: 'env-save' },
};

const currencyFmt = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });
function fmt(n) { return currencyFmt.format(Number(n) || 0); }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

/* ---------------- UI state (session/navigation, separate from budget data) ---------------- */

const UI_KEY = 'envelope-ui-v1';
let UI = loadUI();
UI.expandedSet = new Set();
let pendingConfirm = null;
let deferredInstallPrompt = null;

function loadUI() {
  const fallback = { route: 'home', planTab: 'expenses', month: new Date().getMonth() };
  try {
    const saved = JSON.parse(localStorage.getItem(UI_KEY));
    return Object.assign(fallback, saved || {});
  } catch (e) { return fallback; }
}
function saveUI() {
  localStorage.setItem(UI_KEY, JSON.stringify({ route: UI.route, planTab: UI.planTab, month: UI.month }));
}

/* ---------------- theme ---------------- */

function applyTheme() {
  const t = Store.get().settings.theme;
  const root = document.documentElement;
  if (t === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', t);
  const btn = document.getElementById('themeBtn');
  if (btn) btn.innerHTML = icon(t === 'dark' ? 'moon' : t === 'light' ? 'sun' : 'monitor');
}
function cycleTheme() {
  const order = ['system', 'light', 'dark'];
  const next = order[(order.indexOf(Store.get().settings.theme) + 1) % order.length];
  Store.setTheme(next);
  applyTheme();
  toast('Theme: ' + (next === 'system' ? 'Auto' : next[0].toUpperCase() + next.slice(1)));
}

/* ---------------- toast ---------------- */

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

/* ---------------- modal ---------------- */

function openModal(innerHtml) {
  document.getElementById('modalRoot').innerHTML = `<div class="modal-backdrop" data-action="close-modal">${innerHtml}</div>`;
  document.body.style.overflow = 'hidden';
}
function closeModal() {
  document.getElementById('modalRoot').innerHTML = '';
  document.body.style.overflow = '';
  pendingConfirm = null;
}
function openConfirm(message, actionFn, opts) {
  opts = opts || {};
  pendingConfirm = actionFn;
  openModal(`
    <div class="modal-card" data-action="modal-noop">
      <p class="confirm-msg">${esc(message)}</p>
      <div class="modal-actions">
        <button class="btn btn-ghost" data-action="close-modal">Cancel</button>
        <button class="btn ${opts.danger ? 'btn-danger' : 'btn-primary'}" data-action="confirm-yes">${esc(opts.confirmLabel || 'Confirm')}</button>
      </div>
    </div>`);
}

/* ---------------- router / render ---------------- */

function navigate(route) { UI.route = route; saveUI(); render(); }
function monthPrev() { UI.month = (UI.month + 11) % 12; saveUI(); render(); }
function monthNext() { UI.month = (UI.month + 1) % 12; saveUI(); render(); }

function render() {
  const view = document.getElementById('view');
  if (UI.route === 'plan') view.innerHTML = viewPlan();
  else if (UI.route === 'spending') view.innerHTML = viewSpending();
  else if (UI.route === 'settings') view.innerHTML = viewSettings();
  else view.innerHTML = viewHome();

  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === UI.route));
  refreshGroupList();
}

function refreshGroupList() {
  const dl = document.getElementById('group-list');
  if (dl) dl.innerHTML = Store.groupsFor('expenses').map(g => `<option value="${esc(g)}">`).join('');
}

function monthSwitcher() {
  return `
  <div class="month-switch">
    <button class="month-nav" data-action="month-prev" aria-label="Previous month">${icon('chevronLeft')}</button>
    <div class="month-label">${MONTHS_FULL[UI.month]} <span class="month-year">${Store.get().settings.year}</span></div>
    <button class="month-nav" data-action="month-next" aria-label="Next month">${icon('chevronRight')}</button>
  </div>`;
}

/* ---------------- home / dashboard ---------------- */

function statTile(label, value, sub, cls) {
  return `<div class="stat-tile ${cls || ''}"><div class="stat-label">${esc(label)}</div><div class="stat-value">${value}</div>${sub ? `<div class="stat-sub">${esc(sub)}</div>` : ''}</div>`;
}

function envelopeCard(key) {
  const meta = ENVELOPE_META[key];
  const m = UI.month;
  const allocated = Store.envelopeAllowances(m)[key];
  const actual = Store.envelopeActuals(m)[key];
  const goodWhenOver = key === 'save';
  let delta, isGood, diffLabel;
  if (goodWhenOver) {
    delta = round2(actual - allocated);
    isGood = delta >= 0;
    diffLabel = isGood ? 'ahead of target' : 'behind target';
  } else {
    delta = round2(allocated - actual);
    isGood = delta >= 0;
    diffLabel = isGood ? 'left to spend' : 'over budget';
  }
  const pctFill = allocated > 0 ? (actual / allocated) * 100 : (actual > 0 ? 100 : 0);

  return `
  <div class="env-card ${meta.cls}">
    <div class="env-head">
      <span class="env-label">${meta.label}</span>
      <span class="env-badge ${isGood ? 'good' : 'bad'}">${isGood ? 'On track' : (goodWhenOver ? 'Behind' : 'Over')}</span>
    </div>
    <div class="env-figures">
      <span class="env-num">${fmt(actual)}</span>
      <span class="env-sub">of ${fmt(allocated)} planned</span>
    </div>
    <div class="progress-track"><div class="progress-fill ${isGood ? 'good' : 'bad'}" style="width:${Math.min(100, pctFill)}%"></div></div>
    <div class="env-diff ${isGood ? 'good' : 'bad'}">${fmt(Math.abs(delta))} ${diffLabel}</div>
  </div>`;
}

function viewHome() {
  const m = UI.month;
  const income = Store.incomeForMonth(m);
  const actuals = Store.envelopeActuals(m);
  const allowances = Store.envelopeAllowances(m);
  const outflow = round2(actuals.expense + actuals.guiltFree + actuals.save);
  const float = round2((allowances.expense - actuals.expense) + (allowances.guiltFree - actuals.guiltFree) + (actuals.save - allowances.save));
  const kidsTotal = round2(Store.listCategories('expenses').filter(c => c.group === 'Kids Activities').reduce((s, c) => s + (Number(c.values[m]) || 0), 0));

  const incomeSeries = MONTHS_FULL.map((_, i) => Store.incomeForMonth(i));
  const outflowSeries = MONTHS_FULL.map((_, i) => { const a = Store.envelopeActuals(i); return round2(a.expense + a.guiltFree + a.save); });

  const groups = Store.groupsFor('expenses');
  const palette = groups.map((g, i) => ({ label: g, value: Store.listCategories('expenses').filter(c => c.group === g).reduce((s, c) => s + (Number(c.values[m]) || 0), 0), cls: 'seg-' + (i % 8) }));
  palette.push({ label: 'Guilt-Free spending', value: Store.guiltFreeMonthTotal(m), cls: 'seg-' + (groups.length % 8) });
  palette.push({ label: 'Savings', value: Store.sectionMonthTotal('savings', m), cls: 'seg-' + ((groups.length + 1) % 8) });
  const donut = Charts.donutChart(palette.filter(s => s.value > 0), { size: 150, thickness: 22 });

  const debtCats = Store.listCategories('expenses').filter(c => c.payoffTarget);
  const savingsCats = Store.listCategories('savings');

  return `
    ${monthSwitcher()}

    <div class="stat-grid">
      ${statTile('Income', fmt(income), MONTHS_FULL[m])}
      ${statTile('Total outflow', fmt(outflow), 'spend + save + guilt-free')}
      ${statTile('Kids activities', fmt(kidsTotal))}
      ${statTile('Float', (float >= 0 ? '+' : '−') + fmt(Math.abs(float)), 'vs. this month’s plan', float >= 0 ? 'stat-good' : 'stat-bad')}
    </div>

    <section class="card-section">
      <h2 class="section-title">Envelopes this month</h2>
      <div class="env-grid">
        ${envelopeCard('expense')}
        ${envelopeCard('guiltFree')}
        ${envelopeCard('save')}
      </div>
    </section>

    <section class="card-section">
      <h2 class="section-title">Income vs. outflow — ${Store.get().settings.year}</h2>
      <div class="chart-card">
        ${Charts.lineChart([
          { values: incomeSeries, cls: 'series-income', area: true },
          { values: outflowSeries, cls: 'series-outflow' },
        ], MONTHS_FULL, { selectedIndex: m, height: 170 })}
        <div class="chart-legend">
          <span class="legend-item"><i class="dot series-income"></i>Income</span>
          <span class="legend-item"><i class="dot series-outflow"></i>Outflow</span>
        </div>
      </div>
    </section>

    <section class="card-section">
      <h2 class="section-title">Where ${MONTHS_FULL[m]} is going</h2>
      <div class="donut-card">
        <div class="donut-wrap">
          ${donut.svg}
          <div class="donut-center"><div class="donut-total">${fmt(donut.total)}</div><div class="donut-total-label">total out</div></div>
        </div>
        <div class="donut-legend">
          ${donut.segments.filter(s => s.value > 0).sort((a, b) => b.value - a.value).map(s => `
            <div class="legend-row"><i class="dot ${s.cls}"></i><span class="legend-label">${esc(s.label)}</span><span class="legend-val">${fmt(s.value)}</span><span class="legend-pct">${Math.round(s.pct)}%</span></div>
          `).join('')}
        </div>
      </div>
    </section>

    ${debtCats.length ? `
    <section class="card-section">
      <h2 class="section-title">Paying off debt</h2>
      <div class="bar-list">
        ${debtCats.map(c => {
          const remaining = Store.debtRemaining(c, m);
          const paid = round2(c.payoffTarget - remaining);
          const pctPaid = c.payoffTarget > 0 ? Math.min(100, (paid / c.payoffTarget) * 100) : 0;
          return `<div class="bar-row">
            <div class="bar-row-head"><span>${esc(c.name)}</span><span>${fmt(remaining)} left</span></div>
            <div class="progress-track"><div class="progress-fill good" style="width:${pctPaid}%"></div></div>
          </div>`;
        }).join('')}
      </div>
    </section>` : ''}

    <section class="card-section">
      <h2 class="section-title">Savings &amp; sinking funds</h2>
      <div class="bar-list">
        ${savingsCats.map(c => {
          const contrib = Number(c.values[m]) || 0;
          const total = c.startingBalance != null ? Store.runningBalance(c, m) : Store.categoryThroughMonth(c, m);
          return `<div class="bar-row">
            <div class="bar-row-head"><span>${esc(c.name)}</span><span>${fmt(total)}</span></div>
            <div class="bar-row-sub">${contrib > 0 ? '+' + fmt(contrib) + ' this month' : 'No contribution this month'}</div>
          </div>`;
        }).join('')}
      </div>
    </section>

    <section class="card-section">
      <h2 class="section-title">Guilt-free spending</h2>
      <div class="guiltfree-quick">
        <div class="progress-track"><div class="progress-fill ${actuals.guiltFree <= allowances.guiltFree ? 'good' : 'bad'}" style="width:${allowances.guiltFree > 0 ? Math.min(100, (actuals.guiltFree / allowances.guiltFree) * 100) : (actuals.guiltFree > 0 ? 100 : 0)}%"></div></div>
        <div class="env-diff">${fmt(actuals.guiltFree)} spent of ${fmt(allowances.guiltFree)}</div>
        <button class="btn btn-primary btn-block" data-action="nav" data-route="spending">${icon('plus')} Add a purchase</button>
      </div>
    </section>
  `;
}

/* ---------------- plan (income / savings / expenses) ---------------- */

function catRow(section, cat, m) {
  const expanded = UI.expandedSet.has(cat.id);
  return `
  <div class="cat-row ${expanded ? 'expanded' : ''}">
    <button class="cat-row-head" data-action="toggle-cat" data-id="${cat.id}">
      <span class="cat-name">${esc(cat.name)}</span>
      <span class="cat-month-val">${fmt(cat.values[m] || 0)}</span>
      ${icon('chevronDown', 'cat-chevron')}
    </button>
    ${expanded ? catDetail(section, cat, m) : ''}
  </div>`;
}

function catDetail(section, cat, m) {
  const yearTotal = Store.categoryYearTotal(cat);
  let extra = '';
  if (section === 'savings') {
    const running = cat.startingBalance != null ? Store.runningBalance(cat, m) : Store.categoryThroughMonth(cat, m);
    extra = `
      <div class="field-row">
        <label>Starting balance</label>
        <input type="number" step="0.01" inputmode="decimal" data-action="cat-field" data-section="${section}" data-id="${cat.id}" data-field="startingBalance" value="${cat.startingBalance != null ? cat.startingBalance : ''}" placeholder="0.00">
      </div>
      <div class="stat-inline">Balance at end of ${MONTHS_FULL[m]}: <strong>${fmt(running)}</strong></div>`;
  }
  if (section === 'expenses') {
    extra = `
      <div class="field-row">
        <label>Group</label>
        <input type="text" list="group-list" data-action="cat-field" data-section="${section}" data-id="${cat.id}" data-field="group" value="${esc(cat.group || '')}">
      </div>
      <div class="field-row">
        <label>Debt / payoff target (optional)</label>
        <input type="number" step="0.01" inputmode="decimal" data-action="cat-field" data-section="${section}" data-id="${cat.id}" data-field="payoffTarget" value="${cat.payoffTarget != null ? cat.payoffTarget : ''}" placeholder="e.g. total owed">
      </div>
      ${cat.payoffTarget ? `<div class="stat-inline">Remaining at end of ${MONTHS_FULL[m]}: <strong>${fmt(Store.debtRemaining(cat, m))}</strong></div>` : ''}`;
  }

  return `
  <div class="cat-detail">
    <div class="field-row">
      <label>Name</label>
      <input type="text" data-action="cat-field" data-section="${section}" data-id="${cat.id}" data-field="name" value="${esc(cat.name)}">
    </div>
    ${extra}
    <div class="month-grid">
      ${MONTHS_FULL.map((mn, i) => `
        <label class="month-cell">
          <span>${mn.slice(0, 3)}</span>
          <input type="number" step="0.01" inputmode="decimal" data-action="cat-value" data-section="${section}" data-id="${cat.id}" data-month="${i}" value="${cat.values[i]}">
        </label>`).join('')}
    </div>
    <div class="cat-detail-footer">
      <span>Year total: <strong>${fmt(yearTotal)}</strong></span>
      <button class="btn btn-danger btn-sm" data-action="delete-category" data-section="${section}" data-id="${cat.id}">${icon('trash')} Remove</button>
    </div>
  </div>`;
}

function viewPlan() {
  const m = UI.month;
  const tabs = [['income', 'Income'], ['savings', 'Savings'], ['expenses', 'Expenses']];
  const section = UI.planTab;
  let body = '';

  if (section === 'expenses') {
    const groups = Store.groupsFor('expenses');
    body = groups.map(g => {
      const cats = Store.listCategories('expenses').filter(c => c.group === g);
      const groupTotal = cats.reduce((s, c) => s + (Number(c.values[m]) || 0), 0);
      return `
      <div class="group-block">
        <div class="group-head"><span>${esc(g)}</span><span class="group-total">${fmt(groupTotal)}</span></div>
        <div class="cat-list">${cats.map(c => catRow('expenses', c, m)).join('')}</div>
        <button class="add-row-btn" data-action="open-add-category" data-section="expenses" data-group="${esc(g)}">${icon('plus')} Add to ${esc(g)}</button>
      </div>`;
    }).join('');
    body += `<button class="add-row-btn add-row-btn-new-group" data-action="open-add-category" data-section="expenses">${icon('plus')} Add a new expense</button>`;
  } else {
    const cats = Store.listCategories(section);
    body = `<div class="cat-list">${cats.map(c => catRow(section, c, m)).join('')}</div>
      <button class="add-row-btn" data-action="open-add-category" data-section="${section}">${icon('plus')} Add ${section === 'income' ? 'an income source' : 'a savings goal'}</button>`;
  }

  return `
    ${monthSwitcher()}
    <div class="segmented">
      ${tabs.map(([key, label]) => `<button class="seg-btn ${section === key ? 'active' : ''}" data-action="plan-tab" data-tab="${key}">${label}</button>`).join('')}
    </div>
    <div class="section-total-row">
      <span>${tabs.find(t => t[0] === section)[1]} total — ${MONTHS_FULL[m]}</span>
      <strong>${fmt(Store.sectionMonthTotal(section, m))}</strong>
    </div>
    ${body}
  `;
}

/* ---------------- spending (guilt-free ledger) ---------------- */

function viewSpending() {
  const m = UI.month;
  const allowance = Store.envelopeAllowances(m).guiltFree;
  const spent = Store.guiltFreeMonthTotal(m);
  const entries = Store.guiltFreeEntries(m);
  const yearSeries = MONTHS_FULL.map((_, i) => Store.guiltFreeMonthTotal(i));

  return `
    ${monthSwitcher()}
    <section class="card-section">
      <div class="env-card env-guiltfree">
        <div class="env-head"><span class="env-label">Guilt-Free spending</span><span class="env-badge ${spent <= allowance ? 'good' : 'bad'}">${spent <= allowance ? 'On track' : 'Over'}</span></div>
        <div class="env-figures"><span class="env-num">${fmt(spent)}</span><span class="env-sub">of ${fmt(allowance)} planned</span></div>
        <div class="progress-track"><div class="progress-fill ${spent <= allowance ? 'good' : 'bad'}" style="width:${allowance > 0 ? Math.min(100, (spent / allowance) * 100) : (spent > 0 ? 100 : 0)}%"></div></div>
      </div>
    </section>

    <button class="btn btn-primary btn-block" data-action="open-add-tx">${icon('plus')} Add a purchase</button>

    <section class="card-section">
      <h2 class="section-title">${MONTHS_FULL[m]} transactions</h2>
      ${entries.length ? `<div class="tx-list">${entries.map(e => `
        <div class="tx-row">
          <span class="tx-note">${esc(e.note)}</span>
          <span class="tx-amt">${fmt(e.amount)}</span>
          <button class="icon-btn icon-btn-sm" data-action="delete-tx" data-id="${e.id}" aria-label="Delete">${icon('trash')}</button>
        </div>`).join('')}</div>` : `<p class="empty-hint">No guilt-free spending logged for ${MONTHS_FULL[m]} yet.</p>`}
    </section>

    <section class="card-section">
      <h2 class="section-title">Across the year</h2>
      <div class="chart-card">${Charts.barChart(yearSeries, MONTHS_FULL, { selectedIndex: m, height: 140 })}</div>
    </section>
  `;
}

function openAddTxModal() {
  openModal(`
  <div class="modal-card" data-action="modal-noop">
    <h3 class="modal-title">Add a purchase — ${MONTHS_FULL[UI.month]}</h3>
    <div class="field-row"><label>What was it?</label><input type="text" id="txNote" placeholder="e.g. coffee, takeaway…"></div>
    <div class="field-row"><label>Amount (£)</label><input type="number" step="0.01" inputmode="decimal" id="txAmount" placeholder="0.00"></div>
    <div class="modal-actions">
      <button class="btn btn-ghost" data-action="close-modal">Cancel</button>
      <button class="btn btn-primary" data-action="save-tx">Add</button>
    </div>
  </div>`);
  setTimeout(() => document.getElementById('txNote') && document.getElementById('txNote').focus(), 30);
}
function saveTxFromModal() {
  const note = document.getElementById('txNote').value.trim() || 'Purchase';
  const amount = parseFloat(document.getElementById('txAmount').value);
  if (!amount || amount <= 0) { toast('Enter an amount'); return; }
  Store.addTransaction(UI.month, note, amount);
  closeModal();
  render();
  toast('Added');
}

/* ---------------- add category modal ---------------- */

function openAddCategoryModal(section, group) {
  const label = section === 'income' ? 'income source' : section === 'savings' ? 'savings goal' : 'expense';
  openModal(`
  <div class="modal-card" data-action="modal-noop">
    <h3 class="modal-title">Add ${label}</h3>
    <div class="field-row"><label>Name</label><input type="text" id="newCatName" placeholder="e.g. Netflix"></div>
    ${section === 'expenses' ? `<div class="field-row"><label>Group</label><input type="text" id="newCatGroup" list="group-list" value="${esc(group || '')}" placeholder="e.g. Subscriptions"></div>` : ''}
    <div class="modal-actions">
      <button class="btn btn-ghost" data-action="close-modal">Cancel</button>
      <button class="btn btn-primary" data-action="save-new-category" data-section="${section}">Add</button>
    </div>
  </div>`);
  setTimeout(() => document.getElementById('newCatName') && document.getElementById('newCatName').focus(), 30);
}
function saveNewCategoryFromModal(section) {
  const name = document.getElementById('newCatName').value.trim();
  if (!name) { toast('Enter a name'); return; }
  const partial = { name };
  if (section === 'expenses') {
    const groupInput = document.getElementById('newCatGroup');
    partial.group = (groupInput.value.trim() || 'Other');
  }
  const cat = Store.addCategory(section, partial);
  UI.expandedSet.add(cat.id);
  closeModal();
  render();
}

/* ---------------- settings ---------------- */

function viewSettings() {
  const s = Store.get().settings;
  const d = s.distribution;
  const sum = round2(d.expense + d.guiltFree + d.save);
  const goals = Store.get().goals;

  return `
    <section class="card-section">
      <h2 class="section-title">Appearance</h2>
      <div class="segmented">
        <button class="seg-btn ${s.theme === 'light' ? 'active' : ''}" data-action="set-theme" data-theme="light">${icon('sun')} Light</button>
        <button class="seg-btn ${s.theme === 'dark' ? 'active' : ''}" data-action="set-theme" data-theme="dark">${icon('moon')} Dark</button>
        <button class="seg-btn ${s.theme === 'system' ? 'active' : ''}" data-action="set-theme" data-theme="system">${icon('monitor')} Auto</button>
      </div>
    </section>

    <section class="card-section">
      <h2 class="section-title">Envelope split</h2>
      <p class="hint-text">How each pay cheque is divided between the three envelopes. Should add up to 100%.</p>
      <div class="dist-row"><label>Expenses</label><input type="number" min="0" max="100" data-action="dist-field" data-field="expense" value="${d.expense}"><span>%</span></div>
      <div class="dist-row"><label>Guilt-Free</label><input type="number" min="0" max="100" data-action="dist-field" data-field="guiltFree" value="${d.guiltFree}"><span>%</span></div>
      <div class="dist-row"><label>Savings</label><input type="number" min="0" max="100" data-action="dist-field" data-field="save" value="${d.save}"><span>%</span></div>
      <div class="dist-bar">
        <span class="dist-seg env-expense" style="width:${d.expense}%"></span>
        <span class="dist-seg env-guiltfree" style="width:${d.guiltFree}%"></span>
        <span class="dist-seg env-save" style="width:${d.save}%"></span>
      </div>
      <div class="dist-sum ${sum === 100 ? 'good' : 'bad'}">Total: ${sum}%${sum !== 100 ? ' — should be 100%' : ''}</div>
    </section>

    <section class="card-section">
      <h2 class="section-title">Goals</h2>
      <div class="goal-list">
        ${goals.map(g => `
          <div class="goal-row">
            <label class="goal-check">
              <input type="checkbox" data-action="toggle-goal" data-id="${g.id}" ${g.done ? 'checked' : ''}>
              <span class="${g.done ? 'goal-done' : ''}">${esc(g.text)}</span>
            </label>
            <button class="icon-btn icon-btn-sm" data-action="delete-goal" data-id="${g.id}" aria-label="Delete">${icon('trash')}</button>
          </div>`).join('')}
      </div>
      <div class="add-goal-form">
        <input type="text" id="newGoalText" placeholder="Add a goal…">
        <button class="btn btn-primary btn-sm" data-action="add-goal">Add</button>
      </div>
    </section>

    <section class="card-section">
      <h2 class="section-title">Your data</h2>
      <p class="hint-text">Everything stays on this device — nothing is uploaded anywhere. Export a backup now and then so you never lose it.</p>
      <div class="settings-actions">
        <button class="btn btn-secondary btn-block" data-action="export-backup">${icon('download')} Export backup</button>
        <button class="btn btn-secondary btn-block" data-action="trigger-import">${icon('upload')} Import backup</button>
        <input type="file" id="importFile" data-action="import-file" accept="application/json" hidden>
        <button class="btn btn-ghost btn-block" data-action="reset-seed">Reset to original spreadsheet data</button>
        <button class="btn btn-danger btn-block" data-action="wipe-all">Erase everything</button>
      </div>
    </section>

    <p class="about-footer">Envelope — a private, offline-first budget planner. Migrated from a 2026 household budget spreadsheet.</p>
  `;
}

function addGoalFromInput() {
  const input = document.getElementById('newGoalText');
  const text = input.value.trim();
  if (!text) return;
  Store.addGoal(text);
  render();
}

/* ---------------- data management ---------------- */

function exportBackup() {
  const data = Store.exportJSON();
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `envelope-budget-backup-${date}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Backup downloaded');
}
function importBackupFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      Store.importJSON(reader.result);
      render();
      toast('Backup imported');
    } catch (e) {
      toast('Could not read that file');
    }
  };
  reader.readAsText(file);
}

/* ---------------- event delegation ---------------- */

function onClick(e) {
  const t = e.target.closest('[data-action]');
  if (!t) return;
  const action = t.dataset.action;

  switch (action) {
    case 'nav': navigate(t.dataset.route); break;
    case 'cycle-theme': cycleTheme(); break;
    case 'month-prev': monthPrev(); break;
    case 'month-next': monthNext(); break;
    case 'plan-tab': UI.planTab = t.dataset.tab; saveUI(); render(); break;
    case 'toggle-cat': {
      const id = t.dataset.id;
      if (UI.expandedSet.has(id)) UI.expandedSet.delete(id); else UI.expandedSet.add(id);
      render();
      break;
    }
    case 'open-add-category': openAddCategoryModal(t.dataset.section, t.dataset.group); break;
    case 'save-new-category': saveNewCategoryFromModal(t.dataset.section); break;
    case 'delete-category': {
      const section = t.dataset.section, id = t.dataset.id;
      const cat = Store.findCategory(section, id);
      openConfirm(`Remove "${cat ? cat.name : 'this item'}"? This can't be undone.`, () => {
        Store.removeCategory(section, id);
        UI.expandedSet.delete(id);
        render();
        toast('Removed');
      }, { danger: true, confirmLabel: 'Remove' });
      break;
    }
    case 'open-add-tx': openAddTxModal(); break;
    case 'save-tx': saveTxFromModal(); break;
    case 'delete-tx': {
      const id = t.dataset.id;
      openConfirm('Delete this transaction?', () => { Store.removeTransaction(id); render(); }, { danger: true, confirmLabel: 'Delete' });
      break;
    }
    case 'set-theme': Store.setTheme(t.dataset.theme); applyTheme(); render(); break;
    case 'toggle-goal': Store.toggleGoal(t.dataset.id); render(); break;
    case 'delete-goal': Store.removeGoal(t.dataset.id); render(); break;
    case 'add-goal': addGoalFromInput(); break;
    case 'export-backup': exportBackup(); break;
    case 'trigger-import': { const f = document.getElementById('importFile'); if (f) f.click(); break; }
    case 'reset-seed':
      openConfirm('Reset all data back to the original spreadsheet numbers? Your own edits will be lost.', () => { Store.resetToSeed(); render(); toast('Reset to spreadsheet data'); }, { danger: true, confirmLabel: 'Reset' });
      break;
    case 'wipe-all':
      openConfirm('Erase everything? This cannot be undone.', () => { Store.wipeAll(); render(); toast('Erased'); }, { danger: true, confirmLabel: 'Erase' });
      break;
    case 'close-modal': closeModal(); break;
    case 'confirm-yes': { const fn = pendingConfirm; closeModal(); if (fn) fn(); break; }
    case 'do-install': doInstall(); break;
    case 'dismiss-install': dismissInstallBanner(); break;
    case 'modal-noop': break;
  }
}

function onChange(e) {
  const t = e.target;
  if (!t.dataset) return;
  const action = t.dataset.action;

  if (action === 'cat-value') {
    Store.setCategoryValue(t.dataset.section, t.dataset.id, Number(t.dataset.month), parseFloat(t.value) || 0);
    render();
  } else if (action === 'cat-field') {
    const field = t.dataset.field;
    let val = t.value;
    if (field === 'startingBalance' || field === 'payoffTarget') val = (val === '' ? null : parseFloat(val));
    Store.setCategoryField(t.dataset.section, t.dataset.id, field, val);
    render();
  } else if (action === 'dist-field') {
    const d = Store.get().settings.distribution;
    d[t.dataset.field] = parseFloat(t.value) || 0;
    Store.setDistribution(d.expense, d.guiltFree, d.save);
    render();
  } else if (action === 'import-file') {
    const file = t.files[0];
    if (file) importBackupFile(file);
    t.value = '';
  }
}

function onKeydown(e) {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'newGoalText') addGoalFromInput();
  if (e.target.id === 'newCatName' || e.target.id === 'newCatGroup') {
    const btn = document.querySelector('[data-action="save-new-category"]');
    if (btn) btn.click();
  }
  if (e.target.id === 'txNote' || e.target.id === 'txAmount') {
    const btn = document.querySelector('[data-action="save-tx"]');
    if (btn) btn.click();
  }
}

/* ---------------- PWA install prompt ---------------- */

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
}
function setupInstallPrompt() {
  if (isStandalone() || localStorage.getItem('envelope-install-dismissed')) return;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    showInstallBanner(false);
  });
  if (isIOS()) showInstallBanner(true);
}
function showInstallBanner(iosManual) {
  const el = document.getElementById('installBanner');
  if (!el || el.dataset.shown) return;
  el.dataset.shown = '1';
  el.innerHTML = `
    <div class="install-banner">
      <div class="install-ic">${icon('home')}</div>
      <div class="install-txt"><b>Add Envelope to your home screen</b>${iosManual ? 'Tap the Share icon, then "Add to Home Screen".' : 'Install for one-tap, offline access.'}</div>
      ${iosManual ? '' : `<button class="btn btn-primary btn-sm" data-action="do-install">Install</button>`}
      <button class="icon-btn icon-btn-sm" data-action="dismiss-install" aria-label="Dismiss">${icon('close')}</button>
    </div>`;
}
function dismissInstallBanner() {
  localStorage.setItem('envelope-install-dismissed', '1');
  document.getElementById('installBanner').innerHTML = '';
}
async function doInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  dismissInstallBanner();
}
function registerSW() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

/* ---------------- init ---------------- */

function init() {
  Store.load();
  applyTheme();

  document.querySelectorAll('.tab-btn').forEach(btn => {
    const map = { home: 'home', plan: 'grid', spending: 'wallet', settings: 'sliders' };
    btn.querySelector('.tab-ic').innerHTML = icon(map[btn.dataset.tab]);
  });

  document.getElementById('view').addEventListener('click', onClick);
  document.getElementById('view').addEventListener('change', onChange);
  document.getElementById('view').addEventListener('keydown', onKeydown);
  document.getElementById('modalRoot').addEventListener('click', onClick);
  document.getElementById('modalRoot').addEventListener('change', onChange);
  document.getElementById('modalRoot').addEventListener('keydown', onKeydown);
  document.querySelector('.tabbar').addEventListener('click', onClick);
  document.getElementById('installBanner').addEventListener('click', onClick);
  document.getElementById('themeBtn').addEventListener('click', cycleTheme);

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (Store.get().settings.theme === 'system') applyTheme();
  });

  render();
  setupInstallPrompt();
  registerSW();
}

document.addEventListener('DOMContentLoaded', init);
