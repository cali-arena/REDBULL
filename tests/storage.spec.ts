import { describe, it, expect, beforeEach } from "vitest";
import {
  saveCheckoutState,
  loadCheckoutState,
  clearCheckoutState,
} from "@/lib/checkout-storage";
import type { CheckoutState } from "@/lib/checkout-types";
import { INITIAL_META } from "@/lib/checkout-types";

function fullyValidState(step: CheckoutState["step"] = "payment"): CheckoutState {
  return {
    step,
    data: {
      cart: { items: [{ id: "1", name: "Test", qty: 1, price: 10 }] },
      details: { email: "test@test.com", name: "Test User" },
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

beforeEach(() => {
  localStorage.clear();
});

describe("saveCheckoutState", () => {
  it("masks card number before storage", () => {
    saveCheckoutState(fullyValidState());
    const raw = JSON.parse(localStorage.getItem("checkout-state")!);
    expect(raw.data.payment.cardNumber).toBe("****1111");
  });

  it("stores step and data (not meta)", () => {
    const state = fullyValidState("shipping");
    saveCheckoutState(state);
    const raw = JSON.parse(localStorage.getItem("checkout-state")!);
    expect(raw.step).toBe("shipping");
    expect(raw.data.details.name).toBe("Test User");
    expect(raw.meta).toBeUndefined();
  });
});

describe("loadCheckoutState", () => {
  it("returns null when nothing is stored", () => {
    expect(loadCheckoutState()).toBeNull();
  });

  it("returns null for corrupt data", () => {
    localStorage.setItem("checkout-state", "not-json");
    expect(loadCheckoutState()).toBeNull();
  });

  it("returns null when step is missing", () => {
    localStorage.setItem(
      "checkout-state",
      JSON.stringify({ data: fullyValidState().data })
    );
    expect(loadCheckoutState()).toBeNull();
  });

  it("returns null when data is missing", () => {
    localStorage.setItem(
      "checkout-state",
      JSON.stringify({ step: "cart" })
    );
    expect(loadCheckoutState()).toBeNull();
  });

  it("returns null for invalid step value", () => {
    localStorage.setItem(
      "checkout-state",
      JSON.stringify({ step: "bogus", data: fullyValidState().data })
    );
    expect(loadCheckoutState()).toBeNull();
  });

  it("restores state with cleared card number", () => {
    saveCheckoutState(fullyValidState("shipping"));
    const restored = loadCheckoutState()!;
    expect(restored).not.toBeNull();
    expect(restored.data.payment.cardNumber).toBe("");
  });

  it("resets meta to initial values", () => {
    saveCheckoutState(fullyValidState("review"));
    const restored = loadCheckoutState()!;
    expect(restored.meta.isSubmitting).toBe(false);
    expect(restored.meta.submitError).toBeUndefined();
    expect(restored.meta.orderId).toBeUndefined();
  });

  it("downgrades step when stored step is unreachable", () => {
    // Store at payment, but clear card means payment guard will fail on re-check.
    // However, payment step itself doesn't need to pass canLeavePayment to be AT payment.
    // nearestValidStep checks guards for steps BEFORE the requested step.
    // So being at "payment" requires cart, details, shipping guards to pass — which they do.
    // Let's test with review: review requires all prior guards to pass,
    // but card is cleared on restore, so payment guard fails -> downgrade to payment.
    saveCheckoutState(fullyValidState("review"));
    const restored = loadCheckoutState()!;
    // Card was masked then cleared on load, so canLeavePayment fails
    // nearestValidStep("review", data) should stop at "payment"
    expect(restored.step).toBe("payment");
  });
});

describe("clearCheckoutState", () => {
  it("removes persisted state", () => {
    saveCheckoutState(fullyValidState());
    clearCheckoutState();
    expect(localStorage.getItem("checkout-state")).toBeNull();
  });
});

describe("round-trip safety", () => {
  it("preserves progress up to what data supports", () => {
    const state = fullyValidState("shipping");
    saveCheckoutState(state);
    const restored = loadCheckoutState()!;
    expect(restored.step).toBe("shipping");
    expect(restored.data.details.email).toBe("test@test.com");
    expect(restored.data.shipping.city).toBe("NYC");
  });

  it("does not restore success step", () => {
    // success should be stored, but on load nearestValidStep clamps success -> review
    // And review with cleared card -> payment
    const state = fullyValidState("success");
    saveCheckoutState(state);
    const restored = loadCheckoutState()!;
    expect(restored.step).not.toBe("success");
  });
});
