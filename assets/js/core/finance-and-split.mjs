/**
 * Financial domain logic: 3-state Trip Budget Cap, multi-currency conversion (VND..KRW),
 * Splitwise group per-person costing, and greedy minimal-transfer debt settlement.
 */

function clampInt(value, min, max, fallback) {
  const parsed = value === '' || value === null || value === undefined ? Number.NaN : Number(value);
  const resolved = Number.isFinite(parsed) ? Math.round(parsed) : fallback;
  return Math.min(max, Math.max(min, resolved));
}

export const CURRENCY_CONFIG = {
  VND: { code: 'VND', vndPerUnit: 1, symbol: 'đ', decimals: 0 },
  USD: { code: 'USD', vndPerUnit: 25_400, symbol: '$', decimals: 2 },
  EUR: { code: 'EUR', vndPerUnit: 27_200, symbol: '€', decimals: 2 },
  JPY: { code: 'JPY', vndPerUnit: 168, symbol: '¥', decimals: 0 },
  KRW: { code: 'KRW', vndPerUnit: 18.5, symbol: '₩', decimals: 0 },
};

/**
 * BR-17: Converts base VNĐ amounts to display currencies with safe fallback to VND.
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
 * BR-08: Evaluates total planned expenditure against a user-configured Trip Budget Cap.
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
 * BR-13: Computes group per-person cost plus contingency reserve percentage.
 */
export function computeGroupBudgetSplit(totalBudgetVnd, memberCount = 1, contingencyPct = 0) {
  const baseTotalVnd = Math.max(0, Math.round(Number(totalBudgetVnd) || 0));
  const members = clampInt(memberCount, 1, 50, 1);
  const bufferPct = clampInt(contingencyPct, 0, 50, 0);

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
 * BR-18: Splitwise-style greedy cash-flow settlement keeping net remainder sum === 0.
 */
export function parseMemberRoster(memberCount = 1, customNamesText = '') {
  const count = clampInt(memberCount, 1, 50, 1);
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

  const paidByMap = new Map(roster.map((name) => [name, 0]));
  const selectiveShareMap = new Map(roster.map((name) => [name, 0]));
  let totalVnd = 0;
  let sharedAllPoolVnd = 0;

  for (const p of safePlans) {
    const cost = Math.max(0, Math.round(Number(p?.estimatedCost) || 0));
    totalVnd += cost;
    const rawPayer = String(p?.paidBy || '').trim();
    const payer = rawPayer && rosterSet.has(rawPayer) ? rawPayer : roster[0];
    paidByMap.set(payer, (paidByMap.get(payer) || 0) + cost);

    const rawParticipants = Array.isArray(p?.participants) ? p.participants : [];
    const matchedBeneficiaries =
      rawParticipants.length > 0 ? roster.filter((member) => rawParticipants.includes(member)) : [];

    if (matchedBeneficiaries.length > 0 && matchedBeneficiaries.length < roster.length) {
      const k = matchedBeneficiaries.length;
      const itemBase = Math.floor(cost / k);
      const itemRem = cost - itemBase * k;
      matchedBeneficiaries.forEach((member, idx) => {
        const share = itemBase + (idx < itemRem ? 1 : 0);
        selectiveShareMap.set(member, (selectiveShareMap.get(member) || 0) + share);
      });
    } else {
      sharedAllPoolVnd += cost;
    }
  }

  const n = roster.length;
  const baseShare = Math.floor(sharedAllPoolVnd / n);
  const remainder = sharedAllPoolVnd - baseShare * n;

  const balances = roster.map((name, idx) => {
    const equalPoolShare = baseShare + (idx < remainder ? 1 : 0);
    const fairShareVnd = equalPoolShare + (selectiveShareMap.get(name) || 0);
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
