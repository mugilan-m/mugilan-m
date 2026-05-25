import { test, expect } from '@playwright/test';

const CART_URL = 'https://www.nvc-dev.ford.com/nvc/cart';
const ERROR_TEXT_PATTERN =
  /404|not found|access denied|forbidden|server error|application error|this site can’t be reached|hmm\.\.\. can’t reach this page|privacy error/i;

test.describe('NVC Cart page', () => {
  test('should open the cart website successfully', async ({ page }) => {
    const response = await page.goto(CART_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    expect(response, 'Navigation should return a response').not.toBeNull();
    expect(response!.status(), `Unexpected navigation status: ${response!.status()}`).toBeLessThan(400);

    await page.waitForLoadState('domcontentloaded');
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});

    await expect(page).toHaveURL(/\/nvc\/cart(?:[/?#]|$)/i, { timeout: 30000 });

    if (page.url().startsWith('chrome-error://')) {
      throw new Error('Browser failed to load the target website and showed a browser error page.');
    }

    const body = page.locator('body');
    await expect(body).toBeVisible({ timeout: 30000 });
    await expect(page).toHaveTitle(/.+/, { timeout: 30000 });
    await expect(body).not.toContainText(ERROR_TEXT_PATTERN, { timeout: 10000 });

    const html = await page.content();
    expect(html.length, 'Page content should not be empty').toBeGreaterThan(100);
  });

  test('should render meaningful page content and avoid blank or fatal error states', async ({ page }) => {
    await page.goto(CART_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    await expect(page.locator('body')).toBeVisible({ timeout: 30000 });

    const title = (await page.title()).trim();
    expect(title.length, 'Page title should not be blank').toBeGreaterThan(0);

    const visibleText = (await page.locator('body').innerText()).trim();
    expect(visibleText.length, 'Visible page text should not be blank').toBeGreaterThan(0);
    expect(visibleText).not.toMatch(ERROR_TEXT_PATTERN);

    const interactiveElements = page.locator(
      'a[href], button, input, select, textarea, [role="button"], [role="link"]'
    );
    await expect(interactiveElements.first()).toBeVisible({ timeout: 30000 });
  });

  test('should keep cart route stable after initial load', async ({ page }) => {
    await page.goto(CART_URL, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });

    await page.waitForTimeout(2000);
    await expect(page).toHaveURL(/\/nvc\/cart(?:[/?#]|$)/i, { timeout: 30000 });

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(ERROR_TEXT_PATTERN);
  });
});