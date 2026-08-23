/* Persistence + derived-numbers layer. Everything lives in localStorage as one
   JSON blob; the "spreadsheet formulas" from the original workbook are re-implemented
   here as plain functions over that state so the UI can stay dumb. */

const STORAGE_KEY = 'envelope-budget-v1';

function uid(prefix) {
  const rand = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2));
  return (prefix ? prefix + '-' : '') + rand.slice(0, 8);
}

function clone(obj) {
  return typeof structuredClone === 'function' ? structuredClone(obj) : JSON.parse(JSON.stringify(obj));
}

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

const Store = (() => {
  let state = null;

  function migrate(s) {
    if (!s.version) s.version = 1;
    if (!s.settings) s.settings = clone(SEED.settings);
    if (!s.settings.theme) s.settings.theme = 'system';
    if (!s.categories) s.categories = { income: [], savings: [], expenses: [] };
    if (!s.guiltFreeLedger) s.guiltFreeLedger = [];
    if (!s.goals) s.goals = [];
    return s;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = migrate(JSON.parse(raw));
        return state;
      }
    } catch (e) { /* fall through to seed */ }
    state = migrate(clone(SEED));
    save();
    return state;
  }

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function get() { return state; }

  // ---------- categories (income / savings / expenses) ----------

  function listCategories(section) {
    return state.categories[section] || [];
  }

  function findCategory(section, id) {
    return listCategories(section).find(c => c.id === id);
  }

  function addCategory(section, partial) {
    const cat = Object.assign({
      id: uid(section),
      name: 'New item',
      values: new Array(12).fill(0),
    }, partial);
    state.categories[section].push(cat);
    save();
    return cat;
  }

  function removeCategory(section, id) {
    state.categories[section] = listCategories(section).filter(c => c.id !== id);
    save();
  }

  function renameCategory(section, id, name) {
    const cat = findCategory(section, id);
    if (cat) { cat.name = name; save(); }
  }

  function setCategoryValue(section, id, monthIdx, value) {
    const cat = findCategory(section, id);
    if (!cat) return;
    cat.values[monthIdx] = isFinite(value) ? value : 0;
    save();
  }

  function setCategoryField(section, id, field, value) {
    const cat = findCategory(section, id);
    if (!cat) return;
    cat[field] = value;
    save();
  }

  function categoryYearTotal(cat) {
    return round2(cat.values.reduce((a, b) => a + (Number(b) || 0), 0));
  }

  function categoryThroughMonth(cat, monthIdx) {
    let sum = 0;
    for (let i = 0; i <= monthIdx; i++) sum += Number(cat.values[i]) || 0;
    return round2(sum);
  }

  function sectionMonthTotal(section, monthIdx) {
    return round2(listCategories(section).reduce((sum, c) => sum + (Number(c.values[monthIdx]) || 0), 0));
  }

  function sectionYearTotal(section) {
    return round2(listCategories(section).reduce((sum, c) => sum + categoryYearTotal(c), 0));
  }

  function groupsFor(section) {
    const groups = [];
    listCategories(section).forEach(c => {
      const g = c.group || 'Other';
      if (!groups.includes(g)) groups.push(g);
    });
    return groups;
  }

  // ---------- running balances (savings goals + debt payoff) ----------

  function runningBalance(cat, monthIdx) {
    const start = Number(cat.startingBalance) || 0;
    return round2(start + categoryThroughMonth(cat, monthIdx));
  }

  function debtRemaining(cat, monthIdx) {
    const target = Number(cat.payoffTarget) || 0;
    return round2(Math.max(0, target - categoryThroughMonth(cat, monthIdx)));
  }

  // ---------- guilt-free ledger ----------

  function guiltFreeEntries(monthIdx) {
    return state.guiltFreeLedger
      .filter(e => e.month === monthIdx)
      .sort((a, b) => (b.order || 0) - (a.order || 0));
  }

  function guiltFreeMonthTotal(monthIdx) {
    return round2(guiltFreeEntries(monthIdx).reduce((s, e) => s + (Number(e.amount) || 0), 0));
  }

  function guiltFreeYearTotal() {
    return round2(state.guiltFreeLedger.reduce((s, e) => s + (Number(e.amount) || 0), 0));
  }

  function addTransaction(monthIdx, note, amount) {
    const tx = { id: uid('gf'), month: monthIdx, note: note || 'Purchase', amount: Number(amount) || 0, order: Date.now() };
    state.guiltFreeLedger.push(tx);
    save();
    return tx;
  }

  function removeTransaction(id) {
    state.guiltFreeLedger = state.guiltFreeLedger.filter(e => e.id !== id);
    save();
  }

  // ---------- goals ----------

  function addGoal(text) {
    const goal = { id: uid('goal'), text, done: false };
    state.goals.push(goal);
    save();
    return goal;
  }

  function toggleGoal(id) {
    const g = state.goals.find(g => g.id === id);
    if (g) { g.done = !g.done; save(); }
  }

  function removeGoal(id) {
    state.goals = state.goals.filter(g => g.id !== id);
    save();
  }

  // ---------- settings ----------

  function setDistribution(expense, guiltFree, saveP) {
    state.settings.distribution = { expense, guiltFree, save: saveP };
    save();
  }

  function setTheme(theme) {
    state.settings.theme = theme;
    save();
  }

  // ---------- monthly envelope math (mirrors the spreadsheet's Allowance/Actual/Difference rows) ----------

  function incomeForMonth(monthIdx) {
    return sectionMonthTotal('income', monthIdx);
  }

  function envelopeActuals(monthIdx) {
    return {
      expense: sectionMonthTotal('expenses', monthIdx),
      guiltFree: guiltFreeMonthTotal(monthIdx),
      save: sectionMonthTotal('savings', monthIdx),
    };
  }

  function envelopeAllowances(monthIdx) {
    const income = incomeForMonth(monthIdx);
    const d = state.settings.distribution;
    return {
      expense: round2(income * d.expense / 100),
      guiltFree: round2(income * d.guiltFree / 100),
      save: round2(income * d.save / 100),
    };
  }

  function yearTotals() {
    let income = 0, expense = 0, save = 0, guiltFree = 0;
    for (let m = 0; m < 12; m++) {
      income += incomeForMonth(m);
      const a = envelopeActuals(m);
      expense += a.expense; save += a.save; guiltFree += a.guiltFree;
    }
    return { income: round2(income), expense: round2(expense), save: round2(save), guiltFree: round2(guiltFree) };
  }

  // ---------- data management ----------

  function exportJSON() {
    return JSON.stringify(state, null, 2);
  }

  function importJSON(json) {
    const parsed = JSON.parse(json);
    state = migrate(parsed);
    save();
    return state;
  }

  function resetToSeed() {
    state = migrate(clone(SEED));
    save();
    return state;
  }

  function wipeAll() {
    localStorage.removeItem(STORAGE_KEY);
    return load();
  }

  return {
    load, save, get,
    listCategories, findCategory, addCategory, removeCategory, renameCategory,
    setCategoryValue, setCategoryField, categoryYearTotal, categoryThroughMonth,
    sectionMonthTotal, sectionYearTotal, groupsFor,
    runningBalance, debtRemaining,
    guiltFreeEntries, guiltFreeMonthTotal, guiltFreeYearTotal, addTransaction, removeTransaction,
    addGoal, toggleGoal, removeGoal,
    setDistribution, setTheme,
    incomeForMonth, envelopeActuals, envelopeAllowances, yearTotals,
    exportJSON, importJSON, resetToSeed, wipeAll,
  };
})();
