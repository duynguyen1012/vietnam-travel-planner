import { test, expect } from '@playwright/test';

test.describe('Vietnam Travel Discovery & Smart Budget Planner v5.0 — End-to-End QA Suite', () => {
  test('E2E-01: Region filter, unaccented Vietnamese search & Attraction Modal deep-link handoff', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/index.html');
    await expect(page.locator('#scroll-progress-bar')).toBeAttached();
    await expect(page.locator('.dest-card')).toHaveCount(6);
    await expect(page.locator('[data-weather-slug="halong"]')).toBeVisible();

    await page.locator('.chip-btn[data-region="central"]').click();
    await expect(page.locator('.dest-card:visible')).toHaveCount(2);

    await page.locator('#dest-search').fill('hoi an');
    await expect(page.locator('.dest-card:visible')).toHaveCount(1);
    await expect(page.locator('.dest-card:visible h3')).toContainText('Phố cổ Hội An');

    await page.goto('/hoian.html');
    await page.locator('.suggested-card').first().click();
    await expect(page.locator('#tour-modal-container')).toBeVisible();

    const planLink = page.locator('#tm-plan-link');
    await expect(planLink).toHaveAttribute('href', /planner\.html\?dest=hoian/);
    await planLink.click();

    await expect(page).toHaveURL(/planner\.html\?dest=hoian/);
    await expect(page.locator('#plan-destination')).toHaveValue('hoian');
    await expect(page.locator('#title')).not.toHaveValue('');
    expect(pageErrors).toEqual([]);
  });

  test('E2E-02: Full CRUD + Non-blocking 1-click Delete with Undo Toast rollback & Custom Clear Modal', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/planner.html');
    await expect(page.locator('#total-count')).toHaveText('5');
    await expect(page.locator('#percent-done')).toHaveText('40%');

    // Create new item
    await page.locator('#title').fill('Ăn Bún Quậy Kiến Xây Phú Quốc');
    await page.locator('#plan-destination').selectOption('phuquoc');
    await page.locator('#plan-category').selectOption('food');
    await page.locator('#deadline').fill('2028-06-20T19:00');
    await page.locator('#priority').selectOption('high');
    await page.locator('#estimated-cost').fill('180000');
    await page.locator('#btn-submit-plan').click();
    await expect(page.locator('#total-count')).toHaveText('6');

    // Edit in-place
    const targetCard = page.locator('.plan-item', { hasText: 'Ăn Bún Quậy Kiến Xây Phú Quốc' });
    await targetCard.locator('button[data-action="edit"]').click();
    await page.locator('#estimated-cost').fill('250000');
    await page.locator('#btn-submit-plan').click();
    await expect(targetCard).toContainText('250.000đ');

    // Toggle done -> 3/6 = 50%
    await targetCard.locator('button[data-action="toggle"]').click();
    await expect(page.locator('#percent-done')).toHaveText('50%');

    // Non-blocking Delete -> count drops to 5 -> click Undo in toast -> count restores to 6!
    await targetCard.locator('button[data-action="delete"]').click();
    await expect(page.locator('#total-count')).toHaveText('5');
    await expect(page.locator('#btn-undo-action')).toBeVisible();
    await page.locator('#btn-undo-action').click();
    await expect(page.locator('#total-count')).toHaveText('6');
    await expect(page.locator('#plan-list')).toContainText('Ăn Bún Quậy Kiến Xây Phú Quốc');

    // Accessible Custom Clear Modal + Undo restore
    await page.locator('#btn-clear-all').click();
    await expect(page.locator('#confirm-clear-modal')).toHaveClass(/open/);
    await page.locator('#btn-confirm-clear-modal').click();
    await expect(page.locator('#total-count')).toHaveText('0');
    await page.locator('#btn-undo-action').click();
    await expect(page.locator('#total-count')).toHaveText('6');
    expect(pageErrors).toEqual([]);
  });

  test('E2E-03: 3-State Trip Budget Cap transitions & <60m Schedule Conflict detection', async ({ page }) => {
    await page.goto('/planner.html');

    await expect(page.locator('#budget-cap-status')).toHaveClass(/safe/);

    await page.locator('.budget-preset-btn[data-cap="8000000"]').click();
    await expect(page.locator('#budget-cap-status')).toHaveClass(/warning/);

    await page.locator('.budget-preset-btn[data-cap="5000000"]').click();
    await expect(page.locator('#budget-cap-status')).toHaveClass(/over_budget/);
    await expect(page.locator('#budget-cap-detail')).toContainText('2.570.000đ');

    await page.locator('#title').fill('Check-in điểm A lúc 09:00');
    await page.locator('#deadline').fill('2028-08-15T09:00');
    await page.locator('#btn-submit-plan').click();

    await page.locator('#title').fill('Check-in điểm B lúc 09:30');
    await page.locator('#deadline').fill('2028-08-15T09:30');
    await page.locator('#btn-submit-plan').click();

    await expect(page.locator('#conflict-banner')).toBeVisible();
    await expect(page.locator('.conflict-pill')).toHaveCount(2);
  });

  test('E2E-04: Stored DOM XSS payload neutralization & Dark Mode state persistence', async ({ page }) => {
    await page.goto('/planner.html');

    const xssPayload = `<img src=x onerror="window.__xssPwned=true">`;
    await page.locator('#title').fill(xssPayload);
    await page.locator('#deadline').fill('2028-09-10T10:00');
    await page.locator('#btn-submit-plan').click();

    const pwned = await page.evaluate(() => window.__xssPwned);
    expect(pwned).toBeUndefined();
    await expect(page.locator('#plan-list')).toContainText('<img src=x onerror="window.__xssPwned=true">');

    await page.locator('.theme-toggle-btn').click();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
  });

  test('E2E-05: Interactive QA & BA Engineering Hub runs 25/25 live browser assertions', async ({ page }) => {
    await page.goto('/qa-report.html');
    await expect(page.locator('#live-pass-summary')).toHaveText('25 / 25 PASS');
    await expect(page.locator('#live-pass-rate')).toHaveText('100%');
    await expect(page.locator('#live-qa-tbody tr')).toHaveCount(25);

    await page.locator('#qa-filter-chips button[data-qafilter="Security"]').click();
    await expect(page.locator('#live-qa-tbody tr')).toHaveCount(4);

    await page.locator('#qa-filter-chips button[data-qafilter="all"]').click();
    await page.locator('#btn-run-live-tests').click();
    await expect(page.locator('#live-pass-summary')).toHaveText('25 / 25 PASS');
  });

  test('E2E-06: Day-by-Day Timeline grouping view & Cross-Destination Breadcrumb navigation', async ({ page }) => {
    await page.goto('/planner.html');
    await page.locator('#view-timeline-btn').click();
    await expect(page.locator('#view-timeline-btn')).toHaveClass(/active/);
    await expect(page.locator('.timeline-day-group')).toHaveCount(5);
    await expect(page.locator('.timeline-day-header').first()).toContainText('Ngày 1');

    await page.goto('/halong.html');
    await expect(page.locator('.detail-breadcrumb')).toContainText('Vịnh Hạ Long');
    await page.locator('.cross-dest-pill[href="ninhbinh.html"]').click();
    await expect(page).toHaveURL(/ninhbinh\.html/);
    await expect(page.locator('.detail-breadcrumb')).toContainText('Di Sản Ninh Bình');
  });

  test('E2E-07: JSON Backup Import rejects tampered negative-cost file and restores valid schema', async ({ page }) => {
    await page.goto('/planner.html');
    await expect(page.locator('#total-count')).toHaveText('5');

    const badBuffer = Buffer.from(
      JSON.stringify([{ title: 'Tampered', deadline: '2028-05-01T10:00', estimatedCost: -50000 }]),
      'utf-8'
    );
    await page.locator('#json-import-input').setInputFiles({
      name: 'tampered.json',
      mimeType: 'application/json',
      buffer: badBuffer,
    });
    await expect(page.locator('#toast-banner')).toContainText('Lỗi nhập JSON');
    await expect(page.locator('#total-count')).toHaveText('5');

    const validPayload = {
      schemaVersion: '3.0',
      budgetCapVnd: 6000000,
      plans: [
        { id: 'imp_1', title: 'Tour Tràng An', destination: 'ninhbinh', category: 'sightseeing', deadline: '2028-05-10T08:00', priority: 'high', estimatedCost: 850000, status: 'done' },
        { id: 'imp_2', title: 'Dê núi Hoa Lư', destination: 'ninhbinh', category: 'food', deadline: '2028-05-10T12:30', priority: 'medium', estimatedCost: 450000, status: 'pending' },
      ],
    };
    await page.locator('#json-import-input').setInputFiles({
      name: 'valid_backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(validPayload), 'utf-8'),
    });
    await expect(page.locator('#total-count')).toHaveText('2');
    await expect(page.locator('#budget-cap-input')).toHaveValue('6000000');
    await expect(page.locator('#percent-done')).toHaveText('50%');
  });

  test('E2E-08: Splitwise Group Costing, Haversine Route Summary & Smart Packing Checklist', async ({ page }) => {
    await page.goto('/planner.html');

    // Demo base = 7,570,000 + default 10% contingency = 8,327,000 -> split by 4 = 2,081,750đ / người
    await page.locator('#split-members-input').fill('4');
    await expect(page.locator('#split-per-person')).toContainText('2.081.750đ');

    // Route legs summary computed across 5 cities
    await expect(page.locator('#route-summary-text')).toContainText('5 điểm dừng');
    await expect(page.locator('#route-summary-text')).toContainText('km');

    // Smart Packing Checklist adapts to beach + alpine + heritage and tracks checked progress
    const packChecks = page.locator('#packing-checklist input[type="checkbox"]');
    const totalPackCount = await packChecks.count();
    expect(totalPackCount).toBeGreaterThanOrEqual(10);
    await packChecks.first().check();
    await expect(page.locator('#packing-progress-pill')).toContainText(`1 / ${totalPackCount} đã xếp`);
  });

  test('E2E-09: Landing Smart Recommender + 1-Click Curated Template Loader & Undo', async ({ page }) => {
    await page.goto('/index.html');

    // Filter recommender to <= 2.5M + mountain -> shows Sa Pa & Ninh Binh
    await page.locator('#finder-budget').selectOption('2500000');
    await page.locator('#finder-style').selectOption('mountain');
    await expect(page.locator('#finder-results')).toContainText('Sa Pa');
    await expect(page.locator('#finder-results')).toContainText('Phù hợp');

    // Load 1-click template "Sa Pa Săn Mây 3N2Đ" inside Planner & Undo back
    await page.goto('/planner.html');
    await page.locator('.template-chip[data-template="northwest_clouds"]').click();
    await expect(page.locator('#plan-list')).toContainText('Đỉnh Fansipan');
    await expect(page.locator('#budget-cap-input')).toHaveValue('4900000');

    // Undo restores previous 5-city demo
    await page.locator('#btn-undo-action').click();
    await expect(page.locator('#plan-list')).toContainText('Phú Quốc');
    await expect(page.locator('#budget-cap-input')).toHaveValue('10000000');
  });

  test('E2E-10: Collaborative Shareable URL Round-Trip across clean browser session', async ({ page, context }) => {
    await page.goto('/planner.html');
    await page.locator('.template-chip[data-template="central_heritage"]').click();
    await page.locator('#split-members-input').fill('3');
    await page.locator('#btn-share-trip').click();

    await expect(page).toHaveURL(/\?share=/);
    const sharedUrl = page.url();

    // Open the generated URL in a completely clean page inside fresh storage context
    const page2 = await context.newPage();
    await page2.addInitScript(() => {
      localStorage.clear();
    });
    await page2.goto(sharedUrl);
    await expect(page2.locator('#toast-banner')).toContainText('được chia sẻ');
    await expect(page2.locator('#plan-list')).toContainText('Mì Quảng ếch');
    await expect(page2.locator('#budget-cap-input')).toHaveValue('6500000');
    await expect(page2.locator('#split-members-input')).toHaveValue('3');
  });

  test('E2E-11: Multi-Currency VND->USD, Splitwise Debt Settlement, Zalo Copy & Dark Mode Chart Sync', async ({ page, context }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});

    await page.goto('/planner.html');

    // Switch currency VND -> USD
    await page.locator('#currency-select').selectOption('USD');
    await expect(page.locator('#kpi-total-budget')).toContainText('$');
    await expect(page.locator('#split-per-person')).toContainText('$');

    // Configure group roster & add an expense paid by Minh to verify Splitwise debt settlement
    await page.locator('#split-members-input').fill('3');
    await page.locator('#member-names-input').fill('Duy, Minh, Lan');
    await expect(page.locator('#plan-paid-by option')).toHaveCount(3);

    await page.locator('#title').fill('Đặt phòng Sunset Sanato Phú Quốc');
    await page.locator('#plan-destination').selectOption('phuquoc');
    await page.locator('#plan-category').selectOption('stay');
    await page.locator('#deadline').fill('2028-07-12T14:00');
    await page.locator('#estimated-cost').fill('2540000');
    await page.locator('#plan-paid-by').selectOption('Minh');
    await page.locator('#btn-submit-plan').click();

    await expect(page.locator('#settlement-summary')).toContainText('Bảng Bù Trừ Công Nợ Cuối Chuyến');
    await expect(page.locator('#settlement-summary .settlement-pill').first()).toContainText('Lan →');

    // Copy itinerary for Zalo / Messenger
    await page.locator('#btn-copy-zalo').click();
    await expect(page.locator('#toast-banner')).toContainText(/Zalo|tóm tắt/);

    // Toggle Dark Mode and verify clean chart theme synchronization without JS error
    await page.locator('.theme-toggle-btn').click();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
    await expect(page.locator('.theme-toggle-btn i')).toHaveClass(/fa-sun/);
    expect(pageErrors).toEqual([]);
  });

  test('E2E-12: Mobile Responsive 390px zero horizontal overflow & valid PWA Web Manifest', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ['/index.html', '/planner.html', '/qa-report.html']) {
      await page.goto(route);
      const metrics = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(
        metrics.scrollWidth,
        `Horizontal overflow detected on mobile 390px at ${route}`
      ).toBeLessThanOrEqual(metrics.clientWidth + 2);
    }

    const resp = await page.request.get('/manifest.webmanifest');
    expect(resp.status()).toBe(200);
    const manifest = await resp.json();
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.length).toBeGreaterThan(0);
  });

  test('E2E-13: Selective Participant Split, Instant VietQR Modal & Vietnam Transit Feasibility Auto-Fix', async ({ page }) => {
    await page.goto('/planner.html');

    // Clear default demo plans first
    await page.locator('#btn-clear-all').click();
    await page.locator('#btn-confirm-clear-modal').click();

    // Configure 3 members: Duy, Minh, Lan
    await page.locator('#split-members-input').fill('3');
    await page.locator('#split-members-input').dispatchEvent('input');
    await page.locator('#member-names-input').fill('Duy, Minh, Lan');
    await page.locator('#member-names-input').dispatchEvent('input');

    // Uncheck Lan so only Duy & Minh split a 600,000đ cruise activity paid by Duy
    const lanCheckbox = page.locator('#plan-participants-chips input[type="checkbox"][value="Lan"]');
    await lanCheckbox.uncheck();

    await page.locator('#title').fill('Chèo Kayak Vịnh Hạ Long');
    await page.locator('#plan-destination').selectOption('halong');
    await page.locator('#deadline').fill('2027-07-14T09:00'); // Wednesday
    await page.locator('#estimated-cost').fill('600000');
    await page.locator('#plan-paid-by').selectOption('Duy');
    await page.locator('#btn-submit-plan').click();

    await expect(page.locator('#plan-list')).toContainText('Chia riêng: Duy, Minh');
    await expect(page.locator('#settlement-summary')).toContainText('Minh → Duy');
    await expect(page.locator('#settlement-summary')).toContainText('300.000đ');
    await expect(page.locator('#settlement-summary')).not.toContainText('Lan → Duy');

    // Configure MB Bank VietQR account & open instant QR settlement card
    await page.locator('#vietqr-bank-select').selectOption('MB');
    await page.locator('#vietqr-account-no').fill('0366104176');
    await page.locator('#vietqr-account-no').dispatchEvent('input');
    await page.locator('#vietqr-account-name').fill('NGUYEN DUC DUY');
    await page.locator('#vietqr-account-name').dispatchEvent('input');

    await page.locator('#settlement-summary button[data-vietqr-amount]').first().click();
    await expect(page.locator('#vietqr-modal')).toHaveClass(/open/);
    await expect(page.locator('#vietqr-modal-img')).toHaveAttribute('src', /img\.vietqr\.io\/image\/MB-0366104176-compact2\.png\?amount=300000/);
    await expect(page.locator('#vietqr-modal-summary')).toContainText('MINH TT DUY CHUYEN DI');
    await page.locator('#btn-close-vietqr-modal').click();

    // Add impossible cross-province stop (Hạ Long 09:00 -> Ninh Bình 10:00 = only 60m gap for 3.5h road trip!)
    await page.locator('#title').fill('Đò Tràng An Ninh Bình');
    await page.locator('#plan-destination').selectOption('ninhbinh');
    await page.locator('#deadline').fill('2027-07-14T10:00');
    await page.locator('#estimated-cost').fill('250000');
    await page.locator('#btn-submit-plan').click();

    await expect(page.locator('#feasibility-advisor-panel')).toBeVisible();
    await expect(page.locator('#feasibility-advisor-panel')).toContainText('Không kịp di chuyển Vịnh Hạ Long → Ninh Bình');

    // 1-Click Auto-Fix Schedule shifts Ninh Bình stop to a reachable afternoon slot
    await page.locator('#btn-autofix-schedule').click();
    await expect(page.locator('#feasibility-advisor-panel')).toBeHidden();

    // 1-Click add Limousine transit leg from Route Map card directly into itinerary & budget
    await page.locator('#route-legs-list button[data-transit-from="halong"][data-transit-to="ninhbinh"]').click();
    await expect(page.locator('#plan-list')).toContainText('Di chuyển Vịnh Hạ Long → Ninh Bình');
  });
});
