import test from 'node:test';
import assert from 'node:assert/strict';

import {
  stripVietnameseAccents,
  escapeHtml,
  csvSafeCell,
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
  DESTINATION_CATALOG,
  haversineKm,
  computeItineraryRoute,
  computeGroupBudgetSplit,
  generateSmartPackingList,
  encodeShareableTrip,
  decodeShareableTrip,
  recommendDestinations,
  interpretWeatherCode,
  CURATED_TEMPLATES_META,
  getCuratedTemplatePlans,
  CURRENCY_CONFIG,
  convertVndToCurrency,
  formatMoney,
  parseMemberRoster,
  computeDebtSettlements,
  formatItineraryShareText,
  VIETQR_BANKS,
  sanitizeTransferMemo,
  validateVietQrAccount,
  buildVietQrSettlement,
  estimateVietnamTransitLeg,
  computeVietnamTransitPlan,
  analyzeItineraryFeasibility,
  autoFixTransitSchedule,
} from '../assets/js/planner-core.mjs';

const FIXED_NOW = new Date('2026-06-01T08:00:00Z');

test('TC-TRV-01: validatePlanInput accepts valid activity and normalizes enums & rounded VND cost', () => {
  const res = validatePlanInput(
    {
      title: '  Chèo Kayak Vịnh Lan Hạ  ',
      destination: 'halong',
      category: 'activity',
      deadline: '2026-06-15T14:30',
      priority: 'high',
      estimatedCost: '450000.4',
      description: '  Mang túi chống nước  ',
    },
    { now: FIXED_NOW }
  );

  assert.equal(res.valid, true);
  assert.equal(res.item.title, 'Chèo Kayak Vịnh Lan Hạ');
  assert.equal(res.item.destination, 'halong');
  assert.equal(res.item.category, 'activity');
  assert.equal(res.item.priority, 'high');
  assert.equal(res.item.estimatedCost, 450000);
  assert.equal(res.item.description, 'Mang túi chống nước');
  assert.equal(res.item.status, 'pending');
  assert.match(res.item.id, /^plan_/);
});

test('TC-TRV-02: validatePlanInput rejects missing/overlong title, invalid/past date, and out-of-range cost', () => {
  const missingTitle = validatePlanInput({ title: '   ', deadline: '2026-06-10T09:00' }, { now: FIXED_NOW });
  assert.equal(missingTitle.valid, false);
  assert.equal(missingTitle.error, 'MISSING_TITLE');

  const overlongTitle = validatePlanInput(
    { title: 'A'.repeat(121), deadline: '2026-06-10T09:00' },
    { now: FIXED_NOW }
  );
  assert.equal(overlongTitle.valid, false);
  assert.equal(overlongTitle.error, 'TITLE_TOO_LONG');

  const badDate = validatePlanInput({ title: 'Dạo phố cổ', deadline: 'not-a-date' }, { now: FIXED_NOW });
  assert.equal(badDate.valid, false);
  assert.equal(badDate.error, 'INVALID_DATETIME');

  const pastDate = validatePlanInput(
    { title: 'Dạo phố cổ', deadline: '2026-05-01T09:00' },
    { allowPastDate: false, now: FIXED_NOW }
  );
  assert.equal(pastDate.valid, false);
  assert.equal(pastDate.error, 'PAST_DATETIME');

  const negativeCost = validatePlanInput(
    { title: 'Ăn hải sản', deadline: '2026-06-10T19:00', estimatedCost: -10000 },
    { now: FIXED_NOW }
  );
  assert.equal(negativeCost.valid, false);
  assert.equal(negativeCost.error, 'INVALID_COST');

  const overflowCost = validatePlanInput(
    { title: 'Thuê chuyên cơ', deadline: '2026-06-10T19:00', estimatedCost: 1_500_000_000 },
    { now: FIXED_NOW }
  );
  assert.equal(overflowCost.valid, false);
  assert.equal(overflowCost.error, 'INVALID_COST');
});

test('TC-TRV-03: Edit mode allows updating historical/past-dated items while preserving ID and status', () => {
  const edited = validatePlanInput(
    {
      id: 'demo_hl_1',
      title: 'Du thuyền Hạ Long (đã cập nhật chi phí)',
      destination: 'halong',
      category: 'stay',
      deadline: '2025-12-20T15:00',
      priority: 'high',
      estimatedCost: 2800000,
      status: 'done',
    },
    { allowPastDate: true, now: FIXED_NOW }
  );

  assert.equal(edited.valid, true);
  assert.equal(edited.item.id, 'demo_hl_1');
  assert.equal(edited.item.status, 'done');
  assert.equal(edited.item.estimatedCost, 2800000);
});

test('TC-TRV-04: Vietnamese accent-insensitive search, multi-criteria filtering, and deterministic sorting', () => {
  assert.equal(stripVietnameseAccents('Phố cổ Hội An - Đà Nẵng'), 'pho co hoi an - da nang');

  const demo = getDefaultDemoPlans(2027);
  const byUnaccentedFood = filterAndSortPlans(demo, { keyword: 'cao lau hoi an' });
  assert.equal(byUnaccentedFood.length, 1);
  assert.equal(byUnaccentedFood[0].destination, 'hoian');

  const byDestLabel = filterAndSortPlans(demo, { keyword: 'phu quoc' });
  assert.equal(byDestLabel.length, 1);
  assert.equal(byDestLabel[0].id, 'demo_pq_5');

  const pendingOnly = filterAndSortPlans(demo, { status: 'pending', sortBy: 'cost_desc' });
  assert.equal(pendingOnly.length, 3);
  assert.ok(pendingOnly[0].estimatedCost >= pendingOnly[1].estimatedCost);
  assert.ok(pendingOnly[1].estimatedCost >= pendingOnly[2].estimatedCost);

  const byPriority = filterAndSortPlans(demo, { sortBy: 'priority_desc' });
  assert.equal(byPriority[0].priority, 'high');
  assert.equal(byPriority.at(-1).priority, 'low');
});

test('TC-TRV-05: computePlannerKpis handles empty state safely and aggregates VND budgets accurately', () => {
  const emptyKpi = computePlannerKpis([]);
  assert.equal(emptyKpi.totalCount, 0);
  assert.equal(emptyKpi.completionPct, 0);
  assert.equal(emptyKpi.totalBudgetVnd, 0);
  assert.equal(emptyKpi.remainingBudgetVnd, 0);

  const demo = getDefaultDemoPlans(2027);
  const kpi = computePlannerKpis(demo);
  assert.equal(kpi.totalCount, 5);
  assert.equal(kpi.doneCount, 2);
  assert.equal(kpi.pendingCount, 3);
  assert.equal(kpi.completionPct, 40);
  assert.equal(kpi.totalBudgetVnd, 2450000 + 420000 + 350000 + 1150000 + 3200000);
  assert.equal(kpi.completedBudgetVnd, 2450000 + 420000);
  assert.equal(kpi.remainingBudgetVnd, 350000 + 1150000 + 3200000);
  assert.equal(kpi.costByCategory.sightseeing, 350000 + 1150000);
  assert.equal(kpi.costByCategory.stay, 3200000);
});

test('TC-TRV-06: escapeHtml neutralizes DOM XSS payloads in titles and notes', () => {
  const payload = `<img src=x onerror="alert('xss')"> & 'quote'`;
  const safe = escapeHtml(payload);
  assert.equal(safe, '&lt;img src=x onerror=&quot;alert(&#39;xss&#39;)&quot;&gt; &amp; &#39;quote&#39;');
  assert.ok(!safe.includes('<img'));
});

test('TC-TRV-07: buildPlansCsv emits UTF-8 BOM and neutralizes Excel/Sheets formula injection', () => {
  const maliciousPlans = [
    {
      id: 'xss_csv_1',
      destination: 'danang',
      category: 'food',
      title: '=CMD|\'/C calc\'!A0',
      deadline: '2027-05-01T12:00',
      priority: 'high',
      status: 'pending',
      estimatedCost: 250000,
      description: '@SUM(1+1) "quoted"',
    },
  ];

  const csv = buildPlansCsv(maliciousPlans);
  assert.ok(csv.startsWith('\uFEFFID,Destination,Category,'));
  assert.ok(csv.includes('\r\n'));
  assert.ok(csv.includes(`"'=CMD|'/C calc'!A0"`));
  assert.ok(csv.includes(`"'@SUM(1+1) ""quoted"""`));
  assert.equal(csvSafeCell('+100-200'), `"'` + `+100-200"`);
});

test('TC-TRV-12: evaluateBudgetCap enforces exact ISTQB BVA thresholds (0, <80%, 80%, 100%, >100%)', () => {
  assert.equal(evaluateBudgetCap(5_000_000, 0).status, 'unconfigured');
  assert.equal(evaluateBudgetCap(5_000_000, -100).status, 'unconfigured');

  const safeBelow80 = evaluateBudgetCap(7_999_000, 10_000_000);
  assert.equal(safeBelow80.status, 'safe');
  assert.equal(safeBelow80.remainingCapVnd, 2_001_000);

  const exact80 = evaluateBudgetCap(8_000_000, 10_000_000);
  assert.equal(exact80.status, 'warning');
  assert.equal(exact80.usagePct, 80);

  const exact100 = evaluateBudgetCap(10_000_000, 10_000_000);
  assert.equal(exact100.status, 'warning');
  assert.equal(exact100.remainingCapVnd, 0);
  assert.equal(exact100.overBudgetVnd, 0);

  const over100 = evaluateBudgetCap(10_001_000, 10_000_000);
  assert.equal(over100.status, 'over_budget');
  assert.equal(over100.overBudgetVnd, 1_000);
  assert.equal(over100.barWidthPct, 100);
});

test('TC-TRV-13: detectScheduleConflicts flags pending items <60m apart and ignores completed items', () => {
  const conflict59 = detectScheduleConflicts([
    { id: 'p1', status: 'pending', deadline: '2026-08-10T09:00' },
    { id: 'p2', status: 'pending', deadline: '2026-08-10T09:59' },
  ]);
  assert.equal(conflict59.conflictCount, 2);
  assert.deepEqual(conflict59.conflictIds.sort(), ['p1', 'p2']);

  const safe60 = detectScheduleConflicts([
    { id: 'p1', status: 'pending', deadline: '2026-08-10T09:00' },
    { id: 'p2', status: 'pending', deadline: '2026-08-10T10:00' },
  ]);
  assert.equal(safe60.conflictCount, 0);

  const doneExcluded = detectScheduleConflicts([
    { id: 'p1', status: 'done', deadline: '2026-08-10T09:00' },
    { id: 'p2', status: 'pending', deadline: '2026-08-10T09:15' },
  ]);
  assert.equal(doneExcluded.conflictCount, 0);
});

test('TC-TRV-14: groupPlansByDay groups chronologically, handles unscheduled items, and sums daily VND subtotals', () => {
  const groups = groupPlansByDay([
    { id: '3', title: 'Chưa xếp ngày', deadline: '', estimatedCost: 100000, status: 'pending' },
    { id: '2', title: 'Chiều Ngày 1', deadline: '2027-04-18T15:00', estimatedCost: 600000, status: 'pending' },
    { id: '1', title: 'Sáng Ngày 1', deadline: '2027-04-18T08:30', estimatedCost: 400000, status: 'done' },
    { id: '4', title: 'Sáng Ngày 2', deadline: '2027-04-19T09:00', estimatedCost: 250000, status: 'pending' },
  ]);

  assert.equal(groups.length, 3);
  assert.equal(groups[0].dateKey, '2027-04-18');
  assert.equal(groups[0].dayNumber, 1);
  assert.equal(groups[0].dayTotalVnd, 1_000_000);
  assert.equal(groups[0].doneCount, 1);
  assert.deepEqual(groups[0].items.map((x) => x.id), ['1', '2']);
  assert.equal(groups[2].dateKey, 'unscheduled');
});

test('TC-TRV-15: serializePlansBackup & parseAndValidatePlansJson enforce strict schema and boundary guards', () => {
  assert.equal(parseAndValidatePlansJson('').error, 'INVALID_JSON_SYNTAX');
  assert.equal(parseAndValidatePlansJson('{malformed').error, 'INVALID_JSON_SYNTAX');
  assert.equal(parseAndValidatePlansJson('{"plans": "bad"}').error, 'INVALID_SCHEMA_FORMAT');
  assert.equal(parseAndValidatePlansJson('[]').error, 'EMPTY_IMPORT');

  const overflow = Array.from({ length: 201 }, (_, i) => ({
    id: `id_${i}`,
    title: 'Hợp lệ',
    deadline: '2027-05-01T09:00',
  }));
  assert.equal(parseAndValidatePlansJson(JSON.stringify(overflow)).error, 'PAYLOAD_TOO_LARGE');

  const tamperedCost = JSON.stringify([{ title: 'Hack', deadline: '2027-05-01T09:00', estimatedCost: -999 }]);
  const badRes = parseAndValidatePlansJson(tamperedCost);
  assert.equal(badRes.valid, false);
  assert.equal(badRes.error, 'INVALID_ITEM_AT_INDEX');
  assert.equal(badRes.itemError, 'INVALID_COST');

  // Round-trip + duplicate ID deduplication
  const demo = getDefaultDemoPlans(2027);
  const dupPayload = serializePlansBackup([demo[0], { ...demo[0] }], 9_200_000);
  const restored = parseAndValidatePlansJson(dupPayload);
  assert.equal(restored.valid, true);
  assert.equal(restored.items.length, 2);
  assert.notEqual(restored.items[0].id, restored.items[1].id);
  assert.equal(restored.budgetCapVnd, 9_200_000);
});

test('TC-TRV-16: haversineKm & computeItineraryRoute aggregate consecutive stops and multi-city leg distances', () => {
  assert.equal(haversineKm(20.9101, 107.1839, 20.9101, 107.1839), 0);
  const dnToHa = haversineKm(
    DESTINATION_CATALOG.danang.lat,
    DESTINATION_CATALOG.danang.lng,
    DESTINATION_CATALOG.hoian.lat,
    DESTINATION_CATALOG.hoian.lng
  );
  assert.ok(dnToHa > 20 && dnToHa < 35, `Expected Da Nang -> Hoi An ~24km, got ${dnToHa}`);

  const route = computeItineraryRoute([
    { title: 'Stop 1', destination: 'halong', deadline: '2027-04-18T08:00', estimatedCost: 500000 },
    { title: 'Stop 1b (merge same city)', destination: 'halong', deadline: '2027-04-18T14:00', estimatedCost: 300000 },
    { title: 'Stop 2', destination: 'hoian', deadline: '2027-04-20T09:00', estimatedCost: 700000 },
    { title: 'Ignored Unknown', destination: 'other', deadline: '2027-04-21T09:00', estimatedCost: 100000 },
  ]);
  assert.equal(route.stops.length, 2);
  assert.equal(route.stops[0].stopBudgetVnd, 800000);
  assert.equal(route.stops[0].activities.length, 2);
  assert.equal(route.legs.length, 1);
  assert.ok(route.totalDistanceKm > 500);
  assert.deepEqual(computeItineraryRoute([]), { stops: [], legs: [], totalDistanceKm: 0 });
});

test('TC-TRV-17: computeGroupBudgetSplit handles contingency %, per-person ceiling rounding & member bounds', () => {
  const split = computeGroupBudgetSplit(7_570_000, 3, 10);
  assert.equal(split.baseTotalVnd, 7_570_000);
  assert.equal(split.memberCount, 3);
  assert.equal(split.contingencyPct, 10);
  assert.equal(split.contingencyVnd, 757_000);
  assert.equal(split.grandTotalVnd, 8_327_000);
  assert.equal(split.perPersonVnd, 2_775_667);

  const clamped = computeGroupBudgetSplit(-500, 999, 999);
  assert.equal(clamped.baseTotalVnd, 0);
  assert.equal(clamped.memberCount, 50);
  assert.equal(clamped.contingencyPct, 50);
  assert.equal(clamped.perPersonVnd, 0);
});

test('TC-TRV-18: generateSmartPackingList adapts dynamically across sea, alpine, heritage & outdoor categories', () => {
  const baseOnly = generateSmartPackingList([{ destination: 'other', category: 'stay' }]);
  assert.equal(baseOnly.length, 4);

  const fullTrip = generateSmartPackingList([
    { destination: 'phuquoc', category: 'activity' },
    { destination: 'sapa', category: 'sightseeing' },
    { destination: 'ninhbinh', category: 'food' },
  ]);
  const ids = new Set(fullTrip.map((i) => i.id));
  assert.ok(ids.has('pk_sunscreen') && ids.has('pk_swim_bag'));
  assert.ok(ids.has('pk_warm_jacket') && ids.has('pk_trek_shoes'));
  assert.ok(ids.has('pk_modest_wear') && ids.has('pk_walk_sandals'));
  assert.ok(ids.has('pk_quickdry'));
});

test('TC-TRV-19: encodeShareableTrip & decodeShareableTrip preserve Vietnamese UTF-8 and reject tampered tokens', () => {
  const demo = getDefaultDemoPlans(2027);
  const token = encodeShareableTrip(demo, 9_250_000, 4);
  assert.match(token, /^[A-Za-z0-9_-]+$/);

  const decoded = decodeShareableTrip(token);
  assert.equal(decoded.valid, true);
  assert.equal(decoded.items.length, 5);
  assert.equal(decoded.budgetCapVnd, 9_250_000);
  assert.equal(decoded.memberCount, 4);
  assert.equal(decoded.items[1].title, demo[1].title);

  assert.equal(decodeShareableTrip('').valid, false);
  assert.equal(decodeShareableTrip('not_valid_base64!@#').valid, false);

  // Valid JSON structure but negative cost row inside share token
  const evilPayload = Buffer.from(
    JSON.stringify({ v: 4, cap: 1000, m: 1, p: [['Tampered', 'halong', 'food', '2028-01-01T10:00', 'high', -100, '', 0]] }),
    'utf-8'
  ).toString('base64url');
  assert.equal(decodeShareableTrip(evilPayload).valid, false);
});

test('TC-TRV-20: recommendDestinations, interpretWeatherCode & all curated templates work consistently', () => {
  const mountainRecs = recommendDestinations({ maxBudgetVnd: 2_500_000, days: 3, style: 'mountain' });
  assert.ok(mountainRecs.some((d) => d.slug === 'sapa'));
  assert.ok(mountainRecs.some((d) => d.slug === 'ninhbinh'));
  assert.ok(mountainRecs.every((d) => d.minBudgetVnd <= 2_500_000 && d.matchScore <= 99));

  assert.equal(interpretWeatherCode(0, 26, 10).icon, '☀️');
  assert.equal(interpretWeatherCode(2, 16, 20).icon, '⛅');
  assert.match(interpretWeatherCode(2, 16, 20).advice, /áo khoác/);
  assert.equal(interpretWeatherCode(45, 22, 20).icon, '🌫️');
  assert.equal(interpretWeatherCode(61, 25, 80).icon, '🌦️');
  assert.match(interpretWeatherCode(95, 33, 10).advice, /Mưa|mưa/);
  assert.match(interpretWeatherCode(0, 34, 10).advice, /kem chống nắng/);

  for (const key of Object.keys(CURATED_TEMPLATES_META)) {
    const tpl = getCuratedTemplatePlans(key, 2027);
    assert.ok(tpl.budgetCapVnd >= 4_900_000);
    assert.equal(tpl.plans.length, 5);
  }
});

test('TC-TRV-21: CURRENCY_CONFIG, convertVndToCurrency & formatMoney convert and format VND/USD/EUR/JPY/KRW safely', () => {
  assert.ok(CURRENCY_CONFIG.USD.vndPerUnit > 20_000);
  assert.equal(convertVndToCurrency(2_540_000, 'USD'), 100);
  assert.equal(convertVndToCurrency(2_720_000, 'eur'), 100);
  assert.equal(convertVndToCurrency(250_000, 'UNKNOWN'), 250_000);
  assert.equal(convertVndToCurrency('invalid', 'USD'), 0);

  assert.equal(formatMoney(1_500_000, 'VND'), '1.500.000đ');
  assert.equal(formatMoney(2_540_000, 'USD'), '$100.00');
  assert.equal(formatMoney(2_720_000, 'EUR'), '€100.00');
  assert.equal(formatMoney(1_680_000, 'JPY'), '¥10,000');
  assert.equal(formatMoney(185_000, 'KRW'), '₩10,000');
  assert.equal(formatMoney(null, 'USD'), '$0.00');
});

test('TC-TRV-22: parseMemberRoster deduplicates names & computeDebtSettlements distributes odd VND remainder with zero net sum', () => {
  assert.deepEqual(parseMemberRoster(0, ''), ['Thành viên 1']);
  assert.deepEqual(parseMemberRoster(4, 'Duy, Duy, Lan'), ['Duy', 'Duy (2)', 'Lan', 'Thành viên 4']);

  const res = computeDebtSettlements(
    [{ estimatedCost: 100_000, paidBy: 'Duy' }],
    3,
    'Duy, Minh, Lan'
  );
  assert.equal(res.totalVnd, 100_000);
  assert.equal(res.balances[0].fairShareVnd, 33_334);
  assert.equal(res.balances[1].fairShareVnd, 33_333);
  assert.equal(res.balances[2].fairShareVnd, 33_333);

  const netSum = res.balances.reduce((acc, b) => acc + b.netVnd, 0);
  assert.equal(netSum, 0);
  assert.deepEqual(res.transfers, [
    { from: 'Minh', to: 'Duy', amountVnd: 33_333 },
    { from: 'Lan', to: 'Duy', amountVnd: 33_333 },
  ]);
});

test('TC-TRV-23: computeDebtSettlements greedy settlement minimizes transfers across multiple payers and handles edge inputs', () => {
  const emptyRes = computeDebtSettlements(null, 2, 'An, Bình');
  assert.equal(emptyRes.totalVnd, 0);
  assert.deepEqual(emptyRes.transfers, []);

  const solo = computeDebtSettlements([{ estimatedCost: 500_000, paidBy: 'An' }], 1, 'An');
  assert.deepEqual(solo.transfers, []);

  const multi = computeDebtSettlements(
    [
      { estimatedCost: 900_000, paidBy: 'An' },
      { estimatedCost: 300_000, paidBy: 'Bình' },
      { estimatedCost: 0, paidBy: 'Người ngoài' },
    ],
    3,
    'An, Bình, Chi'
  );
  assert.equal(multi.totalVnd, 1_200_000);
  assert.deepEqual(multi.transfers, [
    { from: 'Chi', to: 'An', amountVnd: 400_000 },
    { from: 'Bình', to: 'An', amountVnd: 100_000 },
  ]);
});

test('TC-TRV-24: formatItineraryShareText outputs clean Zalo/Messenger group summary in selected currency', () => {
  assert.match(formatItineraryShareText([]), /chưa có hoạt động/);
  assert.match(formatItineraryShareText(null), /chưa có hoạt động/);

  const demo = getDefaultDemoPlans(2027);
  const text = formatItineraryShareText(demo, {
    memberCount: 3,
    contingencyPct: 10,
    currency: 'USD',
  });
  assert.match(text, /LỊCH TRÌNH DU LỊCH VIỆT NAM \(5 hoạt động\)/);
  assert.match(text, /Chia 3 người \(\+10% dự phòng\): \$/);
  assert.match(text, /✅/);
  assert.match(text, /⏳/);
});

test('TC-TRV-25: Selective participant expense split preserves exact VND remainder & share token round-trip', () => {
  const checked = validatePlanInput(
    {
      title: 'Hải sản đêm Đà Nẵng',
      destination: 'danang',
      category: 'food',
      deadline: '2027-06-15T20:00',
      estimatedCost: 100_000,
      paidBy: 'Duy',
      participants: ['Duy', 'Minh', 'Minh', ''],
    },
    { allowPastDate: true }
  );
  assert.equal(checked.valid, true);
  assert.deepEqual(checked.item.participants, ['Duy', 'Minh']);

  const settle = computeDebtSettlements(
    [
      { estimatedCost: 300_000, paidBy: 'Duy' }, // shared by all 3 -> 100k each
      { estimatedCost: 100_001, paidBy: 'Duy', participants: ['Duy', 'Minh'] }, // Lan excluded -> Duy 50,001, Minh 50,000
    ],
    3,
    'Duy, Minh, Lan'
  );
  assert.equal(settle.totalVnd, 400_001);
  const netSum = settle.balances.reduce((acc, b) => acc + b.netVnd, 0);
  assert.equal(netSum, 0);
  const byName = Object.fromEntries(settle.balances.map((b) => [b.member, b]));
  assert.equal(byName.Lan.fairShareVnd, 100_000);
  assert.equal(byName.Minh.fairShareVnd, 150_000);
  assert.equal(byName.Duy.fairShareVnd, 150_001);
  assert.deepEqual(settle.transfers, [
    { from: 'Minh', to: 'Duy', amountVnd: 150_000 },
    { from: 'Lan', to: 'Duy', amountVnd: 100_000 },
  ]);

  const token = encodeShareableTrip([checked.item], 8_000_000, 3);
  const decoded = decodeShareableTrip(token);
  assert.equal(decoded.valid, true);
  assert.equal(decoded.items[0].paidBy, 'Duy');
  assert.deepEqual(decoded.items[0].participants, ['Duy', 'Minh']);
});

test('TC-TRV-26: VietQR Napas 247 account validation, memo sanitization & QR URL generation', () => {
  assert.ok(VIETQR_BANKS.VCB && VIETQR_BANKS.MB);
  assert.equal(sanitizeTransferMemo('Minh trả Nguyễn Đức Duy <script>!'), 'MINH TRA NGUYEN DUC DUY SCRIPT');
  assert.equal(sanitizeTransferMemo('***'), 'QUYET TOAN CHUYEN DI');

  assert.equal(validateVietQrAccount({ bankId: 'FAKE', accountNo: '12345678' }).error, 'INVALID_BANK');
  assert.equal(validateVietQrAccount({ bankId: 'MB', accountNo: '12345' }).error, 'INVALID_ACCOUNT_NO');
  assert.equal(validateVietQrAccount({ bankId: 'MB', accountNo: '12345abc' }).error, 'INVALID_ACCOUNT_NO');

  const zeroAmt = buildVietQrSettlement({ bankId: 'MB', accountNo: '0366104176', amountVnd: 0 });
  assert.equal(zeroAmt.error, 'INVALID_AMOUNT');

  const qr = buildVietQrSettlement({
    bankId: 'mb',
    accountNo: ' 0366 104 176 ',
    accountName: 'Nguyễn Đức Duy',
    fromMember: 'Minh',
    toMember: 'Duy',
    amountVnd: 485_000,
    tripLabel: 'Đà Nẵng',
  });
  assert.equal(qr.valid, true);
  assert.equal(qr.accountName, 'NGUYEN DUC DUY');
  assert.equal(qr.memo, 'MINH TT DUY DA NANG');
  assert.match(qr.qrImageUrl, /^https:\/\/img\.vietqr\.io\/image\/MB-0366104176-compact2\.png\?/);
  assert.match(qr.qrImageUrl, /amount=485000/);
  assert.match(qr.copySummary, /MB Bank/);
  assert.match(qr.copySummary, /485\.000đ/);
});

test('TC-TRV-27: Vietnam door-to-door transit estimator, local timing/weather feasibility & 1-click auto-fix', () => {
  assert.equal(estimateVietnamTransitLeg('danang', 'danang', 2), null);
  assert.equal(estimateVietnamTransitLeg('unknown', 'danang', 2), null);

  const shortHop = estimateVietnamTransitLeg('danang', 'hoian', 5);
  assert.match(shortHop.modeLabel, /GrabCar/);
  assert.ok(shortHop.durationMinutes >= 35 && shortHop.durationMinutes <= 90);

  const mediumRoad = estimateVietnamTransitLeg('halong', 'ninhbinh', 3);
  assert.match(mediumRoad.modeLabel, /Limousine/);
  assert.ok(mediumRoad.durationMinutes >= 150);

  const mountainHop = estimateVietnamTransitLeg('ninhbinh', 'sapa', 2);
  assert.match(mountainHop.modeLabel, /Cabin/);

  const islandFlight = estimateVietnamTransitLeg('danang', 'phuquoc', 2);
  assert.match(islandFlight.modeLabel, /Máy bay/);

  // 2027-06-16 is a Wednesday -> Dragon Bridge fire show trap!
  const riskyPlans = [
    { id: 'p1', title: 'Chèo Kayak Vịnh Hạ Long', destination: 'halong', category: 'activity', deadline: '2027-06-16T09:00', status: 'pending' },
    { id: 'p2', title: 'Leo Đỉnh Hang Múa', destination: 'ninhbinh', category: 'sightseeing', deadline: '2027-06-16T12:15', status: 'pending' },
    { id: 'p3', title: 'Ngắm Cầu Rồng phun lửa', destination: 'danang', category: 'sightseeing', deadline: '2027-06-16T21:00', status: 'pending' },
    { id: 'p4', title: 'Thả hoa đăng Phố cổ Hội An', destination: 'hoian', category: 'activity', deadline: '2027-06-17T12:00', status: 'pending' },
    { id: 'p5', title: 'Săn mây đỉnh Fansipan', destination: 'sapa', category: 'sightseeing', deadline: '2027-06-18T12:30', status: 'pending' },
  ];

  const transitPlan = computeVietnamTransitPlan(riskyPlans, 3);
  assert.equal(transitPlan.stops.length, 5);
  assert.equal(transitPlan.legs.length, 4);
  assert.ok(transitPlan.totalTransitMinutes > 400);

  const report = analyzeItineraryFeasibility(riskyPlans, {
    memberCount: 3,
    weatherByDest: { halong: { rainProb: 80, wmoCode: 63 } },
  });
  assert.ok(report.infeasibleTransitCount >= 1);
  assert.ok(report.timingTrapCount >= 4);
  assert.equal(report.weatherRiskCount, 1);

  const fixed = autoFixTransitSchedule(riskyPlans, 3);
  assert.ok(fixed.shiftedCount >= 1);
  const recheck = analyzeItineraryFeasibility(fixed.updatedPlans, { memberCount: 3 });
  assert.equal(recheck.infeasibleTransitCount, 0);
});
