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
