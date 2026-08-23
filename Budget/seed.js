/* Seed data migrated from the user's 2026 budget spreadsheet ("BUDGET 2026" tab —
   the sheet with the most complete year of actuals). Used only the first time the
   app runs on a device; after that everything lives in localStorage. */

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

function z12() { return new Array(12).fill(0); }
function flat12(n) { return new Array(12).fill(n); }

const SEED = {
  version: 1,
  settings: {
    theme: 'system',
    distribution: { expense: 68, guiltFree: 15, save: 17 },
    currency: 'GBP',
    year: 2026,
  },
  categories: {
    income: [
      { id: 'salary', name: 'Salary', values: [5456.83,5262.97,5263.35,5417.40,5569.19,5562.77,5563.19,5562.79,5563.17,5417.00,5417.00,5417.00] },
      { id: 'ca-interest', name: 'Current account interest', values: z12() },
      { id: 'other-income', name: 'Other', values: z12() },
    ],
    savings: [
      { id: 'ss-isa', name: 'S&S ISA', kind: 'goal', values: [0,200,200,200,200,200,200,200,200,200,200,200] },
      { id: 'junior-isa', name: 'Junior ISA', kind: 'goal', values: [0,400,0,0,400,400,400,400,100,400,400,400] },
      { id: 'cash-isa', name: 'Cash ISA', kind: 'goal', startingBalance: 16202.47, values: z12() },
      { id: 'instant-savings', name: 'Instant Savings', kind: 'goal', startingBalance: 218.03, values: [0,252,0,0,200,200,200,200,200,200,200,200] },
      { id: 'crypto', name: 'Crypto', kind: 'goal', values: z12() },
      { id: 'volvo-service-fund', name: 'Volvo Service (sinking fund)', kind: 'sinking', values: [0,200,132.47,200,0,0,0,0,0,100,100,100] },
      { id: 'golf-mot-fund', name: 'Golf MoT / Service (sinking fund)', kind: 'sinking', values: [0,0,0,0,100,100,100,100,100,0,0,0] },
    ],
    expenses: [
      // Housing & Bills
      { id: 'joint-account', name: 'Joint Account', group: 'Housing & Bills', values: flat12(2300) },
      // Debt & Credit Cards
      { id: 'lloyds-cc', name: 'Lloyds Credit Card', group: 'Debt & Credit Cards', payoffTarget: 766.99, values: [32.4,32.95,32.44,669.2,0,0,0,0,0,0,0,0] },
      { id: 'lloyds-cc-expense', name: 'Lloyds CC Expense', group: 'Debt & Credit Cards', payoffTarget: 718.8, values: [17.97,22.31,16.96,661.56,0,0,0,0,0,0,0,0] },
      { id: 'barclays-cc', name: 'Barclays CC', group: 'Debt & Credit Cards', payoffTarget: 6724.77, values: [67.24,66.57,65.9,2565.25,30,39.59,39.2,31.2,31.2,0,0,0] },
      { id: 'hmrc', name: 'HMRC', group: 'Debt & Credit Cards', payoffTarget: 961.2, values: [0,0,0,0,0,0,0,0,300,0,0,0] },
      // Subscriptions
      { id: 'gym', name: 'Gym', group: 'Subscriptions', values: [104,104,104,0,0,0,0,0,0,0,0,0] },
      { id: 'amazon-prime', name: 'Amazon Prime', group: 'Subscriptions', values: [0,0,0,95,0,0,0,0,0,0,0,0] },
      { id: 'spotify', name: 'Spotify', group: 'Subscriptions', values: flat12(21.99) },
      { id: 'disney-plus', name: 'Disney+', group: 'Subscriptions', values: [0,0,0,0,0,0,0,0,4.99,4.99,4.99,4.99] },
      { id: 'hbo-max', name: 'HBO Max', group: 'Subscriptions', values: [0,0,0,0,0,0,0,0,5.99,5.99,5.99,5.99] },
      { id: 'rspca', name: 'RSPCA', group: 'Subscriptions', values: [8,0,0,0,0,0,0,0,0,0,0,0] },
      { id: 'headspace', name: 'Headspace', group: 'Subscriptions', values: z12() },
      { id: '1password', name: '1Password', group: 'Subscriptions', values: flat12(6.77) },
      { id: 'adobe', name: 'Adobe', group: 'Subscriptions', values: [66.49,66.49,66.49,66.49,0,0,0,0,0,0,0,0] },
      { id: 'anthropic', name: 'Anthropic', group: 'Subscriptions', values: [0,15.09,15.09,15.09,18,18,18,18,18,18,18,18] },
      { id: 'nintendo', name: 'Nintendo', group: 'Subscriptions', values: [0,0,31.49,0,0,0,0,0,0,0,0,0] },
      { id: 'apple-cloud', name: 'Apple Cloud', group: 'Subscriptions', values: flat12(2.99) },
      { id: 'google-one', name: 'Google One', group: 'Subscriptions', values: flat12(19.99) },
      { id: 'paramount-plus', name: 'Paramount+', group: 'Subscriptions', values: [7.99,0,0,0,0,0,0,0,0,0,0,0] },
      { id: 'ps5-plus', name: 'PS5 Plus', group: 'Subscriptions', values: flat12(6.99) },
      { id: 'suri-toothbrush', name: 'Suri toothbrush', group: 'Subscriptions', values: [0,0,0,0,0,0,0,0,0,10.97,0,0] },
      // Phone & Transport
      { id: 'o2', name: 'O2', group: 'Phone & Transport', values: [86.66,87.14,81.43,86.66,86.66,86.66,86.66,79.65,79.65,79.65,79.65,79.65] },
      { id: 'bus', name: 'Bus', group: 'Phone & Transport', values: flat12(14.8) },
      // Insurance
      { id: 'aa', name: 'AA', group: 'Insurance', values: flat12(23.15) },
      { id: 'aviva-car', name: 'Aviva Car', group: 'Insurance', values: [50.46,50.46,50.46,50.46,50.46,41.68,41.68,41.68,41.68,41.68,41.68,41.68] },
      { id: 'aviva-life', name: 'Aviva Life', group: 'Insurance', values: flat12(8.68) },
      { id: 'aviva-health', name: 'Aviva Health', group: 'Insurance', values: flat12(110.36) },
      // Cars
      { id: 'volvo-lease', name: 'Volvo Car Lease', group: 'Cars', values: [451.66,451.66,451.66,451.66,499.66,451.66,451.66,451.66,466.66,451.66,451.66,451.66] },
      { id: 'golf-pcp', name: 'Golf PCP', group: 'Cars', values: flat12(161.96) },
      { id: 'volvo-petrol', name: 'Volvo Petrol', group: 'Cars', values: [0,50,50,50,50,66.42,50,50,50,50,50,50] },
      { id: 'golf-road-tax', name: 'Golf road tax', group: 'Cars', values: flat12(16.62) },
      // Kids Activities
      { id: 'f-martial-arts', name: 'F — Martial Arts', group: 'Kids Activities', values: flat12(54) },
      { id: 'f-swimming', name: 'F — Swimming', group: 'Kids Activities', values: flat12(37) },
      { id: 'f-phone', name: 'F — Phone', group: 'Kids Activities', values: flat12(21.3) },
      { id: 'f-athletics', name: 'F — Athletics', group: 'Kids Activities', values: [12,12,12,12,12,12,12,12,0,12,12,12] },
      { id: 'f-yac', name: 'F — YAC', group: 'Kids Activities', values: [15,0,0,0,0,0,0,0,0,0,0,0] },
      { id: 'e-swimming', name: 'E — Swimming', group: 'Kids Activities', values: flat12(37) },
      { id: 'e-trampolining', name: 'E — Trampolining', group: 'Kids Activities', values: flat12(26.04) },
      { id: 'e-gymnastics', name: 'E — Gymnastics', group: 'Kids Activities', values: [0,0,0,104,104,104,104,104,104,104,104,104] },
    ],
  },
  // Guilt-free spending is tracked as an itemised ledger rather than a single monthly
  // total — closer to how it's actually spent, and it rolls up into the monthly figure.
  guiltFreeLedger: [
    { month: 0, note: 'Migrated opening total', amount: 1661.84 },
    { month: 1, note: 'Misc purchase', amount: 19.98 },
    { month: 1, note: 'Misc purchase', amount: 16.25 },
    { month: 1, note: 'Misc purchase', amount: 10 },
    { month: 1, note: 'Misc purchase', amount: 32.36 },
    { month: 1, note: 'Misc purchase', amount: 19.79 },
    { month: 1, note: 'Misc purchase', amount: 14 },
    { month: 1, note: 'Misc purchase', amount: 28.07 },
    { month: 1, note: 'Misc purchase', amount: 12.8 },
    { month: 1, note: 'Misc purchase', amount: 5 },
    { month: 1, note: 'Misc purchase', amount: 26.87 },
    { month: 1, note: 'Misc purchase', amount: 17.8 },
    { month: 1, note: 'Misc purchase', amount: 10 },
    { month: 1, note: 'Misc purchase', amount: 12.5 },
    { month: 1, note: 'Misc purchase', amount: 14 },
    { month: 1, note: 'Misc purchase', amount: 18.09 },
    { month: 1, note: 'Misc purchase', amount: 57.45 },
    { month: 1, note: 'Misc purchase', amount: 7.98 },
    { month: 3, note: 'Misc purchase', amount: 534 },
    { month: 3, note: 'Misc purchase', amount: 7 },
    { month: 4, note: 'Migrated monthly total', amount: 800 },
    { month: 5, note: 'Migrated monthly total', amount: 834 },
    { month: 6, note: 'Migrated monthly total', amount: 834 },
    { month: 7, note: 'Migrated monthly total', amount: 834 },
    { month: 8, note: 'Migrated monthly total', amount: 834 },
  ].map((e, i) => ({ id: 'seed-gf-' + i, ...e })),
  goals: [
    { id: 'goal-1', text: 'Reduce subscriptions', done: false },
    { id: 'goal-2', text: 'Clear credit cards', done: false },
    { id: 'goal-3', text: 'Reduce phone contract', done: false },
    { id: 'goal-4', text: 'Cancel Virgin', done: false },
  ],
};
