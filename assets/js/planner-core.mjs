/**
 * Pure domain logic for Vietnam Travel Planner (CRUD, Validation, KPI & Budget Analytics, Search/Filter, CSV/XSS safety).
 * Shared between browser UI (`planner.js`) and Node.js automated QA suite (`tests/plannerCore.test.mjs`).
 */

export const VALID_PRIORITIES = ['high', 'medium', 'low'];
export const VALID_CATEGORIES = ['sightseeing', 'food', 'stay', 'transport', 'activity'];
export const VALID_DESTINATIONS = ['halong', 'hoian', 'sapa', 'phuquoc', 'danang', 'ninhbinh', 'other'];

export const DESTINATION_LABELS = {
  halong: 'Vịnh Hạ Long',
  hoian: 'Phố cổ Hội An',
  sapa: 'Sa Pa',
  phuquoc: 'Phú Quốc',
  danang: 'Đà Nẵng',
  ninhbinh: 'Ninh Bình',
  other: 'Điểm đến khác',
};

export const CATEGORY_LABELS = {
  sightseeing: '📸 Tham quan',
  food: '🍜 Ẩm thực',
  stay: '🏨 Lưu trú',
  transport: '✈️ Di chuyển',
  activity: '🛶 Trải nghiệm',
};

export const PRIORITY_LABELS = {
  high: 'Must Go',
  medium: 'Should Go',
  low: 'Chill',
};

export function stripVietnameseAccents(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function csvSafeCell(value, isNumeric = false) {
  if (value === null || value === undefined) return '';
  if (isNumeric) return String(value);
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }
  return '"' + text.replace(/"/g, '""') + '"';
}

export function validatePlanInput(raw, { allowPastDate = false, now = new Date() } = {}) {
  const title = String(raw?.title ?? '').trim();
  if (!title) {
    return { valid: false, error: 'MISSING_TITLE', message: 'Vui lòng nhập tên địa điểm hoặc hoạt động.' };
  }
  if (title.length > 120) {
    return { valid: false, error: 'TITLE_TOO_LONG', message: 'Tên hoạt động tối đa 120 ký tự.' };
  }

  const deadline = String(raw?.deadline ?? '').trim();
  const parsedDate = deadline ? new Date(deadline) : null;
  if (!deadline || !parsedDate || Number.isNaN(parsedDate.getTime())) {
    return { valid: false, error: 'INVALID_DATETIME', message: 'Vui lòng chọn ngày giờ hợp lệ.' };
  }

  if (!allowPastDate && parsedDate.getTime() < now.getTime() - 60_000) {
    return { valid: false, error: 'PAST_DATETIME', message: 'Ngày khởi hành mới không được nằm trong quá khứ.' };
  }

  const priority = VALID_PRIORITIES.includes(raw?.priority) ? raw.priority : 'medium';
  const category = VALID_CATEGORIES.includes(raw?.category) ? raw.category : 'sightseeing';
  const destination = VALID_DESTINATIONS.includes(raw?.destination) ? raw.destination : 'other';

  const rawCost = raw?.estimatedCost ?? raw?.cost ?? 0;
  const parsedCost = rawCost === '' ? 0 : Number(rawCost);
  if (Number.isNaN(parsedCost) || parsedCost < 0 || parsedCost > 1_000_000_000) {
    return {
      valid: false,
      error: 'INVALID_COST',
      message: 'Chi phí dự kiến phải là số không âm hợp lệ (0 – 1.000.000.000 VNĐ).',
    };
  }

  const description = String(raw?.description ?? '').trim().slice(0, 500);
  const status = raw?.status === 'done' ? 'done' : 'pending';

  return {
    valid: true,
    item: {
      id: raw?.id || `plan_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      title,
      destination,
      category,
      deadline,
      priority,
      estimatedCost: Math.round(parsedCost),
      description,
      status,
    },
  };
}

export function filterAndSortPlans(
  plans,
  { status = 'all', destination = 'all', priority = 'all', keyword = '', sortBy = 'date_asc' } = {}
) {
  const normQuery = stripVietnameseAccents(keyword);
  const priorityRank = { high: 3, medium: 2, low: 1 };

  const filtered = (Array.isArray(plans) ? plans : []).filter((p) => {
    if (status !== 'all' && p.status !== status) return false;
    if (destination !== 'all' && (p.destination || 'other') !== destination) return false;
    if (priority !== 'all' && p.priority !== priority) return false;
    if (normQuery) {
      const haystack = stripVietnameseAccents(
        `${p.title || ''} ${p.description || ''} ${DESTINATION_LABELS[p.destination] || ''}`
      );
      if (!haystack.includes(normQuery)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'cost_desc') {
      return (b.estimatedCost || 0) - (a.estimatedCost || 0);
    }
    if (sortBy === 'priority_desc') {
      return (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
    }
    const ta = new Date(a.deadline || 0).getTime() || 0;
    const tb = new Date(b.deadline || 0).getTime() || 0;
    return sortBy === 'date_desc' ? tb - ta : ta - tb;
  });
}

export function computePlannerKpis(plans) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const totalCount = safePlans.length;
  const doneCount = safePlans.filter((p) => p.status === 'done').length;
  const pendingCount = totalCount - doneCount;
  const completionPct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);

  let totalBudgetVnd = 0;
  let completedBudgetVnd = 0;
  const costByCategory = {
    sightseeing: 0,
    food: 0,
    stay: 0,
    transport: 0,
    activity: 0,
  };

  for (const p of safePlans) {
    const cost = Math.max(0, Number(p.estimatedCost) || 0);
    totalBudgetVnd += cost;
    if (p.status === 'done') completedBudgetVnd += cost;
    const cat = VALID_CATEGORIES.includes(p.category) ? p.category : 'sightseeing';
    costByCategory[cat] += cost;
  }

  return {
    totalCount,
    doneCount,
    pendingCount,
    completionPct,
    totalBudgetVnd,
    completedBudgetVnd,
    remainingBudgetVnd: Math.max(0, totalBudgetVnd - completedBudgetVnd),
    costByCategory,
  };
}

/**
 * BR-08: Evaluates total planned expenditure against a user-configured Trip Budget Cap.
 * Boundary Value Analysis (BVA) thresholds:
 *  - ratio < 0.80  -> 'safe'
 *  - 0.80 <= ratio <= 1.00 -> 'warning'
 *  - ratio > 1.00  -> 'over_budget'
 */
export function evaluateBudgetCap(totalBudgetVnd, budgetCapVnd) {
  const total = Math.max(0, Math.round(Number(totalBudgetVnd) || 0));
  const cap = Math.round(Number(budgetCapVnd) || 0);

  if (!Number.isFinite(cap) || cap <= 0) {
    return {
      status: 'unconfigured',
      budgetCapVnd: 0,
      totalBudgetVnd: total,
      usagePct: 0,
      barWidthPct: 0,
      remainingCapVnd: 0,
      overBudgetVnd: 0,
      label: 'Chưa giới hạn trần',
    };
  }

  const ratio = total / cap;
  const usagePct = Math.round(ratio * 1000) / 10;
  const barWidthPct = Math.min(100, Math.max(0, Math.round(ratio * 100)));

  if (total > cap) {
    return {
      status: 'over_budget',
      budgetCapVnd: cap,
      totalBudgetVnd: total,
      usagePct,
      barWidthPct: 100,
      remainingCapVnd: 0,
      overBudgetVnd: total - cap,
      label: 'Vượt ngân sách trần',
    };
  }

  if (ratio >= 0.8) {
    return {
      status: 'warning',
      budgetCapVnd: cap,
      totalBudgetVnd: total,
      usagePct,
      barWidthPct,
      remainingCapVnd: cap - total,
      overBudgetVnd: 0,
      label: 'Sắp chạm trần (≥80%)',
    };
  }

  return {
    status: 'safe',
    budgetCapVnd: cap,
    totalBudgetVnd: total,
    usagePct,
    barWidthPct,
    remainingCapVnd: cap - total,
    overBudgetVnd: 0,
    label: 'Trong ngưỡng an toàn',
  };
}

/**
 * BR-09: Detects time-slot conflicts among pending activities scheduled within < windowMinutes.
 * Completed ('done') items are excluded from conflict warnings.
 */
export function detectScheduleConflicts(plans, windowMinutes = 60) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const thresholdMs = Math.max(1, Number(windowMinutes) || 60) * 60_000;

  const activeTimed = safePlans
    .filter((p) => p && p.status !== 'done' && p.deadline)
    .map((p) => ({ item: p, timeMs: new Date(p.deadline).getTime() }))
    .filter((entry) => Number.isFinite(entry.timeMs))
    .sort((a, b) => a.timeMs - b.timeMs);

  const conflictIdSet = new Set();
  const conflictPairs = [];

  for (let i = 0; i < activeTimed.length; i += 1) {
    for (let j = i + 1; j < activeTimed.length; j += 1) {
      const diffMs = activeTimed[j].timeMs - activeTimed[i].timeMs;
      if (diffMs < thresholdMs) {
        const aId = String(activeTimed[i].item.id);
        const bId = String(activeTimed[j].item.id);
        conflictIdSet.add(aId);
        conflictIdSet.add(bId);
        conflictPairs.push({
          firstId: aId,
          secondId: bId,
          diffMinutes: Math.round(diffMs / 60_000),
        });
      } else {
        break;
      }
    }
  }

  return {
    conflictIds: [...conflictIdSet],
    conflictCount: conflictIdSet.size,
    conflictPairs,
  };
}

/**
 * BR-10: Groups filtered activities chronologically by calendar day (YYYY-MM-DD)
 * and computes per-day VNĐ subtotals and completion counts for Timeline View.
 */
export function groupPlansByDay(plans) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const buckets = new Map();

  for (const p of safePlans) {
    const rawDate = String(p?.deadline || '').trim();
    const match = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);
    const dateKey = match ? match[1] : 'unscheduled';
    if (!buckets.has(dateKey)) {
      buckets.set(dateKey, []);
    }
    buckets.get(dateKey).push(p);
  }

  const sortedKeys = [...buckets.keys()].sort((a, b) => {
    if (a === 'unscheduled') return 1;
    if (b === 'unscheduled') return -1;
    return a.localeCompare(b);
  });

  return sortedKeys.map((dateKey, idx) => {
    const items = [...buckets.get(dateKey)].sort((a, b) => {
      const ta = new Date(a.deadline || 0).getTime() || 0;
      const tb = new Date(b.deadline || 0).getTime() || 0;
      return ta - tb;
    });
    const dayTotalVnd = items.reduce((sum, item) => sum + Math.max(0, Number(item.estimatedCost) || 0), 0);
    const doneCount = items.filter((item) => item.status === 'done').length;

    return {
      dayNumber: idx + 1,
      dateKey,
      items,
      totalCount: items.length,
      doneCount,
      dayTotalVnd,
    };
  });
}

/**
 * BR-11: Serializes and validates portable JSON itinerary backups against corrupt or malicious payloads.
 */
export function serializePlansBackup(plans, budgetCapVnd = 10_000_000) {
  return JSON.stringify(
    {
      schemaVersion: '3.0',
      exportedAt: new Date().toISOString(),
      budgetCapVnd: Math.max(0, Math.round(Number(budgetCapVnd) || 0)),
      plans: Array.isArray(plans) ? plans : [],
    },
    null,
    2
  );
}

export function parseAndValidatePlansJson(rawJsonText) {
  if (typeof rawJsonText !== 'string' || !rawJsonText.trim()) {
    return { valid: false, error: 'INVALID_JSON_SYNTAX', message: 'Tệp JSON trống hoặc không đọc được.' };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch (_) {
    return { valid: false, error: 'INVALID_JSON_SYNTAX', message: 'Cú pháp tệp JSON không hợp lệ.' };
  }

  const rawList = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.plans) ? parsed.plans : null;
  if (!rawList) {
    return {
      valid: false,
      error: 'INVALID_SCHEMA_FORMAT',
      message: 'Cấu trúc JSON phải chứa mảng "plans" hợp lệ.',
    };
  }

  if (rawList.length === 0) {
    return { valid: false, error: 'EMPTY_IMPORT', message: 'Tệp JSON không có hoạt động nào để nhập.' };
  }

  if (rawList.length > 200) {
    return { valid: false, error: 'PAYLOAD_TOO_LARGE', message: 'Tối đa 200 hoạt động trong một lần nhập JSON.' };
  }

  const validatedItems = [];
  const seenIds = new Set();

  for (let i = 0; i < rawList.length; i += 1) {
    const check = validatePlanInput(rawList[i], { allowPastDate: true });
    if (!check.valid) {
      return {
        valid: false,
        error: 'INVALID_ITEM_AT_INDEX',
        index: i,
        itemError: check.error,
        message: `Dòng dữ liệu #${i + 1} không hợp lệ: ${check.message}`,
      };
    }
    let cleanId = String(check.item.id);
    if (seenIds.has(cleanId)) {
      cleanId = `${cleanId}_${i}`;
    }
    seenIds.add(cleanId);
    validatedItems.push({ ...check.item, id: cleanId });
  }

  let importedCap = null;
  if (parsed && !Array.isArray(parsed) && parsed.budgetCapVnd !== undefined) {
    const numCap = Number(parsed.budgetCapVnd);
    if (Number.isFinite(numCap) && numCap >= 0 && numCap <= 10_000_000_000) {
      importedCap = Math.round(numCap);
    }
  }

  return {
    valid: true,
    items: validatedItems,
    budgetCapVnd: importedCap,
  };
}

export function buildPlansCsv(plans) {
  const header = [
    'ID',
    'Destination',
    'Category',
    'Activity_Title',
    'Scheduled_Time',
    'Priority',
    'Status',
    'Estimated_Cost_VND',
    'Notes',
  ];
  const lines = [header.join(',')];
  for (const p of Array.isArray(plans) ? plans : []) {
    lines.push(
      [
        csvSafeCell(p.id),
        csvSafeCell(DESTINATION_LABELS[p.destination] || p.destination || 'Khác'),
        csvSafeCell((CATEGORY_LABELS[p.category] || p.category || '').replace(/^[^\wÀ-ỹ]+\s*/, '')),
        csvSafeCell(p.title),
        csvSafeCell(p.deadline),
        csvSafeCell(PRIORITY_LABELS[p.priority] || p.priority),
        csvSafeCell(p.status === 'done' ? 'Đã đi' : 'Chưa đi'),
        csvSafeCell(p.estimatedCost ?? 0, true),
        csvSafeCell(p.description || ''),
      ].join(',')
    );
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function getDefaultDemoPlans(anchorYear = new Date().getFullYear() + 1) {
  return [
    {
      id: 'demo_hl_1',
      title: 'Du thuyền ngắm hoàng hôn & chèo Kayak Hang Luồn',
      destination: 'halong',
      category: 'activity',
      deadline: `${anchorYear}-04-18T15:30`,
      priority: 'high',
      estimatedCost: 2450000,
      description: 'Check-in cảng Tuần Châu, mang túi chống nước cho điện thoại.',
      status: 'done',
    },
    {
      id: 'demo_ha_2',
      title: 'Thả đèn hoa đăng sông Hoài & thưởng thức Cao Lầu Hội An',
      destination: 'hoian',
      category: 'food',
      deadline: `${anchorYear}-04-20T18:30`,
      priority: 'high',
      estimatedCost: 420000,
      description: 'Ghé quán Cao Lầu Thanh trên đường Thái Phiên trước khi dạo phố cổ.',
      status: 'done',
    },
    {
      id: 'demo_dn_3',
      title: 'Tham quan Bán đảo Sơn Trà & ngắm Cầu Rồng phun lửa',
      destination: 'danang',
      category: 'sightseeing',
      deadline: `${anchorYear}-04-21T20:30`,
      priority: 'medium',
      estimatedCost: 350000,
      description: 'Có mặt tại đầu cầu phía đường Trần Hưng Đạo trước 20:45 tối cuối tuần.',
      status: 'pending',
    },
    {
      id: 'demo_sp_4',
      title: 'Cáp treo đỉnh Fansipan & săn mây đèo Ô Quy Hồ',
      destination: 'sapa',
      category: 'sightseeing',
      deadline: `${anchorYear}-05-02T07:30`,
      priority: 'high',
      estimatedCost: 1150000,
      description: 'Chuẩn bị áo khoác giữ nhiệt, giày thể thao bám tốt.',
      status: 'pending',
    },
    {
      id: 'demo_pq_5',
      title: 'Nghỉ dưỡng Resort Bãi Sao & ngắm hoàng hôn Sunset Town',
      destination: 'phuquoc',
      category: 'stay',
      deadline: `${anchorYear}-05-15T14:00`,
      priority: 'low',
      estimatedCost: 3200000,
      description: 'Đặt xe đón sân bay Phú Quốc trước 24h.',
      status: 'pending',
    },
  ];
}
