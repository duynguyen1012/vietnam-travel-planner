/**
 * Itinerary DOM card builder and List / Day-by-Day Timeline renderer.
 */

import {
  DESTINATION_LABELS,
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  escapeHtml,
  detectScheduleConflicts,
  groupPlansByDay,
  analyzeItineraryFeasibility,
} from '../planner-core.mjs';

export function formatDate(dateString) {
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

export function formatDayHeaderDate(dateKey) {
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

export function createPlanCardElement(plan, conflictSet, { memberCount, roster = [], formatCurrency }) {
  const hasConflict = conflictSet.has(String(plan.id));
  const item = document.createElement('div');
  item.className = `plan-item ${escapeHtml(plan.priority)}-priority ${plan.status === 'done' ? 'done' : ''} ${hasConflict ? 'has-conflict' : ''}`;

  const destLabel = DESTINATION_LABELS[plan.destination] || 'Điểm đến khác';
  const catLabel = CATEGORY_LABELS[plan.category] || '📸 Tham quan';
  const prioLabel = PRIORITY_LABELS[plan.priority] || 'Should Go';
  const costText = plan.estimatedCost > 0 ? formatCurrency(plan.estimatedCost) : 'Miễn phí / Chưa tính';
  const payerText = plan.paidBy || 'Thành viên 1';
  const activeSubset =
    memberCount > 1 && Array.isArray(plan.participants) && plan.participants.length > 0
      ? plan.participants.filter((m) => roster.length === 0 || roster.includes(m))
      : [];
  const showSelectiveSplit = activeSubset.length > 0 && (roster.length === 0 || activeSubset.length < roster.length);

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
        ${showSelectiveSplit ? `<span class="meta-pill" style="border-color:rgba(14,165,233,0.4);"><i class="fas fa-user-friends"></i> Chia riêng: ${escapeHtml(activeSubset.join(', '))}</span>` : ''}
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

export function renderItineraryList({
  allPlans,
  filteredPlans,
  viewMode,
  memberCount,
  roster = [],
  weatherByDest = {},
  formatCurrency,
  planListEl,
  emptyMsgEl,
  conflictBannerEl,
  feasibilityPanelEl = null,
}) {
  if (!planListEl) return;
  planListEl.innerHTML = '';

  const conflictInfo = detectScheduleConflicts(allPlans, 60);
  const conflictSet = new Set(conflictInfo.conflictIds);

  if (feasibilityPanelEl) {
    const report = analyzeItineraryFeasibility(allPlans, { weatherByDest, memberCount });
    if (report.advisories.length > 0) {
      const canAutoFix = report.infeasibleTransitCount > 0 || conflictInfo.conflictCount > 0;
      const itemsHtml = report.advisories
        .slice(0, 5)
        .map((adv) => {
          const icon =
            adv.type === 'IMPOSSIBLE_TRANSIT_GAP' ? '🚨' : adv.type === 'WEATHER_OUTDOOR_RISK' ? '☔' : '💡';
          return `<div class="feasibility-item"><span>${icon}</span><div><strong>${escapeHtml(adv.title)}:</strong> ${escapeHtml(adv.message)}</div></div>`;
        })
        .join('');

      feasibilityPanelEl.style.display = 'block';
      feasibilityPanelEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <strong style="color:var(--secondary);"><i class="fas fa-compass" style="color:#d97706;"></i> Cố Vấn Thực Địa &amp; Khả Thi Lộ Trình Việt Nam (${report.advisories.length} lưu ý):</strong>
          ${
            canAutoFix
              ? `<button type="button" id="btn-autofix-schedule" class="chip-btn active" style="padding:4px 11px;font-size:0.78rem;"><i class="fas fa-magic"></i> Tự lùi giờ kịp di chuyển</button>`
              : ''
          }
        </div>
        ${itemsHtml}
      `;
    } else {
      feasibilityPanelEl.style.display = 'none';
      feasibilityPanelEl.innerHTML = '';
    }
  }

  if (conflictBannerEl) {
    if (conflictInfo.conflictCount > 0) {
      conflictBannerEl.style.display = 'flex';
      conflictBannerEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> <span>Phát hiện <strong>${conflictInfo.conflictCount} hoạt động chưa đi</strong> có khung giờ sát nhau (&lt; 60 phút). Hãy kiểm tra thời gian di chuyển giữa các điểm!</span>`;
    } else {
      conflictBannerEl.style.display = 'none';
      conflictBannerEl.innerHTML = '';
    }
  }

  if (filteredPlans.length === 0) {
    if (emptyMsgEl) emptyMsgEl.style.display = 'block';
    return;
  }

  if (emptyMsgEl) emptyMsgEl.style.display = 'none';
  const frag = document.createDocumentFragment();
  const cardOpts = { memberCount, roster, formatCurrency };

  if (viewMode === 'timeline') {
    for (const grp of groupPlansByDay(filteredPlans)) {
      const section = document.createElement('div');
      section.className = 'timeline-day-group';
      section.innerHTML = `
        <div class="timeline-day-header">
          <span class="timeline-day-title"><i class="far fa-calendar-check"></i> Ngày ${grp.dayNumber} • ${escapeHtml(formatDayHeaderDate(grp.dateKey))}</span>
          <span class="timeline-day-meta">${grp.doneCount}/${grp.totalCount} hoàn thành • Tổng ngày: ${escapeHtml(formatCurrency(grp.dayTotalVnd))}</span>
        </div>
      `;
      for (const plan of grp.items) {
        section.appendChild(createPlanCardElement(plan, conflictSet, cardOpts));
      }
      frag.appendChild(section);
    }
  } else {
    for (const plan of filteredPlans) {
      frag.appendChild(createPlanCardElement(plan, conflictSet, cardOpts));
    }
  }

  planListEl.appendChild(frag);
}
