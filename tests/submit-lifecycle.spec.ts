import { describe, it, expect } from "vitest";
import { checkoutReducer } from "@/lib/fsm";
import type { CheckoutState } from "@/lib/checkout-types";
import { INITIAL_META } from "@/lib/checkout-types";

function fullyValidState(step: CheckoutState["step"] = "review"): CheckoutState {
  return {
    step,
    data: {
      cart: { items: [{ id: "1", name: "Test", qty: 1, price: 10 }] },
      details: { email: "test@test.com", name: "Test" },
      shipping: {
        address1: "123 Main",
        city: "NYC",
        zip: "10001",
        country: "US",
      },
      payment: { cardNumber: "4111111111111111" },
    },
    meta: { ...INITIAL_META },
  };
}

describe("submit lifecycle", () => {
  // ── idle → submitting ──────────────────────────────────────────
  it("PLACE_ORDER_START sets isSubmitting from idle", () => {
    const state = fullyValidState();
    const next = checkoutReducer(state, { type: "PLACE_ORDER_START" });
    expect(next.meta.isSubmitting).toBe(true);
    expect(next.meta.submitError).toBeUndefined();
    expect(next.step).toBe("review");
  });

  // ── submitting → success ───────────────────────────────────────
  it("PLACE_ORDER_SUCCESS transitions to success with orderId", () => {
    let s = fullyValidState();
    s = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    s = checkoutReducer(s, {
      type: "PLACE_ORDER_SUCCESS",
      orderId: "ORD-ABC",
    });
    expect(s.step).toBe("success");
    expect(s.meta.orderId).toBe("ORD-ABC");
    expect(s.meta.isSubmitting).toBe(false);
    expect(s.meta.submitError).toBeUndefined();
  });

  // ── submitting → failed ────────────────────────────────────────
  it("PLACE_ORDER_FAILURE stays on review with error", () => {
    let s = fullyValidState();
    s = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    s = checkoutReducer(s, {
      type: "PLACE_ORDER_FAILURE",
      error: "Declined",
    });
    expect(s.step).toBe("review");
    expect(s.meta.isSubmitting).toBe(false);
    expect(s.meta.submitError).toBe("Declined");
  });

  // ── failed → retry → success ──────────────────────────────────
  it("allows retry after failure and reaches success", () => {
    let s = fullyValidState();
    s = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    s = checkoutReducer(s, {
      type: "PLACE_ORDER_FAILURE",
      error: "Timeout",
    });
    expect(s.meta.submitError).toBe("Timeout");

    // Retry
    s = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    expect(s.meta.isSubmitting).toBe(true);
    expect(s.meta.submitError).toBeUndefined();

    s = checkoutReducer(s, {
      type: "PLACE_ORDER_SUCCESS",
      orderId: "ORD-RETRY",
    });
    expect(s.step).toBe("success");
    expect(s.meta.orderId).toBe("ORD-RETRY");
  });

  // ── double-submit guard ────────────────────────────────────────
  it("blocks PLACE_ORDER_START while already submitting", () => {
    let s = fullyValidState();
    s = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    expect(s.meta.isSubmitting).toBe(true);

    // Second dispatch should be no-op
    const before = s;
    const after = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    expect(after).toBe(before); // reference equality — no state change
  });

  // ── guards against premature success ───────────────────────────
  it("ignores PLACE_ORDER_SUCCESS when not submitting", () => {
    const s = fullyValidState();
    const next = checkoutReducer(s, {
      type: "PLACE_ORDER_SUCCESS",
      orderId: "ORD-FAKE",
    });
    expect(next.step).toBe("review");
    expect(next.meta.orderId).toBeUndefined();
  });

  it("ignores PLACE_ORDER_FAILURE when not submitting", () => {
    const s = fullyValidState();
    const next = checkoutReducer(s, {
      type: "PLACE_ORDER_FAILURE",
      error: "Fake error",
    });
    expect(next.meta.submitError).toBeUndefined();
  });

  // ── blocks submit from wrong step ─────────────────────────────
  it("blocks PLACE_ORDER_START from payment step", () => {
    const s = fullyValidState("payment");
    const next = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    expect(next.meta.isSubmitting).toBe(false);
  });

  // ── blocks submit with invalid data ───────────────────────────
  it("blocks PLACE_ORDER_START when cart is empty", () => {
    const s = fullyValidState();
    s.data.cart.items = [];
    const next = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    expect(next.meta.isSubmitting).toBe(false);
  });

  // ── result shape normalization ─────────────────────────────────
  it("success result produces correct state shape", () => {
    let s = fullyValidState();
    s = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    s = checkoutReducer(s, {
      type: "PLACE_ORDER_SUCCESS",
      orderId: "ORD-NORM",
    });
    // Verify exact meta shape
    expect(s.meta).toEqual({
      isSubmitting: false,
      submitError: undefined,
      orderId: "ORD-NORM",
    });
  });

  it("failure result produces correct state shape", () => {
    let s = fullyValidState();
    s = checkoutReducer(s, { type: "PLACE_ORDER_START" });
    s = checkoutReducer(s, {
      type: "PLACE_ORDER_FAILURE",
      error: "Network error",
    });
    expect(s.meta).toEqual({
      isSubmitting: false,
      submitError: "Network error",
      orderId: undefined,
    });
  });
});
