/**
 * GTCO-LEDGER - Commodity Trader Advance & Bill Settlement Platform
 * Official APMC Mandi pulse merchant ledger for M/S. M.C. Patil Traders (GTCO).
 * Initialized with 100% authentic records extracted from the ledger workbook:
 * - 189 Farmer Accounts
 * - 1,432 Advances (Cash, Seeds, Fertilizer, DAP, Cutting Machine, Old Lekka)
 * - 151 Commodity Produce Bills & Harvest Settlement Pattis (Tur, Moong, Chana, Urad)
 * - 874 Mandi Daybook & Operational Expenses (Hamali, Transport, Maintenance, Rent)
 */

// ==========================================
// CONSTANTS & STORE CONFIGURATION
// ==========================================

const STORAGE_KEY = 'GTCO_LEDGER_DATA_V5';
const PAISABHAI_STORAGE_KEY = 'paisabhai_ledger_store_v4';
const PAISABHAI_FEED_KEY = 'paisabhai_gtco_feed_v1';
const PAISABHAI_SYNC_CHANNEL = 'paisabhai_gtco_sync_v1';
const PAISABHAI_FIREBASE_URL = 'https://gtco-patil-sync-default-rtdb.asia-southeast1.firebasedatabase.app/gtco_sync/gtco-patil-main/paisabhai_gtco.json';
const STOCK_TRACKER_STORAGE_KEY = 'gtco_stock_tracker_v6';
const GTCO_STOCK_STORAGE_KEYS = [
  'gtco_stock_tracker_v6',
  'gtco_stock_tracker_v5',
  'gtco_stock_tracker_v4',
  'gtco_stock_tracker_v3'
];
const GTCO_TRACKER_URL = 'https://smpneel0212-commits.github.io/GTCO-STOCK-TRACKEr/';
const GTCO_BRIDGE_CHANNEL = 'gtco_apmc_bridge_v1';
const PENDING_BILL_HANDOFF_KEY = 'gtco_pending_bill_handoff_v1';
const GTCO_FIREBASE_STOCK_URL = 'https://gtco-patil-sync-default-rtdb.asia-southeast1.firebasedatabase.app/gtco_sync/gtco-patil-main/gtco_stock.json';

const DEFAULT_COMMODITIES = [
  { id: 'comm-tur', name: 'Tur (Pigeon Pea)', regionalName: 'Red Gram / Togari', unit: 'Quintals', badgeClass: 'commodity-tur', icon: 'wheat' },
  { id: 'comm-moong', name: 'Moog (Green Gram)', regionalName: 'Green Gram / Hesaru', unit: 'Quintals', badgeClass: 'commodity-moong', icon: 'sprout' },
  { id: 'comm-chana', name: 'Chana / Kadli (Chickpea)', regionalName: 'Bengal Gram / Kadli', unit: 'Quintals', badgeClass: 'commodity-chana', icon: 'circle-dot' },
  { id: 'comm-urad', name: 'Urad / Udd (Black Gram)', regionalName: 'Black Gram / Udd', unit: 'Quintals', badgeClass: 'commodity-urad', icon: 'box' },
  { id: 'comm-soybean', name: 'Soybean', regionalName: 'Soyabean', unit: 'Quintals', badgeClass: 'commodity-custom', icon: 'sprout' },
  { id: 'comm-cotton', name: 'Cotton', regionalName: 'Kapas', unit: 'Quintals', badgeClass: 'commodity-custom', icon: 'package' },
  { id: 'comm-produce', name: 'Commodity Produce', regionalName: 'General Harvest Produce', unit: 'Quintals', badgeClass: 'commodity-custom', icon: 'package' }
];

const DEFAULT_EXPENSE_CATEGORIES = [
  'Advance Return / Repayment',
  'Cash Deposit / Jama',
  'Charity & Religious',
  'Finance & Interest',
  'Hamali / Loading Labor',
  'Machinery Operations',
  'Mandi Crop Purchase',
  'Mandi Expenses',
  'Miscellaneous',
  'Packaging & Store Materials',
  'Phone & Office',
  'Shop & Godown Rent',
  'Shop Maintenance & Bills',
  'Staff Salary',
  'Transport & Freight',
  'Vehicle Fuel'
];

const DEFAULT_ADVANCE_PURPOSES = [
  { id: 'purp-seeds', name: 'Seeds', type: 'Material / Crop Inputs', desc: 'Deducted against harvest produce return' },
  { id: 'purp-fert', name: 'Fertilizer & Pesticide', type: 'Material / Crop Inputs', desc: 'Fertilizer, Pesticides & DAP supplies' },
  { id: 'purp-cult', name: 'Cultivation', type: 'Cash Advance', desc: 'Land preparation and sowing cash advance' },
  { id: 'purp-mach', name: 'Machinery & Harvesting', type: 'Labor & Machinery', desc: 'Cutting machine, harvesting and labor' },
  { id: 'purp-loan', name: 'Loan Advance', type: 'Cash Advance', desc: 'Mandi merchant crop finance loan' },
  { id: 'purp-old', name: 'Old Balance / Lekka', type: 'Settlement', desc: 'Historical carried forward balance' },
  { id: 'purp-personal', name: 'Personal Use', type: 'Cash Advance', desc: 'Personal cash advance' },
  { id: 'purp-other', name: 'Other', type: 'General', desc: 'General miscellaneous advance' }
];

const COMMODITIES = DEFAULT_COMMODITIES;
const ADVANCE_PURPOSES = DEFAULT_ADVANCE_PURPOSES.map(p => p.name);

// ==========================================
// APPLICATION STATE
// ==========================================

let state = {
  farmers: [],
  advances: [],
  bills: [],
  expenses: [],
  customCommodities: [],
  commodities: [],
  expenseCategories: [],
  advancePurposes: [],
  activeTab: 'dashboard',
  selectedYear: 'all', // 'all', '2026', '2025', '2024', '2023'
  pagination: {
    advancePage: 1,
    advancePerPage: 50,
    billPage: 1,
    billPerPage: 50,
    farmerPage: 1,
    farmerPerPage: 24,
    expensePage: 1,
    expensePerPage: 50,
    masterFarmerPage: 1,
    masterFarmerPerPage: 20
  },
  filters: {
    advanceFarmer: 'all',
    advancePurpose: 'all',
    advanceStatus: 'all',
    advanceSearch: '',
    billFarmer: 'all',
    billCommodity: 'all',
    billSearch: '',
    farmerSearch: '',
    expenseCategory: 'all',
    expenseSearch: '',
    masterSection: 'all',
    masterFarmerSearch: ''
  }
};

let activeBillDeductions = {};
let pattiSpotDeductions = [];
let editingBillId = null;
let activeReceiptBillId = null;
let selectedAdvancesForPatti = [];
let visibleUnpaidAdvanceIdsOnPage = [];

function getBillAdvDeducted(bill) {
  if (!bill) return 0;
  return Number(bill.totalAdvancesDeducted ?? bill.deductedAdvancesTotal ?? 0) || 0;
}

function getBillDeductionsList(bill) {
  if (!bill) return [];
  return bill.deductions || bill.deductionsApplied || [];
}

// ==========================================
// FORMATTING UTILITIES
// ==========================================

function formatINR(val) {
  if (val === null || val === undefined || isNaN(val)) return '₹0';
  return '₹' + Number(val).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  });
}

function formatDate(dateStr) {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  } catch (e) {
    return dateStr;
  }
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ==========================================
// STORE LOADING & INITIALIZATION
// ==========================================

function loadState() {
  try {
    // Purge old historical cache versions
    ['GTCO_LEDGER_DATA_V4', 'gtco_trading_data_v4', 'gtco_trading_data_v3', 'gtco_trading_data_v2', 'gtco_trading_data_v1'].forEach(k => {
      try { localStorage.removeItem(k); } catch (e) {}
    });

    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.farmers = parsed.farmers || [];
      state.advances = parsed.advances || [];
      state.bills = parsed.bills || [];
      state.expenses = parsed.expenses || [];
      state.customCommodities = parsed.customCommodities || [];
      state.commodities = (parsed.commodities && parsed.commodities.length > 0) ? parsed.commodities : JSON.parse(JSON.stringify(DEFAULT_COMMODITIES));
      // Normalize any legacy non-Latin default commodity aliases back to English
      state.commodities.forEach(c => {
        if (c.regionalName && /[\u0900-\u097F\u0C80-\u0CFF]/.test(c.regionalName)) {
          const defMatch = DEFAULT_COMMODITIES.find(d => d.id === c.id || d.name === c.name);
          c.regionalName = defMatch ? defMatch.regionalName : '';
        }
      });
      state.expenseCategories = (parsed.expenseCategories && parsed.expenseCategories.length > 0) ? parsed.expenseCategories : [...DEFAULT_EXPENSE_CATEGORIES];
      state.advancePurposes = (parsed.advancePurposes && parsed.advancePurposes.length > 0) ? parsed.advancePurposes : JSON.parse(JSON.stringify(DEFAULT_ADVANCE_PURPOSES));
    } else {
      // First run or migrated to V5: Load directly from 2026 Master Data (ledger-data.js)
      if (typeof GTCO_MASTER_DATA !== 'undefined') {
        state.farmers = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.farmers || []));
        state.advances = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.advances || []));
        state.bills = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.bills || []));
        state.expenses = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.expenses || []));
      }
      state.customCommodities = [];
      state.commodities = JSON.parse(JSON.stringify(DEFAULT_COMMODITIES));
      state.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
      state.advancePurposes = JSON.parse(JSON.stringify(DEFAULT_ADVANCE_PURPOSES));
      saveState();
    }
  } catch (e) {
    console.error('Error loading state from localStorage:', e);
    if (typeof GTCO_MASTER_DATA !== 'undefined') {
      state.farmers = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.farmers || []));
      state.advances = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.advances || []));
      state.bills = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.bills || []));
      state.expenses = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.expenses || []));
    }
    state.commodities = JSON.parse(JSON.stringify(DEFAULT_COMMODITIES));
    state.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
    state.advancePurposes = JSON.parse(JSON.stringify(DEFAULT_ADVANCE_PURPOSES));
  }

  const purgedLegacy = purgeLegacyExcelAndDuplicates();
  const syncedPaisabhai = syncFromPaisabhaiLocal(true);
  if (purgedLegacy && !syncedPaisabhai) {
    saveState();
  }
  updateSyncStatusBadge();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      farmers: state.farmers,
      advances: state.advances,
      bills: state.bills,
      expenses: state.expenses,
      customCommodities: state.customCommodities,
      commodities: state.commodities,
      expenseCategories: state.expenseCategories,
      advancePurposes: state.advancePurposes
    }));
  } catch (e) {
    console.error('Error saving state:', e);
  }
}

function resetToMasterData() {
  if (confirm('Are you sure you want to reset to clean Paisabhai GTCO synced data? Any old Excel entries will stay removed.')) {
    if (typeof GTCO_MASTER_DATA !== 'undefined') {
      state.farmers = JSON.parse(JSON.stringify(GTCO_MASTER_DATA.farmers || []));
      state.advances = [];
      state.bills = [];
      state.expenses = [];
      syncFromPaisabhaiLocal(true);
      saveState();
      renderActiveView();
      showToast(`Reset complete: ${state.farmers.length} farmers, ${state.advances.length} advances, ${state.expenses.length} expenses loaded from Paisabhai GTCO!`);
    } else {
      alert('Master data not available.');
    }
  }
}

function updateSyncStatusBadge() {
  const badge = document.getElementById('sync-status-badge');
  if (!badge) return;

  const hasPaisabhai = !!(
    localStorage.getItem(PAISABHAI_STORAGE_KEY) ||
    localStorage.getItem(PAISABHAI_FEED_KEY) ||
    localStorage.getItem('paisabhai_ledger_store_v3')
  );
  const hasStock = GTCO_STOCK_STORAGE_KEYS.some(k => !!localStorage.getItem(k));

  if (hasPaisabhai && hasStock) {
    badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200';
    badge.innerHTML = '● Live Synced: Paisabhai + Stock Tracker';
  } else if (hasPaisabhai) {
    badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200';
    badge.innerHTML = '● Live Synced: Paisabhai Active';
  } else {
    badge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200';
    badge.innerHTML = '● Master Excel Data Loaded';
  }
}

// ==========================================
// BUSINESS LOGIC & HELPERS
// ==========================================

function getBadgeClassForCommodity(name) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('tur')) return 'commodity-tur';
  if (lower.includes('moong') || lower.includes('moog')) return 'commodity-moong';
  if (lower.includes('chana') || lower.includes('kadli')) return 'commodity-chana';
  if (lower.includes('urad') || lower.includes('udd')) return 'commodity-urad';
  return 'commodity-custom';
}

function getIconForCommodity(name) {
  const lower = (name || '').toLowerCase();
  if (lower.includes('tur')) return 'wheat';
  if (lower.includes('moong') || lower.includes('moog')) return 'sprout';
  if (lower.includes('chana') || lower.includes('kadli')) return 'circle-dot';
  if (lower.includes('urad') || lower.includes('udd')) return 'box';
  return 'package';
}

function getPurposeEmoji(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('seed')) return '🌱';
  if (n.includes('fert') || n.includes('pest')) return '🧪';
  if (n.includes('cultiv')) return '🌾';
  if (n.includes('machin') || n.includes('harvest')) return '🚜';
  if (n.includes('loan')) return '💰';
  if (n.includes('lekka') || n.includes('balance')) return '📜';
  if (n.includes('person')) return '👤';
  return '📋';
}

function getAllCommodities() {
  const base = (state.commodities && state.commodities.length > 0) ? state.commodities : DEFAULT_COMMODITIES;
  const list = base.map(c => ({
    id: c.id || ('comm-' + c.name.toLowerCase().replace(/[^a-z0-9]/g, '-')),
    name: c.name,
    regionalName: c.regionalName || '',
    unit: c.unit || 'Quintals',
    badgeClass: c.badgeClass || getBadgeClassForCommodity(c.name),
    icon: c.icon || getIconForCommodity(c.name)
  }));

  if (Array.isArray(state.customCommodities)) {
    state.customCommodities.forEach(c => {
      if (!list.some(x => x.name.toLowerCase() === c.toLowerCase())) {
        list.push({
          id: 'custom-' + c.toLowerCase().replace(/\s+/g, '-'),
          name: c,
          regionalName: '',
          unit: 'Quintals',
          badgeClass: 'commodity-custom',
          icon: 'package'
        });
      }
    });
  }

  return list;
}

function populateCommodityDropdowns() {
  const commodities = getAllCommodities();

  // 1. Bill Form select: #bill-commodity
  const billCommEl = document.getElementById('bill-commodity');
  if (billCommEl) {
    const curVal = billCommEl.value;
    billCommEl.innerHTML = commodities.map(c =>
      `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}${c.regionalName ? ' (' + escapeHtml(c.regionalName) + ')' : ''}</option>`
    ).join('');
    if (curVal && commodities.some(c => c.name === curVal)) {
      billCommEl.value = curVal;
    }
  }

  // 2. Bill Filter select: #filter-bill-commodity
  const filterCommEl = document.getElementById('filter-bill-commodity');
  if (filterCommEl) {
    const curFilter = state.filters.billCommodity || 'all';
    let opts = `<option value="all">All Commodities (${commodities.length})</option>`;
    commodities.forEach(c => {
      opts += `<option value="${escapeHtml(c.name)}" ${curFilter === c.name ? 'selected' : ''}>${escapeHtml(c.name)}</option>`;
    });
    filterCommEl.innerHTML = opts;
  }
}

function populateAdvancePurposeDropdowns() {
  const purposes = (state.advancePurposes && state.advancePurposes.length > 0) ? state.advancePurposes : DEFAULT_ADVANCE_PURPOSES;

  // 1. Advance Form select: #advance-purpose
  const advPurposeEl = document.getElementById('advance-purpose');
  if (advPurposeEl) {
    const curVal = advPurposeEl.value;
    advPurposeEl.innerHTML = purposes.map(p =>
      `<option value="${escapeHtml(p.name)}">${getPurposeEmoji(p.name)} ${escapeHtml(p.name)}</option>`
    ).join('');
    if (curVal && purposes.some(p => p.name === curVal)) {
      advPurposeEl.value = curVal;
    }
  }

  // 2. Advance Filter select: #filter-advance-purpose
  const filterPurposeEl = document.getElementById('filter-advance-purpose');
  if (filterPurposeEl) {
    const curFilter = state.filters.advancePurpose || 'all';
    let opts = `<option value="all">All Purposes (${purposes.length})</option>`;
    purposes.forEach(p => {
      opts += `<option value="${escapeHtml(p.name)}" ${curFilter === p.name ? 'selected' : ''}>${getPurposeEmoji(p.name)} ${escapeHtml(p.name)}</option>`;
    });
    filterPurposeEl.innerHTML = opts;
  }
}

function populateExpenseCategoryDropdowns() {
  const categories = (state.expenseCategories && state.expenseCategories.length > 0) ? state.expenseCategories : DEFAULT_EXPENSE_CATEGORIES;
  const filterExpEl = document.getElementById('expense-category-filter');
  if (filterExpEl) {
    const curFilter = state.filters.expenseCategory || 'all';
    let opts = `<option value="all">All Expense Categories (${categories.length})</option>`;
    categories.forEach(cat => {
      opts += `<option value="${escapeHtml(cat)}" ${curFilter === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`;
    });
    filterExpEl.innerHTML = opts;
  }
}

function getFarmerById(id) {
  if (!id) return null;
  return state.farmers.find(f => f.id === id || f.name.toLowerCase() === id.toLowerCase());
}

function getFarmerMetrics(farmerId) {
  const advances = state.advances.filter(a => a.farmerId === farmerId);
  const bills = state.bills.filter(b => b.farmerId === farmerId);

  const totalAdvances = advances.reduce((acc, a) => acc + (Number(a.originalAmount) || 0), 0);
  const totalDeducted = advances.reduce((acc, a) => acc + (Number(a.deductedAmount) || 0), 0);
  const remainingAdvanceBalance = advances.reduce((acc, a) => acc + (Number(a.unpaidBalance) || 0), 0);
  const totalBillsValue = bills.reduce((acc, b) => acc + (Number(b.grossAmount) || 0), 0);
  const totalNetCashPaid = bills.reduce((acc, b) => acc + (Number(b.netPayableCash) || 0), 0);

  const seedsAdvances = advances.filter(a => a.purpose === 'Seeds');
  const totalSeedsValue = seedsAdvances.reduce((acc, a) => acc + (Number(a.originalAmount) || 0), 0);

  return {
    totalAdvances,
    totalDeducted,
    remainingAdvanceBalance,
    totalBillsValue,
    totalNetCashPaid,
    totalSeedsValue,
    advancesCount: advances.length,
    billsCount: bills.length,
    unpaidAdvancesCount: advances.filter(a => a.status !== 'PAID').length
  };
}

function getGlobalMetrics() {
  let advList = state.advances;
  let billList = state.bills;
  let expList = state.expenses;

  if (state.selectedYear !== 'all') {
    advList = advList.filter(a => String(a.year) === String(state.selectedYear));
    billList = billList.filter(b => String(b.year) === String(state.selectedYear));
    expList = expList.filter(e => String(e.year) === String(state.selectedYear));
  }

  const totalAdvancesGiven = advList.reduce((acc, a) => acc + (Number(a.originalAmount) || 0), 0);
  const totalAdvancesDeducted = advList.reduce((acc, a) => acc + (Number(a.deductedAmount) || 0), 0);
  const totalOutstandingBalance = advList.reduce((acc, a) => acc + (Number(a.unpaidBalance) || 0), 0);
  const totalGrossBills = billList.reduce((acc, b) => acc + (Number(b.grossAmount) || 0), 0);
  const totalNetCashPaid = billList.reduce((acc, b) => acc + (Number(b.netPayableCash) || 0), 0);
  const totalExpenses = expList.reduce((acc, e) => acc + (Number(e.amount) || 0), 0);

  return {
    totalAdvancesGiven,
    totalAdvancesDeducted,
    totalOutstandingBalance,
    totalGrossBills,
    totalNetCashPaid,
    totalExpenses,
    farmersCount: state.farmers.length,
    advancesCount: advList.length,
    billsCount: billList.length,
    expensesCount: expList.length
  };
}

function getNextBillNumber() {
  const currentYearSuffix = new Date().getFullYear().toString().slice(-2);
  let maxSeq = state.bills.length;
  state.bills.forEach(b => {
    const m = String(b.billNumber || '').match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!isNaN(n) && n > maxSeq) maxSeq = n;
    }
  });
  return `PATTI-${currentYearSuffix}-${String(maxSeq + 1).padStart(4, '0')}`;
}

function getNextAdvanceNumber() {
  const currentYearSuffix = new Date().getFullYear().toString().slice(-2);
  let maxSeq = state.advances.length;
  state.advances.forEach(a => {
    const m = String(a.advanceNumber || '').match(/(\d+)$/);
    if (m) {
      const n = parseInt(m[1], 10);
      if (!isNaN(n) && n > maxSeq) maxSeq = n;
    }
  });
  return `ADV-${currentYearSuffix}-${String(maxSeq + 1).padStart(4, '0')}`;
}

function updateAdvanceStatus(advance) {
  const orig = Number(advance.originalAmount) || 0;
  const ded = Number(advance.deductedAmount) || 0;
  const bal = Math.max(0, orig - ded);

  advance.unpaidBalance = bal;
  if (bal === 0 && orig > 0) {
    advance.status = 'PAID';
  } else if (ded > 0 && bal > 0) {
    advance.status = 'PARTIALLY PAID';
  } else {
    advance.status = 'UNPAID';
  }
}

// Modal controllers
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) window.lucide.createIcons();
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

// Tab navigation
function setTab(tabName) {
  state.activeTab = tabName;

  ['dashboard', 'advances', 'bills', 'farmers', 'expenses', 'masters'].forEach(t => {
    const btn = document.getElementById(`nav-${t}`);
    const view = document.getElementById(`view-${t}`);
    if (btn && view) {
      if (t === tabName) {
        btn.classList.add('bg-emerald-700', 'text-white', 'shadow-sm');
        btn.classList.remove('text-slate-600', 'hover:bg-slate-100');
        view.classList.remove('hidden');
      } else {
        btn.classList.remove('bg-emerald-700', 'text-white', 'shadow-sm');
        btn.classList.add('text-slate-600', 'hover:bg-slate-100');
        view.classList.add('hidden');
      }
    }
  });

  const mobileNav = document.getElementById('mobile-nav-select');
  if (mobileNav && mobileNav.value !== tabName) {
    mobileNav.value = tabName;
  }

  renderActiveView();
}

function onMobileQuickAction(selectEl) {
  if (!selectEl) return;
  const action = selectEl.value;
  selectEl.value = '';
  if (action === 'new-advance') openRecordAdvanceModal();
  else if (action === 'new-bill') openNewBillModal();
  else if (action === 'open-paisabhai') window.open('https://smpneel0212-commits.github.io/Paisabhai/', '_blank');
  else if (action === 'open-stock') window.open(GTCO_TRACKER_URL, '_blank');
  else if (action === 'export-excel') exportExcelLedger();
  else if (action === 'export-json') exportDataJSON();
  else if (action === 'reset-master') resetToMasterData();
}

function onGlobalYearChanged(yearVal) {
  state.selectedYear = yearVal;
  state.pagination.advancePage = 1;
  state.pagination.billPage = 1;
  state.pagination.expensePage = 1;
  renderActiveView();
  showToast(`Filtered for: ${yearVal === 'all' ? 'All Financial Years' : 'Year ' + yearVal}`);
}

function renderActiveView() {
  if (state.activeTab === 'dashboard') renderDashboard();
  else if (state.activeTab === 'advances') renderAdvancesLedger();
  else if (state.activeTab === 'bills') renderBillsLedger();
  else if (state.activeTab === 'farmers') renderFarmersDirectory();
  else if (state.activeTab === 'expenses') renderExpensesLedger();
  else if (state.activeTab === 'masters') renderMastersView();

  if (window.lucide) window.lucide.createIcons();
}

// ==========================================
// 1. DASHBOARD VIEW
// ==========================================

function renderDashboard() {
  const m = getGlobalMetrics();

  const elAdv = document.getElementById('dash-total-advances'); if (elAdv) elAdv.innerText = formatINR(m.totalAdvancesGiven);
  const elDed = document.getElementById('dash-total-deducted'); if (elDed) elDed.innerText = formatINR(m.totalAdvancesDeducted);
  const elBal = document.getElementById('dash-remaining-balance'); if (elBal) elBal.innerText = formatINR(m.totalOutstandingBalance);
  const elBills = document.getElementById('dash-total-bills'); if (elBills) elBills.innerText = formatINR(m.totalGrossBills);
  const elNet = document.getElementById('dash-net-cash-paid'); if (elNet) elNet.innerText = formatINR(m.totalNetCashPaid);

  const elFarmCount = document.getElementById('dash-farmers-count'); if (elFarmCount) elFarmCount.innerText = m.farmersCount;
  const elAdvCount = document.getElementById('dash-advances-count'); if (elAdvCount) elAdvCount.innerText = m.advancesCount;
  const elBillCount = document.getElementById('dash-bills-count'); if (elBillCount) elBillCount.innerText = m.billsCount;

  // Filtered advances for breakdown
  let advList = state.advances;
  let billList = state.bills;
  if (state.selectedYear !== 'all') {
    advList = advList.filter(a => String(a.year) === String(state.selectedYear));
    billList = billList.filter(b => String(b.year) === String(state.selectedYear));
  }

  // Advances by Purpose Breakdown
  const purposeContainer = document.getElementById('dash-purpose-breakdown');
  if (purposeContainer) {
    const purposeTotals = {};
    advList.forEach(a => {
      const p = a.purpose || 'Cultivation';
      purposeTotals[p] = (purposeTotals[p] || 0) + (Number(a.originalAmount) || 0);
    });

    purposeContainer.innerHTML = Object.entries(purposeTotals).map(([p, amt]) => {
      const pIcon = p === 'Seeds' ? '🌱' : (p === 'Fertilizer & Pesticide' ? '🧪' : (p === 'Old Balance / Lekka' ? '📜' : '🌾'));
      const pct = m.totalAdvancesGiven > 0 ? ((amt / m.totalAdvancesGiven) * 100).toFixed(0) : 0;
      return `
        <div class="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-50 border border-slate-100">
          <div class="flex items-center space-x-2">
            <span>${pIcon}</span>
            <span class="font-semibold text-slate-800">${p}</span>
          </div>
          <div class="flex items-center space-x-2">
            <span class="font-mono font-bold text-slate-900">${formatINR(amt)}</span>
            <span class="text-[10px] text-slate-400 font-mono">(${pct}%)</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // Commodity Breakdown
  const commContainer = document.getElementById('dash-commodity-breakdown');
  if (commContainer) {
    const commoditySales = {};
    billList.forEach(b => {
      const comm = b.commodity || 'General Harvest Patti';
      commoditySales[comm] = (commoditySales[comm] || 0) + (Number(b.grossAmount) || 0);
    });

    const entries = Object.entries(commoditySales);
    if (entries.length === 0) {
      commContainer.innerHTML = `
        <div class="col-span-full py-4 text-center text-slate-400 text-xs italic">
          No commodity bills recorded for selected period.
        </div>`;
    } else {
      commContainer.innerHTML = entries.map(([name, amount]) => {
        const commObj = getAllCommodities().find(c => c.name.toLowerCase() === name.toLowerCase()) || { badgeClass: 'commodity-custom' };
        return `
          <div class="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full ${commObj.badgeClass}">${name}</span>
            <div class="text-sm font-bold text-slate-800 font-mono mt-1">${formatINR(amount)}</div>
          </div>
        `;
      }).join('');
    }
  }

  // Recent Advances list
  const recentAdvContainer = document.getElementById('dash-recent-advances');
  if (recentAdvContainer) {
    const recentAdv = [...advList].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
    if (recentAdv.length === 0) {
      recentAdvContainer.innerHTML = `<div class="p-4 text-center text-slate-400 text-xs italic">No advances recorded.</div>`;
    } else {
      recentAdvContainer.innerHTML = recentAdv.map(a => `
        <div class="flex items-center justify-between p-3 hover:bg-slate-50 transition border-b border-slate-100 last:border-0">
          <div>
            <div class="flex items-center space-x-2">
              <span class="font-mono font-semibold text-xs text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">${a.advanceNumber}</span>
              <span class="font-medium text-sm text-slate-800">${a.farmerName}</span>
              <span class="text-xs font-semibold ${a.purpose === 'Seeds' ? 'text-emerald-700' : 'text-slate-500'}">(${a.purpose === 'Seeds' ? '🌱 Seeds' : a.purpose})</span>
            </div>
            <div class="text-xs text-slate-400 mt-0.5">${formatDate(a.date)} • <span class="font-mono text-slate-500">${a.sourceSheet || 'Ledger'}</span></div>
          </div>
          <div class="text-right">
            <div class="font-mono font-bold text-sm text-slate-800">${formatINR(a.originalAmount)}</div>
            <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full ${getStatusBadgeClass(a.status)}">${a.status}</span>
          </div>
        </div>
      `).join('');
    }
  }

  // Recent Bills list
  const recentBillsContainer = document.getElementById('dash-recent-bills');
  if (recentBillsContainer) {
    const recentBills = [...billList].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);
    if (recentBills.length === 0) {
      recentBillsContainer.innerHTML = `<div class="p-4 text-center text-slate-400 text-xs italic">No bills recorded.</div>`;
    } else {
      recentBillsContainer.innerHTML = recentBills.map(b => `
        <div class="flex items-center justify-between p-3 hover:bg-slate-50 transition border-b border-slate-100 last:border-0">
          <div>
            <div class="flex items-center space-x-2">
              <span class="font-mono font-semibold text-xs text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded">${b.billNumber}</span>
              <span class="font-medium text-sm text-slate-800">${b.farmerName}</span>
            </div>
            <div class="text-xs text-slate-500 mt-0.5">${b.commodity} • ${formatDate(b.date)}</div>
          </div>
          <div class="text-right">
            <div class="font-mono font-bold text-sm text-slate-800">${formatINR(b.grossAmount)}</div>
            <div class="text-[11px] text-amber-700 font-mono">Deducted: ${formatINR(getBillAdvDeducted(b))}</div>
          </div>
        </div>
      `).join('');
    }
  }
}

function getStatusBadgeClass(status) {
  if (status === 'PAID') return 'badge-paid';
  if (status === 'PARTIALLY PAID') return 'badge-partially-paid';
  return 'badge-unpaid';
}

function getPurposeBadgeClass(purpose) {
  if (purpose === 'Seeds') return 'bg-emerald-50 text-emerald-800 border-emerald-300';
  if (purpose === 'Fertilizer & Pesticide') return 'bg-blue-50 text-blue-800 border-blue-300';
  if (purpose === 'Harvesting') return 'bg-amber-50 text-amber-800 border-amber-300';
  if (purpose === 'Old Balance / Lekka') return 'bg-purple-50 text-purple-800 border-purple-300';
  return 'bg-slate-50 text-slate-700 border-slate-200';
}

function renderPaginationControls(totalItems, currentPage, perPage, changeFnName) {
  const totalPages = Math.ceil(totalItems / perPage) || 1;
  const start = totalItems === 0 ? 0 : (currentPage - 1) * perPage + 1;
  const end = Math.min(currentPage * perPage, totalItems);

  return `
    <div class="flex items-center space-x-2 text-xs text-slate-500">
      <span>Showing <strong class="text-slate-800">${start}-${end}</strong> of <strong class="text-slate-800">${totalItems}</strong> records</span>
    </div>
    <div class="flex items-center space-x-1">
      <button onclick="${changeFnName}(1)" ${currentPage <= 1 ? 'disabled class="opacity-30 cursor-not-allowed"' : 'class="hover:bg-slate-200"'} class="px-2 py-1 text-xs font-semibold rounded border border-slate-300 bg-white text-slate-700" title="First Page">
        «
      </button>
      <button onclick="${changeFnName}(${currentPage - 1})" ${currentPage <= 1 ? 'disabled class="opacity-30 cursor-not-allowed"' : 'class="hover:bg-slate-200"'} class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 bg-white text-slate-700">
        Prev
      </button>
      <span class="px-2.5 py-1 text-xs font-mono font-bold text-slate-800 bg-slate-100 rounded border border-slate-200">
        ${currentPage} / ${totalPages}
      </span>
      <button onclick="${changeFnName}(${currentPage + 1})" ${currentPage >= totalPages ? 'disabled class="opacity-30 cursor-not-allowed"' : 'class="hover:bg-slate-200"'} class="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 bg-white text-slate-700">
        Next
      </button>
      <button onclick="${changeFnName}(${totalPages})" ${currentPage >= totalPages ? 'disabled class="opacity-30 cursor-not-allowed"' : 'class="hover:bg-slate-200"'} class="px-2 py-1 text-xs font-semibold rounded border border-slate-300 bg-white text-slate-700" title="Last Page">
        »
      </button>
    </div>
  `;
}

// ==========================================
// 2. ADVANCES LEDGER VIEW
// ==========================================

function onAdvancePageChanged(newPage) {
  state.pagination.advancePage = Math.max(1, newPage);
  renderAdvancesLedger();
}

function renderAdvancesLedger() {
  populateFarmerDropdown('filter-advance-farmer', state.filters.advanceFarmer, true);

  const container = document.getElementById('advances-table-body');
  if (!container) return;

  let list = [...state.advances];

  // Year Filter
  if (state.selectedYear !== 'all') {
    list = list.filter(a => String(a.year) === String(state.selectedYear));
  }

  // Filters
  if (state.filters.advanceFarmer !== 'all') {
    list = list.filter(a => a.farmerId === state.filters.advanceFarmer || a.farmerName.toLowerCase() === state.filters.advanceFarmer.toLowerCase());
  }
  if (state.filters.advancePurpose !== 'all') {
    list = list.filter(a => a.purpose === state.filters.advancePurpose);
  }
  if (state.filters.advanceStatus !== 'all') {
    list = list.filter(a => a.status === state.filters.advanceStatus);
  }
  if (state.filters.advanceSearch) {
    const s = state.filters.advanceSearch.toLowerCase();
    list = list.filter(a =>
      a.advanceNumber.toLowerCase().includes(s) ||
      a.farmerName.toLowerCase().includes(s) ||
      (a.purpose && a.purpose.toLowerCase().includes(s)) ||
      (a.notes && a.notes.toLowerCase().includes(s))
    );
  }

  // Sort: newest date first
  list.sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalItems = list.length;
  const page = state.pagination.advancePage;
  const perPage = state.pagination.advancePerPage;
  const totalPages = Math.ceil(totalItems / perPage) || 1;
  if (page > totalPages) state.pagination.advancePage = totalPages;

  const paginatedList = list.slice((state.pagination.advancePage - 1) * perPage, state.pagination.advancePage * perPage);

  const paginationContainer = document.getElementById('advances-pagination');
  if (paginationContainer) {
    paginationContainer.innerHTML = renderPaginationControls(totalItems, state.pagination.advancePage, perPage, 'onAdvancePageChanged');
  }

  visibleUnpaidAdvanceIdsOnPage = paginatedList
    .filter(a => a.status !== 'PAID' && (Number(a.unpaidBalance) || 0) > 0)
    .map(a => a.id);

  // Sync select-all checkbox header
  const selectAllEl = document.getElementById('check-select-all-visible-patti');
  if (selectAllEl) {
    selectAllEl.checked = visibleUnpaidAdvanceIdsOnPage.length > 0 && visibleUnpaidAdvanceIdsOnPage.every(id => selectedAdvancesForPatti.includes(id));
  }

  if (paginatedList.length === 0) {
    container.innerHTML = `
      <tr>
        <td colspan="9" class="py-12 text-center text-slate-400 italic">
          No advances found matching your filter criteria.
        </td>
      </tr>
    `;
    updateAdvancesPattiTransferBar();
    return;
  }

  container.innerHTML = paginatedList.map(adv => {
    const farmer = getFarmerById(adv.farmerId);
    const deductions = adv.deductionHistory || [];
    const hasDeductions = deductions.length > 0;
    const isUnpaidOrPartial = adv.status !== 'PAID' && (Number(adv.unpaidBalance) || 0) > 0;
    const isPickedForPatti = selectedAdvancesForPatti.includes(adv.id);

    const deductionsHtml = hasDeductions ? `
      <div class="mt-2 pt-1.5 border-t border-dashed border-slate-200">
        <div class="text-[11px] font-semibold text-slate-600 flex items-center space-x-1 mb-1">
          <i data-lucide="history" class="w-3.5 h-3.5 text-emerald-600"></i>
          <span>Deduction / Patti Settlement Audit (${deductions.length}):</span>
        </div>
        <div class="space-y-1">
          ${deductions.map(d => {
            const isLinkedPatti = d.billId && d.billId !== 'MANUAL_SELF';
            return `
            <div class="flex items-center justify-between text-xs ${isLinkedPatti ? 'bg-emerald-50/70 border-emerald-200' : 'bg-slate-50 border-slate-100'} px-2 py-0.5 rounded border">
              <div class="flex items-center space-x-1.5">
                ${isLinkedPatti
                  ? `<button type="button" onclick="viewBillReceiptByRef('${escapeHtml(d.billId)}', '${escapeHtml(d.billNumber || '')}')" class="font-mono font-bold text-emerald-800 hover:underline cursor-pointer flex items-center space-x-1" title="Open Linked Patti Receipt">
                      <span>🧾 ${escapeHtml(d.billNumber || d.billId)}</span>
                    </button>`
                  : `<span class="font-mono font-bold text-slate-700">${escapeHtml(d.billNumber || d.billId)}</span>`
                }
                <span class="text-slate-600">&bull; ${escapeHtml(d.commodity || '')}</span>
                <span class="text-slate-400 text-[10px]">(${formatDate(d.deductionDate)})</span>
              </div>
              <span class="font-mono font-semibold text-emerald-800">Deducted: ${formatINR(d.amountDeducted)}</span>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    ` : '';

    const purposeIcon = getPurposeEmoji(adv.purpose);
    const isPaid = adv.status === 'PAID';
    const isPartial = adv.status === 'PARTIALLY PAID';
    const currentDeducted = Number(adv.deductedAmount) || 0;
    const pattiLinkedDeductions = deductions.filter(d => d.billId && d.billId !== 'MANUAL_SELF');
    const settledPattiBadge = pattiLinkedDeductions.length > 0 ? `
      <div class="mt-1">
        <button type="button" onclick="viewBillReceiptByRef('${escapeHtml(pattiLinkedDeductions[0].billId)}', '${escapeHtml(pattiLinkedDeductions[0].billNumber || '')}')" class="inline-flex items-center space-x-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300 transition cursor-pointer" title="View Patti Receipt">
          <span>🧾 Settled in ${escapeHtml(pattiLinkedDeductions[0].billNumber || 'Patti')}</span>
        </button>
      </div>
    ` : '';

    return `
      <tr class="hover:bg-slate-50/80 transition-colors border-b border-slate-100 ${isPickedForPatti ? 'bg-emerald-50/50' : ''}">
        <td class="py-3 px-3 text-center whitespace-nowrap align-top">
          ${isUnpaidOrPartial ? `
            <label class="inline-flex flex-col items-center space-y-1 cursor-pointer" title="Pick this advance to settle in Patti">
              <input
                type="checkbox"
                ${isPickedForPatti ? 'checked' : ''}
                onchange="toggleAdvanceForPatti('${adv.id}', this.checked)"
                class="w-4 h-4 text-emerald-700 bg-white border-slate-300 rounded focus:ring-emerald-500 cursor-pointer accent-emerald-700"
              />
              <span class="text-[9px] font-bold ${isPickedForPatti ? 'text-emerald-800' : 'text-slate-400'}">${isPickedForPatti ? 'PICKED' : 'Pick'}</span>
            </label>
          ` : `
            <span class="inline-flex items-center justify-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200" title="Already settled">
              ✓ DONE
            </span>
          `}
        </td>
        <td class="py-3 px-4 font-mono font-semibold text-xs text-slate-700 whitespace-nowrap align-top">
          ${adv.advanceNumber}
          <div class="text-[10px] text-slate-400 font-mono">${adv.sourceSheet || 'Ledger'}</div>
        </td>
        <td class="py-3 px-4 text-xs text-slate-500 whitespace-nowrap align-top">
          ${formatDate(adv.date)}
        </td>
        <td class="py-3 px-4 align-top">
          <div class="font-semibold text-sm text-slate-900">${escapeHtml(adv.farmerName)}</div>
          <div class="text-xs text-slate-500">${escapeHtml(farmer ? farmer.village : 'Neelahalli Mandi')}</div>
          <div class="mt-1 flex flex-wrap items-center gap-1.5">
            <span class="inline-flex items-center text-[11px] font-bold border px-2 py-0.5 rounded ${getPurposeBadgeClass(adv.purpose)}">
              <span class="mr-1">${purposeIcon}</span> ${escapeHtml(adv.purpose)}
            </span>
            ${adv.notes
              ? `<span class="inline-flex items-center text-xs text-slate-700 bg-amber-50/70 border border-amber-200/80 px-2 py-0.5 rounded italic" title="Reason / Note">${escapeHtml(adv.notes)}</span>`
              : ''}
            <button type="button" onclick="editAdvanceNote('${adv.id}')" class="text-[10px] font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer" title="Write or edit why this advance was given">
              ${adv.notes ? '✎ Edit Note' : '+ Add Reason/Note'}
            </button>
          </div>
          ${settledPattiBadge}
          ${deductionsHtml}
        </td>
        <td class="py-3 px-4 font-mono font-bold text-sm text-slate-800 text-right whitespace-nowrap align-top">
          ${formatINR(adv.originalAmount)}
        </td>
        <td class="py-3 px-3 font-mono text-right whitespace-nowrap align-top">
          <div class="flex flex-col items-end space-y-1">
            <div class="flex items-center space-x-1 justify-end">
              <span class="text-xs text-slate-400 font-mono">&#8377;</span>
              <input
                type="number"
                min="0"
                max="${adv.originalAmount}"
                step="any"
                value="${currentDeducted}"
                id="input-deduct-${adv.id}"
                class="w-24 text-right font-mono font-bold text-xs py-1 px-1.5 border rounded border-slate-300 focus:outline-hidden focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-white"
                placeholder="0"
                onkeydown="if(event.key==='Enter'){ this.blur(); }"
                onchange="updateAdvanceDeduction('${adv.id}', this.value)"
                title="Type deducted amount and press Enter or blur to save"
              />
            </div>
            <div class="flex items-center space-x-1 text-[10px]">
              <button
                type="button"
                onclick="setAdvanceFullPaid('${adv.id}')"
                class="px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded transition cursor-pointer"
                title="Mark full deduction (${formatINR(adv.originalAmount)})"
              >
                Full
              </button>
              <button
                type="button"
                onclick="updateAdvanceDeduction('${adv.id}', 0)"
                class="px-1.5 py-0.5 text-[10px] font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded transition cursor-pointer"
                title="Reset deduction to 0"
              >
                Zero
              </button>
            </div>
          </div>
        </td>
        <td class="py-3 px-4 font-mono font-bold text-sm text-right whitespace-nowrap align-top ${adv.unpaidBalance > 0 ? 'text-amber-700' : 'text-slate-400'}">
          ${formatINR(adv.unpaidBalance)}
        </td>
        <td class="py-3 px-3 text-center whitespace-nowrap align-top">
          <div class="flex flex-col items-center justify-center space-y-1">
            <input
              type="checkbox"
              id="check-paid-${adv.id}"
              ${isPaid ? 'checked' : ''}
              onchange="toggleAdvancePaidStatus('${adv.id}', this.checked)"
              class="w-4 h-4 text-emerald-600 bg-white border-slate-300 rounded focus:ring-emerald-500 cursor-pointer accent-emerald-600"
              title="${isPaid ? 'Marked as Paid. Click to mark Unpaid.' : 'Click to mark as Paid'}"
            />
            <span class="inline-block px-1.5 py-0.5 text-[9px] font-bold rounded ${isPaid ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' : (isPartial ? 'text-amber-700 bg-amber-50 border border-amber-200' : 'text-slate-500 bg-slate-100 border border-slate-200')}">
              ${isPaid ? 'PAID' : (isPartial ? 'PARTIAL' : 'PENDING')}
            </span>
          </div>
        </td>
        <td class="py-3 px-3 text-center whitespace-nowrap align-top">
          <span class="inline-flex items-center text-[11px] font-bold px-2 py-0.5 rounded-full ${getStatusBadgeClass(adv.status)}">
            ${adv.status}
          </span>
          <div class="mt-1.5 flex items-center justify-center space-x-1">
            ${isUnpaidOrPartial ? `
              <button type="button" onclick="sendSingleAdvanceToPatti('${adv.id}')" class="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition cursor-pointer" title="Pick & Transfer this advance to a Patti">
                🧾 Patti
              </button>
            ` : ''}
            <button onclick="viewFarmerStatement('${adv.farmerId}')" class="text-xs text-emerald-700 hover:text-emerald-900 font-semibold p-1 cursor-pointer" title="View Full Ledger Statement">
              Stmt
            </button>
            <button onclick="openEditAdvanceModal('${adv.id}')" class="text-slate-400 hover:text-blue-600 p-1 rounded transition cursor-pointer" title="Edit Advance Details">
              <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
            </button>
            <button onclick="deleteAdvance('${adv.id}')" class="text-slate-400 hover:text-red-600 p-1 rounded transition cursor-pointer" title="Delete Advance">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  updateAdvancesPattiTransferBar();
}

// ==========================================
// 3. BILLS LEDGER VIEW
// ==========================================

function onBillPageChanged(newPage) {
  state.pagination.billPage = Math.max(1, newPage);
  renderBillsLedger();
}

function renderBillsLedger() {
  populateFarmerDropdown('filter-bill-farmer', state.filters.billFarmer, true);

  const container = document.getElementById('bills-table-body');
  if (!container) return;

  let list = [...state.bills];

  if (state.selectedYear !== 'all') {
    list = list.filter(b => String(b.year) === String(state.selectedYear));
  }

  if (state.filters.billFarmer !== 'all') {
    list = list.filter(b => b.farmerId === state.filters.billFarmer || b.farmerName.toLowerCase() === state.filters.billFarmer.toLowerCase());
  }
  if (state.filters.billCommodity !== 'all') {
    list = list.filter(b => b.commodity.toLowerCase().includes(state.filters.billCommodity.toLowerCase()));
  }
  if (state.filters.billSearch) {
    const s = state.filters.billSearch.toLowerCase();
    list = list.filter(b =>
      b.billNumber.toLowerCase().includes(s) ||
      b.farmerName.toLowerCase().includes(s) ||
      b.commodity.toLowerCase().includes(s) ||
      (b.lotNumber && b.lotNumber.toLowerCase().includes(s)) ||
      (b.notes && b.notes.toLowerCase().includes(s))
    );
  }

  list.sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalItems = list.length;
  const page = state.pagination.billPage;
  const perPage = state.pagination.billPerPage;
  const totalPages = Math.ceil(totalItems / perPage) || 1;
  if (page > totalPages) state.pagination.billPage = totalPages;

  const paginatedList = list.slice((state.pagination.billPage - 1) * perPage, state.pagination.billPage * perPage);

  const paginationContainer = document.getElementById('bills-pagination');
  if (paginationContainer) {
    paginationContainer.innerHTML = renderPaginationControls(totalItems, state.pagination.billPage, perPage, 'onBillPageChanged');
  }

  if (paginatedList.length === 0) {
    container.innerHTML = `
      <tr>
        <td colspan="8" class="py-12 text-center text-slate-400 italic">
          No Pattis / bills found matching your filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  container.innerHTML = paginatedList.map(bill => {
    const deductions = getBillDeductionsList(bill);
    const spotList = bill.spotDeductions || [];
    const totalAdvDed = getBillAdvDeducted(bill);
    const adathAmt = Number(bill.adathAmount) || 0;
    const hamaliAmt = Number(bill.hamaliAmount) || 0;
    const totalMandiCharges = adathAmt + hamaliAmt;
    const commObj = getAllCommodities().find(c => c.name.toLowerCase() === (bill.commodity || '').toLowerCase()) || { badgeClass: 'commodity-custom' };

    const deductionsSummary = (deductions.length > 0 || spotList.length > 0) ? `
      <div class="mt-1.5 pt-1.5 border-t border-dashed border-slate-200 space-y-1">
        ${deductions.length > 0 ? `
          <div class="text-[11px] font-semibold text-slate-600">
            Settled Ledger Advances (${deductions.length}):
          </div>
          <div class="flex flex-wrap gap-1">
            ${deductions.map(d => `
              <span class="inline-flex items-center text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
                <span class="font-bold text-slate-900 mr-1">${escapeHtml(d.advanceNumber)}</span>
                <span class="text-emerald-700">(${formatINR(d.amountDeducted)})</span>
              </span>
            `).join('')}
          </div>
        ` : ''}
        ${spotList.length > 0 ? `
          <div class="text-[11px] font-semibold text-amber-800">
            Spot / Extra Items (${spotList.length}):
          </div>
          <div class="flex flex-wrap gap-1">
            ${spotList.map(s => `
              <span class="inline-flex items-center text-[10px] bg-amber-50 text-amber-900 px-1.5 py-0.5 rounded border border-amber-200 font-mono">
                <span class="font-semibold mr-1">${escapeHtml(s.description || s.category)}</span>
                <span class="font-bold">(${formatINR(s.amount)})</span>
              </span>
            `).join('')}
          </div>
        ` : ''}
      </div>
    ` : '';

    return `
      <tr class="hover:bg-slate-50/80 transition-colors border-b border-slate-100">
        <td class="py-3 px-4 font-mono font-bold text-xs text-emerald-800 whitespace-nowrap align-top">
          <button type="button" onclick="viewBillReceipt('${bill.id}')" class="hover:underline text-left cursor-pointer font-bold" title="Open Patti Receipt">
            ${escapeHtml(bill.billNumber)}
          </button>
          ${bill.lotNumber ? `
            <div class="mt-0.5">
              <span class="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono">
                Lot: ${escapeHtml(bill.lotNumber)}
              </span>
            </div>
          ` : ''}
          <div class="text-[10px] text-slate-400 font-mono mt-0.5">${escapeHtml(bill.sourceSheet || 'Ledger')}</div>
        </td>
        <td class="py-3 px-4 text-xs text-slate-500 whitespace-nowrap align-top">
          ${formatDate(bill.date)}
        </td>
        <td class="py-3 px-4 align-top">
          <div class="font-semibold text-sm text-slate-900">${escapeHtml(bill.farmerName)}</div>
          <div class="text-xs text-slate-500">${escapeHtml(bill.farmerVillage || 'Neelahalli Mandi')}</div>
          <div class="mt-1 flex flex-wrap items-center gap-1.5">
            <span class="text-xs font-semibold px-2 py-0.5 rounded-full ${commObj.badgeClass}">${escapeHtml(bill.commodity)}</span>
            ${bill.lotNumber ? `<span class="text-[11px] font-mono font-bold bg-indigo-50 text-indigo-800 px-1.5 py-0.5 rounded border border-indigo-200">Lot: ${escapeHtml(bill.lotNumber)}</span>` : ''}
            ${bill.bags ? `<span class="text-[11px] font-mono bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200">${bill.bags} Bags</span>` : ''}
            ${bill.quantity ? `<span class="text-xs text-slate-600 font-mono">${bill.quantity} ${bill.unit || 'Qtl'} @ ${formatINR(bill.rate)}</span>` : ''}
          </div>
          ${bill.notes ? `<div class="text-xs text-slate-500 italic mt-0.5">${escapeHtml(bill.notes)}</div>` : ''}
          ${deductionsSummary}
        </td>
        <td class="py-3 px-4 font-mono font-bold text-sm text-slate-800 text-right whitespace-nowrap align-top">
          ${formatINR(bill.grossAmount)}
        </td>
        <td class="py-3 px-4 font-mono text-right whitespace-nowrap align-top">
          ${totalMandiCharges > 0 ? `
            <div class="font-bold text-xs text-amber-800">- ${formatINR(totalMandiCharges)}</div>
            <div class="text-[10px] text-slate-500">Adath ${bill.adathRate ?? 1}%: ${formatINR(adathAmt)}</div>
            <div class="text-[10px] text-slate-500">Hamali: ${formatINR(hamaliAmt)}</div>
          ` : `<span class="text-[11px] text-slate-400 italic">₹0</span>`}
        </td>
        <td class="py-3 px-4 font-mono font-bold text-sm text-amber-700 text-right whitespace-nowrap align-top">
          ${formatINR(totalAdvDed)}
        </td>
        <td class="py-3 px-4 font-mono font-extrabold text-sm text-emerald-700 text-right whitespace-nowrap align-top">
          ${formatINR(bill.netPayableCash)}
        </td>
        <td class="py-3 px-4 text-center whitespace-nowrap align-top">
          <div class="flex items-center justify-center space-x-1">
            <button onclick="viewBillReceipt('${bill.id}')" class="inline-flex items-center space-x-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold px-2.5 py-1 rounded transition border border-emerald-200 cursor-pointer" title="View & Print Patti Slip">
              <i data-lucide="receipt" class="w-3.5 h-3.5"></i>
              <span>Patti</span>
            </button>
            <button onclick="openEditBillModal('${bill.id}')" class="inline-flex items-center space-x-1 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-semibold px-2.5 py-1 rounded transition border border-blue-200 cursor-pointer" title="Edit Patti / Add More Details">
              <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
              <span>Edit</span>
            </button>
            <button onclick="deleteBill('${bill.id}')" class="text-slate-400 hover:text-red-600 p-1 rounded transition cursor-pointer" title="Delete Patti">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ==========================================
// 4. FARMERS DIRECTORY VIEW
// ==========================================

function onFarmerPageChanged(newPage) {
  state.pagination.farmerPage = Math.max(1, newPage);
  renderFarmersDirectory();
}

function renderFarmersDirectory() {
  const container = document.getElementById('farmers-grid');
  if (!container) return;

  let list = [...state.farmers];

  if (state.filters.farmerSearch) {
    const s = state.filters.farmerSearch.toLowerCase();
    list = list.filter(f =>
      f.name.toLowerCase().includes(s) ||
      (f.phone && f.phone.toLowerCase().includes(s)) ||
      (f.village && f.village.toLowerCase().includes(s))
    );
  }

  // Sort alphabetically
  list.sort((a, b) => a.name.localeCompare(b.name));

  const totalItems = list.length;
  const page = state.pagination.farmerPage;
  const perPage = state.pagination.farmerPerPage;
  const totalPages = Math.ceil(totalItems / perPage) || 1;
  if (page > totalPages) state.pagination.farmerPage = totalPages;

  const paginatedList = list.slice((state.pagination.farmerPage - 1) * perPage, state.pagination.farmerPage * perPage);

  const paginationContainer = document.getElementById('farmers-pagination');
  if (paginationContainer) {
    paginationContainer.innerHTML = renderPaginationControls(totalItems, state.pagination.farmerPage, perPage, 'onFarmerPageChanged');
  }

  if (paginatedList.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-12 text-center text-slate-400 italic">
        No farmers found matching your search.
      </div>
    `;
    return;
  }

  container.innerHTML = paginatedList.map(f => {
    const m = getFarmerMetrics(f.id);

    return `
      <div class="bg-white rounded-xl border border-slate-200 shadow-xs hover:shadow-md transition p-4 flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between">
            <div>
              <h3 class="font-bold text-sm text-slate-900">${f.name}</h3>
              <div class="text-xs text-slate-500 flex items-center space-x-1.5 mt-0.5">
                <span><i data-lucide="map-pin" class="w-3 h-3 inline text-slate-400"></i> ${f.village || 'Neelahalli Mandi'}</span>
              </div>
            </div>
            <span class="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              ${m.advancesCount} Adv • ${m.billsCount} Bills
            </span>
          </div>

          <!-- Metric Cards -->
          <div class="grid grid-cols-2 gap-1.5 mt-3 pt-2.5 border-t border-slate-100 text-xs">
            <div class="bg-slate-50 p-2 rounded border border-slate-100">
              <span class="text-slate-500 text-[10px] block">Advances Given</span>
              <span class="font-mono font-bold text-slate-800">${formatINR(m.totalAdvances)}</span>
            </div>
            <div class="bg-emerald-50/60 p-2 rounded border border-emerald-100">
              <span class="text-emerald-700 text-[10px] block">Deducted in Bills</span>
              <span class="font-mono font-bold text-emerald-800">${formatINR(m.totalDeducted)}</span>
            </div>
            <div class="bg-amber-50/60 p-2 rounded border border-amber-100">
              <span class="text-amber-800 text-[10px] block font-semibold">Unpaid Balance</span>
              <span class="font-mono font-bold text-amber-800">${formatINR(m.remainingAdvanceBalance)}</span>
            </div>
            <div class="bg-blue-50/60 p-2 rounded border border-blue-100">
              <span class="text-blue-700 text-[10px] block">Produce Bills</span>
              <span class="font-mono font-bold text-blue-800">${formatINR(m.totalBillsValue)}</span>
            </div>
          </div>
        </div>

        <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
          <button onclick="viewFarmerStatement('${f.id}')" class="inline-flex items-center space-x-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 px-2.5 py-1 rounded border border-emerald-200">
            <i data-lucide="file-text" class="w-3.5 h-3.5"></i>
            <span>Statement & Ledger</span>
          </button>
          <div class="flex items-center space-x-1">
            <button onclick="editFarmer('${f.id}')" class="text-slate-400 hover:text-slate-700 p-1 rounded" title="Edit Farmer">
              <i data-lucide="edit-2" class="w-3.5 h-3.5"></i>
            </button>
            <button onclick="deleteFarmer('${f.id}')" class="text-slate-400 hover:text-red-600 p-1 rounded" title="Delete Farmer">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// ==========================================
// 5. DAYBOOK & MANDI EXPENSES VIEW
// ==========================================

function onExpensePageChanged(newPage) {
  state.pagination.expensePage = Math.max(1, newPage);
  renderExpensesLedger();
}

function onExpenseCategoryChanged(cat) {
  state.filters.expenseCategory = cat;
  state.pagination.expensePage = 1;
  renderExpensesLedger();
}

function onExpenseSearchChanged(txt) {
  state.filters.expenseSearch = txt;
  state.pagination.expensePage = 1;
  renderExpensesLedger();
}

function renderExpensesLedger() {
  const container = document.getElementById('expenses-table-body');
  if (!container) return;

  let list = [...state.expenses];

  if (state.selectedYear !== 'all') {
    list = list.filter(e => String(e.year) === String(state.selectedYear));
  }

  if (state.filters.expenseCategory !== 'all') {
    list = list.filter(e => (e.category || '').toUpperCase().includes(state.filters.expenseCategory.toUpperCase()));
  }

  if (state.filters.expenseSearch) {
    const s = state.filters.expenseSearch.toLowerCase();
    list = list.filter(e =>
      (e.category && e.category.toLowerCase().includes(s)) ||
      (e.partyName && e.partyName.toLowerCase().includes(s)) ||
      (e.notes && e.notes.toLowerCase().includes(s))
    );
  }

  list.sort((a, b) => new Date(b.date) - new Date(a.date));

  // Compute Expense KPI Cards
  const totalAmt = list.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const hamaliAmt = list.filter(e => (e.category || '').toUpperCase().includes('HAMALI')).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const transAmt = list.filter(e => (e.category || '').toUpperCase().includes('TRANSPORT') || (e.category || '').toUpperCase().includes('DIESEL') || (e.category || '').toUpperCase().includes('FUEL')).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const maintAmt = list.filter(e => (e.category || '').toUpperCase().includes('MAINTAINANCE') || (e.category || '').toUpperCase().includes('RENT') || (e.category || '').toUpperCase().includes('LIGHT')).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

  const elTotal = document.getElementById('exp-total-amount');
  const elCount = document.getElementById('exp-total-count');
  const elHamali = document.getElementById('exp-hamali-amount');
  const elTrans = document.getElementById('exp-transport-amount');
  const elMaint = document.getElementById('exp-maintenance-amount');

  if (elTotal) elTotal.innerText = formatINR(totalAmt);
  if (elCount) elCount.innerText = `${list.length} expense entries`;
  if (elHamali) elHamali.innerText = formatINR(hamaliAmt);
  if (elTrans) elTrans.innerText = formatINR(transAmt);
  if (elMaint) elMaint.innerText = formatINR(maintAmt);

  const totalItems = list.length;
  const page = state.pagination.expensePage;
  const perPage = state.pagination.expensePerPage;
  const totalPages = Math.ceil(totalItems / perPage) || 1;
  if (page > totalPages) state.pagination.expensePage = totalPages;

  const paginatedList = list.slice((state.pagination.expensePage - 1) * perPage, state.pagination.expensePage * perPage);

  const paginationContainer = document.getElementById('expenses-pagination');
  if (paginationContainer) {
    paginationContainer.innerHTML = renderPaginationControls(totalItems, state.pagination.expensePage, perPage, 'onExpensePageChanged');
  }

  if (paginatedList.length === 0) {
    container.innerHTML = `
      <tr>
        <td colspan="5" class="py-12 text-center text-slate-400 italic">
          No operational expenses found matching your filter criteria.
        </td>
      </tr>
    `;
    return;
  }

  container.innerHTML = paginatedList.map(exp => `
    <tr class="hover:bg-slate-50/80 transition-colors border-b border-slate-100">
      <td class="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
        ${formatDate(exp.date)}
      </td>
      <td class="py-2.5 px-4">
        <span class="inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
          ${exp.category}
        </span>
      </td>
      <td class="py-2.5 px-4 text-xs font-medium text-slate-800">
        ${exp.partyName || 'Mandi Cash Expense'}
        ${exp.notes ? `<div class="text-[11px] text-slate-400 italic">${exp.notes}</div>` : ''}
      </td>
      <td class="py-2.5 px-4 font-mono font-bold text-xs text-slate-900 text-right whitespace-nowrap">
        ${formatINR(exp.amount)}
      </td>
      <td class="py-2.5 px-4 font-mono text-[10px] text-slate-500 whitespace-nowrap">
        ${exp.sourceSheet || 'Ledger'}
      </td>
    </tr>
  `).join('');
}

function populateFarmerDropdown(elementId, selectedId = '', includeAllOption = false) {
  const el = document.getElementById(elementId);
  if (!el) return;

  let options = '';
  if (includeAllOption) {
    options += `<option value="all" ${selectedId === 'all' ? 'selected' : ''}>All Farmers (${state.farmers.length})</option>`;
  } else {
    options += `<option value="">-- Select Farmer --</option>`;
  }

  const sorted = [...state.farmers].sort((a, b) => a.name.localeCompare(b.name));

  sorted.forEach(f => {
    const isSelected = f.id === selectedId || f.name.toLowerCase() === selectedId.toLowerCase() ? 'selected' : '';
    options += `<option value="${f.id}" ${isSelected}>${f.name} (${f.village || 'Neelahalli Mandi'})</option>`;
  });

  el.innerHTML = options;
}

// ==========================================
// RECORD ADVANCE MODAL
// ==========================================

function openRecordAdvanceModal(preselectedFarmerId = '') {
  populateFarmerDropdown('advance-farmer-select', preselectedFarmerId);

  const titleEl = document.getElementById('modal-advance-title');
  if (titleEl) titleEl.innerText = 'Record Farmer Advance / Seeds';

  const editIdInput = document.getElementById('advance-edit-id');
  if (editIdInput) editIdInput.value = '';

  document.getElementById('advance-number').value = getNextAdvanceNumber();
  document.getElementById('advance-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('advance-amount').value = '';
  document.getElementById('advance-purpose').value = 'Seeds';
  document.getElementById('advance-notes').value = '';

  onAdvancePurposeChanged();
  openModal('modal-record-advance');
}

function openEditAdvanceModal(advanceId) {
  const adv = state.advances.find(a => a.id === advanceId);
  if (!adv) return;

  populateFarmerDropdown('advance-farmer-select', adv.farmerId);

  const titleEl = document.getElementById('modal-advance-title');
  if (titleEl) titleEl.innerText = `Edit Advance (${adv.advanceNumber})`;

  const editIdInput = document.getElementById('advance-edit-id');
  if (editIdInput) editIdInput.value = adv.id;

  document.getElementById('advance-number').value = adv.advanceNumber || '';
  document.getElementById('advance-date').value = adv.date || '';
  document.getElementById('advance-amount').value = adv.originalAmount != null ? adv.originalAmount : '';
  document.getElementById('advance-purpose').value = adv.purpose || 'Seeds';
  document.getElementById('advance-notes').value = adv.notes || '';

  onAdvancePurposeChanged();
  openModal('modal-record-advance');
}

function onAdvancePurposeChanged() {
  const purpose = document.getElementById('advance-purpose').value;
  const seedsGroup = document.getElementById('advance-seeds-group');
  const fertGroup = document.getElementById('advance-fert-group');

  if (purpose === 'Seeds') {
    seedsGroup.classList.remove('hidden');
    fertGroup.classList.add('hidden');
  } else if (purpose === 'Fertilizer & Pesticide') {
    seedsGroup.classList.add('hidden');
    fertGroup.classList.remove('hidden');
  } else {
    seedsGroup.classList.add('hidden');
    fertGroup.classList.add('hidden');
  }
}

function calculateSeedOrFertTotal() {
  const purpose = document.getElementById('advance-purpose').value;
  if (purpose === 'Seeds') {
    const qty = parseFloat(document.getElementById('seed-qty').value);
    const rate = parseFloat(document.getElementById('seed-rate').value);
    if (!isNaN(qty) && !isNaN(rate) && qty > 0 && rate > 0) {
      document.getElementById('advance-amount').value = Math.round(qty * rate);
    }
  }
}

function handleSaveAdvance(e) {
  e.preventDefault();

  const farmerId = document.getElementById('advance-farmer-select').value;
  if (!farmerId) {
    alert('Please select a farmer.');
    return;
  }

  const farmer = getFarmerById(farmerId);
  const amount = parseFloat(document.getElementById('advance-amount').value);
  if (isNaN(amount) || amount <= 0) {
    alert('Please enter a valid advance amount greater than 0.');
    return;
  }

  const purpose = document.getElementById('advance-purpose').value;
  let customNotes = document.getElementById('advance-notes').value.trim();

  if (purpose === 'Seeds') {
    const sVar = document.getElementById('seed-variety').value;
    const sQty = document.getElementById('seed-qty').value;
    const sUnit = document.getElementById('seed-unit').value;
    const sRate = document.getElementById('seed-rate').value;
    if (sQty && sRate && !customNotes.includes('Seeds Given:')) {
      const seedSpec = `Seeds Given: ${sQty} ${sUnit} ${sVar} @ ${formatINR(sRate)}/${sUnit}`;
      customNotes = customNotes ? `${seedSpec} | ${customNotes}` : seedSpec;
    }
  } else if (purpose === 'Fertilizer & Pesticide') {
    const fProd = document.getElementById('fert-product').value.trim();
    const fQty = document.getElementById('fert-qty').value;
    if (fProd && !customNotes.includes('Distributed:')) {
      const fertSpec = `Distributed: ${fProd}${fQty ? ` (${fQty})` : ''}`;
      customNotes = customNotes ? `${fertSpec} | ${customNotes}` : fertSpec;
    }
  }

  const dateVal = document.getElementById('advance-date').value || new Date().toISOString().split('T')[0];
  const yearVal = dateVal.split('-')[0];

  const editId = (document.getElementById('advance-edit-id')?.value || '').trim();
  if (editId) {
    const existing = state.advances.find(a => a.id === editId);
    if (existing) {
      existing.farmerId = farmer.id;
      existing.farmerName = farmer.name;
      existing.advanceNumber = document.getElementById('advance-number').value.trim() || existing.advanceNumber;
      existing.date = dateVal;
      existing.originalAmount = amount;
      existing.purpose = purpose;
      existing.notes = customNotes;
      existing.localEdited = true;
      existing.notesEdited = true;
      existing.year = yearVal;
      existing.unpaidBalance = Math.max(0, Math.round((amount - (Number(existing.deductedAmount) || 0)) * 100) / 100);
      if (existing.unpaidBalance === 0 && existing.originalAmount > 0) {
        existing.status = 'PAID';
      } else if (existing.deductedAmount > 0) {
        existing.status = 'PARTIALLY PAID';
      } else {
        existing.status = 'UNPAID';
      }

      saveState();
      closeModal('modal-record-advance');
      renderActiveView();
      showToast(`Advance ${existing.advanceNumber} updated successfully!`);
      return;
    }
  }
  const newAdv = {
    id: 'ADV-' + Date.now(),
    advanceNumber: document.getElementById('advance-number').value.trim() || getNextAdvanceNumber(),
    farmerId: farmer.id,
    farmerName: farmer.name,
    date: dateVal,
    originalAmount: amount,
    deductedAmount: 0,
    unpaidBalance: amount,
    purpose: purpose,
    notes: customNotes,
    status: 'UNPAID',
    deductionHistory: [],
    year: yearVal,
    sourceSheet: 'MANUAL ENTRY'
  };

  state.advances.unshift(newAdv);
  saveState();

  closeModal('modal-record-advance');
  renderActiveView();

  showToast(`${purpose === 'Seeds' ? '🌱 Seed' : '💰'} Advance ${newAdv.advanceNumber} (${formatINR(amount)}) recorded for ${farmer.name}!`);
}

function deleteAdvance(advanceId) {
  const adv = state.advances.find(a => a.id === advanceId);
  if (!adv) return;

  const billDeductions = (adv.deductionHistory || []).filter(d => d.billId && d.billId !== 'MANUAL_SELF');
  if (billDeductions.length > 0) {
    alert(`Cannot delete Advance ${adv.advanceNumber} because ${formatINR(adv.deductedAmount)} has already been deducted in commodity bills. Please delete or modify the corresponding bills first.`);
    return;
  }

  if (confirm(`Are you sure you want to delete Advance ${adv.advanceNumber} (${formatINR(adv.originalAmount)})?`)) {
    state.advances = state.advances.filter(a => a.id !== advanceId);
    saveState();
    renderActiveView();
    showToast(`Advance ${adv.advanceNumber} deleted.`);
  }
}

// ==========================================
// ADVANCE DIRECT DEDUCTION & PAID STATUS ENGINE
// ==========================================

function updateAdvanceDeduction(advanceId, rawVal) {
  const adv = state.advances.find(a => a.id === advanceId);
  if (!adv) return;

  let val = parseFloat(rawVal);
  if (isNaN(val) || val < 0) val = 0;
  if (val > adv.originalAmount) {
    alert(`Deduction cannot exceed original advance amount (${formatINR(adv.originalAmount)}). Capping at ${formatINR(adv.originalAmount)}.`);
    val = adv.originalAmount;
  }

  adv.deductedAmount = Math.round(val * 100) / 100;
  adv.unpaidBalance = Math.max(0, Math.round((adv.originalAmount - adv.deductedAmount) * 100) / 100);

  if (adv.unpaidBalance === 0 && adv.originalAmount > 0) {
    adv.status = 'PAID';
  } else if (adv.deductedAmount > 0) {
    adv.status = 'PARTIALLY PAID';
  } else {
    adv.status = 'UNPAID';
  }

  if (!adv.deductionHistory) adv.deductionHistory = [];
  adv.deductionHistory = adv.deductionHistory.filter(d => d.billId !== 'MANUAL_SELF');
  if (adv.deductedAmount > 0) {
    adv.deductionHistory.push({
      billId: 'MANUAL_SELF',
      billNumber: 'Manual Deduction',
      commodity: adv.status === 'PAID' ? 'Fully Deducted by User' : 'Direct Deduction by User',
      amountDeducted: adv.deductedAmount,
      deductionDate: new Date().toISOString().split('T')[0]
    });
  }

  saveState();
  renderActiveView();
  showToast(`Advance ${adv.advanceNumber} deduction set to ${formatINR(adv.deductedAmount)}. Remaining: ${formatINR(adv.unpaidBalance)}`);
}

function toggleAdvancePaidStatus(advanceId, isChecked) {
  const adv = state.advances.find(a => a.id === advanceId);
  if (!adv) return;

  if (isChecked) {
    adv.deductedAmount = adv.originalAmount;
    adv.unpaidBalance = 0;
    adv.status = 'PAID';
    if (!adv.deductionHistory) adv.deductionHistory = [];
    adv.deductionHistory = adv.deductionHistory.filter(d => d.billId !== 'MANUAL_SELF');
    adv.deductionHistory.push({
      billId: 'MANUAL_SELF',
      billNumber: 'Checkbox Settle',
      commodity: 'Paid in Full',
      amountDeducted: adv.originalAmount,
      deductionDate: new Date().toISOString().split('T')[0]
    });
    saveState();
    renderActiveView();
    showToast(`Advance ${adv.advanceNumber} marked as fully PAID!`);
  } else {
    adv.deductedAmount = 0;
    adv.unpaidBalance = adv.originalAmount;
    adv.status = 'UNPAID';
    if (!adv.deductionHistory) adv.deductionHistory = [];
    adv.deductionHistory = adv.deductionHistory.filter(d => d.billId !== 'MANUAL_SELF');
    saveState();
    renderActiveView();
    showToast(`Advance ${adv.advanceNumber} marked as UNPAID.`);
  }
}

function setAdvanceFullPaid(advanceId) {
  toggleAdvancePaidStatus(advanceId, true);
}

// ==========================================
// ADVANCES MULTI-SELECT -> PATTI TRANSFER
// ==========================================

function toggleAdvanceForPatti(advId, isChecked) {
  if (isChecked) {
    if (!selectedAdvancesForPatti.includes(advId)) {
      selectedAdvancesForPatti.push(advId);
    }
  } else {
    selectedAdvancesForPatti = selectedAdvancesForPatti.filter(id => id !== advId);
  }
  renderAdvancesLedger();
  if (window.lucide) window.lucide.createIcons();
}

function toggleSelectAllVisibleAdvancesForPatti(isChecked) {
  if (isChecked) {
    visibleUnpaidAdvanceIdsOnPage.forEach(id => {
      if (!selectedAdvancesForPatti.includes(id)) {
        selectedAdvancesForPatti.push(id);
      }
    });
  } else {
    selectedAdvancesForPatti = selectedAdvancesForPatti.filter(id => !visibleUnpaidAdvanceIdsOnPage.includes(id));
  }
  renderAdvancesLedger();
  if (window.lucide) window.lucide.createIcons();
}

function clearSelectedAdvancesForPatti() {
  selectedAdvancesForPatti = [];
  renderAdvancesLedger();
  if (window.lucide) window.lucide.createIcons();
}

function keepOnlyFarmerInPattiSelection(farmerId) {
  selectedAdvancesForPatti = selectedAdvancesForPatti.filter(id => {
    const a = state.advances.find(x => x.id === id);
    return a && a.farmerId === farmerId;
  });
  renderAdvancesLedger();
  if (window.lucide) window.lucide.createIcons();
}

function getValidPickedAdvancesForPatti() {
  const valid = [];
  selectedAdvancesForPatti.forEach(id => {
    const adv = state.advances.find(a => a.id === id);
    if (adv && adv.status !== 'PAID' && (Number(adv.unpaidBalance) || 0) > 0) {
      valid.push(adv);
    }
  });
  selectedAdvancesForPatti = valid.map(a => a.id);
  return valid;
}

function updateAdvancesPattiTransferBar() {
  const bar = document.getElementById('advances-patti-transfer-bar');
  if (!bar) return;

  const picked = getValidPickedAdvancesForPatti();
  if (picked.length === 0) {
    bar.classList.add('hidden');
    return;
  }

  bar.classList.remove('hidden');
  const totalPickedAmt = picked.reduce((sum, a) => sum + (Number(a.unpaidBalance) || 0), 0);

  const farmersMap = {};
  picked.forEach(a => {
    farmersMap[a.farmerId] = farmersMap[a.farmerId] || { name: a.farmerName, count: 0, amt: 0 };
    farmersMap[a.farmerId].count += 1;
    farmersMap[a.farmerId].amt += (Number(a.unpaidBalance) || 0);
  });
  const farmerEntries = Object.entries(farmersMap);

  const titleEl = document.getElementById('patti-bar-summary-title');
  const pillEl = document.getElementById('patti-bar-farmer-pill');
  const subEl = document.getElementById('patti-bar-summary-sub');

  if (titleEl) titleEl.innerText = `${picked.length} advance item(s) selected for Patti`;
  if (farmerEntries.length === 1) {
    const [, info] = farmerEntries[0];
    if (pillEl) pillEl.innerText = `Farmer: ${info.name}`;
    if (subEl) {
      subEl.innerHTML = `Total Picked Amount: <strong id="patti-bar-total-amount" class="font-mono text-white">${formatINR(totalPickedAmt)}</strong> — Click <em>Create New Patti</em> or <em>Link to Existing Patti</em> to settle and mark PAID automatically.`;
    }
  } else {
    if (pillEl) pillEl.innerText = `${farmerEntries.length} Farmers Mixed`;
    if (subEl) {
      const keepButtons = farmerEntries.map(([fid, info]) =>
        `<button type="button" onclick="keepOnlyFarmerInPattiSelection('${fid}')" class="underline font-bold text-white hover:text-emerald-200 ml-2 cursor-pointer">Keep only ${escapeHtml(info.name)} (${info.count})</button>`
      ).join('');
      subEl.innerHTML = `Please select advances for one farmer at a time. Total: <strong id="patti-bar-total-amount" class="font-mono text-white">${formatINR(totalPickedAmt)}</strong> ${keepButtons}`;
    }
  }
}

function sendSingleAdvanceToPatti(advId) {
  const adv = state.advances.find(a => a.id === advId);
  if (!adv || adv.status === 'PAID' || (Number(adv.unpaidBalance) || 0) <= 0) {
    showToast('This advance is already settled.');
    return;
  }
  selectedAdvancesForPatti = [adv.id];
  renderAdvancesLedger();
  openNewBillFromSelectedAdvances();
}

function openNewBillFromSelectedAdvances() {
  const picked = getValidPickedAdvancesForPatti();
  if (picked.length === 0) {
    alert('Please select at least one unpaid advance first.');
    return;
  }
  const farmerIds = [...new Set(picked.map(a => a.farmerId))];
  if (farmerIds.length > 1) {
    alert('Selected advances belong to multiple farmers. Please filter or keep advances for a single farmer to create their Patti.');
    return;
  }
  openNewBillModal(farmerIds[0], picked.map(a => a.id));
}

function openLinkToExistingPattiModal() {
  const picked = getValidPickedAdvancesForPatti();
  if (picked.length === 0) {
    alert('Please select at least one unpaid advance first.');
    return;
  }
  const farmerIds = [...new Set(picked.map(a => a.farmerId))];
  if (farmerIds.length > 1) {
    alert('Selected advances belong to multiple farmers. Please filter or keep advances for a single farmer to link to a Patti.');
    return;
  }

  const farmerId = farmerIds[0];
  const farmer = getFarmerById(farmerId);
  const farmerPattis = state.bills
    .filter(b => b.farmerId === farmerId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalPicked = picked.reduce((sum, a) => sum + (Number(a.unpaidBalance) || 0), 0);
  const subEl = document.getElementById('link-patti-subtitle');
  if (subEl) {
    subEl.innerText = `Farmer: ${farmer ? farmer.name : picked[0].farmerName} • ${picked.length} advance(s) = ${formatINR(totalPicked)}`;
  }

  const body = document.getElementById('link-patti-body');
  if (!body) return;

  const pickedSummaryHtml = `
    <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
      <div class="font-bold text-amber-950 flex items-center justify-between">
        <span>Picked Advances to Transfer (${picked.length})</span>
        <span class="font-mono text-sm">${formatINR(totalPicked)}</span>
      </div>
      <div class="flex flex-wrap gap-1">
        ${picked.map(a => `
          <span class="inline-flex items-center text-[11px] bg-white px-2 py-0.5 rounded border border-amber-300 font-mono">
            <strong>${escapeHtml(a.advanceNumber)}</strong> (${escapeHtml(a.purpose)}): <strong class="ml-1 text-emerald-800">${formatINR(a.unpaidBalance)}</strong>
          </span>
        `).join('')}
      </div>
    </div>
  `;

  if (farmerPattis.length === 0) {
    body.innerHTML = `
      ${pickedSummaryHtml}
      <div class="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-3">
        <div class="text-slate-600 font-medium">No existing Pattis found for ${escapeHtml(farmer ? farmer.name : picked[0].farmerName)} yet.</div>
        <button type="button" onclick="closeModal('modal-link-patti'); openNewBillFromSelectedAdvances();" class="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer">
          + Create New Patti With These Advances
        </button>
      </div>
    `;
  } else {
    body.innerHTML = `
      ${pickedSummaryHtml}
      <div class="text-[11px] font-bold text-slate-600 uppercase tracking-wider pt-1">Select a Patti to Deduct &amp; Settle These Advances:</div>
      <div class="space-y-2 max-h-72 overflow-y-auto">
        ${farmerPattis.map(b => {
          const curDed = getBillAdvDeducted(b);
          const mandiCharges = (Number(b.adathAmount) || 0) + (Number(b.hamaliAmount) || 0);
          const netAfterMandi = b.netAfterMandiCharges !== undefined ? Number(b.netAfterMandiCharges) : Math.max(0, (Number(b.grossAmount) || 0) - mandiCharges);
          const newNetCash = Math.max(0, netAfterMandi - (curDed + totalPicked));
          return `
            <div class="p-3 rounded-xl border border-slate-200 hover:border-emerald-400 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition">
              <div>
                <div class="flex items-center space-x-2">
                  <span class="font-mono font-bold text-emerald-800">${escapeHtml(b.billNumber)}</span>
                  <span class="text-slate-500">${formatDate(b.date)}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">${escapeHtml(b.commodity)}</span>
                </div>
                <div class="text-[11px] text-slate-600 mt-1 font-mono">
                  Net After Mandi: <strong>${formatINR(netAfterMandi)}</strong> •
                  Current Net Cash: <strong class="text-slate-800">${formatINR(b.netPayableCash)}</strong> →
                  After Link: <strong class="text-emerald-700">${formatINR(newNetCash)}</strong>
                </div>
              </div>
              <button type="button" onclick="confirmLinkAdvancesToPatti('${b.id}')" class="px-3 py-1.5 text-xs font-bold rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white shrink-0 cursor-pointer">
                Settle Here →
              </button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  openModal('modal-link-patti');
}

function confirmLinkAdvancesToPatti(billId) {
  const bill = state.bills.find(b => b.id === billId);
  if (!bill) return;

  const picked = getValidPickedAdvancesForPatti();
  if (picked.length === 0) return;

  if (!bill.deductions && Array.isArray(bill.deductionsApplied)) {
    bill.deductions = bill.deductionsApplied;
  }
  if (!bill.deductions) bill.deductions = [];

  let addedDeduction = 0;
  picked.forEach(adv => {
    const deductAmt = Number(adv.unpaidBalance) || 0;
    if (deductAmt <= 0) return;

    const remBefore = deductAmt;
    const remAfter = 0;

    // Check if this advance already has an entry on this bill
    const existingDed = bill.deductions.find(d => d.advanceId === adv.id);
    if (existingDed) {
      existingDed.amountDeducted = (Number(existingDed.amountDeducted) || 0) + deductAmt;
      existingDed.advanceRemainingBalanceAfter = 0;
    } else {
      bill.deductions.push({
        advanceId: adv.id,
        advanceNumber: adv.advanceNumber,
        advancePurpose: adv.purpose,
        advanceOriginalAmount: adv.originalAmount,
        amountDeducted: deductAmt,
        advanceRemainingBalanceBefore: remBefore,
        advanceRemainingBalanceAfter: remAfter
      });
    }

    adv.deductedAmount = (Number(adv.deductedAmount) || 0) + deductAmt;
    updateAdvanceStatus(adv);

    if (!adv.deductionHistory) adv.deductionHistory = [];
    adv.deductionHistory.push({
      billId: bill.id,
      billNumber: bill.billNumber,
      pattiNumber: bill.billNumber,
      commodity: bill.commodity,
      amountDeducted: deductAmt,
      deductionDate: bill.date || new Date().toISOString().split('T')[0],
      notes: `Linked & Settled in Patti ${bill.billNumber}`
    });

    addedDeduction += deductAmt;
  });

  const prevTotal = getBillAdvDeducted(bill);
  const newTotalDeducted = Math.round((prevTotal + addedDeduction) * 100) / 100;
  const mandiCharges = (Number(bill.adathAmount) || 0) + (Number(bill.hamaliAmount) || 0);
  const netAfterMandi = bill.netAfterMandiCharges !== undefined
    ? Number(bill.netAfterMandiCharges)
    : Math.max(0, (Number(bill.grossAmount) || 0) - mandiCharges);

  bill.ledgerAdvancesDeducted = (Number(bill.ledgerAdvancesDeducted) || prevTotal) + addedDeduction;
  bill.totalAdvancesDeducted = newTotalDeducted;
  bill.deductedAdvancesTotal = newTotalDeducted;
  bill.netAfterMandiCharges = netAfterMandi;
  bill.netPayableCash = Math.max(0, Math.round((netAfterMandi - newTotalDeducted) * 100) / 100);
  bill.excessShortfall = Math.max(0, Math.round((newTotalDeducted - netAfterMandi) * 100) / 100);
  bill.leftoverAdvancesCarriedForward = state.advances
    .filter(a => a.farmerId === bill.farmerId)
    .reduce((sum, a) => sum + (Number(a.unpaidBalance) || 0), 0);

  selectedAdvancesForPatti = [];
  saveState();
  closeModal('modal-link-patti');
  renderActiveView();
  showToast(`${picked.length} advance(s) (${formatINR(addedDeduction)}) settled in ${bill.billNumber}!`);
  viewBillReceipt(bill.id);
}

// ==========================================
// PATTI (PRODUCE BILL) & ADVANCE DEDUCTION ENGINE
// ==========================================

function handlePattiFormKeyDown(e) {
  if (e.key !== 'Enter') return;
  const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
  if (tag === 'TEXTAREA' || tag === 'BUTTON') return;

  // Never submit or close the Patti modal when Enter is pressed in an input field
  e.preventDefault();
  e.stopPropagation();

  // Trigger live calculation update
  calculateBillGross();

  const form = document.getElementById('patti-form');
  if (!form) return;

  const focusables = [...form.querySelectorAll('input:not([type="hidden"]):not([disabled]), select:not([disabled])')]
    .filter(el => el.offsetParent !== null);

  const idx = focusables.indexOf(e.target);
  if (idx !== -1 && idx + 1 < focusables.length) {
    focusables[idx + 1].focus();
    if (focusables[idx + 1].select && focusables[idx + 1].tagName === 'INPUT') {
      try { focusables[idx + 1].select(); } catch (err) {}
    }
  } else {
    const stayBtn = document.getElementById('btn-save-stay-patti');
    if (stayBtn) stayBtn.focus();
  }
}

function openNewBillModal(preselectedFarmerId = '', preselectedAdvanceIds = []) {
  editingBillId = null;
  pattiSpotDeductions = [];
  activeBillDeductions = {};

  populateFarmerDropdown('bill-farmer-select', preselectedFarmerId);

  const titleEl = document.getElementById('modal-patti-title');
  if (titleEl) titleEl.innerText = 'Farmer Produce Patti & Settlement Calculator';
  const btnSubmit = document.getElementById('btn-submit-patti');
  if (btnSubmit) btnSubmit.innerHTML = '<span>Save &amp; Proceed</span><i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>';

  document.getElementById('bill-edit-id').value = '';
  document.getElementById('bill-number').value = getNextBillNumber();
  document.getElementById('bill-date').value = new Date().toISOString().split('T')[0];
  document.getElementById('bill-lot-number').value = '';
  document.getElementById('bill-lot-meta').value = '';
  onBillLotNumberChanged('');
  populateGtcoLotDatalist();
  document.getElementById('bill-bags').value = '';
  document.getElementById('bill-quantity').value = '';
  document.getElementById('bill-unit').value = 'Quintals';
  document.getElementById('bill-rate').value = '';
  document.getElementById('bill-gross-amount').value = '';
  document.getElementById('bill-adath-rate').value = '1';
  document.getElementById('bill-hamali-rate').value = '10';
  document.getElementById('bill-notes').value = '';
  const syncSpotChk = document.getElementById('patti-sync-spot-to-advances');
  if (syncSpotChk) syncSpotChk.checked = true;

  const hintEl = document.getElementById('bill-gross-formula-hint');
  if (hintEl) hintEl.innerText = 'Net Qty × Rate';

  if (Array.isArray(preselectedAdvanceIds) && preselectedAdvanceIds.length > 0) {
    preselectedAdvanceIds.forEach(advId => {
      const adv = state.advances.find(a => a.id === advId);
      if (adv && (Number(adv.unpaidBalance) || 0) > 0) {
        activeBillDeductions[adv.id] = Number(adv.unpaidBalance);
      }
    });
  }

  renderPattiSpotRows();

  if (preselectedFarmerId) {
    onBillFarmerSelected(preselectedFarmerId, true);
  } else {
    document.getElementById('bill-farmer-outstanding-section').classList.add('hidden');
  }

  onPattiBagsOrChargesChanged();
  openModal('modal-new-bill');
}

function openEditBillModal(billId) {
  const bill = state.bills.find(b => b.id === billId);
  if (!bill) return;

  editingBillId = bill.id;
  populateFarmerDropdown('bill-farmer-select', bill.farmerId);

  const titleEl = document.getElementById('modal-patti-title');
  if (titleEl) titleEl.innerText = `Edit Patti (${bill.billNumber})`;
  const btnSubmit = document.getElementById('btn-submit-patti');
  if (btnSubmit) btnSubmit.innerHTML = '<span>Save &amp; Proceed</span><i data-lucide="arrow-right" class="w-3.5 h-3.5"></i>';

  document.getElementById('bill-edit-id').value = bill.id;
  document.getElementById('bill-number').value = bill.billNumber || '';
  document.getElementById('bill-date').value = bill.date || new Date().toISOString().split('T')[0];
  document.getElementById('bill-lot-number').value = bill.lotNumber || '';
  document.getElementById('bill-lot-meta').value = bill.lotMeta ? JSON.stringify(bill.lotMeta) : '';
  populateGtcoLotDatalist();
  onBillLotNumberChanged(bill.lotNumber || '');

  const commEl = document.getElementById('bill-commodity');
  if (commEl && bill.commodity) {
    const exists = [...commEl.options].some(o => o.value === bill.commodity);
    if (!exists) {
      const opt = document.createElement('option');
      opt.value = bill.commodity;
      opt.textContent = bill.commodity;
      commEl.appendChild(opt);
    }
    commEl.value = bill.commodity;
  }

  document.getElementById('bill-bags').value = bill.bags != null ? bill.bags : '';
  document.getElementById('bill-quantity').value = bill.quantity != null && bill.quantity > 0 ? bill.quantity : '';
  document.getElementById('bill-unit').value = bill.unit || 'Quintals';
  document.getElementById('bill-rate').value = bill.rate != null && bill.rate > 0 ? bill.rate : '';
  document.getElementById('bill-gross-amount').value = bill.grossAmount != null ? bill.grossAmount : '';
  document.getElementById('bill-adath-rate').value = bill.adathRate !== undefined ? bill.adathRate : (bill.sourceSheet === '2026 Ledger' ? '0' : '1');
  document.getElementById('bill-hamali-rate').value = bill.hamaliRate !== undefined ? bill.hamaliRate : '10';
  document.getElementById('bill-notes').value = bill.notes || '';

  activeBillDeductions = {};
  getBillDeductionsList(bill).forEach(d => {
    if (d.advanceId && Number(d.amountDeducted) > 0) {
      activeBillDeductions[d.advanceId] = Number(d.amountDeducted);
    }
  });

  pattiSpotDeductions = (bill.spotDeductions || []).map((s, idx) => ({
    id: 'spot-edit-' + idx + '-' + Date.now(),
    category: s.category || 'Cash / Money',
    description: s.description || '',
    amount: Number(s.amount) || 0,
    linkedAdvanceId: s.linkedAdvanceId || null
  }));

  renderPattiSpotRows();
  onBillFarmerSelected(bill.farmerId, true);
  onPattiBagsOrChargesChanged();
  openModal('modal-new-bill');
}

function getFarmerAdvancesForPattiModal(farmerId) {
  const editBill = editingBillId ? state.bills.find(b => b.id === editingBillId) : null;
  const oldDedMap = {};
  if (editBill) {
    getBillDeductionsList(editBill).forEach(d => {
      oldDedMap[d.advanceId] = (oldDedMap[d.advanceId] || 0) + (Number(d.amountDeducted) || 0);
    });
  }

  return state.advances
    .filter(a => {
      if (a.farmerId !== farmerId) return false;
      // Hide spot entries that belong directly to THIS edited patti so they stay in Spot section rather than duplicating
      if (editBill && a.sourceSheet === 'Patti Spot Entry' && (a.linkedPattiId === editBill.id || a.linkedPattiNumber === editBill.billNumber)) {
        return false;
      }
      const prevInThisBill = oldDedMap[a.id] || 0;
      const effectiveAvail = (Number(a.unpaidBalance) || 0) + prevInThisBill;
      return effectiveAvail > 0;
    })
    .map(a => {
      const prevInThisBill = oldDedMap[a.id] || 0;
      return {
        ...a,
        effectiveMaxDeduction: Math.round(((Number(a.unpaidBalance) || 0) + prevInThisBill) * 100) / 100,
        prevInThisBill
      };
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date));
}

function onBillFarmerSelected(farmerId, preserveDeductions = false) {
  if (!farmerId) {
    document.getElementById('bill-farmer-outstanding-section').classList.add('hidden');
    activeBillDeductions = {};
    updateBillSettlementCalculations();
    return;
  }

  if (!preserveDeductions) {
    activeBillDeductions = {};
  }

  const advancesForPatti = getFarmerAdvancesForPattiModal(farmerId);
  const effectiveTotalOutstanding = advancesForPatti.reduce((s, a) => s + a.effectiveMaxDeduction, 0);

  const section = document.getElementById('bill-farmer-outstanding-section');
  section.classList.remove('hidden');

  document.getElementById('bill-farmer-total-outstanding').innerText = formatINR(effectiveTotalOutstanding);

  renderBillOutstandingAdvances(advancesForPatti);
  updateBillSettlementCalculations();
}

function renderBillOutstandingAdvances(advances) {
  const container = document.getElementById('bill-outstanding-advances-list');
  if (!container) return;

  if (advances.length === 0) {
    container.innerHTML = `
      <div class="py-4 text-center text-xs text-slate-400 italic bg-slate-50 rounded-lg border border-slate-200">
        No unpaid ledger advances found for this farmer. You can still enter any unrecorded cash/fertilizer/pesticide items in Step 3 below.
      </div>
    `;
    return;
  }

  container.innerHTML = advances.map(adv => {
    const maxAvail = adv.effectiveMaxDeduction !== undefined ? adv.effectiveMaxDeduction : (Number(adv.unpaidBalance) || 0);
    const isChecked = !!activeBillDeductions[adv.id];
    const deductVal = activeBillDeductions[adv.id] !== undefined ? activeBillDeductions[adv.id] : '';

    return `
      <div class="p-2.5 rounded-lg border ${isChecked ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-200 bg-white'} hover:border-emerald-300 transition flex flex-wrap sm:flex-nowrap items-center justify-between text-xs gap-2">
        <div class="flex items-start space-x-2.5">
          <input type="checkbox" id="check-patti-adv-${adv.id}" onchange="toggleAdvanceCheckbox('${adv.id}', ${maxAvail})" ${isChecked ? 'checked' : ''} class="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 cursor-pointer accent-emerald-700">
          <div>
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-bold text-slate-800">${escapeHtml(adv.advanceNumber)}</span>
              <span class="text-[11px] font-semibold px-1.5 py-0.2 rounded ${getPurposeBadgeClass(adv.purpose)}">${getPurposeEmoji(adv.purpose)} ${escapeHtml(adv.purpose)}</span>
              <span class="text-slate-400 text-[10px]">(${formatDate(adv.date)})</span>
              ${adv.prevInThisBill > 0 ? `<span class="text-[10px] font-bold px-1.5 rounded bg-blue-50 text-blue-700 border border-blue-200">Linked: ${formatINR(adv.prevInThisBill)}</span>` : ''}
            </div>
            ${adv.notes ? `<div class="text-[11px] text-slate-600 italic mt-0.5">"${escapeHtml(adv.notes)}"</div>` : ''}
            <div class="text-[11px] text-slate-500 mt-0.5">
              Original: <span class="font-mono">${formatINR(adv.originalAmount)}</span> •
              Available to Settle: <strong class="font-mono text-amber-800">${formatINR(maxAvail)}</strong>
            </div>
          </div>
        </div>

        <div class="flex items-center space-x-1.5 shrink-0">
          <div class="relative">
            <span class="absolute left-2 top-1 text-slate-400 text-xs">₹</span>
            <input type="number" id="input-patti-deduct-${adv.id}" min="0" max="${maxAvail}" step="any" value="${deductVal}" oninput="onAdvanceDeductInput('${adv.id}', ${maxAvail})" placeholder="0" class="w-24 pl-5 pr-1 py-1 text-xs font-mono font-bold border border-slate-300 rounded text-right bg-white focus:ring-1 focus:ring-emerald-500">
          </div>
          <button type="button" onclick="setFullAdvanceDeduction('${adv.id}', ${maxAvail})" class="px-2 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-200 cursor-pointer" title="Deduct full available balance">
            Full
          </button>
        </div>
      </div>
    `;
  }).join('');
}

function calculateBillGross() {
  const qty = parseFloat(document.getElementById('bill-quantity')?.value);
  const rate = parseFloat(document.getElementById('bill-rate')?.value);
  const hintEl = document.getElementById('bill-gross-formula-hint');

  if (!isNaN(qty) && qty > 0 && !isNaN(rate) && rate > 0) {
    const gross = Math.round((qty * rate) * 100) / 100;
    const grossEl = document.getElementById('bill-gross-amount');
    if (grossEl) grossEl.value = gross;
    if (hintEl) hintEl.innerText = `${qty} ${document.getElementById('bill-unit')?.value || 'Qtl'} × ${formatINR(rate)} = ${formatINR(gross)}`;
  } else if (hintEl) {
    hintEl.innerText = 'Net Qty × Rate';
  }

  onPattiBagsOrChargesChanged();
}

function onManualGrossChanged() {
  const hintEl = document.getElementById('bill-gross-formula-hint');
  if (hintEl) {
    const qty = parseFloat(document.getElementById('bill-quantity')?.value);
    const rate = parseFloat(document.getElementById('bill-rate')?.value);
    if (!isNaN(qty) && qty > 0 && !isNaN(rate) && rate > 0) {
      hintEl.innerText = `${qty} × ${formatINR(rate)} (or Custom Total)`;
    } else {
      hintEl.innerText = 'Manual Total Patti Value';
    }
  }
  onPattiBagsOrChargesChanged();
}

function onPattiBagsOrChargesChanged() {
  const gross = parseFloat(document.getElementById('bill-gross-amount')?.value) || 0;
  const adathRate = parseFloat(document.getElementById('bill-adath-rate')?.value);
  const adathPct = isNaN(adathRate) ? 1 : Math.max(0, adathRate);
  const bags = parseFloat(document.getElementById('bill-bags')?.value) || 0;
  const hamaliRateInput = parseFloat(document.getElementById('bill-hamali-rate')?.value);
  const hamaliPerBag = isNaN(hamaliRateInput) ? 10 : Math.max(0, hamaliRateInput);

  const adathAmount = Math.round((gross * (adathPct / 100)) * 100) / 100;
  const hamaliAmount = Math.round((bags * hamaliPerBag) * 100) / 100;
  const netAfterMandi = Math.max(0, Math.round((gross - adathAmount - hamaliAmount) * 100) / 100);

  const elAdathPrev = document.getElementById('patti-adath-preview');
  const elHamaliPrev = document.getElementById('patti-hamali-preview');
  const elBagsEcho = document.getElementById('patti-bags-echo');
  const elAfterMandi = document.getElementById('patti-after-mandi-preview');

  if (elAdathPrev) elAdathPrev.innerText = '- ' + formatINR(adathAmount);
  if (elHamaliPrev) elHamaliPrev.innerText = '- ' + formatINR(hamaliAmount);
  if (elBagsEcho) elBagsEcho.innerText = bags;
  if (elAfterMandi) elAfterMandi.innerText = formatINR(netAfterMandi);

  updateBillSettlementCalculations();
}

function addPattiSpotDeductionRow(defaultCategory = 'Cash / Money') {
  pattiSpotDeductions.push({
    id: 'spot-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    category: defaultCategory,
    description: '',
    amount: ''
  });
  renderPattiSpotRows();
  updateBillSettlementCalculations();
}

function updatePattiSpotField(rowId, field, value) {
  const row = pattiSpotDeductions.find(r => r.id === rowId);
  if (!row) return;
  row[field] = field === 'amount' ? value : value;
  updateBillSettlementCalculations();
}

function removePattiSpotRow(rowId) {
  pattiSpotDeductions = pattiSpotDeductions.filter(r => r.id !== rowId);
  renderPattiSpotRows();
  updateBillSettlementCalculations();
}

function renderPattiSpotRows() {
  const container = document.getElementById('patti-spot-rows-container');
  if (!container) return;

  if (pattiSpotDeductions.length === 0) {
    container.innerHTML = `
      <div class="text-[11px] text-amber-800/80 italic py-2 px-3 bg-white/70 rounded-lg border border-dashed border-amber-300 text-center">
        No extra unrecorded items added yet. Use the "+ Cash", "+ Fertilizer", "+ Pesticide", or "+ Machine/Labor" buttons above to add forgotten advances directly to this Patti.
      </div>
    `;
    return;
  }

  const categories = [
    'Cash / Money',
    'Fertilizer',
    'Pesticide',
    'Seeds',
    'Cutting Machine / Labor',
    'Other'
  ];

  container.innerHTML = pattiSpotDeductions.map((row, idx) => `
    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-white p-2 rounded-lg border border-amber-200 shadow-2xs">
      <div class="sm:col-span-3">
        <select onchange="updatePattiSpotField('${row.id}', 'category', this.value)" class="w-full text-xs border border-slate-300 rounded-md p-1.5 bg-white font-semibold text-slate-700">
          ${categories.map(c => `<option value="${escapeHtml(c)}" ${row.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
        </select>
      </div>
      <div class="sm:col-span-5">
        <input type="text" value="${escapeHtml(row.description || '')}" oninput="updatePattiSpotField('${row.id}', 'description', this.value)" placeholder="Item / note (e.g. 2 DAP bags, pesticide bottle, cash)" class="w-full text-xs border border-slate-300 rounded-md p-1.5">
      </div>
      <div class="sm:col-span-3 relative">
        <span class="absolute left-2 top-1.5 text-slate-400 text-xs font-mono">₹</span>
        <input type="number" min="0" step="any" value="${row.amount !== '' && row.amount !== null && row.amount !== undefined ? row.amount : ''}" oninput="updatePattiSpotField('${row.id}', 'amount', this.value)" placeholder="Amount ₹" class="w-full pl-5 pr-2 py-1.5 text-xs font-mono font-bold border border-slate-300 rounded-md text-right focus:ring-1 focus:ring-emerald-500">
      </div>
      <div class="sm:col-span-1 text-right">
        <button type="button" onclick="removePattiSpotRow('${row.id}')" class="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer" title="Remove Item">
          <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
        </button>
      </div>
    </div>
  `).join('');

  if (window.lucide) window.lucide.createIcons();
}

function onAdvanceDeductInput(advanceId, maxBalance) {
  const input = document.getElementById(`input-patti-deduct-${advanceId}`);
  const checkbox = document.getElementById(`check-patti-adv-${advanceId}`);
  let val = parseFloat(input.value);

  if (isNaN(val) || val < 0) val = 0;
  if (val > maxBalance) {
    val = maxBalance;
    input.value = maxBalance;
  }

  if (val > 0) {
    activeBillDeductions[advanceId] = val;
    if (checkbox) checkbox.checked = true;
  } else {
    delete activeBillDeductions[advanceId];
    if (checkbox) checkbox.checked = false;
  }

  updateBillSettlementCalculations();
}

function toggleAdvanceCheckbox(advanceId, maxBalance) {
  const checkbox = document.getElementById(`check-patti-adv-${advanceId}`);
  const input = document.getElementById(`input-patti-deduct-${advanceId}`);

  if (checkbox && checkbox.checked) {
    activeBillDeductions[advanceId] = maxBalance;
    if (input) input.value = maxBalance;
  } else {
    delete activeBillDeductions[advanceId];
    if (input) input.value = '';
  }

  const farmerId = document.getElementById('bill-farmer-select').value;
  if (farmerId) {
    renderBillOutstandingAdvances(getFarmerAdvancesForPattiModal(farmerId));
  }
  updateBillSettlementCalculations();
}

function setFullAdvanceDeduction(advanceId, maxBalance) {
  const input = document.getElementById(`input-patti-deduct-${advanceId}`);
  const checkbox = document.getElementById(`check-patti-adv-${advanceId}`);

  activeBillDeductions[advanceId] = maxBalance;
  if (input) input.value = maxBalance;
  if (checkbox) checkbox.checked = true;

  updateBillSettlementCalculations();
}

function selectAllOutstandingAdvancesInBill() {
  const farmerId = document.getElementById('bill-farmer-select').value;
  if (!farmerId) return;
  const advancesForPatti = getFarmerAdvancesForPattiModal(farmerId);
  if (advancesForPatti.length === 0) return;

  activeBillDeductions = {};
  advancesForPatti.forEach(a => {
    activeBillDeductions[a.id] = a.effectiveMaxDeduction;
  });
  renderBillOutstandingAdvances(advancesForPatti);
  updateBillSettlementCalculations();
}

function applyAutoFitFIFODeduction() {
  const farmerId = document.getElementById('bill-farmer-select').value;
  if (!farmerId) {
    alert('Please select a farmer first.');
    return;
  }

  const grossBill = parseFloat(document.getElementById('bill-gross-amount').value) || 0;
  if (grossBill <= 0) {
    alert('Please enter produce Net Qty & Rate or Total Patti Amount (₹) first.');
    return;
  }

  const adathRate = parseFloat(document.getElementById('bill-adath-rate')?.value);
  const adathPct = isNaN(adathRate) ? 1 : Math.max(0, adathRate);
  const bags = parseFloat(document.getElementById('bill-bags')?.value) || 0;
  const hamaliPerBag = parseFloat(document.getElementById('bill-hamali-rate')?.value);
  const hamaliRate = isNaN(hamaliPerBag) ? 10 : Math.max(0, hamaliPerBag);

  const adathAmt = Math.round((grossBill * (adathPct / 100)) * 100) / 100;
  const hamaliAmt = Math.round((bags * hamaliRate) * 100) / 100;
  const spotTotal = pattiSpotDeductions.reduce((s, r) => s + (Math.max(0, parseFloat(r.amount) || 0)), 0);

  let remainingCapacity = Math.max(0, Math.round((grossBill - adathAmt - hamaliAmt - spotTotal) * 100) / 100);
  const advancesForPatti = getFarmerAdvancesForPattiModal(farmerId);

  if (advancesForPatti.length === 0) {
    alert('No outstanding ledger advances to deduct for this farmer.');
    return;
  }

  activeBillDeductions = {};

  for (const adv of advancesForPatti) {
    if (remainingCapacity <= 0) break;
    const deduct = Math.min(adv.effectiveMaxDeduction, remainingCapacity);
    if (deduct > 0) {
      activeBillDeductions[adv.id] = Math.round(deduct * 100) / 100;
      remainingCapacity = Math.round((remainingCapacity - deduct) * 100) / 100;
    }
  }

  renderBillOutstandingAdvances(advancesForPatti);
  updateBillSettlementCalculations();

  const appliedAmt = Object.values(activeBillDeductions).reduce((s, v) => s + v, 0);
  showToast(`Auto-fit FIFO applied: ${formatINR(appliedAmt)} deducted across ${Object.keys(activeBillDeductions).length} advance(s)!`);
}

function clearAllBillDeductions() {
  activeBillDeductions = {};
  const farmerId = document.getElementById('bill-farmer-select').value;
  if (farmerId) {
    renderBillOutstandingAdvances(getFarmerAdvancesForPattiModal(farmerId));
  }
  updateBillSettlementCalculations();
}

function updateBillSettlementCalculations() {
  const gross = parseFloat(document.getElementById('bill-gross-amount')?.value) || 0;
  const adathRateInput = parseFloat(document.getElementById('bill-adath-rate')?.value);
  const adathPct = isNaN(adathRateInput) ? 1 : Math.max(0, adathRateInput);
  const bags = parseFloat(document.getElementById('bill-bags')?.value) || 0;
  const hamaliRateInput = parseFloat(document.getElementById('bill-hamali-rate')?.value);
  const hamaliPerBag = isNaN(hamaliRateInput) ? 10 : Math.max(0, hamaliRateInput);

  const adathAmount = Math.round((gross * (adathPct / 100)) * 100) / 100;
  const hamaliAmount = Math.round((bags * hamaliPerBag) * 100) / 100;
  const netAfterMandi = Math.max(0, Math.round((gross - adathAmount - hamaliAmount) * 100) / 100);

  const ledgerDeducted = Math.round(Object.values(activeBillDeductions).reduce((sum, v) => sum + (Number(v) || 0), 0) * 100) / 100;
  const spotDeducted = Math.round(pattiSpotDeductions.reduce((sum, r) => sum + (Math.max(0, parseFloat(r.amount) || 0)), 0) * 100) / 100;
  const totalAdvancesDeducted = Math.round((ledgerDeducted + spotDeducted) * 100) / 100;
  const netPayableCash = Math.max(0, Math.round((netAfterMandi - totalAdvancesDeducted) * 100) / 100);

  const farmerId = document.getElementById('bill-farmer-select')?.value;
  let totalEffectiveOutstanding = 0;
  if (farmerId) {
    totalEffectiveOutstanding = getFarmerAdvancesForPattiModal(farmerId).reduce((s, a) => s + a.effectiveMaxDeduction, 0);
  }
  const leftoverCarriedForward = Math.max(0, Math.round((totalEffectiveOutstanding - ledgerDeducted) * 100) / 100);

  const elGross = document.getElementById('calc-gross-value');
  const elAdathPct = document.getElementById('calc-adath-pct-label');
  const elAdathAmt = document.getElementById('calc-adath-amount');
  const elHamaliDesc = document.getElementById('calc-hamali-desc-label');
  const elHamaliAmt = document.getElementById('calc-hamali-amount');
  const elNetMandi = document.getElementById('calc-net-after-mandi');
  const elLedgerDed = document.getElementById('calc-ledger-advances-deducted');
  const elSpotDed = document.getElementById('calc-spot-deducted');
  const elSpotSubtotal = document.getElementById('patti-spot-subtotal');
  const elTotalDed = document.getElementById('calc-total-deducted');
  const elNetPay = document.getElementById('calc-net-payable');
  const elLeftover = document.getElementById('calc-leftover-advance');
  const elWarning = document.getElementById('calc-warning-msg');

  if (elGross) elGross.innerText = formatINR(gross);
  if (elAdathPct) elAdathPct.innerText = adathPct;
  if (elAdathAmt) elAdathAmt.innerText = '- ' + formatINR(adathAmount);
  if (elHamaliDesc) elHamaliDesc.innerText = `${bags} bags × ₹${hamaliPerBag}`;
  if (elHamaliAmt) elHamaliAmt.innerText = '- ' + formatINR(hamaliAmount);
  if (elNetMandi) elNetMandi.innerText = formatINR(netAfterMandi);
  if (elLedgerDed) elLedgerDed.innerText = '- ' + formatINR(ledgerDeducted);
  if (elSpotDed) elSpotDed.innerText = '- ' + formatINR(spotDeducted);
  if (elSpotSubtotal) elSpotSubtotal.innerText = formatINR(spotDeducted);
  if (elTotalDed) elTotalDed.innerText = '- ' + formatINR(totalAdvancesDeducted);
  if (elNetPay) elNetPay.innerText = formatINR(netPayableCash);
  if (elLeftover) elLeftover.innerText = formatINR(leftoverCarriedForward);

  if (elWarning) {
    if (totalAdvancesDeducted > netAfterMandi && netAfterMandi >= 0 && totalAdvancesDeducted > 0) {
      const shortfall = Math.round((totalAdvancesDeducted - netAfterMandi) * 100) / 100;
      elWarning.classList.remove('hidden');
      elWarning.innerText = `Note: Total Advances & Supplies (${formatINR(totalAdvancesDeducted)}) exceed Net Produce Value after Mandi charges (${formatINR(netAfterMandi)}) by ${formatINR(shortfall)}. Net Cash Payable will be ₹0.`;
    } else {
      elWarning.classList.add('hidden');
    }
  }
}

function mapSpotCategoryToPurpose(cat) {
  const c = (cat || '').toLowerCase();
  if (c.includes('fertilizer') || c.includes('pesticide')) return 'Fertilizer & Pesticide';
  if (c.includes('seed')) return 'Seeds';
  if (c.includes('cutting') || c.includes('machine') || c.includes('labor')) return 'Machinery & Harvesting';
  if (c.includes('cash') || c.includes('money')) return 'Cultivation';
  return 'Other';
}

function revertBillSettlement(bill) {
  if (!bill) return;
  // 1. Reverse ledger advance deductions
  const dedList = getBillDeductionsList(bill);
  dedList.forEach(d => {
    const adv = state.advances.find(a => a.id === d.advanceId);
    if (adv) {
      adv.deductedAmount = Math.max(0, Math.round(((Number(adv.deductedAmount) || 0) - (Number(d.amountDeducted) || 0)) * 100) / 100);
      updateAdvanceStatus(adv);
      if (adv.deductionHistory) {
        adv.deductionHistory = adv.deductionHistory.filter(h => h.billId !== bill.id && h.billNumber !== bill.billNumber);
      }
    }
  });

  // 2. Remove auto-created Patti Spot Entry advances tied exclusively to this Patti
  const spotLinkedIds = new Set((bill.spotDeductions || []).map(s => s.linkedAdvanceId).filter(Boolean));
  state.advances = state.advances.filter(a => {
    if (spotLinkedIds.has(a.id)) return false;
    if (a.sourceSheet === 'Patti Spot Entry' && (a.linkedPattiId === bill.id || a.linkedPattiNumber === bill.billNumber)) return false;
    return true;
  });
}

function handleSaveBill(e) {
  if (e && e.preventDefault) e.preventDefault();
  savePatti('proceed');
}

function savePatti(mode = 'proceed') {
  const farmerId = document.getElementById('bill-farmer-select').value;
  if (!farmerId) {
    alert('Please select a farmer.');
    return;
  }
  const farmer = getFarmerById(farmerId);

  let commodity = document.getElementById('bill-commodity').value;
  const grossAmount = parseFloat(document.getElementById('bill-gross-amount').value);
  if (isNaN(grossAmount) || grossAmount <= 0) {
    alert('Please enter produce Net Qty & Rate or a valid Total Patti Amount (₹) greater than 0.');
    return;
  }

  const billNumber = document.getElementById('bill-number').value.trim() || getNextBillNumber();
  const billDate = document.getElementById('bill-date').value || new Date().toISOString().split('T')[0];
  const lotNumber = (document.getElementById('bill-lot-number')?.value || '').trim();
  let lotMeta = null;
  try {
    const rawMeta = document.getElementById('bill-lot-meta')?.value || '';
    if (rawMeta) lotMeta = JSON.parse(rawMeta);
  } catch (err) { lotMeta = null; }
  const bags = parseFloat(document.getElementById('bill-bags').value) || 0;
  const quantity = parseFloat(document.getElementById('bill-quantity').value) || null;
  const unit = document.getElementById('bill-unit').value || 'Quintals';
  const rate = parseFloat(document.getElementById('bill-rate').value) || null;
  const adathRateInput = parseFloat(document.getElementById('bill-adath-rate').value);
  const adathRate = isNaN(adathRateInput) ? 1 : Math.max(0, adathRateInput);
  const hamaliRateInput = parseFloat(document.getElementById('bill-hamali-rate').value);
  const hamaliRate = isNaN(hamaliRateInput) ? 10 : Math.max(0, hamaliRateInput);
  const notes = document.getElementById('bill-notes').value.trim();
  const syncSpotToAdvances = document.getElementById('patti-sync-spot-to-advances')?.checked !== false;

  // Validate selected ledger deductions before mutating state
  const oldBill = editingBillId ? state.bills.find(b => b.id === editingBillId) : null;
  const oldDedMap = {};
  if (oldBill) {
    getBillDeductionsList(oldBill).forEach(d => {
      oldDedMap[d.advanceId] = (oldDedMap[d.advanceId] || 0) + (Number(d.amountDeducted) || 0);
    });
  }

  for (const [advanceId, deductAmount] of Object.entries(activeBillDeductions)) {
    const numAmt = parseFloat(deductAmount);
    if (numAmt > 0) {
      const adv = state.advances.find(a => a.id === advanceId);
      if (adv) {
        const maxAllowed = Math.round(((Number(adv.unpaidBalance) || 0) + (oldDedMap[adv.id] || 0)) * 100) / 100;
        if (numAmt > maxAllowed + 0.01) {
          alert(`Deduction amount for ${adv.advanceNumber} (${formatINR(numAmt)}) cannot exceed its available balance (${formatINR(maxAllowed)}).`);
          return;
        }
      }
    }
  }

  const pattiId = oldBill ? oldBill.id : ('BILL-' + Date.now());

  // If editing existing Patti, cleanly revert its prior deductions & spot entries before applying new ones
  if (oldBill) {
    revertBillSettlement(oldBill);
  }

  const adathAmount = Math.round((grossAmount * (adathRate / 100)) * 100) / 100;
  const hamaliAmount = Math.round((bags * hamaliRate) * 100) / 100;
  const netAfterMandiCharges = Math.max(0, Math.round((grossAmount - adathAmount - hamaliAmount) * 100) / 100);

  const deductions = [];
  let ledgerDeductionsTotal = 0;

  for (const [advanceId, deductAmount] of Object.entries(activeBillDeductions)) {
    const numAmt = Math.round((parseFloat(deductAmount) || 0) * 100) / 100;
    if (numAmt > 0) {
      const adv = state.advances.find(a => a.id === advanceId);
      if (adv) {
        const remBefore = Number(adv.unpaidBalance) || 0;
        const clampedAmt = Math.min(numAmt, remBefore);
        const remAfter = Math.max(0, Math.round((remBefore - clampedAmt) * 100) / 100);

        deductions.push({
          advanceId: adv.id,
          advanceNumber: adv.advanceNumber,
          advancePurpose: adv.purpose,
          advanceOriginalAmount: adv.originalAmount,
          amountDeducted: clampedAmt,
          advanceRemainingBalanceBefore: remBefore,
          advanceRemainingBalanceAfter: remAfter
        });

        adv.deductedAmount = Math.round(((Number(adv.deductedAmount) || 0) + clampedAmt) * 100) / 100;
        updateAdvanceStatus(adv);

        if (!adv.deductionHistory) adv.deductionHistory = [];
        adv.deductionHistory.push({
          billId: pattiId,
          billNumber: billNumber,
          pattiNumber: billNumber,
          commodity: commodity,
          amountDeducted: clampedAmt,
          deductionDate: billDate,
          notes: `Settled in ${commodity} Patti ${billNumber}`
        });

        ledgerDeductionsTotal += clampedAmt;
      }
    }
  }

  // Handle unrecorded / spot deductions entered directly in Patti
  const spotDeductions = [];
  let spotDeductionsTotal = 0;
  const cleanSpotRows = pattiSpotDeductions
    .map((r, i) => ({
      id: r.id || ('spot-' + i + '-' + Date.now()),
      category: r.category || 'Cash / Money',
      description: (r.description || '').trim() || (r.category || 'Spot Supply'),
      amount: Math.round((parseFloat(r.amount) || 0) * 100) / 100
    }))
    .filter(r => r.amount > 0);

  cleanSpotRows.forEach((item, idx) => {
    let linkedAdvId = null;
    if (syncSpotToAdvances) {
      const spotAdvNum = getNextAdvanceNumber();
      linkedAdvId = `ADV-SPOT-${Date.now()}-${idx}`;
      const newSpotAdv = {
        id: linkedAdvId,
        advanceNumber: spotAdvNum,
        farmerId: farmer.id,
        farmerName: farmer.name,
        date: billDate,
        originalAmount: item.amount,
        deductedAmount: item.amount,
        unpaidBalance: 0,
        purpose: mapSpotCategoryToPurpose(item.category),
        notes: `${item.category}: ${item.description} [Entered & Settled in Patti ${billNumber}]`,
        status: 'PAID',
        linkedPattiId: pattiId,
        linkedPattiNumber: billNumber,
        deductionHistory: [{
          billId: pattiId,
          billNumber: billNumber,
          pattiNumber: billNumber,
          commodity: commodity,
          amountDeducted: item.amount,
          deductionDate: billDate,
          notes: `Direct entry settled in Patti ${billNumber}`
        }],
        year: billDate.split('-')[0],
        sourceSheet: 'Patti Spot Entry'
      };
      state.advances.unshift(newSpotAdv);
    }

    spotDeductions.push({
      id: item.id,
      category: item.category,
      description: item.description,
      amount: item.amount,
      linkedAdvanceId: linkedAdvId
    });
    spotDeductionsTotal += item.amount;
  });

  const totalAdvancesDeducted = Math.round((ledgerDeductionsTotal + spotDeductionsTotal) * 100) / 100;
  const netPayableCash = Math.max(0, Math.round((netAfterMandiCharges - totalAdvancesDeducted) * 100) / 100);
  const excessShortfall = Math.max(0, Math.round((totalAdvancesDeducted - netAfterMandiCharges) * 100) / 100);

  const farmerRemainingAdvances = state.advances
    .filter(a => a.farmerId === farmerId)
    .reduce((sum, a) => sum + (Number(a.unpaidBalance) || 0), 0);

  const pattiObj = {
    id: pattiId,
    billNumber: billNumber,
    farmerId: farmer.id,
    farmerName: farmer.name,
    farmerVillage: farmer.village,
    date: billDate,
    lotNumber: lotNumber,
    lotMeta: lotMeta,
    commodity: commodity,
    bags: bags,
    quantity: quantity,
    unit: unit,
    rate: rate,
    grossAmount: grossAmount,
    adathRate: adathRate,
    adathAmount: adathAmount,
    hamaliRate: hamaliRate,
    hamaliAmount: hamaliAmount,
    netAfterMandiCharges: netAfterMandiCharges,
    ledgerAdvancesDeducted: Math.round(ledgerDeductionsTotal * 100) / 100,
    spotDeductionsTotal: Math.round(spotDeductionsTotal * 100) / 100,
    totalAdvancesDeducted: totalAdvancesDeducted,
    deductedAdvancesTotal: totalAdvancesDeducted,
    netPayableCash: netPayableCash,
    excessShortfall: excessShortfall,
    leftoverAdvancesCarriedForward: farmerRemainingAdvances,
    deductions: deductions,
    spotDeductions: spotDeductions,
    notes: notes,
    year: billDate.split('-')[0],
    sourceSheet: oldBill ? (oldBill.sourceSheet || 'PATTI ENTRY') : 'PATTI ENTRY',
    createdAt: oldBill ? (oldBill.createdAt || new Date().toISOString()) : new Date().toISOString()
  };

  if (oldBill) {
    const idx = state.bills.findIndex(b => b.id === oldBill.id);
    if (idx !== -1) state.bills[idx] = pattiObj;
  } else {
    state.bills.unshift(pattiObj);
  }

  // Prune settled advance selections from Advances tab picker
  selectedAdvancesForPatti = selectedAdvancesForPatti.filter(id => {
    const a = state.advances.find(x => x.id === id);
    return a && a.status !== 'PAID' && (Number(a.unpaidBalance) || 0) > 0;
  });

  saveState();
  renderActiveView();

  if (mode === 'stay') {
    editingBillId = pattiObj.id;
    document.getElementById('bill-edit-id').value = pattiObj.id;
    const titleEl = document.getElementById('modal-patti-title');
    if (titleEl) titleEl.innerText = `Edit Patti (${pattiObj.billNumber})`;
    pattiSpotDeductions = spotDeductions.map((s, idx) => ({
      id: s.id || ('spot-' + idx + '-' + Date.now()),
      category: s.category,
      description: s.description,
      amount: s.amount,
      linkedAdvanceId: s.linkedAdvanceId || null
    }));
    renderPattiSpotRows();
    onBillFarmerSelected(farmerId, true);
    showToast(`Patti ${billNumber} saved! You can continue editing or click Save & Proceed.`);
    return pattiObj;
  }

  editingBillId = null;
  closeModal('modal-new-bill');
  showToast(`Patti ${billNumber} ${oldBill ? 'updated' : 'saved'}! Net Cash Paid: ${formatINR(netPayableCash)}`);
  viewBillReceipt(pattiObj.id);
  return pattiObj;
}

function deleteBill(billId) {
  const bill = state.bills.find(b => b.id === billId);
  if (!bill) return;

  const totalDed = getBillAdvDeducted(bill);
  if (confirm(`Are you sure you want to delete Patti ${bill.billNumber}? This will REVERT all ${formatINR(totalDed)} advance deductions back to the farmer's unpaid advances.`)) {
    revertBillSettlement(bill);
    state.bills = state.bills.filter(b => b.id !== billId);
    saveState();
    renderActiveView();
    showToast(`Patti ${bill.billNumber} deleted and advance deductions reversed.`);
  }
}

// ==========================================
// RECEIPT & STATEMENT MODALS
// ==========================================

function viewBillReceiptByRef(billId, billNumber) {
  const bill = state.bills.find(b => b.id === billId || b.billNumber === billNumber || b.billNumber === billId);
  if (!bill) {
    showToast('Linked Patti record not found.');
    return;
  }
  viewBillReceipt(bill.id);
}

function editCurrentReceiptPatti() {
  if (!activeReceiptBillId) return;
  const billId = activeReceiptBillId;
  closeModal('modal-bill-receipt');
  openEditBillModal(billId);
}

function viewBillReceipt(billId) {
  const bill = state.bills.find(b => b.id === billId);
  if (!bill) return;

  activeReceiptBillId = bill.id;
  const farmer = getFarmerById(bill.farmerId);
  const deductions = getBillDeductionsList(bill);
  const spotList = bill.spotDeductions || [];
  const totalAdvDed = getBillAdvDeducted(bill);
  const adathRate = bill.adathRate !== undefined ? Number(bill.adathRate) : 0;
  const adathAmt = Number(bill.adathAmount) || 0;
  const bags = Number(bill.bags) || 0;
  const hamaliRate = bill.hamaliRate !== undefined ? Number(bill.hamaliRate) : 10;
  const hamaliAmt = Number(bill.hamaliAmount) || 0;
  const netAfterMandi = bill.netAfterMandiCharges !== undefined
    ? Number(bill.netAfterMandiCharges)
    : Math.max(0, (Number(bill.grossAmount) || 0) - adathAmt - hamaliAmt);

  const container = document.getElementById('receipt-content');
  if (!container) return;
  container.scrollTop = 0;

  container.innerHTML = `
    <div class="print-area bg-white p-6 max-w-2xl mx-auto border border-slate-200 rounded-xl shadow-sm text-slate-800">
      <div class="text-center pb-4 border-b-2 border-emerald-800">
        <h2 class="text-xl font-extrabold text-emerald-900 tracking-wide uppercase">
          M/S. M.C. PATIL TRADERS
        </h2>
        <div class="text-xs text-slate-600 font-semibold">
          General Merchants &amp; Commission Agents • APMC Mandi (GTCO)
        </div>
        <div class="text-[11px] text-slate-500 mt-0.5">Shop No. 75, APMC Yard, Sedam / Neelahalli • Cell: +91 81213 01555</div>
        <div class="mt-2 inline-block px-3 py-0.5 bg-emerald-100 text-emerald-900 text-xs font-bold rounded-full">
          FARMER PRODUCE PATTI &amp; ADVANCE SETTLEMENT BILL
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4 my-4 text-xs">
        <div>
          <div class="text-slate-500 font-medium">Farmer Name:</div>
          <div class="font-bold text-sm text-slate-900">${escapeHtml(bill.farmerName)}</div>
          <div>Village: <span class="font-medium">${escapeHtml(bill.farmerVillage || (farmer ? farmer.village : 'Neelahalli Mandi'))}</span></div>
        </div>
        <div class="text-right">
          <div>Patti No.: <span class="font-mono font-bold text-sm text-emerald-800">${escapeHtml(bill.billNumber)}</span></div>
          ${bill.lotNumber ? `<div>Stock Lot #: <span class="font-mono font-bold text-indigo-800">${escapeHtml(bill.lotNumber)}</span></div>` : ''}
          <div>Date: <span class="font-medium">${formatDate(bill.date)}</span></div>
          <div>Mode: <span class="font-medium">Produce Settlement &amp; Cash</span></div>
        </div>
      </div>

      <table class="w-full text-xs border border-slate-200 mb-4">
        <thead class="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
          <tr>
            <th class="py-2 px-3 text-left">Commodity</th>
            <th class="py-2 px-3 text-right">Bags</th>
            <th class="py-2 px-3 text-right">Net Qty</th>
            <th class="py-2 px-3 text-right">Rate</th>
            <th class="py-2 px-3 text-right">Gross Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="py-2.5 px-3 font-semibold text-slate-800">${escapeHtml(bill.commodity)}</td>
            <td class="py-2.5 px-3 font-mono text-right">${bags > 0 ? bags : '-'}</td>
            <td class="py-2.5 px-3 font-mono text-right">${bill.quantity ? `${bill.quantity} ${bill.unit || 'Qtl'}` : '-'}</td>
            <td class="py-2.5 px-3 font-mono text-right">${bill.rate ? formatINR(bill.rate) : '-'}</td>
            <td class="py-2.5 px-3 font-mono font-bold text-right text-slate-900">${formatINR(bill.grossAmount)}</td>
          </tr>
        </tbody>
      </table>

      <!-- Ledger Advance Deductions Table -->
      <div class="mb-3">
        <div class="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center justify-between">
          <span>Ledger Advances Deducted:</span>
          <span class="text-emerald-800 font-mono">${formatINR(bill.ledgerAdvancesDeducted ?? deductions.reduce((s, d) => s + (Number(d.amountDeducted) || 0), 0))}</span>
        </div>
        ${deductions.length > 0 ? `
          <table class="w-full text-[11px] border border-slate-200">
            <thead class="bg-amber-50/70 text-slate-700 border-b border-slate-200">
              <tr>
                <th class="py-1 px-2 text-left">Adv #</th>
                <th class="py-1 px-2 text-left">Purpose / Supply</th>
                <th class="py-1 px-2 text-right">Original</th>
                <th class="py-1 px-2 text-right">Deducted</th>
                <th class="py-1 px-2 text-right">Leftover</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              ${deductions.map(d => `
                <tr>
                  <td class="py-1.5 px-2 font-mono font-semibold">${escapeHtml(d.advanceNumber)}</td>
                  <td class="py-1.5 px-2 text-slate-700 font-medium">${escapeHtml(d.advancePurpose)}</td>
                  <td class="py-1.5 px-2 font-mono text-right">${formatINR(d.advanceOriginalAmount)}</td>
                  <td class="py-1.5 px-2 font-mono text-right font-bold text-emerald-800">${formatINR(d.amountDeducted)}</td>
                  <td class="py-1.5 px-2 font-mono text-right text-amber-700">${formatINR(d.advanceRemainingBalanceAfter)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : `
          <div class="text-xs text-slate-400 italic p-2 bg-slate-50 border border-slate-200 rounded">
            No ledger advances selected in this Patti.
          </div>
        `}
      </div>

      ${spotList.length > 0 ? `
        <div class="mb-4">
          <div class="text-xs font-bold text-amber-900 uppercase tracking-wider mb-1.5 flex items-center justify-between">
            <span>Additional Cash / Fertilizer / Pesticide Items:</span>
            <span class="text-amber-800 font-mono">${formatINR(spotList.reduce((s, x) => s + (Number(x.amount) || 0), 0))}</span>
          </div>
          <table class="w-full text-[11px] border border-amber-200">
            <thead class="bg-amber-50 text-amber-900 border-b border-amber-200">
              <tr>
                <th class="py-1 px-2 text-left">Type</th>
                <th class="py-1 px-2 text-left">Description / Item</th>
                <th class="py-1 px-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-amber-100">
              ${spotList.map(s => `
                <tr>
                  <td class="py-1.5 px-2 font-semibold text-amber-900">${escapeHtml(s.category)}</td>
                  <td class="py-1.5 px-2 text-slate-700">${escapeHtml(s.description)}</td>
                  <td class="py-1.5 px-2 font-mono text-right font-bold text-amber-900">${formatINR(s.amount)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <div class="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-1.5 text-xs mb-4">
        <div class="flex justify-between">
          <span class="text-slate-600">Gross Produce Sale Value:</span>
          <span class="font-mono font-bold text-slate-800">${formatINR(bill.grossAmount)}</span>
        </div>
        ${adathAmt > 0 || adathRate > 0 ? `
          <div class="flex justify-between text-amber-800">
            <span>Less: Adath / Commission (${adathRate}%):</span>
            <span class="font-mono font-semibold">- ${formatINR(adathAmt)}</span>
          </div>
        ` : ''}
        ${hamaliAmt > 0 || bags > 0 ? `
          <div class="flex justify-between text-amber-800">
            <span>Less: Hamali (${bags} Bags × ₹${hamaliRate}):</span>
            <span class="font-mono font-semibold">- ${formatINR(hamaliAmt)}</span>
          </div>
        ` : ''}
        ${(adathAmt > 0 || hamaliAmt > 0) ? `
          <div class="flex justify-between font-bold text-slate-800 pt-1 border-t border-slate-200">
            <span>Net Produce Value After Mandi Charges:</span>
            <span class="font-mono">${formatINR(netAfterMandi)}</span>
          </div>
        ` : ''}
        <div class="flex justify-between text-amber-900 font-semibold">
          <span>Less: Total Advances &amp; Supplies Deducted:</span>
          <span class="font-mono">- ${formatINR(totalAdvDed)}</span>
        </div>
        <div class="pt-2 border-t-2 border-emerald-400 flex justify-between items-center text-sm bg-emerald-50/80 p-2 rounded">
          <span class="font-extrabold text-emerald-950">NET CASH PAYABLE TO FARMER:</span>
          <span class="font-mono font-extrabold text-base text-emerald-700">${formatINR(bill.netPayableCash)}</span>
        </div>
        ${(bill.excessShortfall || 0) > 0 ? `
          <div class="text-[11px] text-red-700 font-semibold font-mono text-right">
            Shortfall Balance Still Recoverable from Farmer: ${formatINR(bill.excessShortfall)}
          </div>
        ` : ''}
        <div class="pt-1.5 border-t border-dashed border-slate-200 flex justify-between text-[11px] text-slate-500 font-mono">
          <span>Remaining Unpaid Advance Balance:</span>
          <span class="font-bold text-slate-700">${formatINR(bill.leftoverAdvancesCarriedForward || 0)}</span>
        </div>
      </div>

      ${bill.notes ? `<div class="text-[11px] text-slate-500 italic mb-4">Note: "${escapeHtml(bill.notes)}"</div>` : ''}

      <div class="grid grid-cols-2 gap-8 pt-8 mt-4 border-t border-slate-200 text-xs text-center">
        <div>
          <div class="h-10 border-b border-dashed border-slate-400"></div>
          <div class="mt-1 font-medium text-slate-700">Farmer Signature / Thumb</div>
          <div class="text-[10px] text-slate-400">${escapeHtml(bill.farmerName)}</div>
        </div>
        <div>
          <div class="h-10 border-b border-dashed border-slate-400"></div>
          <div class="mt-1 font-bold text-slate-800">For M/s. M.C. PATIL TRADERS</div>
          <div class="text-[10px] text-slate-500">Authorized Signatory</div>
        </div>
      </div>
    </div>
  `;

  openModal('modal-bill-receipt');
}

const STATEMENT_ZOOM_KEY = 'gtco_statement_zoom_v1';
let activeStatementFarmerId = null;

function getFarmerStatementZoom() {
  try {
    const saved = parseInt(localStorage.getItem(STATEMENT_ZOOM_KEY), 10);
    if (!isNaN(saved) && saved >= 80 && saved <= 160) return saved;
  } catch (e) { /* ignore */ }
  return 100;
}

function setFarmerStatementZoom(val) {
  const num = Math.max(80, Math.min(160, parseInt(val, 10) || 100));
  try {
    localStorage.setItem(STATEMENT_ZOOM_KEY, String(num));
  } catch (e) { /* ignore */ }
  const slider = document.getElementById('statement-zoom-slider');
  const label = document.getElementById('statement-zoom-label');
  const target = document.getElementById('farmer-statement-zoom-wrap');
  if (slider) slider.value = String(num);
  if (label) label.textContent = `${num}%`;
  if (target) target.style.zoom = String(num / 100);
}

function stepFarmerStatementZoom(delta) {
  setFarmerStatementZoom(getFarmerStatementZoom() + delta);
}

function viewFarmerStatement(farmerId) {
  const farmer = getFarmerById(farmerId);
  if (!farmer) return;
  activeStatementFarmerId = farmer.id;

  const zoomPct = getFarmerStatementZoom();
  const metrics = getFarmerMetrics(farmer.id);
  const advances = state.advances.filter(a => a.farmerId === farmer.id).sort((a, b) => new Date(b.date) - new Date(a.date));
  const bills = state.bills.filter(b => b.farmerId === farmer.id).sort((a, b) => new Date(b.date) - new Date(a.date));

  const container = document.getElementById('farmer-statement-content');
  if (!container) return;
  container.scrollTop = 0;

  container.innerHTML = `
    <div id="farmer-statement-zoom-wrap" style="zoom: ${zoomPct / 100};" class="print-area bg-white p-3 sm:p-5 w-full border border-slate-200 rounded-xl shadow-sm text-slate-800 space-y-5">
      <!-- Compact Farmer-First Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-3 border-b-2 border-emerald-700">
        <div>
          <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Farmer Activity &amp; Ledger Statement</div>
          <div class="flex flex-wrap items-baseline gap-x-4 gap-y-1 mt-0.5">
            <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900">${escapeHtml(farmer.name)}</h2>
            <span class="text-sm text-slate-600">Village: <strong class="text-slate-800">${escapeHtml(farmer.village || 'Neelahalli Mandi')}</strong></span>
            <span class="text-sm text-slate-600">Pending: <strong class="font-mono text-amber-700">${metrics.unpaidAdvancesCount}</strong></span>
            <span class="text-sm text-slate-600">Bills: <strong class="font-mono text-slate-800">${metrics.billsCount}</strong></span>
          </div>
        </div>
        <div class="text-right text-xs text-slate-500">
          <div class="font-semibold text-slate-700">M/S. M.C. Patil Traders (GTCO)</div>
          <div>Statement: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
        </div>
      </div>

      <!-- Key Totals Strip -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
        <div class="p-3 bg-slate-50 rounded-lg border border-slate-200">
          <div class="text-slate-500 text-xs uppercase font-semibold">Total Advances Given</div>
          <div class="font-mono font-extrabold text-base sm:text-lg text-slate-900 mt-0.5">${formatINR(metrics.totalAdvances)}</div>
        </div>
        <div class="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
          <div class="text-emerald-700 text-xs uppercase font-semibold">Paid / Deducted</div>
          <div class="font-mono font-extrabold text-base sm:text-lg text-emerald-800 mt-0.5">${formatINR(metrics.totalDeducted)}</div>
        </div>
        <div class="p-3 bg-amber-50 rounded-lg border border-amber-200">
          <div class="text-amber-800 text-xs uppercase font-bold">Unpaid Balance</div>
          <div class="font-mono font-extrabold text-base sm:text-lg text-amber-900 mt-0.5">${formatINR(metrics.remainingAdvanceBalance)}</div>
        </div>
        <div class="p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div class="text-blue-700 text-xs uppercase font-semibold">Total Produce Sales</div>
          <div class="font-mono font-extrabold text-base sm:text-lg text-blue-900 mt-0.5">${formatINR(metrics.totalBillsValue)}</div>
        </div>
      </div>

      <!-- Farmer Activities & Advances Table (Primary Wide Focus) -->
      <div>
        <h4 class="text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-wider mb-2.5 flex items-center justify-between">
          <span>Farmer Transactions &amp; Advances (Cash, Seeds, Fertilizer &amp; Supplies)</span>
          <span class="text-xs sm:text-sm text-slate-600 font-semibold">${advances.length} transaction(s)</span>
        </h4>
        ${advances.length > 0 ? `
        <!-- Mobile Card View for Advances -->
        <div class="md:hidden space-y-3">
          ${advances.map(a => {
            const billRef = a.settledBillNo || ((Array.isArray(a.deductionHistory) && a.deductionHistory.length > 0) ? a.deductionHistory[a.deductionHistory.length - 1].billNumber : '');
            const methodLabel = a.settlementMethod === 'cash'
              ? 'Cash Returned'
              : a.settlementMethod === 'paisabhai'
                ? (billRef || 'Marked Paid in Paisabhai')
                : (billRef && billRef !== 'Direct Manual Entry' && billRef !== 'Cash Return' ? `Patti: ${billRef}` : '');
            return `
            <div class="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="text-xs font-semibold text-slate-500">${formatDate(a.date)} · <span class="font-mono">${escapeHtml(a.advanceNumber)}</span></div>
                  <div class="text-base font-bold text-slate-900 mt-0.5">${escapeHtml(a.purpose)}</div>
                </div>
                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full shrink-0 ${getStatusBadgeClass(a.status)}">${a.status}</span>
              </div>
              ${a.notes ? `<div class="text-sm text-slate-600 bg-slate-50 rounded-lg p-2 border border-slate-100">${escapeHtml(a.notes)}</div>` : ''}
              <div class="grid grid-cols-3 gap-2 text-center bg-slate-50/80 rounded-lg p-2 border border-slate-200">
                <div>
                  <div class="text-[10px] uppercase text-slate-500 font-semibold">Original</div>
                  <div class="font-mono font-bold text-sm text-slate-900">${formatINR(a.originalAmount)}</div>
                </div>
                <div>
                  <div class="text-[10px] uppercase text-emerald-700 font-semibold">Paid</div>
                  <div class="font-mono font-bold text-sm text-emerald-700">${formatINR(a.deductedAmount)}</div>
                </div>
                <div>
                  <div class="text-[10px] uppercase text-amber-800 font-semibold">Balance</div>
                  <div class="font-mono font-extrabold text-sm text-amber-800">${formatINR(a.unpaidBalance)}</div>
                </div>
              </div>
              <div class="flex items-center justify-between gap-2 pt-1">
                ${methodLabel ? `<span class="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded truncate">${escapeHtml(methodLabel)}</span>` : '<span></span>'}
                <button type="button" onclick="openStatementSettleAdvanceModal('${a.id}')" class="no-print text-xs font-bold px-3 py-2 rounded-lg border transition cursor-pointer shrink-0 ${a.status === 'PAID' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300' : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-2xs'}">
                  ${a.status === 'PAID' ? '✎ Edit Status / Bill' : '✓ Mark Paid'}
                </button>
              </div>
            </div>
          `; }).join('')}
        </div>

        <!-- Desktop Wide Table View for Advances -->
        <div class="hidden md:block overflow-x-auto border border-slate-300 rounded-xl shadow-2xs">
          <table class="w-full text-[15px] leading-snug">
            <thead class="bg-slate-100 text-slate-800 text-xs sm:text-[13px] uppercase border-b border-slate-300">
              <tr>
                <th class="py-3 px-4 text-left whitespace-nowrap">Date</th>
                <th class="py-3 px-4 text-left whitespace-nowrap">Ref # / Source</th>
                <th class="py-3 px-4 text-left min-w-[340px]">Purpose, Activity &amp; Notes</th>
                <th class="py-3 px-4 text-right whitespace-nowrap">Original</th>
                <th class="py-3 px-4 text-right whitespace-nowrap">Paid / Deducted</th>
                <th class="py-3 px-4 text-right whitespace-nowrap">Balance</th>
                <th class="py-3 px-4 text-center whitespace-nowrap">Status &amp; Edit</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              ${advances.map(a => {
                const billRef = a.settledBillNo || ((Array.isArray(a.deductionHistory) && a.deductionHistory.length > 0) ? a.deductionHistory[a.deductionHistory.length - 1].billNumber : '');
                const methodLabel = a.settlementMethod === 'cash'
                  ? 'Cash Returned'
                  : a.settlementMethod === 'paisabhai'
                    ? (billRef || 'Marked Paid in Paisabhai')
                    : (billRef && billRef !== 'Direct Manual Entry' && billRef !== 'Cash Return' ? `Patti: ${billRef}` : '');
                return `
                <tr class="even:bg-slate-50/60 hover:bg-emerald-50/30 transition-colors">
                  <td class="py-3.5 px-4 text-slate-800 font-semibold whitespace-nowrap align-top">${formatDate(a.date)}</td>
                  <td class="py-3.5 px-4 font-mono text-xs sm:text-sm font-semibold text-slate-700 whitespace-nowrap align-top">
                    <div>${escapeHtml(a.advanceNumber)}</div>
                    ${a.sourceSheet ? `<span class="inline-block mt-1 text-[11px] font-sans font-semibold px-2 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 rounded">${escapeHtml(a.sourceSheet)}</span>` : ''}
                  </td>
                  <td class="py-3.5 px-4 text-slate-800 align-top min-w-[340px]">
                    <div class="font-bold text-base text-slate-900">${escapeHtml(a.purpose)}</div>
                    ${a.notes ? `<div class="text-sm text-slate-600 mt-1 leading-relaxed">${escapeHtml(a.notes)}</div>` : ''}
                  </td>
                  <td class="py-3.5 px-4 font-mono text-base text-right font-bold text-slate-900 whitespace-nowrap align-top">${formatINR(a.originalAmount)}</td>
                  <td class="py-3.5 px-4 font-mono text-base text-right font-bold text-emerald-700 whitespace-nowrap align-top">${formatINR(a.deductedAmount)}</td>
                  <td class="py-3.5 px-4 font-mono text-base text-right font-extrabold text-amber-800 whitespace-nowrap align-top">${formatINR(a.unpaidBalance)}</td>
                  <td class="py-3.5 px-4 text-center whitespace-nowrap align-top">
                    <div class="flex flex-col items-center space-y-1.5">
                      <span class="text-xs font-bold px-3 py-0.5 rounded-full ${getStatusBadgeClass(a.status)}">${a.status}</span>
                      ${methodLabel ? `<span class="text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">${escapeHtml(methodLabel)}</span>` : ''}
                      <button type="button" onclick="openStatementSettleAdvanceModal('${a.id}')" class="no-print text-xs font-bold px-3 py-1 rounded-lg border transition cursor-pointer ${a.status === 'PAID' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300' : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-2xs'}">
                        ${a.status === 'PAID' ? '✎ Edit Status / Bill' : '✓ Mark Paid'}
                      </button>
                    </div>
                  </td>
                </tr>
              `; }).join('')}
            </tbody>
          </table>
        </div>
        ` : `
        <div class="text-sm text-slate-400 italic p-5 bg-slate-50 border border-slate-200 rounded-xl text-center">
          No advances or supply activities recorded for this farmer yet.
        </div>
        `}
      </div>

      <!-- Produce Sales & Settlement Bills Table -->
      <div>
        <h4 class="text-sm sm:text-base font-extrabold text-slate-900 uppercase tracking-wider mb-2.5 flex items-center justify-between">
          <span>Produce Sales &amp; Patti Settlement Bills</span>
          <span class="text-xs sm:text-sm text-slate-600 font-semibold">${bills.length} bill(s)</span>
        </h4>
        ${bills.length > 0 ? `
          <!-- Mobile Card View for Bills -->
          <div class="md:hidden space-y-2.5">
            ${bills.map(b => `
              <div class="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-mono font-bold text-sm text-emerald-800">${escapeHtml(b.billNumber)}</span>
                  <span class="text-xs text-slate-500">${formatDate(b.date)}</span>
                </div>
                <div class="font-semibold text-sm text-slate-900">${escapeHtml(b.commodity)}</div>
                <div class="grid grid-cols-3 gap-2 text-center bg-slate-50 rounded-lg p-2 border border-slate-200">
                  <div>
                    <div class="text-[10px] uppercase text-slate-500">Gross</div>
                    <div class="font-mono font-semibold text-xs">${formatINR(b.grossAmount)}</div>
                  </div>
                  <div>
                    <div class="text-[10px] uppercase text-amber-700">Deducted</div>
                    <div class="font-mono font-bold text-xs text-amber-700">${formatINR(getBillAdvDeducted(b))}</div>
                  </div>
                  <div>
                    <div class="text-[10px] uppercase text-emerald-800">Net Paid</div>
                    <div class="font-mono font-extrabold text-xs text-emerald-800">${formatINR(b.netPayableCash)}</div>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Desktop Wide Table View for Bills -->
          <div class="hidden md:block overflow-x-auto border border-slate-300 rounded-xl shadow-2xs">
            <table class="w-full text-[15px] leading-snug">
              <thead class="bg-slate-100 text-slate-800 text-xs sm:text-[13px] uppercase border-b border-slate-300">
                <tr>
                  <th class="py-3 px-4 text-left whitespace-nowrap">Date</th>
                  <th class="py-3 px-4 text-left whitespace-nowrap">Patti / Bill #</th>
                  <th class="py-3 px-4 text-left min-w-[240px]">Commodity</th>
                  <th class="py-3 px-4 text-right whitespace-nowrap">Gross Value</th>
                  <th class="py-3 px-4 text-right whitespace-nowrap">Advances Deducted</th>
                  <th class="py-3 px-4 text-right whitespace-nowrap">Net Cash Paid</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-200">
                ${bills.map(b => `
                  <tr class="even:bg-slate-50/60 hover:bg-emerald-50/30 transition-colors">
                    <td class="py-3 px-4 text-slate-700 font-medium whitespace-nowrap">${formatDate(b.date)}</td>
                    <td class="py-3 px-4 font-mono font-bold text-emerald-800 whitespace-nowrap">${escapeHtml(b.billNumber)}</td>
                    <td class="py-3 px-4 font-semibold text-slate-900">${escapeHtml(b.commodity)}</td>
                    <td class="py-3 px-4 font-mono text-right whitespace-nowrap">${formatINR(b.grossAmount)}</td>
                    <td class="py-3 px-4 font-mono text-right text-amber-700 font-bold whitespace-nowrap">${formatINR(getBillAdvDeducted(b))}</td>
                    <td class="py-3 px-4 font-mono text-right text-emerald-800 font-extrabold whitespace-nowrap">${formatINR(b.netPayableCash)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : `
          <div class="text-sm text-slate-400 italic p-5 bg-slate-50 border border-slate-200 rounded-xl text-center">
            No commodity sales or Patti bills recorded for this farmer yet.
          </div>
        `}
      </div>

      <!-- Carryover statement -->
      <div class="p-3.5 bg-amber-50/80 rounded-lg border border-amber-200 text-sm">
        <div class="font-bold text-amber-900 flex items-center space-x-1.5">
          <i data-lucide="info" class="w-4 h-4 text-amber-700"></i>
          <span>Outstanding Advance Carryover Note:</span>
        </div>
        <p class="text-amber-800 mt-1 text-xs sm:text-sm">
          Farmer <span class="font-bold">${escapeHtml(farmer.name)}</span> has an outstanding advance balance of <span class="font-mono font-bold text-amber-900">${formatINR(metrics.remainingAdvanceBalance)}</span>.
        </p>
      </div>

      <!-- Compact Signatures (Print-friendly) -->
      <div class="grid grid-cols-2 gap-8 pt-6 mt-2 border-t border-slate-200 text-xs text-center">
        <div>
          <div class="h-8 border-b border-dashed border-slate-400"></div>
          <div class="mt-1 font-medium text-slate-700">Farmer Signature / Thumb</div>
        </div>
        <div>
          <div class="h-8 border-b border-dashed border-slate-400"></div>
          <div class="mt-1 font-bold text-slate-800">For M/s. M.C. PATIL TRADERS</div>
        </div>
      </div>
    </div>
  `;

  setFarmerStatementZoom(zoomPct);
  openModal('modal-farmer-statement');
}

function openStatementSettleAdvanceModal(advanceId) {
  const adv = state.advances.find(a => a.id === advanceId);
  if (!adv) return;

  const idInput = document.getElementById('settle-adv-id');
  const farmerEl = document.getElementById('settle-adv-farmer');
  const metaEl = document.getElementById('settle-adv-meta');
  const origEl = document.getElementById('settle-adv-orig');
  const amtInput = document.getElementById('settle-adv-amount');
  const dateInput = document.getElementById('settle-adv-date');
  const billNoInput = document.getElementById('settle-adv-bill-no');
  const noteInput = document.getElementById('settle-adv-note');
  const billsWrap = document.getElementById('settle-adv-existing-bills-wrap');
  const billSelect = document.getElementById('settle-adv-bill-select');
  const resetBtn = document.getElementById('settle-adv-reset-btn');

  if (idInput) idInput.value = adv.id;
  if (farmerEl) farmerEl.textContent = adv.farmerName || 'Farmer';
  if (metaEl) metaEl.textContent = `${adv.advanceNumber} • ${formatDate(adv.date)} • ${adv.purpose || ''}`;
  if (origEl) origEl.textContent = formatINR(adv.originalAmount);

  const method = adv.settlementMethod === 'cash' ? 'cash' : 'patti';
  document.querySelectorAll('input[name="settle-adv-method"]').forEach(r => {
    r.checked = (r.value === method);
  });

  const existingBillRef = adv.settledBillNo ||
    ((Array.isArray(adv.deductionHistory) && adv.deductionHistory.length > 0)
      ? adv.deductionHistory[adv.deductionHistory.length - 1].billNumber
      : '');
  if (billNoInput) {
    billNoInput.value = (existingBillRef && existingBillRef !== 'Direct Manual Entry' && existingBillRef !== 'Cash Return')
      ? existingBillRef
      : '';
  }

  // Populate farmer's existing Patti/Bills for quick pick
  const farmerBills = state.bills
    .filter(b => b.farmerId === adv.farmerId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  if (billsWrap && billSelect) {
    if (farmerBills.length > 0) {
      billsWrap.classList.remove('hidden');
      billSelect.innerHTML = `<option value="">-- Pick existing Patti / Bill or type below --</option>` +
        farmerBills.map(b => `<option value="${escapeHtml(b.billNumber)}" ${b.billNumber === existingBillRef ? 'selected' : ''}>${escapeHtml(b.billNumber)} (${formatDate(b.date)} · ${escapeHtml(b.commodity || '')} · ${formatINR(b.grossAmount)})</option>`).join('');
    } else {
      billsWrap.classList.add('hidden');
      billSelect.innerHTML = `<option value="">-- Enter Patti / Bill # below --</option>`;
    }
  }

  if (amtInput) {
    amtInput.value = (Number(adv.deductedAmount) > 0) ? adv.deductedAmount : adv.originalAmount;
  }
  if (dateInput) {
    dateInput.value = new Date().toISOString().split('T')[0];
  }
  if (noteInput) {
    noteInput.value = adv.settlementNote || '';
  }
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !(Number(adv.deductedAmount) > 0 || adv.status === 'PAID'));
  }

  onStatementSettleMethodChange();
  openModal('modal-settle-advance-statement');
}

function onStatementSettleMethodChange() {
  const selected = document.querySelector('input[name="settle-adv-method"]:checked');
  const method = selected ? selected.value : 'patti';
  const pattiGroup = document.getElementById('settle-adv-patti-group');
  const billNoInput = document.getElementById('settle-adv-bill-no');
  if (pattiGroup) pattiGroup.classList.toggle('hidden', method !== 'patti');
  if (billNoInput) billNoInput.required = (method === 'patti');
}

function onStatementBillPick(billNo) {
  const billNoInput = document.getElementById('settle-adv-bill-no');
  if (billNoInput && billNo) {
    billNoInput.value = billNo;
  }
}

function handleStatementSettleAdvance(e) {
  e.preventDefault();
  const advId = document.getElementById('settle-adv-id')?.value;
  const adv = state.advances.find(a => a.id === advId);
  if (!adv) return;

  const selected = document.querySelector('input[name="settle-adv-method"]:checked');
  const method = selected ? selected.value : 'patti';
  const billNo = (document.getElementById('settle-adv-bill-no')?.value || '').trim();
  const paidAmtRaw = parseFloat(document.getElementById('settle-adv-amount')?.value);
  const settleDate = document.getElementById('settle-adv-date')?.value || new Date().toISOString().split('T')[0];
  const settleNote = (document.getElementById('settle-adv-note')?.value || '').trim();

  if (method === 'patti' && !billNo) {
    alert('Please enter or select the Patti / Bill Number.');
    return;
  }
  const orig = Number(adv.originalAmount) || 0;
  const paidAmt = isNaN(paidAmtRaw) ? orig : Math.max(0, Math.min(orig, paidAmtRaw));

  adv.deductedAmount = paidAmt;
  adv.unpaidBalance = Math.max(0, Math.round((orig - paidAmt) * 100) / 100);
  adv.status = adv.unpaidBalance === 0 && orig > 0 ? 'PAID' : (paidAmt > 0 ? 'PARTIALLY PAID' : 'UNPAID');
  adv.settlementMethod = method;
  adv.settledBillNo = method === 'patti' ? billNo : 'Cash Return';
  adv.settlementNote = settleNote;
  adv.localEdited = true;

  if (!Array.isArray(adv.deductionHistory)) adv.deductionHistory = [];
  const labelRef = method === 'patti' ? billNo : 'Cash Return';
  const existingHist = adv.deductionHistory.find(h => h.manualStatementEntry);
  if (existingHist) {
    existingHist.billNumber = labelRef;
    existingHist.date = settleDate;
    existingHist.amount = paidAmt;
    existingHist.method = method;
  } else {
    adv.deductionHistory.push({
      billNumber: labelRef,
      date: settleDate,
      amount: paidAmt,
      method: method,
      manualStatementEntry: true
    });
  }

  saveState();
  closeModal('modal-settle-advance-statement');
  viewFarmerStatement(adv.farmerId);
  renderActiveView();
  showToast(method === 'patti'
    ? `Advance ${adv.advanceNumber} marked ${adv.status} (Patti/Bill: ${billNo})`
    : `Advance ${adv.advanceNumber} marked ${adv.status} (Cash Returned)`);
}

function resetAdvanceToUnpaidFromStatement() {
  const advId = document.getElementById('settle-adv-id')?.value;
  const adv = state.advances.find(a => a.id === advId);
  if (!adv) return;

  adv.deductedAmount = 0;
  adv.unpaidBalance = Number(adv.originalAmount) || 0;
  adv.status = 'UNPAID';
  delete adv.settlementMethod;
  delete adv.settledBillNo;
  delete adv.settlementNote;
  if (Array.isArray(adv.deductionHistory)) {
    adv.deductionHistory = adv.deductionHistory.filter(h => !h.manualStatementEntry);
  }
  adv.localEdited = true;

  saveState();
  closeModal('modal-settle-advance-statement');
  viewFarmerStatement(adv.farmerId);
  renderActiveView();
  showToast(`Advance ${adv.advanceNumber} reset to UNPAID.`);
}

// ==========================================
// FARMER MANAGEMENT (CRUD)
// ==========================================

let editingFarmerId = null;

function openAddFarmerModal() {
  editingFarmerId = null;
  document.getElementById('modal-farmer-title').innerText = 'Add New Farmer';
  document.getElementById('farmer-name').value = '';
  document.getElementById('farmer-phone').value = '';
  document.getElementById('farmer-village').value = 'NEELAHALLI';
  document.getElementById('farmer-notes').value = '';

  openModal('modal-farmer-form');
}

function editFarmer(farmerId) {
  const farmer = getFarmerById(farmerId);
  if (!farmer) return;

  editingFarmerId = farmerId;
  document.getElementById('modal-farmer-title').innerText = 'Edit Farmer Details';
  document.getElementById('farmer-name').value = farmer.name;
  document.getElementById('farmer-phone').value = farmer.phone || '';
  document.getElementById('farmer-village').value = farmer.village || 'NEELAHALLI';
  document.getElementById('farmer-notes').value = farmer.notes || '';

  openModal('modal-farmer-form');
}

function handleSaveFarmer(e) {
  e.preventDefault();

  const name = document.getElementById('farmer-name').value.trim();
  if (!name) {
    alert('Please enter the farmer name.');
    return;
  }

  const phone = document.getElementById('farmer-phone').value.trim();
  const village = document.getElementById('farmer-village').value.trim() || 'NEELAHALLI';
  const notes = document.getElementById('farmer-notes').value.trim();

  if (editingFarmerId) {
    const f = getFarmerById(editingFarmerId);
    if (f) {
      f.name = name;
      f.phone = phone;
      f.village = village;
      f.notes = notes;

      state.advances.filter(a => a.farmerId === f.id).forEach(a => a.farmerName = name);
      state.bills.filter(b => b.farmerId === f.id).forEach(b => {
        b.farmerName = name;
        b.farmerVillage = village;
      });

      showToast(`Farmer ${name} updated!`);
    }
  } else {
    const code = name.replace(/[^A-Z0-9]/g, '').slice(0, 8);
    const newFarmer = {
      id: `FARMER-${code}-${Date.now()}`,
      name: name,
      phone: phone,
      village: village,
      notes: notes,
      createdAt: new Date().toISOString()
    };
    state.farmers.push(newFarmer);
    showToast(`Farmer ${name} added!`);
  }

  saveState();
  closeModal('modal-farmer-form');
  const mobileNav = document.getElementById('mobile-nav-select');
  if (mobileNav && mobileNav.value !== tabName) {
    mobileNav.value = tabName;
  }

  renderActiveView();
}

function onMobileQuickAction(selectEl) {
  if (!selectEl) return;
  const action = selectEl.value;
  selectEl.value = '';
  if (action === 'new-advance') openRecordAdvanceModal();
  else if (action === 'new-bill') openNewBillModal();
  else if (action === 'open-paisabhai') window.open('https://smpneel0212-commits.github.io/Paisabhai/', '_blank');
  else if (action === 'open-stock') window.open(GTCO_TRACKER_URL, '_blank');
  else if (action === 'export-excel') exportExcelLedger();
  else if (action === 'export-json') exportDataJSON();
  else if (action === 'reset-master') resetToMasterData();
}

function deleteFarmer(farmerId) {
  const farmer = getFarmerById(farmerId);
  if (!farmer) return;

  const advCount = state.advances.filter(a => a.farmerId === farmerId).length;
  const billCount = state.bills.filter(b => b.farmerId === farmerId).length;

  let msg = `Are you sure you want to delete farmer "${farmer.name}" from the master catalogue?`;
  if (advCount > 0 || billCount > 0) {
    msg = `Farmer "${farmer.name}" has ${advCount} advance(s) and ${billCount} bill(s) recorded in the ledger.\n\nAre you sure you want to remove this farmer from the master directory? Historical records will retain the farmer's name.`;
  }

  if (confirm(msg)) {
    state.farmers = state.farmers.filter(f => f.id !== farmerId);
    saveState();
    populateFarmerDropdown('filter-advance-farmer', state.filters.advanceFarmer, true);
    populateFarmerDropdown('filter-bill-farmer', state.filters.billFarmer, true);
    renderActiveView();
    showToast(`Farmer ${farmer.name} deleted.`);
  }
}

// ==========================================
// EXCEL EXPORT & BACKUP
// ==========================================

function exportDataJSON() {
  const jsonStr = JSON.stringify({
    version: '4.0',
    exportDate: new Date().toISOString(),
    farmers: state.farmers,
    advances: state.advances,
    bills: state.bills,
    expenses: state.expenses,
    customCommodities: state.customCommodities
  }, null, 2);

  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `GTCO_LEDGER_BACKUP_${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('JSON Backup downloaded.');
}

function importDataJSON(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const parsed = JSON.parse(event.target.result);
      if (!parsed.farmers || !parsed.advances) throw new Error('Invalid backup schema');

      state.farmers = parsed.farmers || [];
      state.advances = parsed.advances || [];
      state.bills = parsed.bills || [];
      state.expenses = parsed.expenses || [];
      state.customCommodities = parsed.customCommodities || [];

      saveState();
      renderActiveView();
      showToast('Data restored from backup!');
    } catch (err) {
      alert('Error parsing backup: ' + err.message);
    }
  };
  reader.readAsText(file);
}

function exportExcelLedger() {
  if (typeof XLSX === 'undefined') {
    alert('SheetJS Excel library loading. Please try again.');
    return;
  }

  const wb = XLSX.utils.book_new();

  // 1. Advances Sheet
  const advData = state.advances.map(a => ({
    'Advance ID': a.advanceNumber,
    'Date': a.date,
    'Year': a.year || '',
    'Farmer Name': a.farmerName,
    'Purpose / Input': a.purpose,
    'Original Amount (INR)': a.originalAmount,
    'Deducted Amount (INR)': a.deductedAmount,
    'Unpaid Balance (INR)': a.unpaidBalance,
    'Status': a.status,
    'Source Sheet': a.sourceSheet || '',
    'Notes / Details': a.notes || ''
  }));
  const wsAdv = XLSX.utils.json_to_sheet(advData);
  XLSX.utils.book_append_sheet(wb, wsAdv, 'Advances & Inputs');

  // 2. Bills / Pattis Sheet
  const billData = state.bills.map(b => ({
    'Patti / Bill ID': b.billNumber,
    'Stock Lot #': b.lotNumber || '',
    'Date': b.date,
    'Year': b.year || '',
    'Farmer Name': b.farmerName,
    'Commodity': b.commodity,
    'Bags': b.bags || 0,
    'Quantity': b.quantity || 0,
    'Unit': b.unit || 'Quintals',
    'Rate (INR)': b.rate || 0,
    'Gross Amount (INR)': b.grossAmount,
    'Adath %': b.adathRate !== undefined ? b.adathRate : 0,
    'Adath Commission (INR)': b.adathAmount || 0,
    'Hamali (INR)': b.hamaliAmount || 0,
    'Advances Deducted (INR)': getBillAdvDeducted(b),
    'Net Cash Paid (INR)': b.netPayableCash,
    'Source Sheet': b.sourceSheet || '',
    'Notes': b.notes || ''
  }));
  const wsBills = XLSX.utils.json_to_sheet(billData);
  XLSX.utils.book_append_sheet(wb, wsBills, 'Produce Bills & Pattis');

  // 3. Farmers Summary Sheet
  const farmerData = state.farmers.map(f => {
    const m = getFarmerMetrics(f.id);
    return {
      'Farmer Name': f.name,
      'Village': f.village,
      'Total Advances Given (INR)': m.totalAdvances,
      'Total Deducted in Bills (INR)': m.totalDeducted,
      'Unpaid Balance (INR)': m.remainingAdvanceBalance,
      'Total Produce Bills (INR)': m.totalBillsValue
    };
  });
  const wsFarmers = XLSX.utils.json_to_sheet(farmerData);
  XLSX.utils.book_append_sheet(wb, wsFarmers, 'Farmer Ledgers');

  // 4. Expenses Sheet
  const expData = state.expenses.map(e => ({
    'Date': e.date,
    'Year': e.year || '',
    'Category': e.category,
    'Party / Description': e.partyName,
    'Amount (INR)': e.amount,
    'Source Sheet': e.sourceSheet || '',
    'Notes': e.notes || ''
  }));
  const wsExp = XLSX.utils.json_to_sheet(expData);
  XLSX.utils.book_append_sheet(wb, wsExp, 'Mandi Expenses & Hamali');

  XLSX.writeFile(wb, `GTCO_MASTER_LEDGER_${new Date().toISOString().split('T')[0]}.xlsx`);
  showToast('Excel report generated and downloaded!');
}

function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;

  toast.innerHTML = `
    <div class="flex items-center space-x-2">
      <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-400"></i>
      <span>${message}</span>
    </div>
  `;
  toast.classList.remove('opacity-0', 'pointer-events-none', 'translate-y-2');
  toast.classList.add('opacity-100', 'translate-y-0');

  if (window.lucide) window.lucide.createIcons();

  setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'pointer-events-none', 'translate-y-2');
  }, 4000);
}

// ==========================================
// 6. MASTERS & CATEGORIES MANAGEMENT VIEW
// ==========================================

function switchMasterSection(sectionKey) {
  state.filters.masterSection = sectionKey;
  const sections = ['commodities', 'farmers', 'expenses', 'purposes'];

  sections.forEach(sec => {
    const el = document.getElementById(`master-section-${sec}`);
    const pill = document.getElementById(`master-tab-btn-${sec}`);
    if (sectionKey === 'all' || sectionKey === sec) {
      if (el) el.classList.remove('hidden');
    } else {
      if (el) el.classList.add('hidden');
    }

    if (pill) {
      if (sectionKey === sec) {
        pill.className = 'px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white shadow-xs transition shrink-0 cursor-pointer';
      } else {
        pill.className = 'px-3.5 py-1.5 rounded-lg bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-xs transition shrink-0 cursor-pointer';
      }
    }
  });

  const allPill = document.getElementById('master-tab-btn-all');
  if (allPill) {
    if (sectionKey === 'all') {
      allPill.className = 'px-3.5 py-1.5 rounded-lg bg-emerald-700 text-white shadow-xs transition shrink-0 cursor-pointer';
    } else {
      allPill.className = 'px-3.5 py-1.5 rounded-lg bg-white text-slate-600 hover:bg-slate-100 border border-slate-200 shadow-xs transition shrink-0 cursor-pointer';
    }
  }

  if (window.lucide) window.lucide.createIcons();
}

function renderMastersView() {
  const commodities = getAllCommodities();
  const farmersCount = state.farmers.length;
  const expensesCount = (state.expenseCategories && state.expenseCategories.length > 0) ? state.expenseCategories.length : DEFAULT_EXPENSE_CATEGORIES.length;
  const purposesCount = (state.advancePurposes && state.advancePurposes.length > 0) ? state.advancePurposes.length : DEFAULT_ADVANCE_PURPOSES.length;

  // Header counters
  const elComm = document.getElementById('master-count-commodities'); if (elComm) elComm.innerText = commodities.length;
  const elFarm = document.getElementById('master-count-farmers'); if (elFarm) elFarm.innerText = farmersCount;
  const elExp = document.getElementById('master-count-expenses'); if (elExp) elExp.innerText = expensesCount;
  const elPurp = document.getElementById('master-count-purposes'); if (elPurp) elPurp.innerText = purposesCount;

  // Pills and section badges
  const pillComm = document.getElementById('pill-count-commodities'); if (pillComm) pillComm.innerText = commodities.length;
  const pillFarm = document.getElementById('pill-count-farmers'); if (pillFarm) pillFarm.innerText = farmersCount;
  const pillExp = document.getElementById('pill-count-expenses'); if (pillExp) pillExp.innerText = expensesCount;
  const pillPurp = document.getElementById('pill-count-purposes'); if (pillPurp) pillPurp.innerText = purposesCount;

  const badgeComm = document.getElementById('badge-comm-count'); if (badgeComm) badgeComm.innerText = `${commodities.length} Active`;
  const badgeFarm = document.getElementById('badge-farmer-count'); if (badgeFarm) badgeFarm.innerText = `${farmersCount} Registered`;
  const badgeExp = document.getElementById('badge-expense-count'); if (badgeExp) badgeExp.innerText = `${expensesCount} Categories`;
  const badgePurp = document.getElementById('badge-purpose-count'); if (badgePurp) badgePurp.innerText = `${purposesCount} Purposes`;

  renderCommoditiesMaster();
  renderFarmersMaster();
  renderExpenseCategoriesMaster();
  renderAdvancePurposesMaster();

  switchMasterSection(state.filters.masterSection || 'all');
}

function renderCommoditiesMaster() {
  const container = document.getElementById('master-commodities-table-body');
  if (!container) return;

  const commodities = getAllCommodities();
  if (commodities.length === 0) {
    container.innerHTML = `<tr><td colspan="5" class="py-8 text-center text-slate-400">No commodities configured. Use the form above to add one or click "Reset Defaults".</td></tr>`;
    return;
  }

  container.innerHTML = commodities.map(c => {
    const linkedBillsCount = state.bills.filter(b => (b.commodity || '').toLowerCase().includes(c.name.toLowerCase())).length;
    return `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="py-3 px-4 font-semibold text-slate-900 flex items-center space-x-2.5">
          <span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
            <i data-lucide="${c.icon || 'wheat'}" class="w-3.5 h-3.5"></i>
          </span>
          <span class="text-xs font-bold text-slate-900">${escapeHtml(c.name)}</span>
        </td>
        <td class="py-3 px-4 text-slate-600 font-medium">${c.regionalName ? escapeHtml(c.regionalName) : '<span class="text-slate-400 italic">Not set</span>'}</td>
        <td class="py-3 px-4">
          <span class="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">${escapeHtml(c.unit || 'Quintals')}</span>
        </td>
        <td class="py-3 px-4 text-center">
          <span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${linkedBillsCount > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}">
            ${linkedBillsCount} bills
          </span>
        </td>
        <td class="py-3 px-4 text-right">
          <button onclick="handleRemoveCommodity('${escapeHtml(c.id)}')" class="inline-flex items-center space-x-1 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:text-white hover:bg-red-600 border border-red-200 rounded-lg transition cursor-pointer" title="Remove this commodity">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            <span>Remove</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function handleAddCommodity(e) {
  e.preventDefault();
  const nameInput = document.getElementById('new-commodity-name');
  const regionalInput = document.getElementById('new-commodity-regional');
  const unitInput = document.getElementById('new-commodity-unit');

  const name = nameInput.value.trim();
  if (!name) {
    alert('Please enter a commodity name.');
    return;
  }

  const regional = regionalInput ? regionalInput.value.trim() : '';
  const unit = unitInput ? unitInput.value : 'Quintals';

  const commodities = getAllCommodities();
  if (commodities.some(c => c.name.toLowerCase() === name.toLowerCase())) {
    alert(`Commodity "${name}" already exists!`);
    return;
  }

  const newComm = {
    id: 'comm-' + Date.now(),
    name: name,
    regionalName: regional,
    unit: unit,
    badgeClass: getBadgeClassForCommodity(name),
    icon: getIconForCommodity(name)
  };

  if (!state.commodities) state.commodities = [];
  state.commodities.push(newComm);
  saveState();
  populateCommodityDropdowns();
  renderMastersView();

  nameInput.value = '';
  if (regionalInput) regionalInput.value = '';
  showToast(`Commodity "${name}" added to master.`);
}

function handleRemoveCommodity(commId) {
  const comm = getAllCommodities().find(c => c.id === commId || c.name === commId);
  const name = comm ? comm.name : commId;

  const linkedBillsCount = state.bills.filter(b => (b.commodity || '').toLowerCase().includes(name.toLowerCase())).length;

  let msg = `Are you sure you want to remove commodity "${name}" from the master catalogue?`;
  if (linkedBillsCount > 0) {
    msg += `\n\nNote: There are currently ${linkedBillsCount} bill(s) recorded under this commodity. Removing it removes it from future bill selection dropdowns, but historical records will be preserved.`;
  }

  if (confirm(msg)) {
    if (!state.commodities || state.commodities.length === 0) {
      state.commodities = JSON.parse(JSON.stringify(DEFAULT_COMMODITIES));
    }
    state.commodities = state.commodities.filter(c => c.id !== commId && c.name !== commId);
    if (state.customCommodities) {
      state.customCommodities = state.customCommodities.filter(c => c !== name);
    }
    saveState();
    populateCommodityDropdowns();
    renderMastersView();
    showToast(`Commodity "${name}" removed.`);
  }
}

function renderFarmersMaster() {
  const container = document.getElementById('master-farmers-table-body');
  const pagContainer = document.getElementById('master-farmers-pagination');
  if (!container) return;

  let list = [...state.farmers];
  if (state.filters.masterFarmerSearch) {
    const s = state.filters.masterFarmerSearch.toLowerCase();
    list = list.filter(f =>
      (f.name && f.name.toLowerCase().includes(s)) ||
      (f.village && f.village.toLowerCase().includes(s)) ||
      (f.phone && f.phone.includes(s)) ||
      (f.id && f.id.toLowerCase().includes(s))
    );
  }

  const total = list.length;
  const page = state.pagination.masterFarmerPage || 1;
  const perPage = state.pagination.masterFarmerPerPage || 20;
  const totalPages = Math.ceil(total / perPage) || 1;
  const currentPage = Math.min(Math.max(1, page), totalPages);
  state.pagination.masterFarmerPage = currentPage;

  const start = (currentPage - 1) * perPage;
  const pageItems = list.slice(start, start + perPage);

  if (pageItems.length === 0) {
    container.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400">No farmers found matching "${escapeHtml(state.filters.masterFarmerSearch)}".</td></tr>`;
    if (pagContainer) pagContainer.innerHTML = '';
    return;
  }

  container.innerHTML = pageItems.map(f => {
    const m = getFarmerMetrics(f.id);
    const advCount = state.advances.filter(a => a.farmerId === f.id).length;
    const billsCount = state.bills.filter(b => b.farmerId === f.id).length;

    let balBadge = 'text-slate-600 bg-slate-100';
    if (m.remainingAdvanceBalance > 0) balBadge = 'text-amber-800 bg-amber-100 font-bold';
    else if (m.remainingAdvanceBalance === 0 && (advCount > 0 || billsCount > 0)) balBadge = 'text-emerald-800 bg-emerald-100 font-bold';

    return `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="py-3 px-4 font-semibold text-slate-900">
          <div class="text-xs font-bold text-slate-900">${escapeHtml(f.name)}</div>
          <div class="text-[10px] font-mono text-slate-400">${escapeHtml(f.id)}</div>
        </td>
        <td class="py-3 px-4 text-slate-600">
          <span class="inline-flex items-center space-x-1">
            <i data-lucide="map-pin" class="w-3 h-3 text-slate-400"></i>
            <span>${escapeHtml(f.village || 'NEELAHALLI')}</span>
          </span>
        </td>
        <td class="py-3 px-4 text-slate-600 font-mono text-[11px]">${escapeHtml(f.phone || '-')}</td>
        <td class="py-3 px-4 text-right font-mono">
          <div class="text-xs text-slate-900 font-semibold">${formatINR(m.totalAdvances)}</div>
          <div class="text-[10px] text-slate-400">${advCount} adv</div>
        </td>
        <td class="py-3 px-4 text-right font-mono">
          <div class="text-xs text-slate-900 font-semibold">${formatINR(m.totalBillsValue)}</div>
          <div class="text-[10px] text-slate-400">${billsCount} bills</div>
        </td>
        <td class="py-3 px-4 text-right">
          <span class="inline-block px-2 py-0.5 rounded text-xs font-mono ${balBadge}">
            ${formatINR(m.remainingAdvanceBalance)}
          </span>
        </td>
        <td class="py-3 px-4 text-center">
          <button onclick="viewFarmerStatement('${f.id}')" class="inline-flex items-center space-x-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition cursor-pointer" title="View complete farmer statement">
            <i data-lucide="file-text" class="w-3 h-3"></i>
            <span>Statement</span>
          </button>
        </td>
        <td class="py-3 px-4 text-right whitespace-nowrap">
          <div class="inline-flex items-center space-x-1">
            <button onclick="editFarmer('${f.id}')" class="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-slate-100 rounded-md transition cursor-pointer" title="Edit Farmer">
              <i data-lucide="edit" class="w-3.5 h-3.5"></i>
            </button>
            <button onclick="deleteFarmer('${f.id}')" class="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition cursor-pointer" title="Delete Farmer">
              <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  if (pagContainer) {
    pagContainer.innerHTML = `
      <div>Showing <span class="font-bold">${start + 1}</span> to <span class="font-bold">${Math.min(start + perPage, total)}</span> of <span class="font-bold">${total}</span> farmers</div>
      <div class="flex items-center space-x-1">
        <button onclick="onMasterFarmerPageChanged(${currentPage - 1})" ${currentPage <= 1 ? 'disabled class="px-2.5 py-1 rounded border border-slate-200 text-slate-300 cursor-not-allowed"' : 'class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer"'}>Prev</button>
        <span class="px-2 font-semibold">Page ${currentPage} / ${totalPages}</span>
        <button onclick="onMasterFarmerPageChanged(${currentPage + 1})" ${currentPage >= totalPages ? 'disabled class="px-2.5 py-1 rounded border border-slate-200 text-slate-300 cursor-not-allowed"' : 'class="px-2.5 py-1 rounded border border-slate-300 hover:bg-slate-100 text-slate-700 cursor-pointer"'}>Next</button>
      </div>
    `;
  }
}

function onMasterFarmerSearch(val) {
  state.filters.masterFarmerSearch = val;
  state.pagination.masterFarmerPage = 1;
  renderFarmersMaster();
  if (window.lucide) window.lucide.createIcons();
}

function onMasterFarmerPageChanged(newPage) {
  state.pagination.masterFarmerPage = newPage;
  renderFarmersMaster();
  if (window.lucide) window.lucide.createIcons();
}

function renderExpenseCategoriesMaster() {
  const container = document.getElementById('master-expenses-table-body');
  if (!container) return;

  const categories = (state.expenseCategories && state.expenseCategories.length > 0) ? state.expenseCategories : DEFAULT_EXPENSE_CATEGORIES;
  if (categories.length === 0) {
    container.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-slate-400">No expense categories configured. Use the form above to add one.</td></tr>`;
    return;
  }

  container.innerHTML = categories.map(cat => {
    const matchingExpenses = state.expenses.filter(e => (e.category || '').toUpperCase() === cat.toUpperCase());
    const count = matchingExpenses.length;
    const totalAmount = matchingExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

    return `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="py-3 px-4 font-semibold text-slate-900 flex items-center space-x-2">
          <span class="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
            <i data-lucide="tag" class="w-3.5 h-3.5"></i>
          </span>
          <span class="text-xs font-bold text-slate-900">${escapeHtml(cat)}</span>
        </td>
        <td class="py-3 px-4 text-center">
          <span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${count > 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}">
            ${count} daybook entries
          </span>
        </td>
        <td class="py-3 px-4 text-right font-mono font-semibold text-slate-900">
          ${formatINR(totalAmount)}
        </td>
        <td class="py-3 px-4 text-right">
          <button onclick="handleRemoveExpenseCategory('${escapeHtml(cat)}')" class="inline-flex items-center space-x-1 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:text-white hover:bg-red-600 border border-red-200 rounded-lg transition cursor-pointer" title="Remove category">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            <span>Remove</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function handleAddExpenseCategory(e) {
  e.preventDefault();
  const input = document.getElementById('new-expense-category-name');
  const cat = input.value.trim();
  if (!cat) {
    alert('Please enter an expense category name.');
    return;
  }

  if (!state.expenseCategories || state.expenseCategories.length === 0) {
    state.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
  }

  if (state.expenseCategories.some(c => c.toUpperCase() === cat.toUpperCase())) {
    alert(`Category "${cat}" already exists!`);
    return;
  }

  state.expenseCategories.push(cat);
  saveState();
  populateExpenseCategoryDropdowns();
  renderMastersView();
  input.value = '';
  showToast(`Expense category "${cat}" added.`);
}

function handleRemoveExpenseCategory(cat) {
  const matching = state.expenses.filter(e => (e.category || '').toUpperCase() === cat.toUpperCase()).length;
  let msg = `Are you sure you want to remove expense category "${cat}"?`;
  if (matching > 0) {
    msg += `\n\nNote: There are ${matching} existing daybook expense(s) recorded in this category. Removing it removes it from future filters/selection, but historical entries remain intact.`;
  }

  if (confirm(msg)) {
    if (!state.expenseCategories || state.expenseCategories.length === 0) {
      state.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
    }
    state.expenseCategories = state.expenseCategories.filter(c => c.toUpperCase() !== cat.toUpperCase());
    saveState();
    populateExpenseCategoryDropdowns();
    renderMastersView();
    showToast(`Expense category "${cat}" removed.`);
  }
}

function renderAdvancePurposesMaster() {
  const container = document.getElementById('master-purposes-table-body');
  if (!container) return;

  const purposes = (state.advancePurposes && state.advancePurposes.length > 0) ? state.advancePurposes : DEFAULT_ADVANCE_PURPOSES;
  if (purposes.length === 0) {
    container.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">No advance purposes configured. Use the form above to add one.</td></tr>`;
    return;
  }

  container.innerHTML = purposes.map(p => {
    const matchingAdvances = state.advances.filter(a => (a.purpose || '').toLowerCase() === p.name.toLowerCase());
    const count = matchingAdvances.length;
    const totalAmount = matchingAdvances.reduce((sum, a) => sum + (Number(a.originalAmount) || 0), 0);

    return `
      <tr class="hover:bg-slate-50/80 transition">
        <td class="py-3 px-4 font-semibold text-slate-900 flex items-center space-x-2">
          <span class="text-base">${getPurposeEmoji(p.name)}</span>
          <span class="text-xs font-bold text-slate-900">${escapeHtml(p.name)}</span>
        </td>
        <td class="py-3 px-4">
          <span class="inline-block px-2 py-0.5 rounded text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">${escapeHtml(p.type || 'General')}</span>
        </td>
        <td class="py-3 px-4 text-slate-600">${p.desc ? escapeHtml(p.desc) : '<span class="text-slate-400 italic">No notes</span>'}</td>
        <td class="py-3 px-4 text-center">
          <span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${count > 0 ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-500'}">
            ${count} advances
          </span>
        </td>
        <td class="py-3 px-4 text-right font-mono font-semibold text-slate-900">
          ${formatINR(totalAmount)}
        </td>
        <td class="py-3 px-4 text-right">
          <button onclick="handleRemoveAdvancePurpose('${escapeHtml(p.id || p.name)}')" class="inline-flex items-center space-x-1 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:text-white hover:bg-red-600 border border-red-200 rounded-lg transition cursor-pointer" title="Remove advance purpose">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
            <span>Remove</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function handleAddAdvancePurpose(e) {
  e.preventDefault();
  const nameInput = document.getElementById('new-advance-purpose-name');
  const typeInput = document.getElementById('new-advance-purpose-type');
  const descInput = document.getElementById('new-advance-purpose-desc');

  const name = nameInput.value.trim();
  if (!name) {
    alert('Please enter an advance purpose name.');
    return;
  }

  const type = typeInput ? typeInput.value : 'Cash Advance';
  const desc = descInput ? descInput.value.trim() : '';

  if (!state.advancePurposes || state.advancePurposes.length === 0) {
    state.advancePurposes = JSON.parse(JSON.stringify(DEFAULT_ADVANCE_PURPOSES));
  }

  if (state.advancePurposes.some(p => p.name.toLowerCase() === name.toLowerCase())) {
    alert(`Advance purpose "${name}" already exists!`);
    return;
  }

  const newP = {
    id: 'purp-' + Date.now(),
    name: name,
    type: type,
    desc: desc
  };

  state.advancePurposes.push(newP);
  saveState();
  populateAdvancePurposeDropdowns();
  renderMastersView();

  nameInput.value = '';
  if (descInput) descInput.value = '';
  showToast(`Advance purpose "${name}" added.`);
}

function handleRemoveAdvancePurpose(idOrName) {
  const purposes = (state.advancePurposes && state.advancePurposes.length > 0) ? state.advancePurposes : DEFAULT_ADVANCE_PURPOSES;
  const p = purposes.find(x => x.id === idOrName || x.name === idOrName);
  const name = p ? p.name : idOrName;

  const matching = state.advances.filter(a => (a.purpose || '').toLowerCase() === name.toLowerCase()).length;
  let msg = `Are you sure you want to remove advance purpose "${name}"?`;
  if (matching > 0) {
    msg += `\n\nNote: There are ${matching} existing advance(s) recorded under this purpose. Removing it removes it from future advance options, but historical records remain intact.`;
  }

  if (confirm(msg)) {
    if (!state.advancePurposes || state.advancePurposes.length === 0) {
      state.advancePurposes = JSON.parse(JSON.stringify(DEFAULT_ADVANCE_PURPOSES));
    }
    state.advancePurposes = state.advancePurposes.filter(x => x.id !== idOrName && x.name !== idOrName);
    saveState();
    populateAdvancePurposeDropdowns();
    renderMastersView();
    showToast(`Advance purpose "${name}" removed.`);
  }
}

function resetMastersToDefaults() {
  if (confirm('Are you sure you want to reset commodities, expense categories, and advance purposes to system defaults?\n\nYour farmer accounts, advances, and bills will NOT be deleted.')) {
    state.commodities = JSON.parse(JSON.stringify(DEFAULT_COMMODITIES));
    state.expenseCategories = [...DEFAULT_EXPENSE_CATEGORIES];
    state.advancePurposes = JSON.parse(JSON.stringify(DEFAULT_ADVANCE_PURPOSES));
    saveState();
    populateCommodityDropdowns();
    populateAdvancePurposeDropdowns();
    populateExpenseCategoryDropdowns();
    renderMastersView();
    showToast('Master categories have been reset to system defaults.');
  }
}

// ==========================================
// GTCO STOCK TRACKER LOT INTEGRATION ENGINE
// ==========================================

let gtcoBridgeChannel = null;
let lastHandledGtcoBridgeMsgId = '';

function loadGtcoRawState() {
  for (const key of GTCO_STOCK_STORAGE_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.inwardLots)) {
        return { key, data: parsed };
      }
    } catch (err) {
      // Skip malformed key
    }
  }
  return null;
}

function mapGtcoCommodityToLedger(commObj) {
  if (!commObj) return '';
  const id = String(commObj.id || '').toLowerCase();
  const combined = `${commObj.name || ''} ${commObj.localName || ''}`.trim();
  const all = getAllCommodities();

  const direct = all.find(c => c.name.toLowerCase() === combined.toLowerCase() || c.name.toLowerCase() === (commObj.name || '').toLowerCase());
  if (direct) return direct.name;

  if (id === 'comm_tr' || /pigeon\s*pea|toor|tuvar|\btur\b/i.test(combined)) {
    return (all.find(c => /tur/i.test(c.name)) || {}).name || 'Tur (Pigeon Pea)';
  }
  if (id === 'comm_mg' || /green\s*gram|moong|moog/i.test(combined)) {
    return (all.find(c => /moog|moong/i.test(c.name)) || {}).name || 'Moog (Green Gram)';
  }
  if (id === 'comm_ch' || /bengal\s*gram|chana|kadli/i.test(combined)) {
    return (all.find(c => /chana|kadli/i.test(c.name)) || {}).name || 'Chana / Kadli (Chickpea)';
  }
  if (id === 'comm_ud' || /black\s*gram|urad|udd/i.test(combined)) {
    return (all.find(c => /urad|udd/i.test(c.name)) || {}).name || 'Urad / Udd (Black Gram)';
  }
  if (/soyabean|soybean/i.test(combined)) {
    return (all.find(c => /soy/i.test(c.name)) || {}).name || 'Soybean';
  }
  if (/cotton|kapas/i.test(combined)) {
    return (all.find(c => /cotton/i.test(c.name)) || {}).name || 'Cotton';
  }
  return commObj.name || commObj.localName || '';
}

function getGtcoStockEntries() {
  const loaded = loadGtcoRawState();
  if (!loaded) {
    return { found: false, storageKey: GTCO_STOCK_STORAGE_KEYS[0], entries: [] };
  }

  const gtco = loaded.data;
  const masters = gtco.masters || {};
  const farmers = masters.farmers || [];
  const commodities = masters.commodities || [];
  const shops = masters.shops || [];
  const locations = masters.locations || [];
  const outwardDispatches = gtco.outwardDispatches || [];

  const farmerMap = new Map(farmers.map(f => [f.id, f]));
  const commMap = new Map(commodities.map(c => [c.id, c]));
  const shopMap = new Map(shops.map(s => [s.id, s]));
  const locMap = new Map(locations.map(l => [l.id, l]));

  const entries = [];

  (gtco.inwardLots || []).forEach(lot => {
    if (!lot) return;
    const comm = commMap.get(lot.commodityId);
    const commodityName = mapGtcoCommodityToLedger(comm);
    const unitKg = Number(lot.weighUnitKg) || (comm && Number(comm.unitKg)) || 50;

    const outwardBags = outwardDispatches
      .filter(o => o && o.lotId === lot.lotId)
      .reduce((sum, o) => sum + (Number(o.bags) || 0), 0);

    const isSold = lot.status === 'Sold';
    const isWeighed = lot.status === 'Weighed (Not Sold)';
    const baseBags = (isWeighed || isSold) && Number(lot.weighedBags) > 0
      ? Number(lot.weighedBags)
      : (Number(lot.unweighedBags) || 0);
    const availBags = Math.max(0, Math.round((baseBags - outwardBags) * 100) / 100);
    const bags = isSold ? Math.max(availBags, Number(lot.weighedBags) || Number(lot.unweighedBags) || 0) : availBags;

    const baseInitialKg = Number(lot.initialWeighedNetKg) > 0 ? Number(lot.initialWeighedNetKg) : (baseBags * unitKg);
    const initialWeighedKg = baseBags > 0 ? (bags / baseBags) * baseInitialKg : (bags * unitKg);
    const currentKgRaw = isSold
      ? (Number(lot.soldNetKg) > 0 ? Number(lot.soldNetKg) : initialWeighedKg)
      : (Number(lot.currentNetKg) > 0 ? (baseBags > 0 ? (bags / baseBags) * Number(lot.currentNetKg) : Number(lot.currentNetKg)) : initialWeighedKg);

    const netQtyQntl = Math.round((currentKgRaw / 100) * 1000) / 1000;
    const weighedRatePerQtl = Number(lot.weighedRatePerQtl) || Number(lot.purchaseRatePerQtl) || 0;
    const ratePerQtl = isSold && Number(lot.ratePerQtl) > 0 ? Number(lot.ratePerQtl) : weighedRatePerQtl;

    const farmer = farmerMap.get(lot.farmerId);
    const farmerName = lot.sourceType === 'market'
      ? (lot.purchaseSource ? `Market: ${lot.purchaseSource}` : 'Own Market Purchase')
      : ((farmer && farmer.name) ? farmer.name : 'Unknown Farmer');
    const farmerVillage = (farmer && farmer.village) ? farmer.village : '';

    const shopId = lot.currentShopId || lot.shopId || '';
    const shop = shopMap.get(shopId);
    const loc = locMap.get(lot.locationId);

    entries.push({
      uid: `lot_${lot.lotId}`,
      sourceKind: 'inward',
      targetType: 'farmer',
      targetId: lot.lotId || '',
      lotId: lot.lotId || '',
      farmerName,
      farmerVillage,
      commodityName,
      shopId,
      shopName: shop ? (shop.shortName || shop.name) : (shopId || 'Shop'),
      locationName: loc ? loc.name : '',
      bags,
      unitKg,
      netQtyQntl,
      ratePerQtl,
      status: lot.status || 'Stored (Unweighed)',
      isSold,
      isWeighed,
      isActive: !isSold && bags > 0,
      dateTime: lot.weighedDateTime || lot.arrivalDateTime || ''
    });
  });

  (gtco.shopStockLots || []).forEach(sl => {
    if (!sl) return;
    const comm = commMap.get(sl.commodityId);
    const commodityName = mapGtcoCommodityToLedger(comm);
    const unitKg = Number(sl.bagSizeKg) || 50;
    const bags = Number(sl.bags) || 0;
    const isSold = sl.status === 'Sold';
    const totalKg = Number(sl.totalKg) > 0 ? Number(sl.totalKg) : (bags * unitKg);
    const activeKg = isSold && Number(sl.soldNetKg) > 0 ? Number(sl.soldNetKg) : totalKg;
    const netQtyQntl = Math.round((activeKg / 100) * 1000) / 1000;
    const ratePerQtl = Number(sl.ratePerQtl) || Number(sl.weighedRatePerQtl) || 0;
    const shopId = sl.shopId || '';
    const shop = shopMap.get(shopId);
    const loc = locMap.get(sl.locationId);

    entries.push({
      uid: `shop_${sl.id || sl.shopLotId}`,
      sourceKind: 'shop',
      targetType: 'shop',
      targetId: sl.id || '',
      lotId: sl.shopLotId || '',
      farmerName: 'SHOP OWNER (50kg Bags)',
      farmerVillage: '',
      commodityName,
      shopId,
      shopName: shop ? (shop.shortName || shop.name) : (shopId || 'Shop'),
      locationName: loc ? loc.name : '',
      bags,
      unitKg,
      netQtyQntl,
      ratePerQtl,
      status: sl.status || 'Weighed (Not Sold)',
      isSold,
      isWeighed: !isSold,
      isActive: !isSold && bags > 0,
      dateTime: sl.dateTime || ''
    });
  });

  return { found: true, storageKey: loaded.key, entries };
}

function populateGtcoLotDatalist() {
  const dl = document.getElementById('gtco-lot-datalist');
  if (!dl) return;
  const { entries } = getGtcoStockEntries();
  const seen = new Set();
  const options = [];

  entries.forEach(e => {
    if (!e.lotId || seen.has(e.lotId)) return;
    seen.add(e.lotId);
    options.push(`<option value="${escapeHtml(e.lotId)}">${escapeHtml(e.farmerName)} • ${escapeHtml(e.commodityName)} (${e.bags} bags / ${e.netQtyQntl} Qtl)</option>`);
  });

  state.bills.forEach(b => {
    if (!b.lotNumber || seen.has(b.lotNumber)) return;
    seen.add(b.lotNumber);
    options.push(`<option value="${escapeHtml(b.lotNumber)}">${escapeHtml(b.farmerName)} • ${escapeHtml(b.commodity)}</option>`);
  });

  dl.innerHTML = options.join('');
}

function matchLedgerFarmerByName(rawName) {
  const clean = String(rawName || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!clean) return null;
  let match = state.farmers.find(f => (f.name || '').trim().toLowerCase().replace(/\s+/g, ' ') === clean);
  if (match) return match;
  match = state.farmers.find(f => {
    const fn = (f.name || '').trim().toLowerCase().replace(/\s+/g, ' ');
    return fn && (fn.includes(clean) || clean.includes(fn));
  });
  return match || null;
}

function matchLedgerCommodityOption(rawCommodityName) {
  const raw = String(rawCommodityName || '').trim();
  if (!raw) return '';
  const all = getAllCommodities();
  let match = all.find(c => c.name.toLowerCase() === raw.toLowerCase());
  if (match) return match.name;

  if (/tur|toor|tuvar|pigeon/i.test(raw)) match = all.find(c => /tur/i.test(c.name));
  else if (/moog|moong|green\s*gram/i.test(raw)) match = all.find(c => /moog|moong/i.test(c.name));
  else if (/chana|kadli|bengal/i.test(raw)) match = all.find(c => /chana|kadli/i.test(c.name));
  else if (/urad|udd|black\s*gram/i.test(raw)) match = all.find(c => /urad|udd/i.test(c.name));
  else if (/soy/i.test(raw)) match = all.find(c => /soy/i.test(c.name));
  else if (/cotton|kapas/i.test(raw)) match = all.find(c => /cotton/i.test(c.name));

  return match ? match.name : raw;
}

function setBillLotMetaDisplay(lotNumber, meta = null) {
  const pillEl = document.getElementById('bill-lot-info-pill');
  const clearBtn = document.getElementById('btn-clear-bill-lot');
  const cleanLot = String(lotNumber || '').trim();

  if (clearBtn) {
    clearBtn.classList.toggle('hidden', !cleanLot);
  }

  if (!pillEl) return;
  if (!cleanLot) {
    pillEl.innerHTML = 'Optional: Enter any Lot # manually or click <strong>Pick from Stock Lots</strong> / <strong>Open Stock Tracker</strong> to auto-fill product &amp; lot details.';
    return;
  }

  if (meta) {
    pillEl.innerHTML = `Linked Stock Lot <strong class="font-mono text-indigo-900">${escapeHtml(cleanLot)}</strong>` +
      (meta.farmerName ? ` • Lot Farmer: <strong>${escapeHtml(meta.farmerName)}</strong>` : '') +
      (meta.shopName ? ` • ${escapeHtml(meta.shopName)}` : '') +
      (meta.status ? ` <span class="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 font-semibold">${escapeHtml(meta.status)}</span>` : '');
  } else {
    pillEl.innerHTML = `Lot # <strong class="font-mono text-indigo-900">${escapeHtml(cleanLot)}</strong> will be printed &amp; saved on this Patti.`;
  }
}

function onBillLotNumberChanged(val) {
  const clean = String(val || '').trim();
  const { entries } = getGtcoStockEntries();
  const match = clean ? entries.find(e => e.lotId.toLowerCase() === clean.toLowerCase()) : null;

  const metaEl = document.getElementById('bill-lot-meta');
  if (match) {
    const meta = {
      lotId: match.lotId,
      farmerName: match.farmerName,
      shopName: match.shopName,
      locationName: match.locationName,
      status: match.status
    };
    if (metaEl) metaEl.value = JSON.stringify(meta);
    setBillLotMetaDisplay(match.lotId, meta);
  } else {
    if (metaEl) metaEl.value = '';
    setBillLotMetaDisplay(clean, null);
  }
}

function clearBillLotSelection() {
  const inputEl = document.getElementById('bill-lot-number');
  const metaEl = document.getElementById('bill-lot-meta');
  if (inputEl) inputEl.value = '';
  if (metaEl) metaEl.value = '';
  setBillLotMetaDisplay('', null);
}

function applyGtcoLotPayloadToPatti(raw) {
  if (!raw || typeof raw !== 'object') return;
  const lotId = String(raw.lotId || '').trim();
  const rawFarmer = String(raw.farmerName || raw.farmer || '').trim();
  const rawComm = String(raw.commodityName || raw.commodity || '').trim();
  const bags = parseFloat(raw.bags) || 0;
  const netQty = parseFloat(raw.netQtyQntl !== undefined ? raw.netQtyQntl : raw.netQty) || 0;
  const rate = parseFloat(raw.ratePerQtl || raw.weighedRatePerQtl) || 0;

  // Ensure Patti modal is open
  const pattiModal = document.getElementById('modal-new-bill');
  if (pattiModal && pattiModal.classList.contains('hidden')) {
    openNewBillModal();
  }

  // Fill Lot # and Meta
  const lotEl = document.getElementById('bill-lot-number');
  const metaEl = document.getElementById('bill-lot-meta');
  const meta = {
    lotId,
    farmerName: rawFarmer,
    shopName: raw.shopName || '',
    locationName: raw.locationName || '',
    status: raw.status || ''
  };
  if (lotEl) lotEl.value = lotId;
  if (metaEl) metaEl.value = JSON.stringify(meta);
  setBillLotMetaDisplay(lotId, meta);

  // Match & Select Farmer if found in ledger
  const matchedFarmer = matchLedgerFarmerByName(rawFarmer);
  const farmerSelect = document.getElementById('bill-farmer-select');
  if (matchedFarmer && farmerSelect) {
    if (farmerSelect.value !== matchedFarmer.id) {
      farmerSelect.value = matchedFarmer.id;
      onBillFarmerSelected(matchedFarmer.id, false);
    }
  }

  // Match & Select Commodity
  if (rawComm) {
    const mappedComm = matchLedgerCommodityOption(rawComm);
    const commEl = document.getElementById('bill-commodity');
    if (commEl && mappedComm) {
      const hasOpt = [...commEl.options].some(o => o.value === mappedComm);
      if (!hasOpt) {
        const opt = document.createElement('option');
        opt.value = mappedComm;
        opt.textContent = mappedComm;
        commEl.appendChild(opt);
      }
      commEl.value = mappedComm;
    }
  }

  // Auto-fill Bags, Net Quantity, and Rate if available
  const bagsEl = document.getElementById('bill-bags');
  const qtyEl = document.getElementById('bill-quantity');
  const unitEl = document.getElementById('bill-unit');
  const rateEl = document.getElementById('bill-rate');

  if (bagsEl && bags > 0) bagsEl.value = bags;
  if (qtyEl && netQty > 0) qtyEl.value = netQty;
  if (unitEl && netQty > 0) unitEl.value = 'Quintals';
  if (rateEl && rate > 0 && !parseFloat(rateEl.value)) rateEl.value = rate;

  calculateBillGross();
  closeModal('modal-gtco-lot-picker');

  showToast(`Lot ${lotId || 'Entry'} loaded into Patti (${rawFarmer || 'Stock'}${bags > 0 ? ' • ' + bags + ' bags' : ''}${netQty > 0 ? ' • ' + netQty + ' Qtl' : ''}).`);
}

function selectGtcoStockLot(uid) {
  const { entries } = getGtcoStockEntries();
  const entry = entries.find(e => e.uid === uid);
  if (!entry) return;
  applyGtcoLotPayloadToPatti(entry);
}

async function syncGtcoStockFromCloud(silent = false) {
  if (typeof fetch !== 'function') return false;
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 4000) : null;
    const resp = await fetch(GTCO_FIREBASE_STOCK_URL, controller ? { signal: controller.signal } : {});
    if (timer) clearTimeout(timer);
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const envelope = await resp.json();
    const payload = envelope && envelope.payload && Array.isArray(envelope.payload.inwardLots) ? envelope.payload : null;
    if (payload) {
      localStorage.setItem(STOCK_TRACKER_STORAGE_KEY, JSON.stringify(payload));
      updateSyncStatusBadge();
      populateGtcoLotDatalist();
      const pickerModal = document.getElementById('modal-gtco-lot-picker');
      if (pickerModal && !pickerModal.classList.contains('hidden')) {
        renderGtcoLotPickerList();
      }
      if (!silent) showToast(`Synced ${payload.inwardLots.length} stock lot(s) from GTCO Stock Tracker Cloud.`);
      return true;
    }
    if (!silent) showToast('No stock lots found in Cloud sync yet.');
    return false;
  } catch (err) {
    if (!silent) showToast('Could not reach cloud stock sync; showing local browser stock lots.');
    return false;
  }
}

function refreshGtcoStockLots(silent = false) {
  syncGtcoStockFromCloud(silent);
  populateGtcoLotDatalist();
  renderGtcoLotPickerList();
}

function openGtcoLotPickerModal() {
  const farmerId = document.getElementById('bill-farmer-select')?.value;
  const matchChk = document.getElementById('gtco-lot-match-farmer');
  if (matchChk) {
    // Only auto-filter to selected farmer if matching lots actually exist for that farmer
    const farmer = farmerId ? getFarmerById(farmerId) : null;
    const { entries } = getGtcoStockEntries();
    const hasFarmerLots = farmer && entries.some(e => matchLedgerFarmerByName(e.farmerName)?.id === farmer.id);
    matchChk.checked = !!hasFarmerLots;
  }

  renderGtcoLotPickerList();
  openModal('modal-gtco-lot-picker');
  // Quietly refresh from Cloud in background if online
  if (typeof window !== 'undefined' && /^https?:/i.test(window.location.protocol)) {
    syncGtcoStockFromCloud(true);
  }
}

function renderGtcoLotPickerList() {
  const tbody = document.getElementById('gtco-lot-picker-tbody');
  const statusEl = document.getElementById('gtco-picker-status-text');
  if (!tbody) return;

  const { found, entries } = getGtcoStockEntries();
  const query = String(document.getElementById('gtco-lot-search')?.value || '').trim().toLowerCase();
  const statusFilter = document.getElementById('gtco-lot-status-filter')?.value || 'active';
  const matchSelectedFarmer = !!document.getElementById('gtco-lot-match-farmer')?.checked;
  const selectedFarmerId = document.getElementById('bill-farmer-select')?.value;

  const pattiLotMap = {};
  state.bills.forEach(b => {
    if (b.lotNumber) pattiLotMap[b.lotNumber.toLowerCase()] = b.billNumber;
  });

  if (statusEl) {
    const activeCount = entries.filter(e => e.isActive).length;
    statusEl.innerHTML = found
      ? `Synced <strong>${entries.length}</strong> Stock Tracker lot(s) (${activeCount} active unsold). Click <strong>Select Lot</strong> to populate Patti.`
      : `No local Stock Tracker lots found yet. Click <strong>Open Live Stock Tracker ↗</strong> to open the Stock Tracker and click any product/lot, or click <strong>Sync Stock Lots</strong>.`;
  }

  const filtered = entries.filter(entry => {
    if (statusFilter === 'active' && !entry.isActive) return false;
    if (matchSelectedFarmer && selectedFarmerId) {
      const mFarmer = matchLedgerFarmerByName(entry.farmerName);
      if (!mFarmer || mFarmer.id !== selectedFarmerId) return false;
    }
    if (query) {
      const hay = `${entry.lotId} ${entry.farmerName} ${entry.commodityName} ${entry.shopName} ${entry.locationName} ${entry.status}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-10 px-4 text-center text-slate-400">
          ${found ? 'No Stock Tracker lots match your current filter. Uncheck "Match Selected Farmer Only" or switch status to "All Lots".' : 'No Stock Tracker data in this browser yet. Click "Open Live Stock Tracker ↗" above to browse & pick a lot, or enter Lot # manually.'}
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = filtered.map(entry => {
    const existingPattiNo = pattiLotMap[entry.lotId.toLowerCase()];
    const statusBadgeCls = entry.isSold
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : (entry.isWeighed ? 'bg-amber-100 text-amber-800 border-amber-200' : 'bg-slate-100 text-slate-700 border-slate-200');

    return `
      <tr class="hover:bg-indigo-50/40 transition">
        <td class="py-2.5 px-3 font-mono font-bold text-indigo-900">
          ${escapeHtml(entry.lotId)}
          ${existingPattiNo ? `<span class="block text-[10px] text-emerald-700 font-semibold mt-0.5">Patti: ${escapeHtml(existingPattiNo)}</span>` : ''}
        </td>
        <td class="py-2.5 px-3 font-semibold text-slate-900">
          ${escapeHtml(entry.farmerName)}
          ${entry.farmerVillage ? `<span class="block text-[10px] font-normal text-slate-500">${escapeHtml(entry.farmerVillage)}</span>` : ''}
        </td>
        <td class="py-2.5 px-3 font-medium text-slate-800">${escapeHtml(entry.commodityName)}</td>
        <td class="py-2.5 px-3 text-slate-600">
          <span class="font-semibold">${escapeHtml(entry.shopName)}</span>
          ${entry.locationName ? `<span class="block text-[10px] text-slate-400">${escapeHtml(entry.locationName)}</span>` : ''}
        </td>
        <td class="py-2.5 px-3 text-right font-mono">
          <span class="font-bold text-slate-900">${entry.bags} Bags</span>
          <span class="block text-[10px] text-slate-500">${entry.netQtyQntl} Qtl</span>
        </td>
        <td class="py-2.5 px-3">
          <span class="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBadgeCls}">${escapeHtml(entry.status)}</span>
        </td>
        <td class="py-2.5 px-3 text-right">
          <button type="button" onclick="selectGtcoStockLot('${escapeHtml(entry.uid)}')" class="px-3 py-1 text-[11px] font-bold rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white cursor-pointer">
            Select Lot
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function openExternalStockTrackerPicker() {
  const sep = GTCO_TRACKER_URL.includes('?') ? '&' : '?';
  const pickerUrl = `${GTCO_TRACKER_URL}${sep}pickFor=apmc-bills`;
  const popup = window.open(pickerUrl, 'gtcoStockPicker');
  if (popup) {
    try { popup.focus(); } catch (err) {}
    showToast('Opened GTCO Stock Tracker — click "Select for Bill" or "Sell" on any lot to bring its Lot # here.');
  } else {
    window.open(pickerUrl, '_blank');
  }
}

function handleGtcoBridgeMessage(msg) {
  if (!msg || typeof msg !== 'object') return;
  if (msg.msgId && msg.msgId === lastHandledGtcoBridgeMsgId) return;
  if (msg.msgId) lastHandledGtcoBridgeMsgId = msg.msgId;

  if (msg.snapshot && Array.isArray(msg.snapshot.inwardLots)) {
    try {
      localStorage.setItem(STOCK_TRACKER_STORAGE_KEY, JSON.stringify(msg.snapshot));
      updateSyncStatusBadge();
      populateGtcoLotDatalist();
      const pickerModal = document.getElementById('modal-gtco-lot-picker');
      if (pickerModal && !pickerModal.classList.contains('hidden')) {
        renderGtcoLotPickerList();
      }
    } catch (err) {}
  }

  if (msg.type === 'GTCO_SELECT_LOT' && msg.payload) {
    try { localStorage.removeItem(PENDING_BILL_HANDOFF_KEY); } catch (err) {}
    applyGtcoLotPayloadToPatti(msg.payload);
  }
}

function initGtcoStockBridge() {
  try {
    if (typeof BroadcastChannel !== 'undefined' && !gtcoBridgeChannel) {
      gtcoBridgeChannel = new BroadcastChannel(GTCO_BRIDGE_CHANNEL);
      gtcoBridgeChannel.onmessage = (evt) => handleGtcoBridgeMessage(evt.data);
    }
  } catch (err) {}

  window.addEventListener('message', (evt) => {
    if (evt && evt.data) handleGtcoBridgeMessage(evt.data);
  });

  window.addEventListener('storage', (evt) => {
    if (evt && GTCO_STOCK_STORAGE_KEYS.includes(evt.key)) {
      updateSyncStatusBadge();
      populateGtcoLotDatalist();
    }
    if (evt && evt.key === PENDING_BILL_HANDOFF_KEY && evt.newValue) {
      try {
        const handoff = JSON.parse(evt.newValue);
        localStorage.removeItem(PENDING_BILL_HANDOFF_KEY);
        applyGtcoLotPayloadToPatti(handoff);
      } catch (err) {}
    }
  });

  // Check if launched directly with URL handoff (?from=gtco&lotId=...)
  try {
    const params = new URLSearchParams(window.location.search || '');
    if (params.get('from') === 'gtco' && params.get('lotId')) {
      setTab('bills');
      applyGtcoLotPayloadToPatti({
        lotId: params.get('lotId') || '',
        farmerName: params.get('farmer') || '',
        commodityName: params.get('commodity') || '',
        bags: params.get('bags') || '',
        netQtyQntl: params.get('netQty') || '',
        weighedRatePerQtl: params.get('weighedRatePerQtl') || ''
      });
    }
  } catch (err) {}
}

function closeTopOpenModalOnEscape() {
  const modalOrder = [
    'modal-settle-advance-statement',
    'modal-gtco-lot-picker',
    'modal-bill-receipt',
    'modal-farmer-statement',
    'modal-link-patti',
    'modal-new-bill',
    'modal-record-advance',
    'modal-farmer-form'
  ];
  for (const id of modalOrder) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains('hidden')) {
      closeModal(id);
      return true;
    }
  }
  return false;
}

function appendAdvanceReasonNote(reasonText) {
  const input = document.getElementById('advance-notes');
  if (!input || !reasonText) return;
  const current = input.value.trim();
  if (!current) {
    input.value = reasonText;
  } else if (!current.toLowerCase().includes(reasonText.toLowerCase())) {
    input.value = `${current} — ${reasonText}`;
  }
  input.focus();
}

function editAdvanceNote(advanceId) {
  const adv = state.advances.find(a => a.id === advanceId);
  if (!adv) return;
  const nextNote = prompt(
    `Write reason / note for ${adv.farmerName} (${adv.advanceNumber} · ${formatINR(adv.originalAmount)}):\n(e.g. Medical help, Cultivation, Diesel, Electrical appliances)`,
    adv.notes || ''
  );
  if (nextNote === null) return;
  adv.notes = nextNote.trim();
  adv.notesEdited = true;
  adv.localEdited = true;
  saveState();
  renderActiveView();
  showToast(`Note updated for ${adv.advanceNumber}`);
}

// ==========================================
// PAISABHAI LIVE GTCO SYNC BRIDGE
// ==========================================

function extractGtcoFeedFromPaisabhaiStore(parsed) {
  if (!parsed || !Array.isArray(parsed.transactions)) return null;
  const particulars = (parsed.master && Array.isArray(parsed.master.particulars)) ? parsed.master.particulars : [];
  const categories = (parsed.master && Array.isArray(parsed.master.categories)) ? parsed.master.categories : [];
  const gtcoIds = new Set(
    particulars
      .filter(p => (p.name || '').trim().toUpperCase() === 'GTCO' || p.id === 'part_3')
      .map(p => p.id)
  );
  if (gtcoIds.size === 0) gtcoIds.add('part_3');

  const catMap = {};
  categories.forEach(c => { catMap[c.id] = (c.name || '').trim(); });

  const items = parsed.transactions
    .filter(tx => gtcoIds.has(tx.particularId))
    .map(tx => ({
      id: tx.id,
      date: tx.date || new Date().toISOString().split('T')[0],
      particularId: tx.particularId,
      particularName: 'GTCO',
      categoryId: tx.categoryId || '',
      categoryName: catMap[tx.categoryId] || 'GENERAL',
      personName: (tx.personName || '').trim(),
      amount: Number(tx.amount) || 0,
      paymentMode: tx.paymentMode || 'Cash',
      notes: (tx.notes || '').trim(),
      paidStatus: tx.paidStatus === 'Paid' ? 'Paid' : 'Unpaid',
      paidNote: (tx.paidNote || '').trim()
    }));

  return { updatedAt: Date.now(), source: 'Paisabhai', items };
}

function isLegacyExcelRecord(rec) {
  if (!rec || typeof rec !== 'object') return false;
  if (rec.sourceSheet === '2026 Ledger') return true;
  const id = String(rec.id || '');
  if (/^(ADV|BILL|EXP)-26-/i.test(id)) return true;
  const text = `${rec.notes || ''} ${rec.description || ''}`;
  return /\[2026 Ledger Row/i.test(text);
}

function dedupeByPaisabhaiTxId(list) {
  const seen = new Map();
  const out = [];
  list.forEach(item => {
    if (!item || !item.paisabhaiTxId) {
      out.push(item);
      return;
    }
    const key = String(item.paisabhaiTxId);
    if (!seen.has(key)) {
      seen.set(key, out.length);
      out.push(item);
    } else {
      const idx = seen.get(key);
      const prev = out[idx];
      const prevScore = (prev.localEdited ? 4 : 0) + (prev.notesEdited ? 2 : 0) + ((Number(prev.deductedAmount) || 0) > 0 ? 1 : 0);
      const currScore = (item.localEdited ? 4 : 0) + (item.notesEdited ? 2 : 0) + ((Number(item.deductedAmount) || 0) > 0 ? 1 : 0);
      if (currScore > prevScore) {
        out[idx] = item;
      }
    }
  });
  return out;
}

function purgeLegacyExcelAndDuplicates() {
  const advBefore = state.advances.length;
  const billBefore = state.bills.length;
  const expBefore = state.expenses.length;

  state.advances = dedupeByPaisabhaiTxId(state.advances.filter(a => !isLegacyExcelRecord(a)));
  state.bills = state.bills.filter(b => !isLegacyExcelRecord(b));
  state.expenses = dedupeByPaisabhaiTxId(state.expenses.filter(ex => !isLegacyExcelRecord(ex)));

  return (
    state.advances.length !== advBefore ||
    state.bills.length !== billBefore ||
    state.expenses.length !== expBefore
  );
}

function reconcilePaisabhaiFeedIntoState(feedItems, shouldRender = true) {
  if (!Array.isArray(feedItems)) return false;

  const activeAdvTxIds = new Set();
  const activeExpTxIds = new Set();
  const overheadKeywords = ['HAMALI', 'DUKAN', 'MAINTAIN', 'MAINTEN', 'RENT', 'INSHURANCE', 'INSURANCE', 'PHONE', 'SALARY', 'PATTI', 'BARDAN', 'GUTGI', 'DANA & TEMPLE', 'ELECTRICITY', 'LIGHT'];
  const advanceKeywords = ['ADVANCE', 'FERTILIZER', 'DAP', 'MEDICINE', 'PESTICIDE', 'SEED', 'LOAN', 'MACHINE', 'KULI', 'AGRICULTURE'];
  let changed = purgeLegacyExcelAndDuplicates();

  feedItems.forEach(item => {
    if (!item || !item.id) return;
    const catUpper = (item.categoryName || '').toUpperCase();
    const person = (item.personName || '').trim();
    const hasPerson = Boolean(person && person !== '-' && person.toUpperCase() !== 'N/A');
    const isOverhead = overheadKeywords.some(kw => catUpper.includes(kw));
    const isAdvance = advanceKeywords.some(kw => catUpper.includes(kw)) || (hasPerson && !isOverhead);
    const txDate = item.date || new Date().toISOString().split('T')[0];
    const txYear = txDate.split('-')[0] || String(new Date().getFullYear());
    const amt = Number(item.amount) || 0;
    const baseNote = item.notes && item.notes !== '-'
      ? `${item.notes} (${item.categoryName || 'GTCO'} · ${item.paymentMode || 'Cash'})`
      : `${item.categoryName || 'GTCO'} via ${item.paymentMode || 'Cash'}`;
    const noteText = item.paidStatus === 'Paid' && item.paidNote
      ? `${baseNote} [${item.paidNote}]`
      : baseNote;

    if (isAdvance && hasPerson) {
      activeAdvTxIds.add(item.id);
      let farmer = state.farmers.find(f => (f.name || '').trim().toLowerCase() === person.toLowerCase());
      if (!farmer) {
        farmer = {
          id: 'FARMER-PB-' + Math.abs(person.split('').reduce((acc, ch) => (acc << 5) - acc + ch.charCodeAt(0), 0)),
          name: person,
          phone: '',
          village: 'Neelahalli Mandi',
          notes: 'Synced from Paisabhai GTCO',
          createdAt: new Date().toISOString()
        };
        state.farmers.push(farmer);
        changed = true;
      }

      const purpose = (catUpper.includes('FERTILIZER') || catUpper.includes('DAP') || catUpper.includes('MEDICINE') || catUpper.includes('PESTICIDE'))
        ? 'Fertilizer & Pesticide'
        : catUpper.includes('SEED')
          ? 'Seeds'
          : (catUpper.includes('MACHINE') || catUpper.includes('KULI'))
            ? 'Harvesting'
            : catUpper.includes('LOAN')
              ? 'Loan Advance'
              : 'Cultivation';

      const existingAdv = state.advances.find(a => a.paisabhaiTxId === item.id || a.id === `ADV-PB-${item.id}`);
      const isPbPaid = item.paidStatus === 'Paid';
      const pbStatusVal = item.paidStatus === 'Paid' ? 'Paid' : 'Unpaid';
      if (!existingAdv) {
        state.advances.push({
          id: `ADV-PB-${item.id}`,
          advanceNumber: `PB-${String(item.id).replace(/^tx_hist_|^tx_/, '')}`,
          farmerId: farmer.id,
          farmerName: farmer.name,
          date: txDate,
          year: txYear,
          originalAmount: amt,
          deductedAmount: isPbPaid ? amt : 0,
          unpaidBalance: isPbPaid ? 0 : amt,
          purpose: purpose,
          notes: noteText,
          sourceSheet: 'Paisabhai',
          status: isPbPaid ? 'PAID' : 'UNPAID',
          settlementMethod: isPbPaid ? 'paisabhai' : undefined,
          settledBillNo: isPbPaid ? (item.paidNote || 'Marked Paid in Paisabhai') : undefined,
          paisabhaiPaidStatus: pbStatusVal,
          deductionHistory: [],
          paisabhaiTxId: item.id
        });
        changed = true;
      } else {
        const statusChangedInPb = existingAdv.paisabhaiPaidStatus !== undefined && existingAdv.paisabhaiPaidStatus !== pbStatusVal;
        const firstSyncPaid = existingAdv.paisabhaiPaidStatus === undefined && isPbPaid && !existingAdv.localEdited;
        if (!existingAdv.localEdited || statusChangedInPb || firstSyncPaid) {
          let nextDeducted = Number(existingAdv.deductedAmount) || 0;
          let nextMethod = existingAdv.settlementMethod;
          let nextBillNo = existingAdv.settledBillNo;
          if (isPbPaid && (statusChangedInPb || firstSyncPaid || !existingAdv.localEdited)) {
            nextDeducted = amt;
            nextMethod = existingAdv.settlementMethod || 'paisabhai';
            nextBillNo = existingAdv.settledBillNo || item.paidNote || 'Marked Paid in Paisabhai';
          } else if (!isPbPaid && statusChangedInPb) {
            nextDeducted = 0;
            nextMethod = undefined;
            nextBillNo = undefined;
          }
          const nextUnpaid = Math.max(0, Math.round((amt - nextDeducted) * 100) / 100);
          const nextStatus = nextUnpaid === 0 && amt > 0 ? 'PAID' : (nextDeducted > 0 ? 'PARTIALLY PAID' : 'UNPAID');
          const nextNote = existingAdv.notesEdited ? existingAdv.notes : noteText;
          if (
            existingAdv.originalAmount !== amt ||
            existingAdv.date !== txDate ||
            existingAdv.farmerName !== farmer.name ||
            existingAdv.notes !== nextNote ||
            existingAdv.deductedAmount !== nextDeducted ||
            existingAdv.status !== nextStatus ||
            existingAdv.paisabhaiPaidStatus !== pbStatusVal
          ) {
            existingAdv.farmerId = farmer.id;
            existingAdv.farmerName = farmer.name;
            existingAdv.date = txDate;
            existingAdv.year = txYear;
            existingAdv.originalAmount = amt;
            existingAdv.deductedAmount = nextDeducted;
            existingAdv.unpaidBalance = nextUnpaid;
            existingAdv.status = nextStatus;
            existingAdv.paisabhaiPaidStatus = pbStatusVal;
            if (nextMethod) existingAdv.settlementMethod = nextMethod;
            else delete existingAdv.settlementMethod;
            if (nextBillNo) existingAdv.settledBillNo = nextBillNo;
            else delete existingAdv.settledBillNo;
            existingAdv.notes = nextNote;
            changed = true;
          }
        }
      }
    } else {
      activeExpTxIds.add(item.id);
      const expId = `EXP-PB-${item.id}`;
      const party = hasPerson ? person : 'GTCO Mandi Expense';
      const cat = item.categoryName || 'Mandi Expenses';
      const existingExp = state.expenses.find(ex => ex.paisabhaiTxId === item.id || ex.id === expId);
      if (!existingExp) {
        state.expenses.push({
          id: expId,
          date: txDate,
          year: txYear,
          category: cat,
          partyName: party,
          amount: amt,
          notes: noteText,
          sourceSheet: 'Paisabhai',
          paisabhaiTxId: item.id
        });
        changed = true;
      } else if (
        existingExp.date !== txDate ||
        existingExp.category !== cat ||
        existingExp.partyName !== party ||
        existingExp.amount !== amt ||
        existingExp.notes !== noteText
      ) {
        existingExp.date = txDate;
        existingExp.year = txYear;
        existingExp.category = cat;
        existingExp.partyName = party;
        existingExp.amount = amt;
        existingExp.notes = noteText;
        changed = true;
      }
    }
  });

  const beforeAdvLen = state.advances.length;
  state.advances = state.advances.filter(a => {
    if (!a.paisabhaiTxId) return true;
    if (activeAdvTxIds.has(a.paisabhaiTxId)) return true;
    return (Number(a.deductedAmount) || 0) > 0 || a.status === 'PAID';
  });
  if (state.advances.length !== beforeAdvLen) changed = true;

  const beforeExpLen = state.expenses.length;
  state.expenses = state.expenses.filter(ex => !ex.paisabhaiTxId || activeExpTxIds.has(ex.paisabhaiTxId));
  if (state.expenses.length !== beforeExpLen) changed = true;

  if (changed) {
    saveState();
    updateSyncStatusBadge();
    if (shouldRender) {
      renderActiveView();
      const stmtModal = document.getElementById('modal-farmer-statement');
      if (activeStatementFarmerId && stmtModal && !stmtModal.classList.contains('hidden')) {
        viewFarmerStatement(activeStatementFarmerId);
      }
    }
  }
  return changed;
}

function syncFromPaisabhaiLocal(silent = true) {
  try {
    let feed = null;
    const rawFeed = localStorage.getItem(PAISABHAI_FEED_KEY);
    if (rawFeed) {
      const parsedFeed = JSON.parse(rawFeed);
      if (parsedFeed && Array.isArray(parsedFeed.items)) {
        feed = parsedFeed;
      }
    }
    if (!feed) {
      const rawStore = localStorage.getItem(PAISABHAI_STORAGE_KEY) || localStorage.getItem('paisabhai_ledger_store_v3');
      if (rawStore) {
        feed = extractGtcoFeedFromPaisabhaiStore(JSON.parse(rawStore));
      }
    }
    if (feed && Array.isArray(feed.items)) {
      const changed = reconcilePaisabhaiFeedIntoState(feed.items, !silent);
      if (changed && !silent) {
        showToast('Synced latest GTCO entries from Paisabhai.');
      }
      return changed;
    }
  } catch (e) {
    console.warn('Paisabhai local sync error:', e);
  }
  return false;
}

async function syncFromPaisabhaiCloud(silent = true) {
  if (typeof fetch !== 'function') return false;
  if (typeof window === 'undefined' || !/^https?:/i.test(window.location.protocol) || /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname || '')) {
    return false;
  }
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 5000) : null;
    const resp = await fetch(PAISABHAI_FIREBASE_URL, controller ? { signal: controller.signal } : {});
    if (timer) clearTimeout(timer);
    if (!resp.ok) return false;
    const remoteFeed = await resp.json();
    if (remoteFeed && Array.isArray(remoteFeed.items)) {
      try {
        const localFeedRaw = localStorage.getItem(PAISABHAI_FEED_KEY);
        const localUpdatedAt = localFeedRaw ? (Number(JSON.parse(localFeedRaw).updatedAt) || 0) : 0;
        if (!localFeedRaw || (Number(remoteFeed.updatedAt) || 0) >= localUpdatedAt) {
          localStorage.setItem(PAISABHAI_FEED_KEY, JSON.stringify(remoteFeed));
        }
      } catch (e) { /* ignore */ }
      const changed = reconcilePaisabhaiFeedIntoState(remoteFeed.items, true);
      updateSyncStatusBadge();
      if (changed && !silent) {
        showToast('Live GTCO entries synced from Paisabhai Cloud.');
      }
      return changed;
    }
  } catch (e) { /* ignore network errors */ }
  return false;
}

function initPaisabhaiLiveBridge() {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(PAISABHAI_SYNC_CHANNEL);
      ch.onmessage = (event) => {
        const msg = event && event.data;
        if (msg && msg.type === 'PAISABHAI_GTCO_SYNC' && msg.payload && Array.isArray(msg.payload.items)) {
          const changed = reconcilePaisabhaiFeedIntoState(msg.payload.items, true);
          if (changed) showToast('Live GTCO entry synced from Paisabhai!');
        }
      };
    }
  } catch (e) { /* ignore */ }

  window.addEventListener('storage', (e) => {
    if (e.key === PAISABHAI_FEED_KEY || e.key === PAISABHAI_STORAGE_KEY || e.key === 'paisabhai_ledger_store_v3') {
      const changed = syncFromPaisabhaiLocal(false);
      if (changed) renderActiveView();
    } else if (e.key === STORAGE_KEY && e.newValue) {
      loadState();
      renderActiveView();
    }
  });

  window.addEventListener('focus', () => {
    syncFromPaisabhaiLocal(true);
    syncFromPaisabhaiCloud(true);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncFromPaisabhaiLocal(true);
      syncFromPaisabhaiCloud(true);
    }
  });

  syncFromPaisabhaiCloud(true);
  setInterval(() => {
    if (document.visibilityState === 'visible') {
      syncFromPaisabhaiCloud(true);
    }
  }, 15000);
}

// ==========================================
// INITIALIZATION & EVENT LISTENERS
// ==========================================

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  populateCommodityDropdowns();
  populateAdvancePurposeDropdowns();
  populateExpenseCategoryDropdowns();
  populateGtcoLotDatalist();
  initGtcoStockBridge();
  initPaisabhaiLiveBridge();
  setTab('dashboard');

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeTopOpenModalOnEscape();
    }
  });

  const today = new Date().toISOString().split('T')[0];
  const advDate = document.getElementById('advance-date');
  if (advDate) advDate.value = today;
  const billDate = document.getElementById('bill-date');
  if (billDate) billDate.value = today;

  // Filter change listeners
  const filterAdvFarmer = document.getElementById('filter-advance-farmer');
  if (filterAdvFarmer) filterAdvFarmer.addEventListener('change', (e) => {
    state.filters.advanceFarmer = e.target.value;
    state.pagination.advancePage = 1;
    renderAdvancesLedger();
  });

  const filterAdvPurpose = document.getElementById('filter-advance-purpose');
  if (filterAdvPurpose) filterAdvPurpose.addEventListener('change', (e) => {
    state.filters.advancePurpose = e.target.value;
    state.pagination.advancePage = 1;
    renderAdvancesLedger();
  });

  const filterAdvStatus = document.getElementById('filter-advance-status');
  if (filterAdvStatus) filterAdvStatus.addEventListener('change', (e) => {
    state.filters.advanceStatus = e.target.value;
    state.pagination.advancePage = 1;
    renderAdvancesLedger();
  });

  const filterAdvSearch = document.getElementById('filter-advance-search');
  if (filterAdvSearch) filterAdvSearch.addEventListener('input', (e) => {
    state.filters.advanceSearch = e.target.value;
    state.pagination.advancePage = 1;
    renderAdvancesLedger();
  });

  const filterBillFarmer = document.getElementById('filter-bill-farmer');
  if (filterBillFarmer) filterBillFarmer.addEventListener('change', (e) => {
    state.filters.billFarmer = e.target.value;
    state.pagination.billPage = 1;
    renderBillsLedger();
  });

  const filterBillComm = document.getElementById('filter-bill-commodity');
  if (filterBillComm) filterBillComm.addEventListener('change', (e) => {
    state.filters.billCommodity = e.target.value;
    state.pagination.billPage = 1;
    renderBillsLedger();
  });

  const filterBillSearch = document.getElementById('filter-bill-search');
  if (filterBillSearch) filterBillSearch.addEventListener('input', (e) => {
    state.filters.billSearch = e.target.value;
    state.pagination.billPage = 1;
    renderBillsLedger();
  });

  const filterFarmerSearch = document.getElementById('filter-farmer-search');
  if (filterFarmerSearch) filterFarmerSearch.addEventListener('input', (e) => {
    state.filters.farmerSearch = e.target.value;
    state.pagination.farmerPage = 1;
    renderFarmersDirectory();
  });

  // URL query parameter deep linking: ?farmer=...
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const farmerParam = urlParams.get('farmer');
    if (farmerParam) {
      const match = state.farmers.find(f => f.name.toLowerCase() === farmerParam.toLowerCase() || f.id.toLowerCase() === farmerParam.toLowerCase());
      if (match) {
        state.filters.advanceFarmer = match.id;
        state.filters.billFarmer = match.id;
        setTab('advances');
        showToast(`Filtered for farmer: ${match.name}`);
      }
    }
  } catch (e) {
    console.warn('URL param error:', e);
  }
});
