// ===== PAGE OBJECT =====
import { expect, Locator, Page } from '@playwright/test';
import { BasicPage } from '../basicPage';

export class CartPage extends BasicPage {
  readonly pageLayout: Locator;
  readonly emptyStateWrapper: Locator;
  readonly emptyStateHeading: Locator;
  readonly emptyStateMessage: Locator;
  readonly continueShoppingButton: Locator;
  readonly cartItemsSection: Locator;
  readonly orderSummarySection: Locator;
  readonly loaderIcon: Locator;
  readonly errorBanner: Locator;
  readonly cartHeading: Locator;

  constructor(page: Page) {
    super(page);
    this.pageLayout = page.getByTestId('cart-wrapper-layout-section');
    this.emptyStateWrapper = page.getByTestId('empty-cart');
    this.emptyStateHeading = page.getByTestId('empty-cart-heading');
    this.emptyStateMessage = page.getByTestId('empty-cart-message');
    this.continueShoppingButton = page.getByTestId('continue-shopping-button');
    this.cartItemsSection = page.getByTestId('cart-product-details-section');
    this.orderSummarySection = page.getByTestId('order-summary-section');
    this.loaderIcon = page.getByTestId('loader-icon');
    this.errorBanner = page.getByTestId('error-banner');
    this.cartHeading = page.getByRole('heading', { name: /cart/i });
  }

  async openCartPage() {
    await this.setOptanonCookie();
    await this.goto('/nvc/cart');
    await this.isOnPage();
  }

  async isOnPage() {
    await this.page.waitForLoadState();
    await expect(this.pageLayout).toBeVisible();
  }

  async waitForLoaderToDisappear() {
    await this.loaderIcon.waitFor({ state: 'detached' }).catch(() => undefined);
  }

  async shouldDisplayCartPage() {
    await expect(this.pageLayout).toBeVisible();
    await expect(this.cartHeading.or(this.pageLayout)).toBeVisible();
  }

  async shouldDisplayEmptyState() {
    await expect(this.emptyStateWrapper).toBeVisible();
  }

  async shouldDisplayEmptyStateContent() {
    await expect(this.emptyStateWrapper).toBeVisible();
    await expect(this.emptyStateHeading).toBeVisible();
    await expect(this.emptyStateMessage).toBeVisible();
    await expect(this.continueShoppingButton).toBeVisible();
  }

  async shouldNotDisplayCartItems() {
    await expect(this.cartItemsSection).toBeHidden().catch(async () => {
      await expect(this.cartItemsSection).toHaveCount(0);
    });
  }

  async shouldNotDisplayOrderSummary() {
    await expect(this.orderSummarySection).toBeHidden().catch(async () => {
      await expect(this.orderSummarySection).toHaveCount(0);
    });
  }

  async shouldDisplayCartContent() {
    await expect(this.cartItemsSection).toBeVisible();
    await expect(this.orderSummarySection).toBeVisible();
  }

  async clickContinueShopping() {
    await expect(this.continueShoppingButton).toBeVisible();
    await this.continueShoppingButton.click();
  }

  async shouldDisplayErrorBanner() {
    await expect(this.errorBanner).toBeVisible();
  }

  async mockCartError() {
    await this.page.route('**/api/cart/**', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Internal Server Error',
        }),
      });
    });
  }

  async mockEmptyCartResponse() {
    await this.page.route('**/api/cart/**', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          items: [],
        }),
      });
    });
  }
}

// ===== TEST SPEC =====
import { expect, test } from '@e2e/fixtures';

test.describe('Cart page', { tag: ['@convergedCart'] }, () => {
  test(
    'Should open cart page for guest user',
    { tag: ['@convergedCart'] },
    async ({ cartPage }, testInfo) => {
      testInfo.annotations.push({ type: 'testId', description: 'NVCCART-1001' });

      await test.step('Open cart page', async () => {
        await cartPage.openCartPage();
        await cartPage.waitForLoaderToDisappear();
      });

      await test.step('Validate cart page is displayed', async () => {
        await cartPage.shouldDisplayCartPage();
      });
    },
  );

  test(
    'Should display empty state when cart has no items',
    { tag: ['@convergedCart'] },
    async ({ cartPage }, testInfo) => {
      testInfo.annotations.push({ type: 'testId', description: 'NVCCART-1002' });

      await test.step('Mock empty cart response', async () => {
        await cartPage.mockEmptyCartResponse();
      });

      await test.step('Open cart page', async () => {
        await cartPage.openCartPage();
        await cartPage.waitForLoaderToDisappear();
      });

      await test.step('Validate empty state content', async () => {
        await cartPage.shouldDisplayEmptyState();
        await cartPage.shouldDisplayEmptyStateContent();
        await cartPage.shouldNotDisplayCartItems();
        await cartPage.shouldNotDisplayOrderSummary();
      });
    },
  );

  test(
    'Should display error state when cart API fails',
    { tag: ['@convergedCart'] },
    async ({ cartPage }, testInfo) => {
      testInfo.annotations.push({ type: 'testId', description: 'NVCCART-1003' });

      await test.step('Mock cart API error response', async () => {
        await cartPage.mockCartError();
      });

      await test.step('Open cart page', async () => {
        await cartPage.openCartPage();
      });

      await test.step('Validate error state', async () => {
        await cartPage.shouldDisplayErrorBanner();
      });
    },
  );

  test(
    'Should support page refresh and keep cart page accessible',
    { tag: ['@convergedCart'] },
    async ({ cartPage }, testInfo) => {
      testInfo.annotations.push({ type: 'testId', description: 'NVCCART-1004' });

      await test.step('Open cart page', async () => {
        await cartPage.openCartPage();
        await cartPage.waitForLoaderToDisappear();
      });

      await test.step('Refresh page', async () => {
        await cartPage.page.reload();
        await cartPage.waitForLoaderToDisappear();
      });

      await test.step('Validate cart page after refresh', async () => {
        await cartPage.shouldDisplayCartPage();
      });
    },
  );

  test(
    'Should allow continue shopping navigation from empty cart state',
    { tag: ['@convergedCart'] },
    async ({ cartPage }, testInfo) => {
      testInfo.annotations.push({ type: 'testId', description: 'NVCCART-1005' });

      await test.step('Mock empty cart response and open cart page', async () => {
        await cartPage.mockEmptyCartResponse();
        await cartPage.openCartPage();
        await cartPage.waitForLoaderToDisappear();
      });

      await test.step('Click continue shopping', async () => {
        await cartPage.clickContinueShopping();
      });

      await test.step('Validate navigation occurred', async () => {
        await expect(cartPage.page).not.toHaveURL(/\/nvc\/cart$/);
      });
    },
  );
});