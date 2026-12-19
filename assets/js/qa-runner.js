/**
 * Interactive Browser QA Runner: executes 25 deterministic assertions directly
 * against `assets/js/planner-core.mjs` inside `qa-report.html`.
 */

import {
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
  recommendDestinations,
  formatMoney,
  computeDebtSettlements,
  formatItineraryShareText,
  buildVietQrSettlement,
  analyzeItineraryFeasibility,
  autoFixTransitSchedule,
} from './planner-core.mjs';

const FIXED_NOW = new Date('2026-06-01T08:00:00Z');

const LIVE_CASES = [
  {
    id: 'BVA-01',
    group: 'BVA',
    rule: 'BR-08',
    desc: 'Biên trần ngân sách 79.9% (Safe) chuyển sang đúng 80.0% (Warning)',
    run: () => {
      const s1 = evaluateBudgetCap(7_990_000, 10_000_000);
      const s2 = evaluateBudgetCap(8_000_000, 10_000_000);
      const ok = s1.status === 'safe' && s2.status === 'warning' && s2.usagePct === 80;
      return { ok, actual: `7.99M → ${s1.status} (${s1.usagePct}%) | 8.0M → ${s2.status} (${s2.usagePct}%)` };
    },
  },
  {
    id: 'BVA-02',
    group: 'BVA',
    rule: 'BR-08',
    desc: 'Biên trần 100.0% (Warning, dư 0đ) vs 100.01% (Over Budget +1.000đ)',
    run: () => {
      const atCap = evaluateBudgetCap(10_000_000, 10_000_000);
      const over = evaluateBudgetCap(10_001_000, 10_000_000);
      const ok = atCap.status === 'warning' && over.status === 'over_budget' && over.overBudgetVnd === 1000;
      return { ok, actual: `10.0M → ${atCap.status} | 10.001M → ${over.status} (+${over.overBudgetVnd}đ)` };
    },
  },
  {
    id: 'BVA-03',
    group: 'BVA',
    rule: 'BR-09',
    desc: 'Biên khoảng cách lịch trình: 59 phút (Xung đột) vs đúng 60 phút (An toàn)',
    run: () => {
      const c59 = detectScheduleConflicts([
        { id: 'a', status: 'pending', deadline: '2026-07-01T09:00' },
        { id: 'b', status: 'pending', deadline: '2026-07-01T09:59' },
      ], 60);
      const c60 = detectScheduleConflicts([
        { id: 'a', status: 'pending', deadline: '2026-07-01T09:00' },
        { id: 'b', status: 'pending', deadline: '2026-07-01T10:00' },
      ], 60);
      const ok = c59.conflictCount === 2 && c60.conflictCount === 0;
      return { ok, actual: `Δ59p → ${c59.conflictCount} xung đột | Δ60p → ${c60.conflictCount} xung đột` };
    },
  },
  {
    id: 'BVA-04',
    group: 'BVA',
    rule: 'BR-01, BR-03',
    desc: 'Biên chi phí VNĐ (-1đ bị chặn, 0đ & 1 tỷ hợp lệ, >1 tỷ bị chặn) & tiêu đề 121 ký tự',
    run: () => {
      const neg = validatePlanInput({ title: 'Test', deadline: '2026-06-10T09:00', estimatedCost: -1 }, { now: FIXED_NOW });
      const maxOk = validatePlanInput({ title: 'Test', deadline: '2026-06-10T09:00', estimatedCost: 1_000_000_000 }, { now: FIXED_NOW });
      const over = validatePlanInput({ title: 'Test', deadline: '2026-06-10T09:00', estimatedCost: 1_000_000_001 }, { now: FIXED_NOW });
      const longTitle = validatePlanInput({ title: 'X'.repeat(121), deadline: '2026-06-10T09:00' }, { now: FIXED_NOW });
      const ok = !neg.valid && maxOk.valid && !over.valid && longTitle.error === 'TITLE_TOO_LONG';
      return { ok, actual: `-1đ:${neg.error} | 1B:valid | >1B:${over.error} | 121ch:${longTitle.error}` };
    },
  },
  {
    id: 'EP-01',
    group: 'EP',
    rule: 'BR-04',
    desc: 'Phân vùng tìm kiếm tiếng Việt không dấu ("cao lau hoi an", "phu quoc")',
    run: () => {
      const demo = getDefaultDemoPlans(2027);
      const r1 = filterAndSortPlans(demo, { keyword: 'cao lau hoi an' });
      const r2 = filterAndSortPlans(demo, { keyword: 'PHU QUOC' });
      const ok = r1.length === 1 && r1[0].destination === 'hoian' && r2.length === 1 && r2[0].destination === 'phuquoc';
      return { ok, actual: `"cao lau hoi an" → ${r1.length} mục (${r1[0]?.destination}) | "PHU QUOC" → ${r2.length} mục` };
    },
  },
  {
    id: 'EP-02',
    group: 'EP',
    rule: 'BR-03',
    desc: 'Chuẩn hóa làm tròn số thực VNĐ ("450000.4" → 450000) & fallback Enum không hợp lệ',
    run: () => {
      const res = validatePlanInput(
        { title: 'Đi thuyền', deadline: '2026-06-12T08:00', estimatedCost: '450000.4', priority: 'unknown_tier', destination: 'mars' },
        { now: FIXED_NOW }
      );
      const ok = res.valid && res.item.estimatedCost === 450000 && res.item.priority === 'medium' && res.item.destination === 'other';
      return { ok, actual: `cost=${res.item.estimatedCost}đ, priority=${res.item.priority}, dest=${res.item.destination}` };
    },
  },
  {
    id: 'EP-03',
    group: 'EP',
    rule: 'BR-04',
    desc: 'Kết hợp đồng thời lọc Trạng thái (pending) + Sắp xếp chi phí giảm dần (cost_desc)',
    run: () => {
      const demo = getDefaultDemoPlans(2027);
      const sorted = filterAndSortPlans(demo, { status: 'pending', sortBy: 'cost_desc' });
      const ok = sorted.length === 3 && sorted[0].estimatedCost >= sorted[1].estimatedCost && sorted[1].estimatedCost >= sorted[2].estimatedCost;
      return { ok, actual: `3 mục pending: ${sorted.map((x) => x.estimatedCost).join('đ > ')}đ` };
    },
  },
  {
    id: 'DT-01',
    group: 'DT/State',
    rule: 'BR-02',
    desc: 'Bảng quyết định thời gian: Chặn ngày quá khứ khi Tạo mới nhưng Cho phép khi Sửa (Edit)',
    run: () => {
      const createPast = validatePlanInput({ title: 'Cũ', deadline: '2025-01-01T09:00' }, { allowPastDate: false, now: FIXED_NOW });
      const editPast = validatePlanInput({ id: 'p1', title: 'Cũ (Sửa giá)', deadline: '2025-01-01T09:00', status: 'done' }, { allowPastDate: true, now: FIXED_NOW });
      const ok = !createPast.valid && createPast.error === 'PAST_DATETIME' && editPast.valid && editPast.item.status === 'done';
      return { ok, actual: `Create past → ${createPast.error} | Edit past → valid (status=${editPast.item.status})` };
    },
  },
  {
    id: 'ST-01',
    group: 'DT/State',
    rule: 'BR-05',
    desc: 'An toàn chia cho 0 khi danh sách rỗng & Tổng hợp chính xác KPI 5 thành phố mẫu',
    run: () => {
      const empty = computePlannerKpis([]);
      const full = computePlannerKpis(getDefaultDemoPlans(2027));
      const ok = empty.completionPct === 0 && !Number.isNaN(empty.completionPct) && full.completionPct === 40 && full.totalBudgetVnd === 7_570_000;
      return { ok, actual: `Empty → ${empty.completionPct}% | Demo 5 mục → ${full.completionPct}% (Tổng ${full.totalBudgetVnd.toLocaleString('vi-VN')}đ)` };
    },
  },
  {
    id: 'ST-02',
    group: 'DT/State',
    rule: 'BR-09',
    desc: 'Chuyển trạng thái sang "done" tự động gỡ bỏ cảnh báo trùng lịch (<60p)',
    run: () => {
      const res = detectScheduleConflicts([
        { id: '1', status: 'done', deadline: '2026-07-01T09:00' },
        { id: '2', status: 'pending', deadline: '2026-07-01T09:15' },
      ], 60);
      const ok = res.conflictCount === 0;
      return { ok, actual: `1 done + 1 pending cách 15p → conflictCount=${res.conflictCount}` };
    },
  },
  {
    id: 'SEC-01',
    group: 'Security',
    rule: 'BR-06',
    desc: 'Vô hiệu hóa hoàn toàn Payload tấn công Stored DOM XSS trong tên & ghi chú',
    run: () => {
      const raw = `<img src=x onerror="alert('hacked')">`;
      const out = escapeHtml(raw);
      const ok = !out.includes('<img') && out.includes('&lt;img') && out.includes('&quot;');
      return { ok, actual: out };
    },
  },
  {
    id: 'SEC-02',
    group: 'Security',
    rule: 'BR-06',
    desc: 'Gắn UTF-8 BOM (\\uFEFF) và khóa lỗ hổng CSV Formula Injection (=CMD, @SUM)',
    run: () => {
      const csv = buildPlansCsv([
        { id: '1', destination: 'halong', category: 'food', title: "=CMD|'/C calc'!A0", deadline: '2027-05-01T10:00', priority: 'high', status: 'pending', estimatedCost: 100000, description: '@SUM(1,2)' },
      ]);
      const ok = csv.startsWith('\uFEFF') && csv.includes(`"'=CMD|'/C calc'!A0"`) && csv.includes(`"'@SUM(1,2)"`);
      return { ok, actual: `BOM=true | Escaped cells: "'=CMD..." & "'@SUM(1,2)"` };
    },
  },
  {
    id: 'EP-04',
    group: 'EP',
    rule: 'BR-10',
    desc: 'Gom nhóm Timeline theo Ngày (Day-by-Day) & tính chuẩn tổng chi phí VNĐ từng ngày',
    run: () => {
      const groups = groupPlansByDay([
        { id: 'b', title: 'Chiều', deadline: '2027-04-18T16:00', estimatedCost: 550000, status: 'pending' },
        { id: 'a', title: 'Sáng', deadline: '2027-04-18T08:00', estimatedCost: 450000, status: 'done' },
        { id: 'c', title: 'Hôm sau', deadline: '2027-04-19T09:00', estimatedCost: 300000, status: 'pending' },
      ]);
      const ok = groups.length === 2 && groups[0].dayTotalVnd === 1_000_000 && groups[0].items[0].id === 'a' && groups[1].dayNumber === 2;
      return { ok, actual: `${groups.length} ngày | Ngày 1: ${groups[0].dayTotalVnd.toLocaleString('vi-VN')}đ (${groups[0].doneCount}/${groups[0].totalCount} done)` };
    },
  },
  {
    id: 'SEC-03',
    group: 'Security',
    rule: 'BR-11',
    desc: 'Chặn tệp JSON sai cú pháp, sai Schema hoặc cài cắm chi phí âm khi Import',
    run: () => {
      const badSyntax = parseAndValidatePlansJson('{broken_json');
      const badSchema = parseAndValidatePlansJson('{"plans": "not-an-array"}');
      const badItem = parseAndValidatePlansJson(JSON.stringify([{ title: 'Hack', deadline: '2027-05-01T09:00', estimatedCost: -5000 }]));
      const ok = badSyntax.error === 'INVALID_JSON_SYNTAX' && badSchema.error === 'INVALID_SCHEMA_FORMAT' && badItem.error === 'INVALID_ITEM_AT_INDEX';
      return { ok, actual: `syntax:${badSyntax.error} | schema:${badSchema.error} | negCost:${badItem.itemError}` };
    },
  },
  {
    id: 'ST-03',
    group: 'DT/State',
    rule: 'BR-11',
    desc: 'Sao lưu & Khôi phục JSON Round-Trip bảo toàn 100% dữ liệu lịch trình & hạn mức trần',
    run: () => {
      const demo = getDefaultDemoPlans(2027);
      const jsonText = serializePlansBackup(demo, 8_500_000);
      const restored = parseAndValidatePlansJson(jsonText);
      const ok = restored.valid && restored.items.length === 5 && restored.budgetCapVnd === 8_500_000;
      return { ok, actual: `Restored ${restored.items.length}/5 items | budgetCap=${restored.budgetCapVnd?.toLocaleString('vi-VN')}đ` };
    },
  },
  {
    id: 'BVA-05',
    group: 'BVA',
    rule: 'BR-13',
    desc: 'Chia tiền nhóm Splitwise + Quỹ dự phòng (1..50 người, kẹp biên 0..50%) & làm tròn trần',
    run: () => {
      const s = computeGroupBudgetSplit(7_570_000, 3, 10);
      const clampZero = computeGroupBudgetSplit(1_000_000, 0, -5);
      const ok = s.contingencyVnd === 757_000 && s.grandTotalVnd === 8_327_000 && s.perPersonVnd === 2_775_667 && clampZero.memberCount === 1;
      return { ok, actual: `7.57M + 10% ÷ 3 = ${s.perPersonVnd.toLocaleString('vi-VN')}đ/người` };
    },
  },
  {
    id: 'EP-05',
    group: 'EP',
    rule: 'BR-12, BR-14',
    desc: 'Đo khoảng cách Haversine giữa các chặng & Tự sinh Checklist hành lý theo vùng biển/núi',
    run: () => {
      const demo = getDefaultDemoPlans(2027);
      const route = computeItineraryRoute(demo);
      const packing = generateSmartPackingList(demo);
      const ok = route.stops.length === 5 && route.totalDistanceKm > 2000 && packing.some((x) => x.id === 'pk_warm_jacket') && packing.some((x) => x.id === 'pk_swim_bag');
      return { ok, actual: `${route.stops.length} điểm dừng • ${route.totalDistanceKm} km | ${packing.length} vật dụng hành lý` };
    },
  },
  {
    id: 'EP-06',
    group: 'EP',
    rule: 'BR-15, BR-16',
    desc: 'Mã hóa/Giải mã Shareable URL UTF-8 không mất dấu & Chấm điểm Gợi ý Điểm đến theo ngân sách',
    run: () => {
      const demo = getDefaultDemoPlans(2027);
      const token = encodeShareableTrip(demo, 9_500_000, 4);
      const decoded = decodeShareableTrip(token);
      const recs = recommendDestinations({ maxBudgetVnd: 2_500_000, days: 3, style: 'mountain' });
      const ok = decoded.valid && decoded.items[0].title === demo[0].title && decoded.memberCount === 4 && recs.length >= 2;
      return { ok, actual: `URL token ${token.length} chars (Round-trip OK) | ${recs.length} điểm núi ≤2.5M` };
    },
  },
  {
    id: 'BVA-06',
    group: 'BVA',
    rule: 'BR-18',
    desc: 'Phân bổ làm tròn dư 1 VNĐ công bằng (1.000.000đ ÷ 3) giữ nguyên tổng net bằng 0',
    run: () => {
      const res = computeDebtSettlements([{ title: 'Ve', estimatedCost: 1_000_000, paidBy: 'Duy' }], 3, 'Duy, Minh, Lan');
      const sumNet = res.balances.reduce((acc, b) => acc + b.netVnd, 0);
      const sumShares = res.balances.reduce((acc, b) => acc + b.fairShareVnd, 0);
      const ok = sumNet === 0 && sumShares === 1_000_000 && res.transfers.length === 2;
      return { ok, actual: `sum(net)=${sumNet}đ | transfers: ${res.transfers.map((t) => `${t.from}→${t.to} ${t.amountVnd.toLocaleString('vi-VN')}đ`).join(', ')}` };
    },
  },
  {
    id: 'DT-02',
    group: 'DT/State',
    rule: 'BR-18',
    desc: 'Thuật toán Bù trừ Công nợ Nhóm (Splitwise) tối thiểu giao dịch khi nhiều người cùng ứng trả',
    run: () => {
      const res = computeDebtSettlements([
        { title: 'KS', estimatedCost: 2_400_000, paidBy: 'Duy' },
        { title: 'Ăn tối', estimatedCost: 600_000, paidBy: 'Minh' },
      ], 3, 'Duy, Minh, Lan');
      const ok = res.transfers.length === 2 && res.transfers[0].to === 'Duy' && res.transfers.every((t) => t.amountVnd > 0);
      return { ok, actual: res.transfers.map((t) => `${t.from}→${t.to}:${t.amountVnd.toLocaleString('vi-VN')}đ`).join(' | ') };
    },
  },
  {
    id: 'EP-07',
    group: 'EP',
    rule: 'BR-17',
    desc: 'Quy đổi đa tiền tệ (VNĐ ↔ USD, EUR, JPY, KRW) & fallback VND cho mã tiền không hợp lệ',
    run: () => {
      const usd = formatMoney(2_540_000, 'USD');
      const jpy = formatMoney(1_680_000, 'JPY');
      const bad = formatMoney(500_000, 'UNKNOWN');
      const ok = usd === '$100.00' && jpy === '¥10,000' && bad === '500.000đ';
      return { ok, actual: `2.54M=${usd} | 1.68M=${jpy} | unknown→${bad}` };
    },
  },
  {
    id: 'EP-08',
    group: 'EP',
    rule: 'BR-19',
    desc: 'Xuất tóm tắt lịch trình chuẩn gửi Zalo/Messenger kèm chi phí quy đổi đầu người',
    run: () => {
      const msg = formatItineraryShareText(getDefaultDemoPlans(2027), { memberCount: 2, contingencyPct: 10, currency: 'VND' });
      const ok = msg.includes('LỊCH TRÌNH DU LỊCH') && msg.includes('Chia 2 người') && msg.includes('Ngày 1');
      return { ok, actual: `Generated ${msg.split('\n').length} lines (${msg.length} chars) Zalo format` };
    },
  },
  {
    id: 'BVA-07',
    group: 'BVA',
    rule: 'BR-20',
    desc: 'Chia tiền chọn lọc theo người tham gia thực tế (Selective Split) bảo toàn tổng dư 0đ',
    run: () => {
      const res = computeDebtSettlements([
        { title: 'Vé cáp treo', estimatedCost: 1_000_000, paidBy: 'Duy', participants: ['Duy', 'Minh', 'Lan'] },
        { title: 'Hải sản riêng 2 người', estimatedCost: 600_000, paidBy: 'Lan', participants: ['Minh', 'Lan'] },
      ], 3, 'Duy, Minh, Lan');
      const sumNet = res.balances.reduce((acc, b) => acc + b.netVnd, 0);
      const duy = res.balances.find((b) => b.member === 'Duy');
      const ok = sumNet === 0 && duy.fairShareVnd === 333_334 && res.transfers.length === 2;
      return { ok, actual: `Duy share=${duy.fairShareVnd.toLocaleString('vi-VN')}đ | sum(net)=${sumNet}đ` };
    },
  },
  {
    id: 'SEC-04',
    group: 'Security',
    rule: 'BR-21',
    desc: 'Kiểm tra STK VietQR Napas 247 (6–19 chữ số) & làm sạch nội dung chuyển khoản không dấu',
    run: () => {
      const bad = buildVietQrSettlement({ bankId: 'VCB', accountNo: '12AB', fromMember: 'Minh', toMember: 'Duy', amountVnd: 250_000 });
      const good = buildVietQrSettlement({ bankId: 'MB', accountNo: '0366104176', accountName: 'Nguyễn Đức Duy', fromMember: 'Minh', toMember: 'Duy', amountVnd: 633_333 });
      const ok = !bad.valid && good.valid && good.memo === 'MINH TT DUY CHUYEN DI' && good.qrImageUrl.includes('MB-0366104176-compact2.png');
      return { ok, actual: `badSTK:${bad.error} | memo="${good.memo}"` };
    },
  },
  {
    id: 'DT-03',
    group: 'DT/State',
    rule: 'BR-22',
    desc: 'Phát hiện chặng liên tỉnh bất khả thi + bẫy khung giờ Cầu Rồng & Tự động lùi giờ hợp lý',
    run: () => {
      const plans = [
        { id: '1', destination: 'halong', category: 'sightseeing', title: 'Vịnh Hạ Long', deadline: '2027-07-08T09:00', status: 'pending', estimatedCost: 500_000 },
        { id: '2', destination: 'ninhbinh', category: 'sightseeing', title: 'Tràng An', deadline: '2027-07-08T10:00', status: 'pending', estimatedCost: 250_000 },
        { id: '3', destination: 'danang', category: 'sightseeing', title: 'Xem Cầu Rồng phun lửa', deadline: '2027-07-08T21:00', status: 'pending', estimatedCost: 0 },
      ];
      const before = analyzeItineraryFeasibility(plans, { memberCount: 3 });
      const fixed = autoFixTransitSchedule(plans, 3);
      const after = analyzeItineraryFeasibility(fixed.updatedPlans, { memberCount: 3 });
      const hasTrap = before.advisories.some((a) => a.type === 'LOCAL_TIMING_TRAP');
      const ok = before.infeasibleTransitCount === 1 && hasTrap && fixed.shiftedCount >= 1 && after.infeasibleTransitCount === 0;
      return { ok, actual: `infeasible:${before.infeasibleTransitCount}→${after.infeasibleTransitCount} | DragonBridgeTrap=${hasTrap}` };
    },
  },
];

let activeGroup = 'all';
let latestResults = [];

function renderTable() {
  const tbody = document.getElementById('live-qa-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  const rows = latestResults.filter((r) => activeGroup === 'all' || r.group === activeGroup);
  for (const r of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(r.id)}</strong></td>
      <td><code>${escapeHtml(r.group)}</code></td>
      <td><code>${escapeHtml(r.rule)}</code></td>
      <td>${escapeHtml(r.desc)}</td>
      <td><code>${escapeHtml(r.actual)}</code></td>
      <td>
        <span class="${r.ok ? 'status-pass' : 'status-fail'}">
          <i class="fas ${r.ok ? 'fa-check-circle' : 'fa-times-circle'}"></i> ${r.ok ? 'PASS' : 'FAIL'}
        </span>
      </td>
    `;
    tbody.appendChild(tr);
  }
}

function executeLiveSuite() {
  const t0 = performance.now();
  latestResults = LIVE_CASES.map((tc) => {
    try {
      const r = tc.run();
      return { ...tc, ok: Boolean(r.ok), actual: r.actual };
    } catch (err) {
      return { ...tc, ok: false, actual: String(err) };
    }
  });
  const elapsed = (performance.now() - t0).toFixed(2);

  const passed = latestResults.filter((r) => r.ok).length;
  document.getElementById('live-pass-summary').textContent = `${passed} / ${latestResults.length} PASS`;
  document.getElementById('live-pass-rate').textContent = `${Math.round((passed / latestResults.length) * 100)}%`;
  document.getElementById('live-exec-ms').textContent = `${elapsed} ms`;
  renderTable();
}

document.getElementById('btn-run-live-tests')?.addEventListener('click', executeLiveSuite);
document.querySelectorAll('#qa-filter-chips .chip-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#qa-filter-chips .chip-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    activeGroup = btn.dataset.qafilter;
    renderTable();
  });
});

executeLiveSuite();
