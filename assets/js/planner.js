import {
  DESTINATION_LABELS,
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  CURRENCY_CONFIG,
  escapeHtml,
  validatePlanInput,
  filterAndSortPlans,
  computePlannerKpis,
  evaluateBudgetCap,
  detectScheduleConflicts,
  groupPlansByDay,
  serializePlansBackup,
  parseAndValidatePlansJson,
  buildPlansCsv,
  getDefaultDemoPlans,
  computeItineraryRoute,
  computeGroupBudgetSplit,
  generateSmartPackingList,
  encodeShareableTrip,
  decodeShareableTrip,
  CURATED_TEMPLATES_META,
  getCuratedTemplatePlans,
  formatMoney,
  parseMemberRoster,
  computeDebtSettlements,
  formatItineraryShareText,
} from './planner-core.mjs';

const STORAGE_KEY = 'travelPlans';
const SEEDED_FLAG_KEY = 'travelPlansDemoSeeded_v2';
const BUDGET_CAP_KEY = 'travelBudgetCapVnd';
const VIEW_MODE_KEY = 'travelPlannerViewMode';
const MEMBERS_KEY = 'travelSplitMembers';
const MEMBER_NAMES_KEY = 'travelSplitMemberNames';
const BUFFER_PCT_KEY = 'travelSplitBufferPct';
const PACKED_IDS_KEY = 'travelPackedIds';
const CURRENCY_KEY = 'travelDisplayCurrency';
const DEFAULT_BUDGET_CAP_VND = 10_000_000;

let progressChart = null;
let budgetChart = null;
let routeMap = null;
let routeLayerGroup = null;
let undoSnapshot = null;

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

const planForm = document.getElementById('plan-form');
const planList = document.getElementById('plan-list');
const emptyMsg = document.getElementById('empty-msg');
const filterStatus = document.getElementById('filter-status');
const filterDestination = document.getElementById('filter-destination');
const sortBySelect = document.getElementById('sort-by');
const searchInput = document.getElementById('search-keyword');
const currencySelect = document.getElementById('currency-select');
const btnShareTrip = document.getElementById('btn-share-trip');
const btnCopyZalo = document.getElementById('btn-copy-zalo');
const btnClearAll = document.getElementById('btn-clear-all');
const btnSeedDemo = document.getElementById('btn-seed-demo');
const btnExportCsv = document.getElementById('btn-export-csv');
const btnExportJson = document.getElementById('btn-export-json');
const btnImportJson = document.getElementById('btn-import-json');
const jsonImportInput = document.getElementById('json-import-input');
const btnPrintItinerary = document.getElementById('btn-print-itinerary');
const btnCancelEdit = document.getElementById('btn-cancel-edit');
const editingIdInput = document.getElementById('editing-id');
const formHeading = document.getElementById('form-heading');
const btnSubmitPlan = document.getElementById('btn-submit-plan');
const paidBySelect = document.getElementById('plan-paid-by');
const budgetCapInput = document.getElementById('budget-cap-input');
const budgetCapStatus = document.getElementById('budget-cap-status');
const budgetCapDetail = document.getElementById('budget-cap-detail');
const budgetProgressFill = document.getElementById('budget-progress-fill');
const splitMembersInput = document.getElementById('split-members-input');
const splitBufferInput = document.getElementById('split-buffer-input');
const memberNamesInput = document.getElementById('member-names-input');
const splitPerPersonEl = document.getElementById('split-per-person');
const splitContingencyDetailEl = document.getElementById('split-contingency-detail');
const settlementSummaryEl = document.getElementById('settlement-summary');
const conflictBanner = document.getElementById('conflict-banner');
const viewListBtn = document.getElementById('view-list-btn');
const viewTimelineBtn = document.getElementById('view-timeline-btn');
const confirmClearModal = document.getElementById('confirm-clear-modal');
const btnCancelClearModal = document.getElementById('btn-cancel-clear-modal');
const btnConfirmClearModal = document.getElementById('btn-confirm-clear-modal');
const routeSummaryEl = document.getElementById('route-summary-text');
const routeLegsEl = document.getElementById('route-legs-list');
const packingContainerEl = document.getElementById('packing-checklist');
const packingProgressEl = document.getElementById('packing-progress-pill');
const btnResetPacking = document.getElementById('btn-reset-packing');

const rawCurrency = (localStorage.getItem(CURRENCY_KEY) || 'VND').toUpperCase();
let activeCurrency = CURRENCY_CONFIG[rawCurrency] ? rawCurrency : 'VND';
if (currencySelect) currencySelect.value = activeCurrency;

const rawStoredCap = localStorage.getItem(BUDGET_CAP_KEY);
let budgetCapVnd = rawStoredCap === null || rawStoredCap === '' ? DEFAULT_BUDGET_CAP_VND : Number(rawStoredCap);
if (!Number.isFinite(budgetCapVnd) || budgetCapVnd < 0) {
  budgetCapVnd = DEFAULT_BUDGET_CAP_VND;
}
if (budgetCapInput) {
  budgetCapInput.value = String(budgetCapVnd);
}

const rawMembers = localStorage.getItem(MEMBERS_KEY);
let memberCount = rawMembers === null || rawMembers === '' ? 1 : Math.min(50, Math.max(1, Math.round(Number(rawMembers) || 1)));
if (splitMembersInput) splitMembersInput.value = String(memberCount);

let memberNamesText = localStorage.getItem(MEMBER_NAMES_KEY) || '';
if (memberNamesInput) memberNamesInput.value = memberNamesText;

const rawBuffer = localStorage.getItem(BUFFER_PCT_KEY);
let contingencyPct = rawBuffer === null || rawBuffer === '' ? 10 : Math.min(50, Math.max(0, Math.round(Number(rawBuffer) || 0)));
if (splitBufferInput) splitBufferInput.value = String(contingencyPct);

function syncPayerDropdownOptions() {
  if (!paidBySelect) return;
  const previousValue = paidBySelect.value;
  const roster = parseMemberRoster(memberCount, memberNamesText);
  paidBySelect.innerHTML = roster
    .map((name) => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`)
    .join('');
  if (roster.includes(previousValue)) {
    paidBySelect.value = previousValue;
  }
}
syncPayerDropdownOptions();

function syncViewToggleButtons() {
  if (!viewListBtn || !viewTimelineBtn) return;
  viewListBtn.classList.toggle('active', viewMode === 'list');
  viewTimelineBtn.classList.toggle('active', viewMode === 'timeline');
}
syncViewToggleButtons();

let toastTimer = null;
function showToast(msg, { isError = false, withUndo = false } = {}) {
  const el = document.getElementById('toast-banner');
  if (!el) return;
  el.style.background = isError ? '#991b1b' : '#0a5c36';
  el.innerHTML = `<span>${escapeHtml(msg)}</span>${
    withUndo ? `<button type="button" id="btn-undo-action" class="toast-undo-btn">↩ Hoàn tác</button>` : ''
  }`;
  el.classList.add('show');

  if (withUndo) {
    document.getElementById('btn-undo-action')?.addEventListener('click', performUndo);
  }

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove('show');
  }, withUndo ? 6000 : 3200);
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

function fmtMoney(amountVnd) {
  return formatMoney(amountVnd, activeCurrency);
}

function formatDate(dateString) {
  if (!dateString) return 'Chưa đặt giờ';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return String(dateString);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatDayHeaderDate(dateKey) {
  if (dateKey === 'unscheduled') return 'Chưa ấn định ngày';
  const d = new Date(`${dateKey}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateKey;
  return d.toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function saveToLocal() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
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
  if (splitPerPersonEl) {
    splitPerPersonEl.textContent = `${fmtMoney(split.perPersonVnd)} / người`;
  }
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
              `<span class="settlement-pill">💸 ${escapeHtml(t.from)} &rarr; ${escapeHtml(t.to)}: <strong>${escapeHtml(fmtMoney(t.amountVnd))}</strong></span>`
          )
          .join('');

  settlementSummaryEl.innerHTML = `
    <div style="font-size:0.85rem;font-weight:700;color:var(--secondary);margin-bottom:4px;">
      <i class="fas fa-balance-scale" style="color:#0284c7;"></i> Bảng Bù Trừ Công Nợ Cuối Chuyến (Tối thiểu giao dịch):
    </div>
    <div>${pillsHtml}</div>
  `;
}

// Smooth In-Place Chart.js Morphing + Dark Mode Theme Contrast Sync
function updateStatsAndCharts() {
  const kpi = computePlannerKpis(plans);

  document.getElementById('total-count').textContent = String(kpi.totalCount);
  document.getElementById('done-count').textContent = String(kpi.doneCount);
  document.getElementById('pending-count').textContent = String(kpi.pendingCount);
  document.getElementById('percent-done').textContent = `${kpi.completionPct}%`;
  document.getElementById('kpi-total-budget').textContent = fmtMoney(kpi.totalBudgetVnd);
  document.getElementById('kpi-done-budget').textContent = fmtMoney(kpi.completedBudgetVnd);
  document.getElementById('kpi-rem-budget').textContent = fmtMoney(kpi.remainingBudgetVnd);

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

  const progressCanvas = document.getElementById('myChart');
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

  const budgetCanvas = document.getElementById('budgetChart');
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

function updateRouteMapAndLegs() {
  const route = computeItineraryRoute(plans);
  if (routeSummaryEl) {
    routeSummaryEl.textContent = `${route.stops.length} điểm dừng • Tổng cung đường ~${route.totalDistanceKm.toLocaleString('vi-VN')} km`;
  }

  if (routeLegsEl) {
    if (route.stops.length === 0) {
      routeLegsEl.innerHTML = '<em>Chưa có điểm đến trong danh mục địa lý để nối tuyến lộ trình.</em>';
    } else if (route.legs.length === 0) {
      const s = route.stops[0];
      routeLegsEl.innerHTML = `<strong>Chặng cố định:</strong> ${escapeHtml(s.name)} (${s.activities.length} hoạt động • ${escapeHtml(fmtMoney(s.stopBudgetVnd))})`;
    } else {
      routeLegsEl.innerHTML =
        `<strong>Tuyến thứ tự thời gian:</strong> ` +
        route.legs
          .map((l) => `${escapeHtml(l.from)} → ${escapeHtml(l.to)} (<strong>${l.distanceKm} km</strong>)`)
          .join(' • ');
    }
  }

  const mapEl = document.getElementById('planner-route-map');
  if (!mapEl) return;

  if (typeof L === 'undefined') {
    mapEl.innerHTML = `
      <div style="height:100%;display:flex;align-items:center;justify-content:center;padding:1.5rem;text-align:center;color:var(--text-muted);">
        Bản đồ ngoại tuyến • Đang hiển thị số liệu khoảng cách địa lý Haversine phía dưới.
      </div>`;
    return;
  }

  if (!routeMap) {
    routeMap = L.map(mapEl, { scrollWheelZoom: false }).setView([16.2, 106.4], 5);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: 'Tiles &copy; Esri &amp; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(routeMap);
    routeLayerGroup = L.layerGroup().addTo(routeMap);
  }

  routeLayerGroup.clearLayers();
  if (route.stops.length === 0) {
    routeMap.setView([16.2, 106.4], 5);
    return;
  }

  const latlngs = [];
  route.stops.forEach((stop) => {
    latlngs.push([stop.lat, stop.lng]);
    const icon = L.divIcon({
      className: 'custom-div-pin',
      html: `<div class="map-pin-badge">${stop.stopOrder}</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    const marker = L.marker([stop.lat, stop.lng], { icon }).addTo(routeLayerGroup);
    marker.bindPopup(
      `<strong>Chặng #${stop.stopOrder}: ${escapeHtml(stop.name)}</strong><br/>` +
        `${stop.activities.length} hoạt động • ${escapeHtml(fmtMoney(stop.stopBudgetVnd))}`
    );
  });

  if (latlngs.length > 1) {
    L.polyline(latlngs, { color: '#0f766e', weight: 3.5, opacity: 0.85, dashArray: '8, 6' }).addTo(routeLayerGroup);
    routeMap.fitBounds(latlngs, { padding: [36, 36] });
  } else {
    routeMap.setView(latlngs[0], 9);
  }
}

function renderSmartPackingChecklist() {
  if (!packingContainerEl) return;
  const items = generateSmartPackingList(plans);
  const doneCount = items.filter((it) => packedIds.has(it.id)).length;

  if (packingProgressEl) {
    packingProgressEl.textContent = `${doneCount} / ${items.length} đã xếp`;
  }

  packingContainerEl.innerHTML = items
    .map((it) => {
      const isChecked = packedIds.has(it.id);
      return `
        <label class="packing-check-item ${isChecked ? 'checked' : ''}">
          <input type="checkbox" data-pack-id="${escapeHtml(it.id)}" ${isChecked ? 'checked' : ''} style="width:17px;height:17px;accent-color:#0a5c36;">
          <div style="flex:1;">
            <span style="font-weight:600;">${escapeHtml(it.label)}</span>
            <small style="display:block;font-size:0.74rem;color:var(--text-muted);">${escapeHtml(it.group)}</small>
          </div>
        </label>
      `;
    })
    .join('');
}

packingContainerEl?.addEventListener('change', (e) => {
  const cb = e.target.closest('input[type="checkbox"][data-pack-id]');
  if (!cb) return;
  const id = cb.dataset.packId;
  if (cb.checked) packedIds.add(id);
  else packedIds.delete(id);
  localStorage.setItem(PACKED_IDS_KEY, JSON.stringify([...packedIds]));
  renderSmartPackingChecklist();
});

btnResetPacking?.addEventListener('click', () => {
  packedIds.clear();
  localStorage.setItem(PACKED_IDS_KEY, '[]');
  renderSmartPackingChecklist();
  showToast('🧳 Đã bỏ chọn toàn bộ checklist hành lý.');
});

function createPlanCardElement(plan, conflictSet) {
  const hasConflict = conflictSet.has(String(plan.id));
  const item = document.createElement('div');
  item.className = `plan-item ${escapeHtml(plan.priority)}-priority ${plan.status === 'done' ? 'done' : ''} ${hasConflict ? 'has-conflict' : ''}`;

  const destLabel = DESTINATION_LABELS[plan.destination] || 'Điểm đến khác';
  const catLabel = CATEGORY_LABELS[plan.category] || '📸 Tham quan';
  const prioLabel = PRIORITY_LABELS[plan.priority] || 'Should Go';
  const costText = plan.estimatedCost > 0 ? fmtMoney(plan.estimatedCost) : 'Miễn phí / Chưa tính';
  const payerText = plan.paidBy || 'Thành viên 1';

  item.innerHTML = `
    <div class="plan-info" style="flex: 1;">
      <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px;">
        <h3 style="${plan.status === 'done' ? 'text-decoration: line-through;' : ''}">${escapeHtml(plan.title)}</h3>
        <span class="badge ${escapeHtml(plan.priority)}">${escapeHtml(prioLabel)}</span>
        ${hasConflict ? `<span class="badge conflict-pill"><i class="fas fa-bolt"></i> Sát giờ (&lt;60p)</span>` : ''}
      </div>
      <div class="meta-pills">
        <span class="meta-pill"><i class="fas fa-map-marker-alt"></i> ${escapeHtml(destLabel)}</span>
        <span class="meta-pill">${escapeHtml(catLabel)}</span>
        <span class="meta-pill"><i class="far fa-clock"></i> ${escapeHtml(formatDate(plan.deadline))}</span>
        <span class="meta-pill"><i class="fas fa-wallet"></i> ${escapeHtml(costText)}</span>
        ${memberCount > 1 ? `<span class="meta-pill"><i class="fas fa-user-check"></i> Trả: ${escapeHtml(payerText)}</span>` : ''}
      </div>
      ${plan.description ? `<p class="desc" style="color: var(--text-muted); font-size: 0.92rem; margin-top: 4px;">${escapeHtml(plan.description)}</p>` : ''}
    </div>
    <div class="plan-actions">
      <button type="button" class="icon-btn check" data-action="toggle" data-id="${escapeHtml(plan.id)}" title="${plan.status === 'done' ? 'Đánh dấu chưa đi' : 'Đánh dấu hoàn thành'}">
        <i class="fas ${plan.status === 'done' ? 'fa-undo' : 'fa-check'}"></i>
      </button>
      <button type="button" class="icon-btn edit" data-action="edit" data-id="${escapeHtml(plan.id)}" title="Chỉnh sửa hoạt động">
        <i class="fas fa-pen"></i>
      </button>
      <button type="button" class="icon-btn delete" data-action="delete" data-id="${escapeHtml(plan.id)}" title="Xóa hoạt động (có thể Hoàn tác)">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `;
  return item;
}

function renderListOnly() {
  if (!planList) return;
  planList.innerHTML = '';

  const conflictInfo = detectScheduleConflicts(plans, 60);
  const conflictSet = new Set(conflictInfo.conflictIds);

  if (conflictBanner) {
    if (conflictInfo.conflictCount > 0) {
      conflictBanner.style.display = 'flex';
      conflictBanner.innerHTML = `<i class="fas fa-exclamation-triangle"></i> <span>Phát hiện <strong>${conflictInfo.conflictCount} hoạt động chưa đi</strong> có khung giờ sát nhau (&lt; 60 phút). Hãy kiểm tra thời gian di chuyển giữa các điểm!</span>`;
    } else {
      conflictBanner.style.display = 'none';
      conflictBanner.innerHTML = '';
    }
  }

  const filtered = getCurrentFilteredPlans();
  if (filtered.length === 0) {
    if (emptyMsg) emptyMsg.style.display = 'block';
    return;
  }

  if (emptyMsg) emptyMsg.style.display = 'none';
  const frag = document.createDocumentFragment();

  if (viewMode === 'timeline') {
    const groups = groupPlansByDay(filtered);
    for (const grp of groups) {
      const section = document.createElement('div');
      section.className = 'timeline-day-group';
      section.innerHTML = `
        <div class="timeline-day-header">
          <span class="timeline-day-title"><i class="far fa-calendar-check"></i> Ngày ${grp.dayNumber} • ${escapeHtml(formatDayHeaderDate(grp.dateKey))}</span>
          <span class="timeline-day-meta">${grp.doneCount}/${grp.totalCount} hoàn thành • Tổng ngày: ${escapeHtml(fmtMoney(grp.dayTotalVnd))}</span>
        </div>
      `;
      for (const plan of grp.items) {
        section.appendChild(createPlanCardElement(plan, conflictSet));
      }
      frag.appendChild(section);
    }
  } else {
    for (const plan of filtered) {
      frag.appendChild(createPlanCardElement(plan, conflictSet));
    }
  }

  planList.appendChild(frag);
}

function refreshAllViews() {
  renderListOnly();
  updateStatsAndCharts();
  updateRouteMapAndLegs();
  renderSmartPackingChecklist();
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

function setDefaultTomorrowDatetime() {
  const dl = document.getElementById('deadline');
  if (dl && !dl.value) {
    const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
    tomorrow.setMinutes(0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    dl.value = `${tomorrow.getFullYear()}-${pad(tomorrow.getMonth() + 1)}-${pad(tomorrow.getDate())}T09:00`;
  }
}

function applyTemplateByKey(templateKey, announce = true) {
  const tpl = getCuratedTemplatePlans(templateKey);
  const meta = CURATED_TEMPLATES_META[templateKey];
  undoSnapshot = {
    previousPlans: plans.map((item) => ({ ...item })),
    previousCap: budgetCapVnd,
  };
  plans = tpl.plans;
  budgetCapVnd = tpl.budgetCapVnd;
  if (budgetCapInput) budgetCapInput.value = String(budgetCapVnd);
  localStorage.setItem(BUDGET_CAP_KEY, String(budgetCapVnd));
  saveToLocal();
  if (announce) {
    showToast(`✨ Đã áp dụng lịch trình mẫu ${meta?.name || templateKey}!`, { withUndo: true });
  }
}

function applyUrlParamsIfPresent() {
  const params = new URLSearchParams(window.location.search);

  const shareToken = params.get('share');
  if (shareToken) {
    const decoded = decodeShareableTrip(shareToken);
    if (decoded.valid) {
      undoSnapshot = {
        previousPlans: plans.map((item) => ({ ...item })),
        previousCap: budgetCapVnd,
      };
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

  if (dest && DESTINATION_LABELS[dest]) {
    document.getElementById('plan-destination').value = dest;
  }
  if (title) {
    document.getElementById('title').value = title;
  } else if (dest && DESTINATION_LABELS[dest]) {
    document.getElementById('title').value = `Khám phá ${DESTINATION_LABELS[dest]}`;
  }
  if (note) {
    document.getElementById('description').value = note;
  }
  setDefaultTomorrowDatetime();
  document.getElementById('title').focus();
  showToast('✨ Đã điền sẵn điểm đến từ trang khám phá — chọn giờ & ngân sách để lưu nhé!');
}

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
    document.getElementById('title').value = p.title || '';
    document.getElementById('plan-destination').value = p.destination || 'other';
    document.getElementById('plan-category').value = p.category || 'sightseeing';
    document.getElementById('deadline').value = (p.deadline || '').slice(0, 16);
    document.getElementById('priority').value = p.priority || 'medium';
    document.getElementById('estimated-cost').value = p.estimatedCost || '';
    document.getElementById('description').value = p.description || '';
    syncPayerDropdownOptions();
    if (paidBySelect && p.paidBy) {
      const hasOption = [...paidBySelect.options].some((o) => o.value === p.paidBy);
      if (hasOption) paidBySelect.value = p.paidBy;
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
  if (e.key === 'Escape' && confirmClearModal?.classList.contains('open')) {
    confirmClearModal.classList.remove('open');
  }
});

window.addEventListener('themechange', () => {
  updateStatsAndCharts();
});

btnCancelEdit?.addEventListener('click', resetEditMode);

planForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const isEditing = Boolean(editingIdInput.value);
  const existingItem = isEditing ? plans.find((p) => String(p.id) === String(editingIdInput.value)) : null;

  const result = validatePlanInput(
    {
      id: existingItem?.id,
      title: document.getElementById('title').value,
      destination: document.getElementById('plan-destination').value,
      category: document.getElementById('plan-category').value,
      deadline: document.getElementById('deadline').value,
      priority: document.getElementById('priority').value,
      estimatedCost: document.getElementById('estimated-cost').value,
      description: document.getElementById('description').value,
      status: existingItem?.status || 'pending',
      paidBy: paidBySelect?.value || 'Thành viên 1',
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
  const val = Math.max(0, Math.round(Number(budgetCapInput.value) || 0));
  budgetCapVnd = val;
  localStorage.setItem(BUDGET_CAP_KEY, String(val));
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
  updateGroupSplitAndSettlements(computePlannerKpis(plans).totalBudgetVnd);
});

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
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
    }
    showToast('🔗 Đã tạo & sao chép Link chia sẻ chuyến đi!');
  } catch (_) {
    showToast('🔗 Đã tạo Link chia sẻ trên thanh địa chỉ trình duyệt!');
  }
});

btnCopyZalo?.addEventListener('click', async () => {
  if (plans.length === 0) {
    showToast('Danh sách trống — chưa có lịch trình để sao chép.', { isError: true });
    return;
  }
  const text = formatItineraryShareText(plans, {
    memberCount,
    contingencyPct,
    currency: activeCurrency,
  });
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }
    showToast('📋 Đã copy lịch trình chuẩn Zalo/Messenger vào bộ nhớ tạm!');
  } catch (_) {
    showToast('📋 Đã định dạng bản tóm tắt lịch trình.');
  }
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
  const csvContent = buildPlansCsv(rows);
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vietnam_travel_itinerary_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('📥 Đã xuất file CSV mở trực tiếp bằng Excel!');
});

btnExportJson?.addEventListener('click', () => {
  if (plans.length === 0) {
    showToast('Chưa có hoạt động nào để sao lưu JSON.', { isError: true });
    return;
  }
  const jsonStr = serializePlansBackup(plans, budgetCapVnd);
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `vietnam_travel_backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast('📤 Đã tải xuống tệp sao lưu JSON!');
});

btnImportJson?.addEventListener('click', () => {
  jsonImportInput?.click();
});

jsonImportInput?.addEventListener('change', async () => {
  const file = jsonImportInput.files?.[0];
  jsonImportInput.value = '';
  if (!file) return;
  try {
    const rawText = await file.text();
    const res = parseAndValidatePlansJson(rawText);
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

btnPrintItinerary?.addEventListener('click', () => {
  window.print();
});

btnClearAll?.addEventListener('click', () => {
  if (plans.length === 0) return;
  confirmClearModal?.classList.add('open');
});

btnCancelClearModal?.addEventListener('click', () => {
  confirmClearModal?.classList.remove('open');
});

confirmClearModal?.addEventListener('click', (e) => {
  if (e.target === confirmClearModal) confirmClearModal.classList.remove('open');
});

btnConfirmClearModal?.addEventListener('click', () => {
  confirmClearModal?.classList.remove('open');
  undoSnapshot = { previousPlans: plans.map((item) => ({ ...item })) };
  plans = [];
  resetEditMode();
  saveToLocal();
  refreshAllViews();
  showToast('🗑️ Đã xóa trắng toàn bộ lịch trình.', { withUndo: true });
});

const authBtn = document.getElementById('auth-btn');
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
