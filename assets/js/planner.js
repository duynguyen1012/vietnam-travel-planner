/**
 * Main controller for planner.html: coordinates state, Chart.js KPIs,
 * Splitwise group debt settlement, templates, and modal/toast UX.
 */

import {
  CATEGORY_LABELS,
  CURRENCY_CONFIG,
  escapeHtml,
  validatePlanInput,
  filterAndSortPlans,
  computePlannerKpis,
  evaluateBudgetCap,
  serializePlansBackup,
  parseAndValidatePlansJson,
  buildPlansCsv,
  getDefaultDemoPlans,
  computeGroupBudgetSplit,
  encodeShareableTrip,
  decodeShareableTrip,
  CURATED_TEMPLATES_META,
  getCuratedTemplatePlans,
  formatMoney,
  parseMemberRoster,
  computeDebtSettlements,
  formatItineraryShareText,
  DESTINATION_LABELS,
  DESTINATION_CATALOG,
  buildVietQrSettlement,
  estimateVietnamTransitLeg,
  autoFixTransitSchedule,
} from './planner-core.mjs';
import { triggerFileDownload, copyClipboardText } from './planner/io-handlers.js';
import { renderItineraryList } from './planner/list-renderer.js';
import { renderRouteMapView, renderSmartPackingView } from './planner/route-and-packing.js';

const STORAGE_KEY = 'travelPlans';
const SEEDED_FLAG_KEY = 'travelPlansDemoSeeded_v2';
const BUDGET_CAP_KEY = 'travelBudgetCapVnd';
const VIEW_MODE_KEY = 'travelPlannerViewMode';
const MEMBERS_KEY = 'travelSplitMembers';
const MEMBER_NAMES_KEY = 'travelSplitMemberNames';
const BUFFER_PCT_KEY = 'travelSplitBufferPct';
const PACKED_IDS_KEY = 'travelPackedIds';
const CURRENCY_KEY = 'travelDisplayCurrency';
const VIETQR_BANK_KEY = 'travelVietQrBank';
const VIETQR_ACC_KEY = 'travelVietQrAccNo';
const VIETQR_NAME_KEY = 'travelVietQrAccName';
const DEFAULT_BUDGET_CAP_VND = 10_000_000;

let progressChart = null;
let budgetChart = null;
let undoSnapshot = null;
let activeVietQrCopyText = '';
const weatherByDest = Object.fromEntries(
  Object.entries(DESTINATION_CATALOG).map(([slug, meta]) => [slug, { ...meta.fallbackWeather }])
);

function readIntSetting(key, min, max, fallback) {
  const raw = localStorage.getItem(key);
  if (raw === null || raw === '') return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function loadInitialPlans() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((p, idx) => ({
          id: p.id || `legacy_${idx}_${Date.now()}`,
          destination: p.destination || 'other',
          category: p.category || 'sightseeing',
          estimatedCost: Number(p.estimatedCost ?? p.cost ?? 0) || 0,
          paidBy: p.paidBy || 'Thành viên 1',
          ...p,
        }));
      }
    }
    if (!localStorage.getItem(SEEDED_FLAG_KEY)) {
      const demo = getDefaultDemoPlans();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(demo));
      localStorage.setItem(SEEDED_FLAG_KEY, 'true');
      return demo;
    }
  } catch (_) {}
  return [];
}

let plans = loadInitialPlans();
let viewMode = localStorage.getItem(VIEW_MODE_KEY) === 'timeline' ? 'timeline' : 'list';
let packedIds = new Set();
try {
  const rawPacked = JSON.parse(localStorage.getItem(PACKED_IDS_KEY) || '[]');
  if (Array.isArray(rawPacked)) packedIds = new Set(rawPacked.map(String));
} catch (_) {}

const el = (id) => document.getElementById(id);
const planForm = el('plan-form');
const planList = el('plan-list');
const emptyMsg = el('empty-msg');
const filterStatus = el('filter-status');
const filterDestination = el('filter-destination');
const sortBySelect = el('sort-by');
const searchInput = el('search-keyword');
const currencySelect = el('currency-select');
const btnShareTrip = el('btn-share-trip');
const btnCopyZalo = el('btn-copy-zalo');
const btnClearAll = el('btn-clear-all');
const btnSeedDemo = el('btn-seed-demo');
const btnExportCsv = el('btn-export-csv');
const btnExportJson = el('btn-export-json');
const btnImportJson = el('btn-import-json');
const jsonImportInput = el('json-import-input');
const btnPrintItinerary = el('btn-print-itinerary');
const btnCancelEdit = el('btn-cancel-edit');
const editingIdInput = el('editing-id');
const formHeading = el('form-heading');
const btnSubmitPlan = el('btn-submit-plan');
const paidBySelect = el('plan-paid-by');
const budgetCapInput = el('budget-cap-input');
const budgetCapStatus = el('budget-cap-status');
const budgetCapDetail = el('budget-cap-detail');
const budgetProgressFill = el('budget-progress-fill');
const splitMembersInput = el('split-members-input');
const splitBufferInput = el('split-buffer-input');
const memberNamesInput = el('member-names-input');
const splitPerPersonEl = el('split-per-person');
const splitContingencyDetailEl = el('split-contingency-detail');
const settlementSummaryEl = el('settlement-summary');
const vietqrConfigBarEl = el('vietqr-config-bar');
const vietqrBankSelect = el('vietqr-bank-select');
const vietqrAccountNoInput = el('vietqr-account-no');
const vietqrAccountNameInput = el('vietqr-account-name');
const vietqrModal = el('vietqr-modal');
const btnCopyVietQrInfo = el('btn-copy-vietqr-info');
const btnCloseVietQrModal = el('btn-close-vietqr-modal');
const participantsPickerGroupEl = el('participants-picker-group');
const participantsChipsEl = el('plan-participants-chips');
const btnSelectAllParticipants = el('btn-select-all-participants');
const feasibilityPanelEl = el('feasibility-advisor-panel');
const conflictBanner = el('conflict-banner');
const viewListBtn = el('view-list-btn');
const viewTimelineBtn = el('view-timeline-btn');
const confirmClearModal = el('confirm-clear-modal');
const btnCancelClearModal = el('btn-cancel-clear-modal');
const btnConfirmClearModal = el('btn-confirm-clear-modal');
const routeSummaryEl = el('route-summary-text');
const routeLegsEl = el('route-legs-list');
const packingContainerEl = el('packing-checklist');
const packingProgressEl = el('packing-progress-pill');
const btnResetPacking = el('btn-reset-packing');

const rawCurrency = (localStorage.getItem(CURRENCY_KEY) || 'VND').toUpperCase();
let activeCurrency = CURRENCY_CONFIG[rawCurrency] ? rawCurrency : 'VND';
if (currencySelect) currencySelect.value = activeCurrency;

let budgetCapVnd = readIntSetting(BUDGET_CAP_KEY, 0, 10_000_000_000, DEFAULT_BUDGET_CAP_VND);
if (budgetCapInput) budgetCapInput.value = String(budgetCapVnd);

let memberCount = readIntSetting(MEMBERS_KEY, 1, 50, 1);
if (splitMembersInput) splitMembersInput.value = String(memberCount);

let memberNamesText = localStorage.getItem(MEMBER_NAMES_KEY) || '';
if (memberNamesInput) memberNamesInput.value = memberNamesText;

let contingencyPct = readIntSetting(BUFFER_PCT_KEY, 0, 50, 10);
if (splitBufferInput) splitBufferInput.value = String(contingencyPct);

if (vietqrBankSelect) vietqrBankSelect.value = localStorage.getItem(VIETQR_BANK_KEY) || 'VCB';
if (vietqrAccountNoInput) vietqrAccountNoInput.value = localStorage.getItem(VIETQR_ACC_KEY) || '';
if (vietqrAccountNameInput) vietqrAccountNameInput.value = localStorage.getItem(VIETQR_NAME_KEY) || '';

function fmtMoney(amountVnd) {
  return formatMoney(amountVnd, activeCurrency);
}

function saveToLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
}

function renderParticipantPickerChips(selectedSubset = null) {
  if (!participantsPickerGroupEl || !participantsChipsEl) return;
  if (memberCount <= 1) {
    participantsPickerGroupEl.style.display = 'none';
    participantsChipsEl.innerHTML = '';
    return;
  }
  participantsPickerGroupEl.style.display = 'block';
  const roster = parseMemberRoster(memberCount, memberNamesText);
  const subsetSet =
    Array.isArray(selectedSubset) && selectedSubset.length > 0 ? new Set(selectedSubset) : null;
  participantsChipsEl.innerHTML = roster
    .map((name) => {
      const isChecked = subsetSet ? subsetSet.has(name) : true;
      return `<label class="participant-chip-label"><input type="checkbox" name="plan-participant" value="${escapeHtml(name)}" ${isChecked ? 'checked' : ''}> <span>${escapeHtml(name)}</span></label>`;
    })
    .join('');
}

function readSelectedParticipantsFromForm() {
  if (memberCount <= 1 || !participantsChipsEl) return [];
  const roster = parseMemberRoster(memberCount, memberNamesText);
  const checked = [...participantsChipsEl.querySelectorAll('input[name="plan-participant"]:checked')].map(
    (cb) => cb.value
  );
  if (checked.length === 0) return null;
  if (checked.length >= roster.length) return [];
  return checked;
}

function syncPayerDropdownOptions(selectedParticipants = null) {
  if (vietqrConfigBarEl) {
    vietqrConfigBarEl.style.display = memberCount > 1 ? 'flex' : 'none';
  }
  if (paidBySelect) {
    const previousValue = paidBySelect.value;
    const roster = parseMemberRoster(memberCount, memberNamesText);
    paidBySelect.innerHTML = roster
      .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
      .join('');
    if (roster.includes(previousValue)) paidBySelect.value = previousValue;
  }
  renderParticipantPickerChips(selectedParticipants);
}
syncPayerDropdownOptions();

function syncViewToggleButtons() {
  viewListBtn?.classList.toggle('active', viewMode === 'list');
  viewTimelineBtn?.classList.toggle('active', viewMode === 'timeline');
}
syncViewToggleButtons();

let toastTimer = null;
function showToast(msg, { isError = false, withUndo = false } = {}) {
  const banner = el('toast-banner');
  if (!banner) return;
  banner.style.background = isError ? '#991b1b' : '#0a5c36';
  banner.innerHTML = `<span>${escapeHtml(msg)}</span>${
    withUndo ? `<button type="button" id="btn-undo-action" class="toast-undo-btn">↩ Hoàn tác</button>` : ''
  }`;
  banner.classList.add('show');
  if (withUndo) el('btn-undo-action')?.addEventListener('click', performUndo);
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => banner.classList.remove('show'), withUndo ? 6000 : 3200);
}

function performUndo() {
  if (!undoSnapshot) return;
  plans = undoSnapshot.previousPlans;
  if (Number.isFinite(undoSnapshot.previousCap)) {
    budgetCapVnd = undoSnapshot.previousCap;
    if (budgetCapInput) budgetCapInput.value = String(budgetCapVnd);
    localStorage.setItem(BUDGET_CAP_KEY, String(budgetCapVnd));
  }
  undoSnapshot = null;
  saveToLocal();
  refreshAllViews();
  showToast('↩ Đã hoàn tác khôi phục lịch trình!');
}

function getCurrentFilteredPlans() {
  return filterAndSortPlans(plans, {
    status: filterStatus?.value || 'all',
    destination: filterDestination?.value || 'all',
    keyword: searchInput?.value || '',
    sortBy: sortBySelect?.value || 'date_asc',
  });
}

function updateGroupSplitAndSettlements(baseTotalVnd) {
  const split = computeGroupBudgetSplit(baseTotalVnd, memberCount, contingencyPct);
  if (splitPerPersonEl) splitPerPersonEl.textContent = `${fmtMoney(split.perPersonVnd)} / người`;
  if (splitContingencyDetailEl) {
    splitContingencyDetailEl.textContent =
      `Tổng kèm +${split.contingencyPct}% dự phòng (${fmtMoney(split.contingencyVnd)}): ${fmtMoney(split.grandTotalVnd)} ÷ ${split.memberCount} người`;
  }
  if (!settlementSummaryEl) return;

  if (split.memberCount <= 1) {
    settlementSummaryEl.innerHTML = `<span style="font-size:0.84rem;color:var(--text-muted);"><i class="fas fa-handshake" style="color:var(--accent);"></i> Chế độ đi nhóm: Tăng <strong>Số người đi &ge; 2</strong> &amp; chọn <em>Người chi trả trước</em> cho từng mục để hệ thống tự tính bù trừ công nợ.</span>`;
    return;
  }

  const settle = computeDebtSettlements(plans, memberCount, memberNamesText);
  if (settle.totalVnd === 0) {
    settlementSummaryEl.innerHTML = `<span style="font-size:0.84rem;color:var(--text-muted);">Chưa có khoản chi phí nào để tất toán nhóm.</span>`;
    return;
  }

  const pillsHtml =
    settle.transfers.length === 0
      ? `<span class="settlement-pill">✅ Cả nhóm đã chia đều vừa khít — không ai nợ ai!</span>`
      : settle.transfers
          .map(
            (t) =>
              `<span class="settlement-pill">💸 ${escapeHtml(t.from)} &rarr; ${escapeHtml(t.to)}: <strong>${escapeHtml(fmtMoney(t.amountVnd))}</strong> <button type="button" class="vietqr-btn-mini" data-vietqr-from="${escapeHtml(t.from)}" data-vietqr-to="${escapeHtml(t.to)}" data-vietqr-amount="${t.amountVnd}" title="Tạo mã QR ngân hàng chuyển khoản chính xác số tiền này"><i class="fas fa-qrcode"></i> VietQR</button></span>`
          )
          .join('');

  settlementSummaryEl.innerHTML = `
    <div style="font-size:0.85rem;font-weight:700;color:var(--secondary);margin-bottom:4px;">
      <i class="fas fa-balance-scale" style="color:#0284c7;"></i> Bảng Bù Trừ Công Nợ Cuối Chuyến (Tối thiểu giao dịch):
    </div>
    <div>${pillsHtml}</div>
  `;
}

function updateStatsAndCharts() {
  const kpi = computePlannerKpis(plans);

  el('total-count').textContent = String(kpi.totalCount);
  el('done-count').textContent = String(kpi.doneCount);
  el('pending-count').textContent = String(kpi.pendingCount);
  el('percent-done').textContent = `${kpi.completionPct}%`;
  el('kpi-total-budget').textContent = fmtMoney(kpi.totalBudgetVnd);
  el('kpi-done-budget').textContent = fmtMoney(kpi.completedBudgetVnd);
  el('kpi-rem-budget').textContent = fmtMoney(kpi.remainingBudgetVnd);

  const capEval = evaluateBudgetCap(kpi.totalBudgetVnd, budgetCapVnd);
  if (budgetCapStatus && budgetCapDetail && budgetProgressFill) {
    budgetCapStatus.className = `budget-status-pill ${capEval.status}`;
    budgetCapStatus.textContent = capEval.label;
    budgetProgressFill.className = `budget-progress-fill ${capEval.status}`;
    budgetProgressFill.style.width = `${capEval.barWidthPct}%`;

    if (capEval.status === 'unconfigured') {
      budgetCapDetail.textContent = `Tổng dự kiến: ${fmtMoney(capEval.totalBudgetVnd)} (Nhập hạn mức > 0đ để bật cảnh báo trần).`;
    } else if (capEval.status === 'over_budget') {
      budgetCapDetail.textContent = `Đã dùng ${capEval.usagePct}% hạn mức (${fmtMoney(capEval.totalBudgetVnd)} / ${fmtMoney(capEval.budgetCapVnd)}) — Vượt trần +${fmtMoney(capEval.overBudgetVnd)}!`;
    } else {
      budgetCapDetail.textContent = `Đã phân bổ ${capEval.usagePct}% hạn mức (${fmtMoney(capEval.totalBudgetVnd)} / ${fmtMoney(capEval.budgetCapVnd)}) • Dư địa còn: ${fmtMoney(capEval.remainingCapVnd)}.`;
    }
  }

  updateGroupSplitAndSettlements(kpi.totalBudgetVnd);
  if (typeof Chart === 'undefined') return;

  const isDark = document.body.classList.contains('dark-mode');
  const tickColor = isDark ? '#cbd5e1' : '#475569';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.22)';

  const progressCanvas = el('myChart');
  if (progressCanvas) {
    const labels = kpi.totalCount === 0 ? ['Đã đi', 'Chưa có kế hoạch'] : ['Đã hoàn thành', 'Chưa đi'];
    const chartData = kpi.totalCount === 0 ? [0, 1] : [kpi.doneCount, kpi.pendingCount];
    const colors = kpi.totalCount === 0 ? ['#10b981', '#e2e8f0'] : ['#10b981', '#f59e0b'];

    if (progressChart && progressChart.canvas !== progressCanvas) {
      progressChart.destroy();
      progressChart = null;
    }
    if (progressChart) {
      progressChart.data.labels = labels;
      progressChart.data.datasets[0].data = chartData;
      progressChart.data.datasets[0].backgroundColor = colors;
      progressChart.options.plugins.legend.labels.color = tickColor;
      progressChart.update();
    } else {
      progressChart = new Chart(progressCanvas, {
        type: 'doughnut',
        data: {
          labels,
          datasets: [{ data: chartData, backgroundColor: colors, borderWidth: 2, borderColor: '#ffffff', cutout: '64%' }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 420 },
          plugins: { legend: { position: 'right', labels: { boxWidth: 14, padding: 14, color: tickColor } } },
        },
      });
    }
  }

  const budgetCanvas = el('budgetChart');
  if (budgetCanvas) {
    const catKeys = Object.keys(CATEGORY_LABELS);
    const barValues = catKeys.map((k) => kpi.costByCategory[k] || 0);

    if (budgetChart && budgetChart.canvas !== budgetCanvas) {
      budgetChart.destroy();
      budgetChart = null;
    }
    if (budgetChart) {
      budgetChart.data.datasets[0].data = barValues;
      budgetChart.options.scales.x.ticks.color = tickColor;
      budgetChart.options.scales.y.ticks.color = tickColor;
      budgetChart.options.scales.y.grid.color = gridColor;
      budgetChart.update();
    } else {
      budgetChart = new Chart(budgetCanvas, {
        type: 'bar',
        data: {
          labels: catKeys.map((k) => CATEGORY_LABELS[k]),
          datasets: [
            {
              label: 'Ngân sách dự kiến (VNĐ)',
              data: barValues,
              backgroundColor: ['#0ea5e9', '#f59e0b', '#6366f1', '#14b8a6', '#10b981'],
              borderRadius: 8,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: { duration: 420 },
          plugins: { legend: { display: false } },
          scales: {
            x: { ticks: { color: tickColor }, grid: { display: false } },
            y: {
              beginAtZero: true,
              grid: { color: gridColor },
              ticks: {
                color: tickColor,
                callback: (v) => (Number(v) >= 1_000_000 ? `${(Number(v) / 1_000_000).toFixed(1)}M` : `${Number(v) / 1000}k`),
              },
            },
          },
        },
      });
    }
  }
}

function renderListOnly() {
  const roster = parseMemberRoster(memberCount, memberNamesText);
  renderItineraryList({
    allPlans: plans,
    filteredPlans: getCurrentFilteredPlans(),
    viewMode,
    memberCount,
    roster,
    weatherByDest,
    formatCurrency: fmtMoney,
    planListEl: planList,
    emptyMsgEl: emptyMsg,
    conflictBannerEl: conflictBanner,
    feasibilityPanelEl,
  });
}

function refreshAllViews() {
  renderListOnly();
  updateStatsAndCharts();
  renderRouteMapView({
    plans,
    memberCount,
    formatCurrency: fmtMoney,
    routeSummaryEl,
    routeLegsEl,
    mapEl: el('planner-route-map'),
  });
  renderSmartPackingView({ plans, packedIds, packingContainerEl, packingProgressEl });
}

function setDefaultTomorrowDatetime() {
  const dl = el('deadline');
  if (dl && !dl.value) {
    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
    tomorrow.setMinutes(0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    dl.value = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T09:00`;
  }
}

function resetEditMode() {
  editingIdInput.value = '';
  formHeading.textContent = '+ Thêm Hoạt Động Mới';
  btnSubmitPlan.textContent = 'Thêm vào lịch trình';
  btnCancelEdit.style.display = 'none';
  planForm.reset();
  syncPayerDropdownOptions();
  setDefaultTomorrowDatetime();
}

function applyTemplateByKey(templateKey, announce = true) {
  const tpl = getCuratedTemplatePlans(templateKey);
  const meta = CURATED_TEMPLATES_META[templateKey];
  undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })), previousCap: budgetCapVnd };
  plans = tpl.plans;
  budgetCapVnd = tpl.budgetCapVnd;
  if (budgetCapInput) budgetCapInput.value = String(budgetCapVnd);
  localStorage.setItem(BUDGET_CAP_KEY, String(budgetCapVnd));
  saveToLocal();
  if (announce) showToast(`✨ Đã áp dụng lịch trình mẫu ${meta?.name || templateKey}!`, { withUndo: true });
}

function applyUrlParamsIfPresent() {
  const params = new URLSearchParams(window.location.search);
  const shareToken = params.get('share');
  if (shareToken) {
    const decoded = decodeShareableTrip(shareToken);
    if (decoded.valid) {
      undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })), previousCap: budgetCapVnd };
      plans = decoded.items;
      budgetCapVnd = decoded.budgetCapVnd;
      memberCount = decoded.memberCount;
      if (budgetCapInput) budgetCapInput.value = String(budgetCapVnd);
      if (splitMembersInput) splitMembersInput.value = String(memberCount);
      localStorage.setItem(BUDGET_CAP_KEY, String(budgetCapVnd));
      localStorage.setItem(MEMBERS_KEY, String(memberCount));
      syncPayerDropdownOptions();
      saveToLocal();
      showToast(`🔗 Đã tải lịch trình được chia sẻ (${decoded.items.length} hoạt động)!`, { withUndo: true });
      return;
    }
    showToast(`❌ ${decoded.message}`, { isError: true });
    return;
  }

  const tplKey = params.get('template');
  if (tplKey && CURATED_TEMPLATES_META[tplKey]) {
    applyTemplateByKey(tplKey, true);
    return;
  }

  const dest = params.get('dest');
  const title = params.get('title');
  const note = params.get('note');
  if (!dest && !title) return;

  if (dest && DESTINATION_LABELS[dest]) el('plan-destination').value = dest;
  if (title) el('title').value = title;
  else if (dest && DESTINATION_LABELS[dest]) el('title').value = `Khám phá ${DESTINATION_LABELS[dest]}`;
  if (note) el('description').value = note;
  setDefaultTomorrowDatetime();
  el('title').focus();
  showToast('✨ Đã điền sẵn điểm đến từ trang khám phá — chọn giờ & ngân sách để lưu nhé!');
}

packingContainerEl?.addEventListener('change', (e) => {
  const cb = e.target.closest('input[type="checkbox"][data-pack-id]');
  if (!cb) return;
  if (cb.checked) packedIds.add(cb.dataset.packId);
  else packedIds.delete(cb.dataset.packId);
  localStorage.setItem(PACKED_IDS_KEY, JSON.stringify([...packedIds]));
  renderSmartPackingView({ plans, packedIds, packingContainerEl, packingProgressEl });
});

btnResetPacking?.addEventListener('click', () => {
  packedIds.clear();
  localStorage.setItem(PACKED_IDS_KEY, '[]');
  renderSmartPackingView({ plans, packedIds, packingContainerEl, packingProgressEl });
  showToast('🧳 Đã bỏ chọn toàn bộ checklist hành lý.');
});

planList?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;
  const idx = plans.findIndex((p) => String(p.id) === String(id));
  if (idx === -1) return;

  if (action === 'toggle') {
    plans[idx].status = plans[idx].status === 'done' ? 'pending' : 'done';
    saveToLocal();
    refreshAllViews();
    showToast(plans[idx].status === 'done' ? '✅ Đã đánh dấu hoàn thành!' : '⏳ Đã chuyển về trạng thái Chưa đi.');
  } else if (action === 'edit') {
    const p = plans[idx];
    editingIdInput.value = p.id;
    el('title').value = p.title || '';
    el('plan-destination').value = p.destination || 'other';
    el('plan-category').value = p.category || 'sightseeing';
    el('deadline').value = (p.deadline || '').slice(0, 16);
    el('priority').value = p.priority || 'medium';
    el('estimated-cost').value = p.estimatedCost || '';
    el('description').value = p.description || '';
    syncPayerDropdownOptions(p.participants);
    if (paidBySelect && p.paidBy && [...paidBySelect.options].some((o) => o.value === p.paidBy)) {
      paidBySelect.value = p.paidBy;
    }
    formHeading.textContent = '✏️ Cập Nhật Hoạt Động';
    btnSubmitPlan.textContent = 'Lưu thay đổi';
    btnCancelEdit.style.display = 'inline-block';
    planForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  } else if (action === 'delete') {
    const removedTitle = plans[idx].title;
    undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })) };
    plans.splice(idx, 1);
    if (editingIdInput.value === id) resetEditMode();
    saveToLocal();
    refreshAllViews();
    showToast(`🗑️ Đã xóa "${removedTitle}"`, { withUndo: true });
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && undoSnapshot) {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
      e.preventDefault();
      performUndo();
    }
  }
  if (e.key === 'Escape') {
    confirmClearModal?.classList.remove('open');
    vietqrModal?.classList.remove('open');
  }
});

window.addEventListener('themechange', updateStatsAndCharts);
btnCancelEdit?.addEventListener('click', resetEditMode);

planForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const isEditing = Boolean(editingIdInput.value);
  const existingItem = isEditing ? plans.find((p) => String(p.id) === String(editingIdInput.value)) : null;
  const selectedParticipants = readSelectedParticipantsFromForm();
  if (selectedParticipants === null) {
    showToast('❌ Vui lòng chọn ít nhất 1 thành viên tham gia khoản chi này.', { isError: true });
    return;
  }

  const result = validatePlanInput(
    {
      id: existingItem?.id,
      title: el('title').value,
      destination: el('plan-destination').value,
      category: el('plan-category').value,
      deadline: el('deadline').value,
      priority: el('priority').value,
      estimatedCost: el('estimated-cost').value,
      description: el('description').value,
      status: existingItem?.status || 'pending',
      paidBy: paidBySelect?.value || 'Thành viên 1',
      participants: selectedParticipants,
    },
    { allowPastDate: isEditing }
  );

  if (!result.valid) {
    showToast(`❌ ${result.message}`, { isError: true });
    return;
  }

  if (isEditing && existingItem) {
    const idx = plans.findIndex((p) => String(p.id) === String(existingItem.id));
    plans[idx] = result.item;
    resetEditMode();
    showToast('✅ Đã cập nhật hoạt động thành công!');
  } else {
    plans.push(result.item);
    planForm.reset();
    syncPayerDropdownOptions();
    setDefaultTomorrowDatetime();
    showToast('✅ Đã thêm hoạt động mới vào lịch trình!');
  }

  saveToLocal();
  refreshAllViews();
});

let searchDebounceTimer = null;
searchInput?.addEventListener('input', () => {
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(renderListOnly, 60);
});
filterStatus?.addEventListener('change', renderListOnly);
filterDestination?.addEventListener('change', renderListOnly);
sortBySelect?.addEventListener('change', renderListOnly);

currencySelect?.addEventListener('change', () => {
  activeCurrency = CURRENCY_CONFIG[currencySelect.value] ? currencySelect.value : 'VND';
  localStorage.setItem(CURRENCY_KEY, activeCurrency);
  refreshAllViews();
  showToast(`💱 Đã chuyển đơn vị hiển thị sang ${activeCurrency}`);
});

viewListBtn?.addEventListener('click', () => {
  viewMode = 'list';
  localStorage.setItem(VIEW_MODE_KEY, viewMode);
  syncViewToggleButtons();
  renderListOnly();
});

viewTimelineBtn?.addEventListener('click', () => {
  viewMode = 'timeline';
  localStorage.setItem(VIEW_MODE_KEY, viewMode);
  syncViewToggleButtons();
  renderListOnly();
});

budgetCapInput?.addEventListener('input', () => {
  budgetCapVnd = Math.max(0, Math.round(Number(budgetCapInput.value) || 0));
  localStorage.setItem(BUDGET_CAP_KEY, String(budgetCapVnd));
  updateStatsAndCharts();
});

document.querySelectorAll('.budget-preset-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const cap = Number(btn.dataset.cap) || DEFAULT_BUDGET_CAP_VND;
    budgetCapVnd = cap;
    if (budgetCapInput) budgetCapInput.value = String(cap);
    localStorage.setItem(BUDGET_CAP_KEY, String(cap));
    updateStatsAndCharts();
    showToast(`🎯 Đã đặt ngân sách trần chuyến đi: ${fmtMoney(cap)}`);
  });
});

splitMembersInput?.addEventListener('input', () => {
  memberCount = Math.min(50, Math.max(1, Math.round(Number(splitMembersInput.value) || 1)));
  localStorage.setItem(MEMBERS_KEY, String(memberCount));
  syncPayerDropdownOptions();
  refreshAllViews();
});

memberNamesInput?.addEventListener('input', () => {
  memberNamesText = memberNamesInput.value;
  localStorage.setItem(MEMBER_NAMES_KEY, memberNamesText);
  syncPayerDropdownOptions();
  refreshAllViews();
});

btnSelectAllParticipants?.addEventListener('click', () => {
  renderParticipantPickerChips(null);
});

vietqrBankSelect?.addEventListener('change', () => {
  localStorage.setItem(VIETQR_BANK_KEY, vietqrBankSelect.value);
});
vietqrAccountNoInput?.addEventListener('input', () => {
  localStorage.setItem(VIETQR_ACC_KEY, vietqrAccountNoInput.value.trim());
});
vietqrAccountNameInput?.addEventListener('input', () => {
  localStorage.setItem(VIETQR_NAME_KEY, vietqrAccountNameInput.value.trim());
});

settlementSummaryEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-vietqr-amount]');
  if (!btn) return;
  const qr = buildVietQrSettlement({
    bankId: vietqrBankSelect?.value || 'VCB',
    accountNo: vietqrAccountNoInput?.value || '',
    accountName: vietqrAccountNameInput?.value || '',
    fromMember: btn.dataset.vietqrFrom,
    toMember: btn.dataset.vietqrTo,
    amountVnd: Number(btn.dataset.vietqrAmount) || 0,
  });
  if (!qr.valid) {
    vietqrAccountNoInput?.focus();
    showToast(`💡 ${qr.message} (Nhập ở dòng Nhận tiền qua VietQR ngay bên dưới)`, { isError: true });
    return;
  }
  activeVietQrCopyText = qr.copySummary;
  const sub = el('vietqr-modal-subtitle');
  const img = el('vietqr-modal-img');
  const sum = el('vietqr-modal-summary');
  if (sub) sub.textContent = `${btn.dataset.vietqrFrom} chuyển cho ${btn.dataset.vietqrTo} (${fmtMoney(qr.amountVnd)})`;
  if (img) img.src = qr.qrImageUrl;
  if (sum) sum.textContent = qr.copySummary;
  vietqrModal?.classList.add('open');
});

btnCloseVietQrModal?.addEventListener('click', () => vietqrModal?.classList.remove('open'));
vietqrModal?.addEventListener('click', (e) => e.target === vietqrModal && vietqrModal.classList.remove('open'));
btnCopyVietQrInfo?.addEventListener('click', async () => {
  if (!activeVietQrCopyText) return;
  const ok = await copyClipboardText(activeVietQrCopyText);
  showToast(ok ? '📋 Đã sao chép STK, số tiền & nội dung chuyển khoản!' : '📋 Đã chuẩn bị thông tin chuyển khoản.');
});

feasibilityPanelEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('#btn-autofix-schedule');
  if (!btn) return;
  const fixed = autoFixTransitSchedule(plans, memberCount);
  if (fixed.shiftedCount > 0) {
    undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })) };
    plans = fixed.updatedPlans;
    saveToLocal();
    refreshAllViews();
    showToast(`⚡ Đã tự động lùi giờ ${fixed.shiftedCount} hoạt động cho kịp thời gian di chuyển thực tế!`, {
      withUndo: true,
    });
  }
});

routeLegsEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-transit-from][data-transit-to]');
  if (!btn) return;
  const leg = estimateVietnamTransitLeg(btn.dataset.transitFrom, btn.dataset.transitTo, memberCount);
  if (!leg) return;

  const targetActivities = plans
    .filter((p) => p.destination === leg.toSlug && p.deadline)
    .map((p) => new Date(p.deadline).getTime())
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b);

  const departMs =
    targetActivities.length > 0
      ? targetActivities[0] - (leg.durationMinutes + 15) * 60_000
      : Date.now() + 24 * 3600_000;
  const d = new Date(departMs);
  const pad = (n) => String(n).padStart(2, '0');
  const deadline = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

  const check = validatePlanInput(
    {
      title: leg.suggestedActivityTitle,
      destination: leg.toSlug,
      category: 'transport',
      deadline,
      priority: 'high',
      estimatedCost: leg.estimatedCostVnd,
      description: `Dự tính ~${leg.roadDistanceKm} km (${leg.durationText}) cho ${memberCount} người bằng ${leg.modeLabel}.`,
      paidBy: paidBySelect?.value || 'Thành viên 1',
    },
    { allowPastDate: true }
  );
  if (check.valid) {
    undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })) };
    plans.push(check.item);
    saveToLocal();
    refreshAllViews();
    showToast(`🚐 Đã thêm chặng "${leg.fromName} → ${leg.toName}" vào lịch trình & ngân sách!`, {
      withUndo: true,
    });
  }
});

async function hydrateLivePlannerWeather() {
  if (typeof fetch !== 'function') return;
  const slugs = [...new Set(plans.map((p) => p.destination).filter((s) => DESTINATION_CATALOG[s]))];
  await Promise.all(
    slugs.map(async (slug) => {
      const meta = DESTINATION_CATALOG[slug];
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${meta.lat}&longitude=${meta.lng}&current=temperature_2m,weather_code&daily=precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=1`;
        const resp = await fetch(url, { signal: ctrl.signal });
        if (!resp.ok) return;
        const data = await resp.json();
        weatherByDest[slug] = {
          tempC: data?.current?.temperature_2m ?? meta.fallbackWeather.tempC,
          wmoCode: data?.current?.weather_code ?? meta.fallbackWeather.wmoCode,
          rainProb: data?.daily?.precipitation_probability_max?.[0] ?? meta.fallbackWeather.rainProb,
        };
      } catch (_) {
        // Keep offline fallbackWeather silently
      } finally {
        clearTimeout(timer);
      }
    })
  );
  renderListOnly();
}

splitBufferInput?.addEventListener('input', () => {
  contingencyPct = Math.min(50, Math.max(0, Math.round(Number(splitBufferInput.value) || 0)));
  localStorage.setItem(BUFFER_PCT_KEY, String(contingencyPct));
  updateGroupSplitAndSettlements(computePlannerKpis(plans).totalBudgetVnd);
});

document.querySelectorAll('.template-chip[data-template]').forEach((btn) => {
  btn.addEventListener('click', () => {
    applyTemplateByKey(btn.dataset.template, true);
    refreshAllViews();
  });
});

btnShareTrip?.addEventListener('click', async () => {
  if (plans.length === 0) {
    showToast('Chưa có hoạt động nào để tạo liên kết chia sẻ.', { isError: true });
    return;
  }
  const token = encodeShareableTrip(plans, budgetCapVnd, memberCount);
  const shareUrl = `${window.location.origin}${window.location.pathname}?share=${token}`;
  window.history.replaceState(null, '', `?share=${token}`);
  const copied = await copyClipboardText(shareUrl);
  showToast(copied ? '🔗 Đã tạo & sao chép Link chia sẻ chuyến đi!' : '🔗 Đã tạo Link chia sẻ trên thanh địa chỉ trình duyệt!');
});

btnCopyZalo?.addEventListener('click', async () => {
  if (plans.length === 0) {
    showToast('Danh sách trống — chưa có lịch trình để sao chép.', { isError: true });
    return;
  }
  const text = formatItineraryShareText(plans, { memberCount, contingencyPct, currency: activeCurrency });
  const copied = await copyClipboardText(text);
  showToast(copied ? '📋 Đã copy lịch trình chuẩn Zalo/Messenger vào bộ nhớ tạm!' : '📋 Đã định dạng bản tóm tắt lịch trình.');
});

btnSeedDemo?.addEventListener('click', () => {
  undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })) };
  plans = getDefaultDemoPlans();
  saveToLocal();
  refreshAllViews();
  showToast('✨ Đã nạp bộ lịch trình mẫu 5 điểm đến Việt Nam!', { withUndo: true });
});

btnExportCsv?.addEventListener('click', () => {
  const rows = getCurrentFilteredPlans();
  if (rows.length === 0) {
    showToast('Danh sách đang trống — chưa có dữ liệu để xuất CSV.', { isError: true });
    return;
  }
  triggerFileDownload(`vietnam_travel_itinerary_${new Date().toISOString().slice(0, 10)}.csv`, buildPlansCsv(rows), 'text/csv;charset=utf-8;');
  showToast('📥 Đã xuất file CSV mở trực tiếp bằng Excel!');
});

btnExportJson?.addEventListener('click', () => {
  if (plans.length === 0) {
    showToast('Chưa có hoạt động nào để sao lưu JSON.', { isError: true });
    return;
  }
  triggerFileDownload(`vietnam_travel_backup_${new Date().toISOString().slice(0, 10)}.json`, serializePlansBackup(plans, budgetCapVnd), 'application/json;charset=utf-8;');
  showToast('📤 Đã tải xuống tệp sao lưu JSON!');
});

btnImportJson?.addEventListener('click', () => jsonImportInput?.click());

jsonImportInput?.addEventListener('change', async () => {
  const file = jsonImportInput.files?.[0];
  jsonImportInput.value = '';
  if (!file) return;
  try {
    const res = parseAndValidatePlansJson(await file.text());
    if (!res.valid) {
      showToast(`❌ Lỗi nhập JSON: ${res.message}`, { isError: true });
      return;
    }
    undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })) };
    plans = res.items;
    if (res.budgetCapVnd !== null) {
      budgetCapVnd = res.budgetCapVnd;
      if (budgetCapInput) budgetCapInput.value = String(budgetCapVnd);
      localStorage.setItem(BUDGET_CAP_KEY, String(budgetCapVnd));
    }
    saveToLocal();
    refreshAllViews();
    showToast(`✅ Đã nhập thành công ${res.items.length} hoạt động từ JSON!`, { withUndo: true });
  } catch (_) {
    showToast('❌ Không thể đọc tệp JSON vừa chọn.', { isError: true });
  }
});

btnPrintItinerary?.addEventListener('click', () => window.print());
btnClearAll?.addEventListener('click', () => plans.length > 0 && confirmClearModal?.classList.add('open'));
btnCancelClearModal?.addEventListener('click', () => confirmClearModal?.classList.remove('open'));
confirmClearModal?.addEventListener('click', (e) => e.target === confirmClearModal && confirmClearModal.classList.remove('open'));

btnConfirmClearModal?.addEventListener('click', () => {
  confirmClearModal?.classList.remove('open');
  undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })) };
  plans = [];
  resetEditMode();
  saveToLocal();
  refreshAllViews();
  showToast('🗑️ Đã xóa trắng toàn bộ lịch trình.', { withUndo: true });
});

const authBtn = el('auth-btn');
const rawUser = localStorage.getItem('currentUser') || localStorage.getItem('adminUser');
if (authBtn && rawUser) {
  try {
    const parsed = JSON.parse(rawUser);
    const uname = parsed.name || parsed.admin || parsed.email;
    authBtn.textContent = uname ? `Chào ${String(uname).split('@')[0]} (Thoát)` : 'Đăng xuất';
  } catch (_) {
    authBtn.textContent = 'Đăng xuất';
  }
  authBtn.href = '#';
  authBtn.onclick = (e) => {
    e.preventDefault();
    localStorage.removeItem('currentUser');
    localStorage.removeItem('adminUser');
    window.location.reload();
  };
}

setDefaultTomorrowDatetime();
applyUrlParamsIfPresent();
refreshAllViews();
hydrateLivePlannerWeather();
