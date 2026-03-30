"use server";

import { cookies } from "next/headers";

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; error: string };

interface PlaceOrderPayload {
  cartItemCount: number;
  totalAmount: number;
  email: string;
}

/**
 * Simulated server action for placing an order.
 * - Validates minimal payload shape
 * - Adds artificial latency (500-800ms)
 * - Fails ~15% of the time (random)
 * - Returns discriminated union result
 *
 * E2E test mode: set cookie `e2e-submit-mode` to "success" or "fail"
 * for deterministic behavior with reduced latency.
 */
export async function placeOrder(
  payload: PlaceOrderPayload
): Promise<PlaceOrderResult> {
  // Server-side payload validation
  if (
    !payload ||
    typeof payload.cartItemCount !== "number" ||
    payload.cartItemCount <= 0
  ) {
    return { ok: false, error: "Cart must contain at least one item." };
  }
  if (typeof payload.totalAmount !== "number" || payload.totalAmount <= 0) {
    return { ok: false, error: "Order total must be greater than zero." };
  }
  if (typeof payload.email !== "string" || !payload.email.trim()) {
    return { ok: false, error: "A valid email address is required." };
  }

  // Deterministic E2E test mode via cookie
  const cookieStore = await cookies();
  const testMode = cookieStore.get("e2e-submit-mode")?.value;

  if (testMode === "fail") {
    await new Promise((r) => setTimeout(r, 50));
    return {
      ok: false,
      error: "Payment processor temporarily unavailable. Please try again.",
    };
  }

  if (testMode === "success") {
    await new Promise((r) => setTimeout(r, 50));
    const orderId = `ORD-${Date.now().toString(36).toUpperCase()}`;
    return { ok: true, orderId };
  }

  // Normal mode: simulate latency 500-800ms
  await new Promise((resolve) =>
    setTimeout(resolve, 500 + Math.random() * 300)
  );

  // ~15% random failure
  if (Math.random() < 0.15) {
    return {
      ok: false,
      error: "Payment processor temporarily unavailable. Please try again.",
    };
  }

  const orderId = `ORD-${Date.now().toString(36).toUpperCase()}`;
  return { ok: true, orderId };
}
