/**
 * Vietnam-specific travel intelligence:
 * 1. VietQR Napas 247 instant group settlement QR & safe bank transfer memo builder.
 * 2. Door-to-door Vietnam intercity transit estimator (GrabCar, Limousine, Sleeper/Rail, Domestic Flight).
 * 3. Spatio-temporal itinerary feasibility checker, local Vietnamese timing traps & 1-click schedule auto-fix.
 */

import { stripVietnameseAccents } from './text-and-security.mjs';
import { DESTINATION_CATALOG, haversineKm, computeItineraryRoute } from './destinations-and-weather.mjs';

export const VIETQR_BANKS = {
  VCB: { id: 'VCB', code: 'VCB', shortName: 'Vietcombank', bin: '970436' },
  MB: { id: 'MB', code: 'MB', shortName: 'MB Bank', bin: '970422' },
  TCB: { id: 'TCB', code: 'TCB', shortName: 'Techcombank', bin: '970407' },
  ICB: { id: 'ICB', code: 'ICB', shortName: 'VietinBank', bin: '970415' },
  BIDV: { id: 'BIDV', code: 'BIDV', shortName: 'BIDV', bin: '970418' },
  ACB: { id: 'ACB', code: 'ACB', shortName: 'ACB', bin: '970416' },
  VPB: { id: 'VPB', code: 'VPB', shortName: 'VPBank', bin: '970432' },
  TPB: { id: 'TPB', code: 'TPB', shortName: 'TPBank', bin: '970423' },
  VBA: { id: 'VBA', code: 'VBA', shortName: 'Agribank', bin: '970405' },
  STB: { id: 'STB', code: 'STB', shortName: 'Sacombank', bin: '970403' },
};

export function sanitizeTransferMemo(rawText) {
  const ascii = stripVietnameseAccents(String(rawText ?? ''))
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (ascii || 'QUYET TOAN CHUYEN DI').slice(0, 50);
}

export function validateVietQrAccount({ bankId = 'VCB', accountNo = '', accountName = '' } = {}) {
  const key = String(bankId || '').trim().toUpperCase();
  const bank = VIETQR_BANKS[key];
  if (!bank) {
    return { valid: false, error: 'INVALID_BANK', message: 'Vui lòng chọn ngân hàng nhận tiền hợp lệ.' };
  }

  const cleanAccountNo = String(accountNo || '').replace(/\s+/g, '').trim();
  if (!/^\d{6,19}$/.test(cleanAccountNo)) {
    return {
      valid: false,
      error: 'INVALID_ACCOUNT_NO',
      message: 'Số tài khoản nhận tiền phải gồm 6–19 chữ số.',
    };
  }

  const cleanAccountName = stripVietnameseAccents(String(accountName || ''))
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 50);

  return {
    valid: true,
    bank,
    accountNo: cleanAccountNo,
    accountName: cleanAccountName,
  };
}

export function buildVietQrSettlement({
  bankId = 'VCB',
  accountNo = '',
  accountName = '',
  fromMember = 'Thanh vien',
  toMember = 'Thu quy',
  amountVnd = 0,
  tripLabel = 'CHUYEN DI',
} = {}) {
  const check = validateVietQrAccount({ bankId, accountNo, accountName });
  if (!check.valid) return check;

  const amount = Math.max(0, Math.round(Number(amountVnd) || 0));
  if (amount <= 0) {
    return { valid: false, error: 'INVALID_AMOUNT', message: 'Số tiền chuyển khoản phải lớn hơn 0đ.' };
  }

  const memo = sanitizeTransferMemo(`${fromMember} TT ${toMember} ${tripLabel}`);
  const params = new URLSearchParams({
    amount: String(amount),
    addInfo: memo,
  });
  if (check.accountName) {
    params.set('accountName', check.accountName);
  }

  const qrImageUrl = `https://img.vietqr.io/image/${check.bank.code}-${check.accountNo}-compact2.png?${params.toString()}`;
  const formattedVnd = `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;
  const copySummary = [
    `Ngân hàng: ${check.bank.shortName} (${check.bank.code})`,
    `Số tài khoản: ${check.accountNo}`,
    check.accountName ? `Chủ TK: ${check.accountName}` : null,
    `Số tiền: ${formattedVnd}`,
    `Nội dung CK: ${memo}`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    valid: true,
    bank: check.bank,
    accountNo: check.accountNo,
    accountName: check.accountName,
    amountVnd: amount,
    memo,
    qrImageUrl,
    copySummary,
  };
}

function formatDurationVi(totalMinutes) {
  const mins = Math.max(1, Math.round(Number(totalMinutes) || 0));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} phút`;
  if (m === 0) return `${h} giờ`;
  return `${h}h${String(m).padStart(2, '0')}p`;
}

/**
 * Estimates realistic door-to-door Vietnam travel mode, duration, and group cost between two catalog stops.
 */
export function estimateVietnamTransitLeg(fromSlug, toSlug, memberCount = 1) {
  const from = DESTINATION_CATALOG[fromSlug];
  const to = DESTINATION_CATALOG[toSlug];
  const members = Math.min(50, Math.max(1, Math.round(Number(memberCount) || 1)));

  if (!from || !to || from.slug === to.slug) {
    return null;
  }

  const airKm = haversineKm(from.lat, from.lng, to.lat, to.lng);
  const involvesIsland = from.slug === 'phuquoc' || to.slug === 'phuquoc';
  const involvesMountain = from.slug === 'sapa' || to.slug === 'sapa';

  let modeLabel = 'Máy bay nội địa (+ ra sân bay)';
  let modeIcon = '✈️';
  let roadKm = Math.round(airKm);
  let durationMinutes = 240;
  let estimatedCostVnd = 1_450_000 * members;

  if (!involvesIsland && airKm <= 45) {
    modeLabel = 'GrabCar / Xe du lịch nội vùng';
    modeIcon = '🚕';
    roadKm = Math.max(5, Math.round(airKm * 1.28));
    durationMinutes = Math.max(35, Math.round(roadKm * 1.55));
    const carsNeeded = Math.ceil(members / 4);
    estimatedCostVnd = Math.round(roadKm * 11_000 * carsNeeded);
  } else if (!involvesIsland && airKm <= 220) {
    modeLabel = 'Xe Limousine / Ô tô liên tỉnh';
    modeIcon = '🚐';
    roadKm = Math.round(airKm * (involvesMountain ? 1.42 : 1.32));
    const avgSpeedKmh = involvesMountain ? 48 : 58;
    durationMinutes = Math.max(120, Math.round((roadKm / avgSpeedKmh) * 60) + 25);
    estimatedCostVnd = 350_000 * members;
  } else if (!involvesIsland && airKm <= 360) {
    modeLabel = involvesMountain ? 'Xe Cabin giường nằm cao tốc' : 'Tàu hỏa / Xe Limousine đường dài';
    modeIcon = involvesMountain ? '🚌' : '🚆';
    roadKm = Math.round(airKm * (involvesMountain ? 1.45 : 1.34));
    const avgSpeedKmh = involvesMountain ? 48 : 56;
    durationMinutes = Math.max(270, Math.round((roadKm / avgSpeedKmh) * 60) + 35);
    estimatedCostVnd = 450_000 * members;
  } else {
    modeLabel = involvesIsland ? 'Máy bay nội địa / Tàu cao tốc đảo' : 'Máy bay nội địa (+ thủ tục sân bay)';
    modeIcon = '✈️';
    roadKm = Math.round(airKm);
    durationMinutes = 210 + Math.round(airKm / 15);
    estimatedCostVnd = (involvesIsland ? 1_650_000 : 1_450_000) * members;
  }

  return {
    fromSlug: from.slug,
    toSlug: to.slug,
    fromName: from.name,
    toName: to.name,
    airDistanceKm: airKm,
    roadDistanceKm: roadKm,
    modeIcon,
    modeLabel,
    durationMinutes,
    durationText: formatDurationVi(durationMinutes),
    estimatedCostVnd,
    suggestedActivityTitle: `Di chuyển ${from.name} → ${to.name} (${modeLabel.split(' (')[0]})`,
  };
}

export function computeVietnamTransitPlan(plans, memberCount = 1) {
  const baseRoute = computeItineraryRoute(plans);
  const enrichedLegs = [];
  let totalTransitMinutes = 0;
  let totalEstimatedTransitVnd = 0;

  for (let i = 1; i < baseRoute.stops.length; i += 1) {
    const prevStop = baseRoute.stops[i - 1];
    const nextStop = baseRoute.stops[i];
    const leg = estimateVietnamTransitLeg(prevStop.slug, nextStop.slug, memberCount);
    if (leg) {
      enrichedLegs.push(leg);
      totalTransitMinutes += leg.durationMinutes;
      totalEstimatedTransitVnd += leg.estimatedCostVnd;
    }
  }

  return {
    stops: baseRoute.stops,
    legs: enrichedLegs,
    totalAirKm: baseRoute.totalDistanceKm,
    totalTransitMinutes,
    totalTransitText: totalTransitMinutes > 0 ? formatDurationVi(totalTransitMinutes) : '0 phút',
    totalEstimatedTransitVnd,
  };
}

function formatLocalIsoMinute(ms) {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Audits an itinerary for real-world Vietnam travel pitfalls:
 * - IMPOSSIBLE_TRANSIT_GAP: intercity hop scheduled tighter than actual door-to-door travel + 45m stay.
 * - LOCAL_TIMING_TRAP: Dragon Bridge fire show on weekdays, Hoi An lanterns at noon, steep outdoor climbs in midday UV, etc.
 * - WEATHER_OUTDOOR_RISK: outdoor sightseeing/activity at a stop currently forecasting >= 55% rain.
 */
export function analyzeItineraryFeasibility(plans, { weatherByDest = {}, memberCount = 1 } = {}) {
  const safePlans = Array.isArray(plans) ? plans : [];
  const timedPending = safePlans
    .filter((p) => p && p.status !== 'done' && p.deadline)
    .map((p) => ({ item: p, dateObj: new Date(p.deadline), timeMs: new Date(p.deadline).getTime() }))
    .filter((x) => Number.isFinite(x.timeMs))
    .sort((a, b) => a.timeMs - b.timeMs);

  const advisories = [];

  for (let i = 1; i < timedPending.length; i += 1) {
    const prev = timedPending[i - 1];
    const curr = timedPending[i];
    if (
      prev.item.destination &&
      curr.item.destination &&
      prev.item.destination !== curr.item.destination &&
      DESTINATION_CATALOG[prev.item.destination] &&
      DESTINATION_CATALOG[curr.item.destination]
    ) {
      const leg = estimateVietnamTransitLeg(prev.item.destination, curr.item.destination, memberCount);
      if (leg) {
        const gapMinutes = Math.round((curr.timeMs - prev.timeMs) / 60_000);
        const requiredMinutes = leg.durationMinutes + 45;
        if (gapMinutes < requiredMinutes) {
          advisories.push({
            type: 'IMPOSSIBLE_TRANSIT_GAP',
            severity: 'critical',
            planId: String(curr.item.id),
            prevPlanId: String(prev.item.id),
            gapMinutes,
            requiredMinutes,
            shiftByMinutes: requiredMinutes - gapMinutes,
            leg,
            title: `Không kịp di chuyển ${leg.fromName} → ${leg.toName}`,
            message: `"${curr.item.title}" chỉ cách mục trước ${formatDurationVi(Math.max(0, gapMinutes))}, trong khi thực tế cần tối thiểu ~${formatDurationVi(requiredMinutes)} (gồm ${leg.durationText} đi ${leg.modeLabel} + 45p tại điểm trước).`,
          });
        }
      }
    }
  }

  for (const entry of timedPending) {
    const { item, dateObj } = entry;
    const normText = stripVietnameseAccents(`${item.title || ''} ${item.description || ''}`);
    const hourFloat = dateObj.getHours() + dateObj.getMinutes() / 60;
    const dayOfWeek = dateObj.getDay(); // 0=Sun, 5=Fri, 6=Sat

    if (
      normText.includes('cau rong') &&
      (normText.includes('phun lua') || normText.includes('phun nuoc') || hourFloat >= 19.5) &&
      ![0, 5, 6].includes(dayOfWeek)
    ) {
      advisories.push({
        type: 'LOCAL_TIMING_TRAP',
        severity: 'tip',
        planId: String(item.id),
        title: 'Lưu ý lịch Cầu Rồng phun lửa thực tế',
        message: `"${item.title}" đang xếp vào ngày thường — Cầu Rồng (Đà Nẵng) chỉ phun lửa & phun nước lúc 21:00 tối Thứ Sáu, Thứ Bảy, Chủ Nhật và dịp lễ lớn.`,
      });
    } else if (
      (normText.includes('hoa dang') || (item.destination === 'hoian' && normText.includes('pho co'))) &&
      hourFloat >= 10.5 &&
      hourFloat <= 15.0
    ) {
      advisories.push({
        type: 'LOCAL_TIMING_TRAP',
        severity: 'tip',
        planId: String(item.id),
        title: 'Gợi ý khung giờ lên đèn Phố cổ Hội An',
        message: `"${item.title}" đang xếp vào giữa trưa (${dateObj.getHours()}h) — Phố đèn lồng & thả hoa đăng sông Hoài đẹp và mát nhất từ 17:30–21:30.`,
      });
    } else if (
      (normText.includes('hang mua') ||
        normText.includes('ngoa long') ||
        normText.includes('son tra') ||
        normText.includes('cat cat') ||
        normText.includes('bai sao')) &&
      hourFloat >= 11.5 &&
      hourFloat < 14.0
    ) {
      advisories.push({
        type: 'LOCAL_TIMING_TRAP',
        severity: 'tip',
        planId: String(item.id),
        title: 'Cảnh báo nắng gắt giữa trưa ngoài trời',
        message: `"${item.title}" xếp lúc ${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')} dễ gặp nắng gắt đỉnh điểm; nên đi sớm 07:00–10:00 hoặc sau 15:30.`,
      });
    } else if (
      (normText.includes('san may') || normText.includes('fansipan') || normText.includes('o quy ho')) &&
      hourFloat >= 11.0 &&
      hourFloat <= 14.5
    ) {
      advisories.push({
        type: 'LOCAL_TIMING_TRAP',
        severity: 'tip',
        planId: String(item.id),
        title: 'Khung giờ săn mây Tây Bắc hiệu quả nhất',
        message: `"${item.title}" xếp giữa trưa dễ gặp mây mù dày đặc; tỉ lệ săn biển mây cao nhất là 06:00–09:00 sáng hoặc hoàng hôn 16:00–17:45.`,
      });
    }

    const weather = weatherByDest?.[item.destination];
    const isOutdoorCat = item.category === 'sightseeing' || item.category === 'activity';
    if (weather && isOutdoorCat && (Number(weather.rainProb) >= 55 || Number(weather.wmoCode) >= 61)) {
      advisories.push({
        type: 'WEATHER_OUTDOOR_RISK',
        severity: 'warning',
        planId: String(item.id),
        title: `Dự báo mưa cao tại ${DESTINATION_CATALOG[item.destination]?.name || item.destination}`,
        message: `"${item.title}" là hoạt động ngoài trời tại vùng đang báo xác suất mưa ${Math.round(Number(weather.rainProb) || 60)}% — nên chuẩn bị áo mưa hoặc phương án điểm tham quan trong nhà.`,
      });
    }
  }

  return {
    advisories,
    infeasibleTransitCount: advisories.filter((a) => a.type === 'IMPOSSIBLE_TRANSIT_GAP').length,
    timingTrapCount: advisories.filter((a) => a.type === 'LOCAL_TIMING_TRAP').length,
    weatherRiskCount: advisories.filter((a) => a.type === 'WEATHER_OUTDOOR_RISK').length,
  };
}

/**
 * Automatically shifts overlapping or physically unreachable consecutive pending stops
 * forward to the earliest realistic arrival timestamp.
 */
export function autoFixTransitSchedule(plans, memberCount = 1) {
  const safePlans = Array.isArray(plans) ? plans.map((p) => ({ ...p })) : [];
  const indexedPending = safePlans
    .map((p, idx) => ({ idx, p, timeMs: p?.deadline ? new Date(p.deadline).getTime() : Number.NaN }))
    .filter((x) => x.p && x.p.status !== 'done' && Number.isFinite(x.timeMs))
    .sort((a, b) => a.timeMs - b.timeMs);

  let shiftedCount = 0;
  for (let i = 1; i < indexedPending.length; i += 1) {
    const prev = indexedPending[i - 1];
    const curr = indexedPending[i];

    let minGapMin = 60;
    if (
      prev.p.destination &&
      curr.p.destination &&
      prev.p.destination !== curr.p.destination &&
      DESTINATION_CATALOG[prev.p.destination] &&
      DESTINATION_CATALOG[curr.p.destination]
    ) {
      const leg = estimateVietnamTransitLeg(prev.p.destination, curr.p.destination, memberCount);
      if (leg) minGapMin = Math.max(60, leg.durationMinutes + 45);
    }

    const requiredNextMs = prev.timeMs + minGapMin * 60_000;
    if (curr.timeMs < requiredNextMs) {
      curr.timeMs = requiredNextMs;
      const newDeadline = formatLocalIsoMinute(requiredNextMs);
      safePlans[curr.idx] = { ...curr.p, deadline: newDeadline };
      curr.p = safePlans[curr.idx];
      shiftedCount += 1;
    }
  }

  return {
    updatedPlans: safePlans,
    shiftedCount,
  };
}
