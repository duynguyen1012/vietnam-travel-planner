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
  const paidBy = String(raw?.paidBy ?? '').trim().slice(0, 40) || 'Thành viên 1';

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
      paidBy,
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

// ============================================================================
// v4.0 COMMERCIAL PRODUCT ENGINES (Geospatial Route, Group Split, Smart Packing,
// Curated Multi-Day Templates, Zero-Backend URL Sharing & Trip Recommender)
// ============================================================================

export const DESTINATION_CATALOG = {
  halong: {
    slug: 'halong',
    name: 'Vịnh Hạ Long',
    region: 'north',
    regionLabel: 'Miền Bắc',
    lat: 20.9101,
    lng: 107.1839,
    minBudgetVnd: 2_500_000,
    idealDays: [2, 4],
    styles: ['beach', 'heritage', 'resort'],
    bestSeason: 'Tháng 4–6 & 9–11',
    pageUrl: 'halong.html',
    fallbackWeather: { tempC: 26, wmoCode: 1, rainProb: 15 },
  },
  hoian: {
    slug: 'hoian',
    name: 'Phố cổ Hội An',
    region: 'central',
    regionLabel: 'Miền Trung',
    lat: 15.8801,
    lng: 108.338,
    minBudgetVnd: 2_200_000,
    idealDays: [2, 4],
    styles: ['heritage', 'beach'],
    bestSeason: 'Tháng 2–8',
    pageUrl: 'hoian.html',
    fallbackWeather: { tempC: 29, wmoCode: 0, rainProb: 10 },
  },
  sapa: {
    slug: 'sapa',
    name: 'Sa Pa',
    region: 'north',
    regionLabel: 'Miền Bắc',
    lat: 22.3364,
    lng: 103.8438,
    minBudgetVnd: 2_400_000,
    idealDays: [2, 4],
    styles: ['mountain', 'heritage'],
    bestSeason: 'Tháng 3–5 & 9–11',
    pageUrl: 'sapa.html',
    fallbackWeather: { tempC: 17, wmoCode: 2, rainProb: 25 },
  },
  phuquoc: {
    slug: 'phuquoc',
    name: 'Phú Quốc',
    region: 'south',
    regionLabel: 'Miền Nam',
    lat: 10.227,
    lng: 103.9632,
    minBudgetVnd: 3_800_000,
    idealDays: [3, 5],
    styles: ['beach', 'resort'],
    bestSeason: 'Tháng 11–4',
    pageUrl: 'phuquoc.html',
    fallbackWeather: { tempC: 30, wmoCode: 1, rainProb: 20 },
  },
  danang: {
    slug: 'danang',
    name: 'Đà Nẵng',
    region: 'central',
    regionLabel: 'Miền Trung',
    lat: 16.0544,
    lng: 108.2022,
    minBudgetVnd: 2_900_000,
    idealDays: [3, 4],
    styles: ['beach', 'resort', 'heritage'],
    bestSeason: 'Tháng 3–8',
    pageUrl: 'danang.html',
    fallbackWeather: { tempC: 29, wmoCode: 1, rainProb: 15 },
  },
  ninhbinh: {
    slug: 'ninhbinh',
    name: 'Ninh Bình',
    region: 'north',
    regionLabel: 'Miền Bắc',
    lat: 20.2506,
    lng: 105.9745,
    minBudgetVnd: 1_600_000,
    idealDays: [2, 3],
    styles: ['heritage', 'mountain'],
    bestSeason: 'Tháng 3–6 & 9–10',
    pageUrl: 'ninhbinh.html',
    fallbackWeather: { tempC: 25, wmoCode: 2, rainProb: 20 },
  },
};

/**
 * BR-12: Computes great-circle Haversine distance (km) and chronological route legs across destinations.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

export function computeItineraryRoute(plans) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const chronological = [...safePlans]
    .filter((p) => p && DESTINATION_CATALOG[p.destination])
    .sort((a, b) => (new Date(a.deadline || 0).getTime() || 0) - (new Date(b.deadline || 0).getTime() || 0));

  const stops = [];
  for (const p of chronological) {
    const meta = DESTINATION_CATALOG[p.destination];
    const prev = stops.at(-1);
    if (prev && prev.slug === meta.slug) {
      prev.activities.push(p.title);
      prev.stopBudgetVnd += Math.max(0, Number(p.estimatedCost) || 0);
    } else {
      stops.push({
        stopOrder: stops.length + 1,
        slug: meta.slug,
        name: meta.name,
        lat: meta.lat,
        lng: meta.lng,
        activities: [p.title],
        stopBudgetVnd: Math.max(0, Number(p.estimatedCost) || 0),
      });
    }
  }

  let totalDistanceKm = 0;
  const legs = [];
  for (let i = 1; i < stops.length; i += 1) {
    const from = stops[i - 1];
    const to = stops[i];
    const km = haversineKm(from.lat, from.lng, to.lat, to.lng);
    totalDistanceKm += km;
    legs.push({ from: from.name, to: to.name, distanceKm: km });
  }

  return {
    stops,
    legs,
    totalDistanceKm: Math.round(totalDistanceKm * 10) / 10,
  };
}

/**
 * BR-13: Computes Splitwise-style group per-person expenditure & contingency reserve buffer.
 */
export function computeGroupBudgetSplit(totalBudgetVnd, memberCount = 1, contingencyPct = 0) {
  const baseTotalVnd = Math.max(0, Math.round(Number(totalBudgetVnd) || 0));
  const members = Math.min(50, Math.max(1, Math.round(Number(memberCount) || 1)));
  const bufferPct = Math.min(50, Math.max(0, Math.round(Number(contingencyPct) || 0)));

  const contingencyVnd = Math.round(baseTotalVnd * (bufferPct / 100));
  const grandTotalVnd = baseTotalVnd + contingencyVnd;
  const perPersonVnd = Math.ceil(grandTotalVnd / members);

  return {
    baseTotalVnd,
    memberCount: members,
    contingencyPct: bufferPct,
    contingencyVnd,
    grandTotalVnd,
    perPersonVnd,
  };
}

/**
 * BR-14: Generates a context-aware Smart Packing Checklist tailored to active destinations & categories.
 */
export function generateSmartPackingList(plans) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const destSet = new Set(safePlans.map((p) => p?.destination));
  const catSet = new Set(safePlans.map((p) => p?.category));

  const items = [
    { id: 'pk_id_docs', group: 'Giấy tờ & Tài chính', label: 'CCCD / Hộ chiếu & mã đặt vé/khách sạn offline' },
    { id: 'pk_powerbank', group: 'Thiết bị điện tử', label: 'Sạc dự phòng <=20.000mAh & cáp sạc đa năng' },
    { id: 'pk_meds', group: 'Y tế cá nhân', label: 'Thuốc tiêu hóa, say tàu xe & băng cá nhân' },
    { id: 'pk_cash_qr', group: 'Giấy tờ & Tài chính', label: 'Tiền mặt mệnh giá nhỏ & ứng dụng ngân hàng quét QR' },
  ];

  if (destSet.has('halong') || destSet.has('phuquoc') || destSet.has('danang')) {
    items.push(
      { id: 'pk_sunscreen', group: 'Biển & Đảo', label: 'Kem chống nắng SPF50+, kính râm UV400 & mũ rộng vành' },
      { id: 'pk_swim_bag', group: 'Biển & Đảo', label: 'Đồ bơi & túi chống nước bảo vệ điện thoại khi đi tàu/cano' }
    );
  }
  if (destSet.has('sapa')) {
    items.push(
      { id: 'pk_warm_jacket', group: 'Cao nguyên & Săn mây', label: 'Áo khoác gió / giữ nhiệt chống sương lạnh vùng cao' },
      { id: 'pk_trek_shoes', group: 'Cao nguyên & Săn mây', label: 'Giày thể thao/trekking đế bám tốt chống trơn trượt' }
    );
  }
  if (destSet.has('hoian') || destSet.has('ninhbinh')) {
    items.push(
      { id: 'pk_modest_wear', group: 'Di sản & Tâm linh', label: 'Trang phục lịch sự viếng đền chùa / phố cổ' },
      { id: 'pk_walk_sandals', group: 'Di sản & Tâm linh', label: 'Giày bệt êm chân đi bộ phố cổ & leo bậc đá Hang Múa' }
    );
  }
  if (catSet.has('activity')) {
    items.push({ id: 'pk_quickdry', group: 'Vận động ngoài trời', label: 'Khăn thể thao nhanh khô & bình nước cá nhân' });
  }

  return items;
}

/**
 * BR-15: URL-Safe UTF-8 Base64 Codec for Zero-Backend Collaborative Trip Sharing (?share=<token>).
 */
function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(token) {
  const b64 = String(token).replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function encodeShareableTrip(plans, budgetCapVnd = 10_000_000, memberCount = 1) {
  const safePlans = (Array.isArray(plans) ? plans : []).slice(0, 60);
  const compact = {
    v: 4,
    cap: Math.max(0, Math.round(Number(budgetCapVnd) || 0)),
    m: Math.min(50, Math.max(1, Math.round(Number(memberCount) || 1))),
    p: safePlans.map((item) => [
      item.title,
      item.destination || 'other',
      item.category || 'sightseeing',
      item.deadline,
      item.priority || 'medium',
      Math.max(0, Math.round(Number(item.estimatedCost) || 0)),
      item.description || '',
      item.status === 'done' ? 1 : 0,
    ]),
  };
  const bytes = new TextEncoder().encode(JSON.stringify(compact));
  return bytesToBase64Url(bytes);
}

export function decodeShareableTrip(token) {
  if (typeof token !== 'string' || !token.trim() || token.length > 16_000) {
    return { valid: false, error: 'INVALID_SHARE_TOKEN', message: 'Liên kết chia sẻ không hợp lệ.' };
  }
  try {
    const jsonStr = new TextDecoder().decode(base64UrlToBytes(token.trim()));
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.p) || parsed.p.length === 0 || parsed.p.length > 60) {
      return { valid: false, error: 'INVALID_SHARE_SCHEMA', message: 'Dữ liệu liên kết chia sẻ không đúng chuẩn.' };
    }
    const items = [];
    for (let i = 0; i < parsed.p.length; i += 1) {
      const row = parsed.p[i];
      if (!Array.isArray(row) || row.length < 6) {
        return { valid: false, error: 'INVALID_SHARE_ROW', message: 'Mục lịch trình trong liên kết bị hỏng.' };
      }
      const check = validatePlanInput(
        {
          id: `shared_${i + 1}_${Date.now()}`,
          title: row[0],
          destination: row[1],
          category: row[2],
          deadline: row[3],
          priority: row[4],
          estimatedCost: row[5],
          description: row[6] || '',
          status: row[7] === 1 ? 'done' : 'pending',
        },
        { allowPastDate: true }
      );
      if (!check.valid) {
        return { valid: false, error: 'INVALID_SHARED_ITEM', message: check.message };
      }
      items.push(check.item);
    }
    const cap = Number.isFinite(Number(parsed.cap)) && Number(parsed.cap) >= 0 ? Math.round(Number(parsed.cap)) : 10_000_000;
    const members = Math.min(50, Math.max(1, Math.round(Number(parsed.m) || 1)));
    return { valid: true, items, budgetCapVnd: cap, memberCount: members };
  } catch (_) {
    return { valid: false, error: 'INVALID_SHARE_TOKEN', message: 'Không thể giải mã liên kết chia sẻ.' };
  }
}

/**
 * BR-16: Multi-Criteria Smart Destination Recommender & Curated Itinerary Templates.
 */
export function recommendDestinations({ maxBudgetVnd = 10_000_000, days = 3, style = 'all' } = {}) {
  const budget = Math.max(0, Number(maxBudgetVnd) || 0);
  const numDays = Math.max(1, Number(days) || 3);

  return Object.values(DESTINATION_CATALOG)
    .filter((d) => {
      if (d.minBudgetVnd > budget) return false;
      if (style !== 'all' && !d.styles.includes(style)) return false;
      return true;
    })
    .map((d) => {
      const [minD, maxD] = d.idealDays;
      const dayScore = numDays >= minD && numDays <= maxD ? 30 : 15;
      const budgetHeadroom = Math.min(25, Math.round(((budget - d.minBudgetVnd) / Math.max(1, d.minBudgetVnd)) * 20));
      return {
        ...d,
        matchScore: Math.min(99, 45 + dayScore + budgetHeadroom),
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}

export function interpretWeatherCode(wmoCode, tempC = 26, rainProb = 15) {
  const code = Number(wmoCode) || 0;
  const temp = Math.round(Number(tempC) || 26);
  const rain = Math.round(Number(rainProb) || 0);

  let label = 'Nắng đẹp';
  let icon = '☀️';
  if (code >= 1 && code <= 3) {
    label = 'Ít mây, dịu mát';
    icon = '⛅';
  } else if (code >= 45 && code <= 48) {
    label = 'Sương mù nhẹ';
    icon = '🌫️';
  } else if (code >= 51 && code <= 67) {
    label = 'Mưa nhỏ rải rác';
    icon = '🌦️';
  } else if (code >= 71) {
    label = 'Mưa rào / Dông';
    icon = '⛈️';
  }

  let advice = '✨ Thời tiết thuận lợi cho lịch trình tham quan ngoài trời.';
  if (rain >= 55 || code >= 61) {
    advice = '☔ Xác suất mưa cao — nên mang ô/áo mưa và ưu tiên điểm trong nhà.';
  } else if (temp <= 18) {
    advice = '🧥 Trời se lạnh — nhớ chuẩn bị áo khoác giữ nhiệt khi đi sáng sớm/tối.';
  } else if (temp >= 32) {
    advice = '🕶️ Nắng gắt — nhớ thoa kem chống nắng SPF50+ và mang nước điện giải.';
  }

  return { tempC: temp, rainProb: rain, label, icon, advice };
}

export const CURATED_TEMPLATES_META = {
  central_heritage: {
    key: 'central_heritage',
    name: '🏛️ Đà Nẵng – Hội An 4N3Đ',
    budgetCapVnd: 6_500_000,
    summary: 'Biển Mỹ Khê, Bán đảo Sơn Trà, Phố cổ Hội An & Rừng dừa Bảy Mẫu',
  },
  north_wonders: {
    key: 'north_wonders',
    name: '🚢 Hạ Long – Ninh Bình 3N2Đ',
    budgetCapVnd: 5_800_000,
    summary: 'Du thuyền Di sản Vịnh Hạ Long, Hang Sửng Sốt, Tràng An & Hang Múa',
  },
  northwest_clouds: {
    key: 'northwest_clouds',
    name: '🏔️ Sa Pa Săn Mây 3N2Đ',
    budgetCapVnd: 4_900_000,
    summary: 'Đỉnh Fansipan 3.143m, Bản Cát Cát, Đèo Ô Quy Hồ & Lẩu cá tầm',
  },
  pearl_island: {
    key: 'pearl_island',
    name: '🏝️ Phú Quốc Đảo Ngọc 4N3Đ',
    budgetCapVnd: 8_500_000,
    summary: 'Bãi Sao, Cáp treo Hòn Thơm, Lặn san hô Nam Đảo & Sunset Town',
  },
  cross_vietnam: {
    key: 'cross_vietnam',
    name: '🇻🇳 Xuyên Việt Tinh Hoa',
    budgetCapVnd: 10_000_000,
    summary: 'Hành trình 5 điểm đến biểu tượng Bắc – Trung – Nam',
  },
};

export function getCuratedTemplatePlans(templateKey, anchorYear = new Date().getFullYear() + 1) {
  if (templateKey === 'central_heritage') {
    return {
      budgetCapVnd: 6_500_000,
      plans: [
        { id: 'tpl_ch_1', title: 'Đón bình minh Biển Mỹ Khê & thưởng thức Mì Quảng ếch', destination: 'danang', category: 'food', deadline: `${anchorYear}-06-10T07:30`, priority: 'high', estimatedCost: 180000, description: 'Tắm biển sớm và ăn sáng đặc sản miền Trung.', status: 'done' },
        { id: 'tpl_ch_2', title: 'Viếng Chùa Linh Ứng Bán đảo Sơn Trà & ngắm Cầu Rồng', destination: 'danang', category: 'sightseeing', deadline: `${anchorYear}-06-10T16:00`, priority: 'high', estimatedCost: 350000, description: 'Di chuyển xe máy ven biển Hoàng Sa.', status: 'pending' },
        { id: 'tpl_ch_3', title: 'Cáp treo Bà Nà Hills & check-in Cầu Vàng săn mây', destination: 'danang', category: 'activity', deadline: `${anchorYear}-06-11T08:00`, priority: 'high', estimatedCost: 1250000, description: 'Bao gồm vé cáp treo khứ hồi + buffet trưa.', status: 'pending' },
        { id: 'tpl_ch_4', title: 'Nhận phòng Boutique Homestay Phố cổ Hội An (2 đêm)', destination: 'hoian', category: 'stay', deadline: `${anchorYear}-06-11T15:30`, priority: 'medium', estimatedCost: 1900000, description: 'Có xe đạp miễn phí dạo phố cổ.', status: 'pending' },
        { id: 'tpl_ch_5', title: 'Thuyền thúng Rừng dừa Bảy Mẫu & thả hoa đăng sông Hoài', destination: 'hoian', category: 'activity', deadline: `${anchorYear}-06-12T15:30`, priority: 'high', estimatedCost: 650000, description: 'Ăn tối Cao Lầu & Bánh mì Phượng.', status: 'pending' },
      ],
    };
  }
  if (templateKey === 'north_wonders') {
    return {
      budgetCapVnd: 5_800_000,
      plans: [
        { id: 'tpl_nw_1', title: 'Xe Limousine Hà Nội – Cảng Tuần Châu khứ hồi', destination: 'halong', category: 'transport', deadline: `${anchorYear}-05-14T08:00`, priority: 'high', estimatedCost: 650000, description: 'Đón tận nơi khu Phố Cổ.', status: 'done' },
        { id: 'tpl_nw_2', title: 'Du thuyền Vịnh Hạ Long – Hang Sửng Sốt & Kayak Hang Luồn', destination: 'halong', category: 'stay', deadline: `${anchorYear}-05-14T12:00`, priority: 'high', estimatedCost: 2650000, description: 'Trọn gói phòng cabin vịnh + 3 bữa hải sản.', status: 'pending' },
        { id: 'tpl_nw_3', title: 'Tham quan Bảo tàng Quảng Ninh & ăn Chả mực giã tay', destination: 'halong', category: 'food', deadline: `${anchorYear}-05-15T11:30`, priority: 'medium', estimatedCost: 420000, description: 'Check-in kiến trúc kính đen bên bờ vịnh.', status: 'pending' },
        { id: 'tpl_nw_4', title: 'Đò chèo Quần thể Di sản Tràng An tuyến 3 hang động', destination: 'ninhbinh', category: 'sightseeing', deadline: `${anchorYear}-05-16T08:30`, priority: 'high', estimatedCost: 500000, description: 'Mang nón lá và nước uống.', status: 'pending' },
        { id: 'tpl_nw_5', title: 'Chinh phục 486 bậc đá Đỉnh Ngọa Long Hang Múa & Dê núi', destination: 'ninhbinh', category: 'activity', deadline: `${anchorYear}-05-16T15:30`, priority: 'high', estimatedCost: 580000, description: 'Ngắm hoàng hôn xuống cánh đồng Tam Cốc.', status: 'pending' },
      ],
    };
  }
  if (templateKey === 'northwest_clouds') {
    return {
      budgetCapVnd: 4_900_000,
      plans: [
        { id: 'tpl_sp_1', title: 'Xe cabin đôi Hà Nội – Thị trấn Sa Pa khứ hồi', destination: 'sapa', category: 'transport', deadline: `${anchorYear}-10-08T06:30`, priority: 'high', estimatedCost: 750000, description: 'Chạy cao tốc Nội Bài – Lào Cai êm ái.', status: 'done' },
        { id: 'tpl_sp_2', title: 'Bản cổ Cát Cát & thuê trang phục thổ cẩm H’Mông', destination: 'sapa', category: 'sightseeing', deadline: `${anchorYear}-10-08T14:30`, priority: 'medium', estimatedCost: 380000, description: 'Đi giày thể thao đế mềm dễ leo dốc.', status: 'pending' },
        { id: 'tpl_sp_3', title: 'Cáp treo Chinh phục Đỉnh Fansipan 3.143m – Nóc nhà Đông Dương', destination: 'sapa', category: 'activity', deadline: `${anchorYear}-10-09T08:00`, priority: 'high', estimatedCost: 1150000, description: 'Mặc áo giữ nhiệt và mang găng tay ấm.', status: 'pending' },
        { id: 'tpl_sp_4', title: 'Săn hoàng hôn Đèo Ô Quy Hồ & thưởng thức Lẩu cá tầm', destination: 'sapa', category: 'food', deadline: `${anchorYear}-10-09T16:30`, priority: 'high', estimatedCost: 680000, description: 'Ngắm biển mây Tứ đại đỉnh đèo.', status: 'pending' },
        { id: 'tpl_sp_5', title: 'Homestay view thung lũng ruộng bậc thang Tả Van (2 đêm)', destination: 'sapa', category: 'stay', deadline: `${anchorYear}-10-08T13:00`, priority: 'medium', estimatedCost: 1450000, description: 'Bao gồm tắm lá thuốc người Dao Đỏ.', status: 'pending' },
      ],
    };
  }
  if (templateKey === 'pearl_island') {
    return {
      budgetCapVnd: 8_500_000,
      plans: [
        { id: 'tpl_pq_1', title: 'Vé máy bay khứ hồi & xe đón Sân bay Quốc tế Phú Quốc', destination: 'phuquoc', category: 'transport', deadline: `${anchorYear}-12-04T09:00`, priority: 'high', estimatedCost: 2400000, description: 'Check-in online trước 24h.', status: 'done' },
        { id: 'tpl_pq_2', title: 'Resort ven biển Dương Đông / Bãi Sao (3 đêm)', destination: 'phuquoc', category: 'stay', deadline: `${anchorYear}-12-04T14:00`, priority: 'high', estimatedCost: 3100000, description: 'Bao gồm buffet sáng hướng biển.', status: 'pending' },
        { id: 'tpl_pq_3', title: 'Tour Cano 3 đảo Nam Đảo & lặn ngắm san hô Hòn Gầm Ghì', destination: 'phuquoc', category: 'activity', deadline: `${anchorYear}-12-05T08:30`, priority: 'high', estimatedCost: 950000, description: 'Chụp ảnh SUP & ăn trưa hải sản trên đảo.', status: 'pending' },
        { id: 'tpl_pq_4', title: 'Cáp treo vượt biển Hòn Thơm & ngắm hoàng hôn Cầu Hôn', destination: 'phuquoc', category: 'sightseeing', deadline: `${anchorYear}-12-06T14:30`, priority: 'high', estimatedCost: 850000, description: 'Canh mặt trời lặn lúc 17:15 tại Sunset Town.', status: 'pending' },
        { id: 'tpl_pq_5', title: 'Bún quậy Kiến Xây & chợ đêm hải sản Dương Đông', destination: 'phuquoc', category: 'food', deadline: `${anchorYear}-12-06T19:30`, priority: 'medium', estimatedCost: 550000, description: 'Thử nhum biển nướng mỡ hành và gỏi cá trích.', status: 'pending' },
      ],
    };
  }
  return {
    budgetCapVnd: 10_000_000,
    plans: getDefaultDemoPlans(anchorYear),
  };
}

// ============================================================================
// v4.5 COMMERCIAL EXPANSION (Multi-Currency, Splitwise Debt Settlement,
// Zalo/Messenger Share Text Formatter)
// ============================================================================

export const CURRENCY_CONFIG = {
  VND: { code: 'VND', vndPerUnit: 1, symbol: 'đ', decimals: 0 },
  USD: { code: 'USD', vndPerUnit: 25_400, symbol: '$', decimals: 2 },
  EUR: { code: 'EUR', vndPerUnit: 27_200, symbol: '€', decimals: 2 },
  JPY: { code: 'JPY', vndPerUnit: 168, symbol: '¥', decimals: 0 },
  KRW: { code: 'KRW', vndPerUnit: 18.5, symbol: '₩', decimals: 0 },
};

/**
 * BR-17: Converts base VNĐ amounts to traveler display currencies with zero-fallback safety.
 */
export function convertVndToCurrency(amountVnd, currencyCode = 'VND') {
  const safeVnd = Number(amountVnd) || 0;
  const cfg = CURRENCY_CONFIG[String(currencyCode).toUpperCase()] || CURRENCY_CONFIG.VND;
  const raw = safeVnd / cfg.vndPerUnit;
  const factor = 10 ** cfg.decimals;
  return Math.round(raw * factor) / factor;
}

export function formatMoney(amountVnd, currencyCode = 'VND') {
  const cfg = CURRENCY_CONFIG[String(currencyCode).toUpperCase()] || CURRENCY_CONFIG.VND;
  const converted = convertVndToCurrency(amountVnd, cfg.code);
  if (cfg.code === 'VND') {
    return `${new Intl.NumberFormat('vi-VN').format(Math.round(converted))}đ`;
  }
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(converted);
  return `${cfg.symbol}${formatted}`;
}

/**
 * BR-18: Splitwise-Style Greedy Cash-Flow Debt Settlement Engine.
 * Tracks who paid for each item (`paidBy`), distributes integer VNĐ remainder fairly,
 * and returns minimal transfers `{ from, to, amountVnd }` so net sum === 0.
 */
export function parseMemberRoster(memberCount = 1, customNamesText = '') {
  const count = Math.min(50, Math.max(1, Math.round(Number(memberCount) || 1)));
  const rawNames = String(customNamesText || '')
    .split(',')
    .map((s) => s.trim().slice(0, 40))
    .filter(Boolean);

  const roster = [];
  const seen = new Set();
  for (let i = 0; i < count; i += 1) {
    let label = rawNames[i] || `Thành viên ${i + 1}`;
    if (seen.has(label)) label = `${label} (${i + 1})`;
    seen.add(label);
    roster.push(label);
  }
  return roster;
}

export function computeDebtSettlements(plans, memberCount = 1, customNamesText = '') {
  const safePlans = Array.isArray(plans) ? plans : [];
  const roster = parseMemberRoster(memberCount, customNamesText);
  const rosterSet = new Set(roster);

  const paidByMap = new Map();
  for (const name of roster) paidByMap.set(name, 0);

  let totalVnd = 0;
  for (const p of safePlans) {
    const cost = Math.max(0, Math.round(Number(p?.estimatedCost) || 0));
    totalVnd += cost;
    const rawPayer = String(p?.paidBy || '').trim();
    const payer = rawPayer && rosterSet.has(rawPayer) ? rawPayer : roster[0];
    paidByMap.set(payer, (paidByMap.get(payer) || 0) + cost);
  }

  const n = roster.length;
  const baseShare = Math.floor(totalVnd / n);
  const remainder = totalVnd - baseShare * n;

  const balances = roster.map((name, idx) => {
    const fairShareVnd = baseShare + (idx < remainder ? 1 : 0);
    const paidVnd = paidByMap.get(name) || 0;
    return {
      member: name,
      paidVnd,
      fairShareVnd,
      netVnd: paidVnd - fairShareVnd,
    };
  });

  const creditors = balances.filter((b) => b.netVnd > 0).map((b) => ({ ...b })).sort((a, b) => b.netVnd - a.netVnd);
  const debtors = balances
    .filter((b) => b.netVnd < 0)
    .map((b) => ({ member: b.member, oweVnd: -b.netVnd }))
    .sort((a, b) => b.oweVnd - a.oweVnd);

  const transfers = [];
  let ci = 0;
  let di = 0;
  while (ci < creditors.length && di < debtors.length) {
    const cr = creditors[ci];
    const db = debtors[di];
    const settleVnd = Math.min(cr.netVnd, db.oweVnd);
    if (settleVnd > 0) {
      transfers.push({ from: db.member, to: cr.member, amountVnd: settleVnd });
    }
    cr.netVnd -= settleVnd;
    db.oweVnd -= settleVnd;
    if (cr.netVnd === 0) ci += 1;
    if (db.oweVnd === 0) di += 1;
  }

  return {
    totalVnd,
    memberCount: n,
    roster,
    balances,
    transfers,
  };
}

/**
 * BR-19: Formats a clean emoji-structured Zalo / Messenger group chat itinerary summary.
 */
export function formatItineraryShareText(plans, { memberCount = 1, contingencyPct = 0, currency = 'VND' } = {}) {
  const safePlans = Array.isArray(plans) ? plans : [];
  if (safePlans.length === 0) {
    return '✈️ Lịch trình Vietnam Travel hiện chưa có hoạt động nào.';
  }

  const kpi = computePlannerKpis(safePlans);
  const split = computeGroupBudgetSplit(kpi.totalBudgetVnd, memberCount, contingencyPct);
  const groups = groupPlansByDay(safePlans);

  const lines = [
    `✈️ LỊCH TRÌNH DU LỊCH VIỆT NAM (${safePlans.length} hoạt động)`,
    `💰 Tổng dự kiến: ${formatMoney(kpi.totalBudgetVnd, currency)}`,
  ];

  if (split.memberCount > 1) {
    lines.push(
      `👥 Chia ${split.memberCount} người (+${split.contingencyPct}% dự phòng): ${formatMoney(split.perPersonVnd, currency)} / người`
    );
  }

  for (const grp of groups) {
    lines.push('');
    lines.push(`📅 Ngày ${grp.dayNumber} (${grp.dateKey}) — ${formatMoney(grp.dayTotalVnd, currency)}:`);
    for (const item of grp.items) {
      const timePart = String(item.deadline || '').slice(11, 16) || '--:--';
      const destName = DESTINATION_LABELS[item.destination] || 'Việt Nam';
      const mark = item.status === 'done' ? '✅' : '⏳';
      lines.push(`  ${mark} ${timePart} | ${item.title} (${destName}) — ${formatMoney(item.estimatedCost, currency)}`);
    }
  }

  return lines.join('\n');
}
