/**
 * Itinerary CRUD validation, search/sorting, KPIs, conflict detection,
 * timeline grouping, packing checklist, and JSON/CSV/URL/Zalo serialization.
 */

import { stripVietnameseAccents, csvSafeCell } from './text-and-security.mjs';
import {
  VALID_PRIORITIES,
  VALID_CATEGORIES,
  VALID_DESTINATIONS,
  DESTINATION_LABELS,
  CATEGORY_LABELS,
  PRIORITY_LABELS,
} from './destinations-and-weather.mjs';
import { formatMoney, computeGroupBudgetSplit } from './finance-and-split.mjs';

function toTimestampMs(deadline) {
  return new Date(deadline || 0).getTime() || 0;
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
  const participants = Array.isArray(raw?.participants)
    ? [...new Set(raw.participants.map((s) => String(s ?? '').trim().slice(0, 40)).filter(Boolean))].slice(0, 50)
    : [];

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
      participants,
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
    if (sortBy === 'cost_desc') return (b.estimatedCost || 0) - (a.estimatedCost || 0);
    if (sortBy === 'priority_desc') return (priorityRank[b.priority] || 0) - (priorityRank[a.priority] || 0);
    const ta = toTimestampMs(a.deadline);
    const tb = toTimestampMs(b.deadline);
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
 * BR-09: Flags pending activities scheduled within < windowMinutes of each other.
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
      if (diffMs >= thresholdMs) break;
      const aId = String(activeTimed[i].item.id);
      const bId = String(activeTimed[j].item.id);
      conflictIdSet.add(aId);
      conflictIdSet.add(bId);
      conflictPairs.push({
        firstId: aId,
        secondId: bId,
        diffMinutes: Math.round(diffMs / 60_000),
      });
    }
  }

  return {
    conflictIds: [...conflictIdSet],
    conflictCount: conflictIdSet.size,
    conflictPairs,
  };
}

/**
 * BR-10: Groups activities chronologically by YYYY-MM-DD for Timeline View.
 */
export function groupPlansByDay(plans) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const buckets = new Map();

  for (const p of safePlans) {
    const rawDate = String(p?.deadline || '').trim();
    const match = rawDate.match(/^(\d{4}-\d{2}-\d{2})/);
    const dateKey = match ? match[1] : 'unscheduled';
    if (!buckets.has(dateKey)) buckets.set(dateKey, []);
    buckets.get(dateKey).push(p);
  }

  const sortedKeys = [...buckets.keys()].sort((a, b) => {
    if (a === 'unscheduled') return 1;
    if (b === 'unscheduled') return -1;
    return a.localeCompare(b);
  });

  return sortedKeys.map((dateKey, idx) => {
    const items = [...buckets.get(dateKey)].sort((a, b) => toTimestampMs(a.deadline) - toTimestampMs(b.deadline));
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
 * BR-14: Generates a context-aware packing list tailored to active stops & categories.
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
 * BR-11: Portable JSON backup serialization and strict schema validation.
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
    return { valid: false, error: 'INVALID_SCHEMA_FORMAT', message: 'Cấu trúc JSON phải chứa mảng "plans" hợp lệ.' };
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
    if (seenIds.has(cleanId)) cleanId = `${cleanId}_${i}`;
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

  return { valid: true, items: validatedItems, budgetCapVnd: importedCap };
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
  return `\uFEFF${lines.join('\r\n')}`;
}

/**
 * BR-15: URL-safe Base64 codec for shareable trip tokens (?share=<token>).
 */
function bytesToBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(token) {
  const b64 = String(token).replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) out[i] = binary.charCodeAt(i);
  return out;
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
      item.paidBy || 'Thành viên 1',
      Array.isArray(item.participants) ? item.participants : [],
    ]),
  };
  return bytesToBase64Url(new TextEncoder().encode(JSON.stringify(compact)));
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
          paidBy: row[8] || 'Thành viên 1',
          participants: Array.isArray(row[9]) ? row[9] : [],
        },
        { allowPastDate: true }
      );
      if (!check.valid) return { valid: false, error: 'INVALID_SHARED_ITEM', message: check.message };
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
 * BR-19: Formats a clean emoji-structured Zalo / Messenger itinerary summary.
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
