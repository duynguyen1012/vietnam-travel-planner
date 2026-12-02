import { test, expect } from '@playwright/test';

test.describe('Vietnam Travel Discovery & Smart Budget Planner — End-to-End QA Suite', () => {
  test('E2E-01: Region filter, unaccented Vietnamese search & Attraction Modal deep-link handoff', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/index.html');
    await expect(page.locator('.dest-card')).toHaveCount(6);

    // Filter by Central Region (Miền Trung: Hội An + Đà Nẵng = 2 visible)
    await page.locator('.chip-btn[data-region="central"]').click();
    await expect(page.locator('.dest-card:visible')).toHaveCount(2);

    // Unaccented search for "hoi an" -> exactly 1 visible
    await page.locator('#dest-search').fill('hoi an');
    await expect(page.locator('.dest-card:visible')).toHaveCount(1);
    await expect(page.locator('.dest-card:visible h3')).toContainText('Phố cổ Hội An');

    // Navigate to Hoi An detail page, open first attraction modal & follow deep-link CTA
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

  test('E2E-02: Auto-seeded demo itinerary & Full CRUD lifecycle (Create, Edit, Toggle, Delete)', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/planner.html');

    // First-visit auto-seed: 5 multi-city demo items (2 done = 40%)
    await expect(page.locator('#total-count')).toHaveText('5');
    await expect(page.locator('#percent-done')).toHaveText('40%');

    // Create a new activity
    await page.locator('#title').fill('Ăn Bún Quậy Kiến Xây Phú Quốc');
    await page.locator('#plan-destination').selectOption('phuquoc');
    await page.locator('#plan-category').selectOption('food');
    await page.locator('#deadline').fill('2028-06-20T19:00');
    await page.locator('#priority').selectOption('high');
    await page.locator('#estimated-cost').fill('180000');
    await page.locator('#btn-submit-plan').click();

    await expect(page.locator('#total-count')).toHaveText('6');
    await expect(page.locator('#plan-list')).toContainText('Ăn Bún Quậy Kiến Xây Phú Quốc');

    // Edit the newly created item in-place
    const targetCard = page.locator('.plan-item', { hasText: 'Ăn Bún Quậy Kiến Xây Phú Quốc' });
    await targetCard.locator('button[data-action="edit"]').click();
    await expect(page.locator('#form-heading')).toContainText('Cập Nhật Hoạt Động');
    await page.locator('#estimated-cost').fill('250000');
    await page.locator('#btn-submit-plan').click();
    await expect(targetCard).toContainText('250.000đ');

    // Toggle completion status
    await targetCard.locator('button[data-action="toggle"]').click();
    await expect(page.locator('#done-count')).toHaveText('3');
    await expect(page.locator('#percent-done')).toHaveText('50%');

    // Delete item (accept confirm dialog)
    page.once('dialog', (dialog) => dialog.accept());
    await targetCard.locator('button[data-action="delete"]').click();
    await expect(page.locator('#total-count')).toHaveText('5');
    expect(pageErrors).toEqual([]);
  });

  test('E2E-03: 3-State Trip Budget Cap transitions & <60m Schedule Conflict detection', async ({ page }) => {
    await page.goto('/planner.html');

    // Demo total = 7,570,000 VND. Default cap = 10,000,000 -> 75.7% ('safe')
    await expect(page.locator('#budget-cap-status')).toHaveClass(/safe/);

    // Click preset 8M -> 7.57M / 8.0M = 94.6% -> 'warning' (>=80%)
    await page.locator('.budget-preset-btn[data-cap="8000000"]').click();
    await expect(page.locator('#budget-cap-status')).toHaveClass(/warning/);

    // Click preset 5M -> 7.57M / 5.0M = 151.4% -> 'over_budget' (+2.570.000đ)
    await page.locator('.budget-preset-btn[data-cap="5000000"]').click();
    await expect(page.locator('#budget-cap-status')).toHaveClass(/over_budget/);
    await expect(page.locator('#budget-cap-detail')).toContainText('2.570.000đ');

    // Add two activities 30 minutes apart -> triggers schedule conflict alert (<60m)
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

    // Toggle Dark Mode and verify persistence across reload
    await page.locator('.theme-toggle-btn').click();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
    await page.reload();
    await expect(page.locator('body')).toHaveClass(/dark-mode/);
  });

  test('E2E-05: Interactive QA & BA Engineering Hub runs 12/12 live browser assertions', async ({ page }) => {
    await page.goto('/qa-report.html');
    await expect(page.locator('#live-pass-summary')).toHaveText('12 / 12 PASS');
    await expect(page.locator('#live-pass-rate')).toHaveText('100%');
    await expect(page.locator('#live-qa-tbody tr')).toHaveCount(12);

    // Filter by Security XSS/CSV (2)
    await page.locator('#qa-filter-chips button[data-qafilter="Security"]').click();
    await expect(page.locator('#live-qa-tbody tr')).toHaveCount(2);

    // Re-run all tests button
    await page.locator('#qa-filter-chips button[data-qafilter="all"]').click();
    await page.locator('#btn-run-live-tests').click();
    await expect(page.locator('#live-pass-summary')).toHaveText('12 / 12 PASS');
  });
});
