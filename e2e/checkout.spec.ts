import { test, expect, type Page } from "@playwright/test";

// ── Helpers ──────────────────────────────────────────────────────────

/** Set the deterministic submit mode cookie. */
async function setSubmitMode(page: Page, mode: "success" | "fail") {
  await page.context().addCookies([
    {
      name: "e2e-submit-mode",
      value: mode,
      domain: "localhost",
      path: "/",
    },
  ]);
}

/** Navigate to / and wait for hydration (step heading appears). */
async function gotoAndWaitForHydration(page: Page) {
  await page.goto("/");
  // Hydration is complete when the loading state is replaced by a step heading
  await page.locator("h2").first().waitFor({ timeout: 10000 });
}

/** Fill the details form fields. */
async function fillDetails(page: Page) {
  await page.getByLabel("Full Name").fill("Jane Doe");
  await page.getByLabel("Email Address").fill("jane@example.com");
}

/** Fill the shipping form fields. */
async function fillShipping(page: Page) {
  await page.getByLabel("Address").fill("123 Main St");
  await page.getByLabel("City").fill("New York");
  await page.getByLabel("ZIP / Postal Code").fill("10001");
  await page.getByLabel("Country").fill("US");
}

/** Fill the payment form fields. */
async function fillPayment(page: Page) {
  await page.getByLabel("Card Number").fill("4111111111111111");
}

/** Click Continue and wait for the next step heading to appear. */
async function clickContinue(page: Page, nextHeading: string) {
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("heading", { name: nextHeading }).waitFor();
}

/** Progress from cart through to review with all valid data. */
async function progressToReview(page: Page) {
  // Cart → Details
  await clickContinue(page, "Your Details");

  // Details
  await fillDetails(page);
  await clickContinue(page, "Shipping Address");

  // Shipping
  await fillShipping(page);
  await clickContinue(page, "Payment");

  // Payment
  await fillPayment(page);
  await clickContinue(page, "Review Your Order");
}

// ── Scenario 1: Happy Path ──────────────────────────────────────────

test.describe("Happy path", () => {
  test("completes full checkout flow from cart to success", async ({ page }) => {
    await setSubmitMode(page, "success");
    await gotoAndWaitForHydration(page);

    // Verify cart step is shown
    await expect(page.getByRole("heading", { name: "Your Cart" })).toBeVisible();
    await expect(page.getByText("Energy Drink (4-pack)")).toBeVisible();

    // Progress through all steps
    await progressToReview(page);

    // Verify review summary
    await expect(page.getByText("Jane Doe")).toBeVisible();
    await expect(page.getByText("jane@example.com")).toBeVisible();
    await expect(page.getByText("123 Main St")).toBeVisible();
    await expect(page.getByText(/ending in 1111/)).toBeVisible();

    // Place order
    const placeOrderBtn = page.getByRole("button", { name: "Place Order" });
    await expect(placeOrderBtn).toBeEnabled();
    await placeOrderBtn.click();

    // Verify pending state
    await expect(
      page.getByRole("button", { name: "Placing Order..." })
    ).toBeDisabled();

    // Verify success
    await expect(
      page.getByRole("heading", { name: "Order Placed Successfully!" })
    ).toBeVisible({ timeout: 10000 });

    // Verify order ID is displayed
    const orderIdEl = page.getByTestId("order-id");
    await expect(orderIdEl).toBeVisible();
    await expect(orderIdEl).toContainText("ORD-");

    // Verify URL updated
    await expect(page).toHaveURL(/step=success/);
  });
});

// ── Scenario 2: URL Manipulation Defense ────────────────────────────

test.describe("URL manipulation defense", () => {
  test("downgrades ?step=review to valid step when data is empty", async ({
    page,
  }) => {
    // Clear any stored state first
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());

    // Navigate with illegal step in URL
    await page.goto("/?step=review");
    await page.locator("h2").first().waitFor({ timeout: 10000 });

    // Should NOT show review — initial data has empty details/shipping/payment
    // INITIAL_DATA has cart items, so cart guard passes. Details are empty.
    // nearestValidStep("review", INITIAL_DATA) → "details"
    // But wait: with no stored state and no filled forms,
    // GO_TO to "details" from "cart" requires canNavigateTo("cart", "details", data)
    // which checks canLeaveCart — cart has items, so guard passes. So step = details.
    // Actually re-checking: resolveUrlStep("review", INITIAL_STATE.data) calls
    // nearestValidStep which walks forward. cart→details: canNavigateTo("cart","details",data)
    // checks cart guard (passes, has items). details→shipping: canNavigateTo("details","shipping",data)
    // checks details guard (fails, empty email). So returns "details".
    // But then in CheckoutShell: safeStep = resolveUrlStep("review", INITIAL_STATE.data) = "details"
    // safeStep !== "cart" → dispatches GO_TO "details"
    // GO_TO "details" from "cart": canNavigateTo("cart","details",data) checks cart guard (passes).
    // So step becomes "details".
    await expect(
      page.getByRole("heading", { name: "Your Details" })
    ).toBeVisible();

    // Review should NOT be visible
    await expect(
      page.getByRole("heading", { name: "Review Your Order" })
    ).not.toBeVisible();

    // URL should reflect the downgraded step
    await expect(page).toHaveURL(/step=details/);
  });

  test("?step=success always downgrades", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());

    await page.goto("/?step=success");
    await page.locator("h2").first().waitFor({ timeout: 10000 });

    // Success should never be reachable via URL
    await expect(
      page.getByRole("heading", { name: "Order Placed Successfully!" })
    ).not.toBeVisible();
  });
});

// ── Scenario 3: Persistence Across Reload ───────────────────────────

test.describe("Persistence across reload", () => {
  test("restores progress after page reload", async ({ page }) => {
    await gotoAndWaitForHydration(page);

    // Fill details and advance to shipping
    await clickContinue(page, "Your Details");
    await fillDetails(page);
    await clickContinue(page, "Shipping Address");

    // Verify we're on shipping
    await expect(
      page.getByRole("heading", { name: "Shipping Address" })
    ).toBeVisible();
    await expect(page).toHaveURL(/step=shipping/);

    // Reload the page
    await page.reload();
    await page.locator("h2").first().waitFor({ timeout: 10000 });

    // Should restore to shipping (details data was persisted and passes guard)
    await expect(
      page.getByRole("heading", { name: "Shipping Address" })
    ).toBeVisible();
    await expect(page).toHaveURL(/step=shipping/);

    // Verify the details data survived the reload
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByLabel("Full Name")).toHaveValue("Jane Doe");
    await expect(page.getByLabel("Email Address")).toHaveValue(
      "jane@example.com"
    );
  });

  test("does not restore illegal progression", async ({ page }) => {
    await setSubmitMode(page, "success");
    await gotoAndWaitForHydration(page);

    // Progress to review (all data valid)
    await clickContinue(page, "Your Details");
    await fillDetails(page);
    await clickContinue(page, "Shipping Address");
    await fillShipping(page);
    await clickContinue(page, "Payment");
    await fillPayment(page);
    await clickContinue(page, "Review Your Order");

    // At review, state is saved. Now reload.
    // On reload, card number is cleared (masked then emptied on restore).
    // nearestValidStep("review", data-with-empty-card) → "payment"
    // because canLeavePayment fails.
    await page.reload();
    await page.locator("h2").first().waitFor({ timeout: 10000 });

    // Should be at payment, not review
    await expect(
      page.getByRole("heading", { name: "Payment" })
    ).toBeVisible();
    await expect(page).toHaveURL(/step=payment/);
  });
});

// ── Scenario 4: Failure Recovery ────────────────────────────────────

test.describe("Failure recovery", () => {
  test("shows error on failure and allows retry to success", async ({
    page,
  }) => {
    // Start with failure mode
    await setSubmitMode(page, "fail");
    await gotoAndWaitForHydration(page);

    await progressToReview(page);

    // Place order — should fail
    await page.getByRole("button", { name: "Place Order" }).click();
    await expect(
      page.getByRole("button", { name: "Placing Order..." })
    ).toBeDisabled();

    // Wait for error (use .error-banner to avoid Next.js route announcer collision)
    const errorBanner = page.locator(".error-banner");
    await expect(errorBanner).toBeVisible({ timeout: 10000 });
    await expect(errorBanner).toContainText(
      "Payment processor temporarily unavailable"
    );

    // Verify we're still on review, not success
    await expect(
      page.getByRole("heading", { name: "Review Your Order" })
    ).toBeVisible();

    // Place Order button should be enabled again for retry
    const retryBtn = page.getByRole("button", { name: "Place Order" });
    await expect(retryBtn).toBeEnabled();

    // Switch to success mode for retry
    await setSubmitMode(page, "success");

    // Retry
    await retryBtn.click();

    // Should succeed this time
    await expect(
      page.getByRole("heading", { name: "Order Placed Successfully!" })
    ).toBeVisible({ timeout: 10000 });

    // Error should be gone
    await expect(errorBanner).not.toBeVisible();

    // Order ID should be present
    await expect(page.getByTestId("order-id")).toContainText("ORD-");
  });
});

// ── Scenario 5: Success Terminal Behavior ───────────────────────────

test.describe("Success terminal behavior", () => {
  test("success screen is terminal — no back navigation possible", async ({
    page,
  }) => {
    await setSubmitMode(page, "success");
    await gotoAndWaitForHydration(page);

    await progressToReview(page);
    await page.getByRole("button", { name: "Place Order" }).click();

    await expect(
      page.getByRole("heading", { name: "Order Placed Successfully!" })
    ).toBeVisible({ timeout: 10000 });

    // Back button should NOT be visible on success
    await expect(
      page.getByRole("button", { name: "Back" })
    ).not.toBeVisible();

    // Continue button should NOT be visible on success
    await expect(
      page.getByRole("button", { name: "Continue" })
    ).not.toBeVisible();

    // Place Order button should NOT be visible on success
    await expect(
      page.getByRole("button", { name: "Place Order" })
    ).not.toBeVisible();

    // Stepper buttons should all be disabled
    for (const label of ["Cart", "Details", "Shipping", "Payment", "Review"]) {
      const btn = page.getByRole("button", { name: label });
      if (await btn.isVisible()) {
        await expect(btn).toBeDisabled();
      }
    }

    // Start New Order should be available and work
    const newOrderBtn = page.getByRole("button", { name: "Start New Order" });
    await expect(newOrderBtn).toBeVisible();
    await newOrderBtn.click();

    // Should reset to cart
    await expect(
      page.getByRole("heading", { name: "Your Cart" })
    ).toBeVisible();
    await expect(page).toHaveURL(/step=cart/);
  });

  test("URL manipulation cannot return to success after reset", async ({
    page,
  }) => {
    await setSubmitMode(page, "success");
    await gotoAndWaitForHydration(page);

    await progressToReview(page);
    await page.getByRole("button", { name: "Place Order" }).click();
    await expect(
      page.getByRole("heading", { name: "Order Placed Successfully!" })
    ).toBeVisible({ timeout: 10000 });

    // Reset
    await page.getByRole("button", { name: "Start New Order" }).click();
    await expect(
      page.getByRole("heading", { name: "Your Cart" })
    ).toBeVisible();

    // Try URL manipulation to go back to success
    await page.goto("/?step=success");
    await page.locator("h2").first().waitFor({ timeout: 10000 });

    // Should NOT show success
    await expect(
      page.getByRole("heading", { name: "Order Placed Successfully!" })
    ).not.toBeVisible();
  });
});
