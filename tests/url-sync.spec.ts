import { describe, it, expect } from "vitest";
import { parseStepFromUrl, resolveUrlStep } from "@/lib/checkout-url";
import { nearestValidStep } from "@/lib/fsm";
import type { CheckoutData } from "@/lib/checkout-types";
import { INITIAL_DATA } from "@/lib/checkout-types";

function validData(): CheckoutData {
  return {
    cart: { items: [{ id: "1", name: "Test", qty: 1, price: 10 }] },
    details: { email: "test@test.com", name: "Test" },
    shipping: {
      address1: "123 Main",
      city: "NYC",
      zip: "10001",
      country: "US",
    },
    payment: { cardNumber: "4111111111111111" },
  };
}

describe("parseStepFromUrl", () => {
  it("returns null when no step param", () => {
    const params = new URLSearchParams("");
    expect(parseStepFromUrl(params)).toBeNull();
  });

  it("returns null for invalid step value", () => {
    const params = new URLSearchParams("step=bogus");
    expect(parseStepFromUrl(params)).toBeNull();
  });

  it("parses valid step", () => {
    const params = new URLSearchParams("step=shipping");
    expect(parseStepFromUrl(params)).toBe("shipping");
  });

  it("parses success step", () => {
    const params = new URLSearchParams("step=success");
    expect(parseStepFromUrl(params)).toBe("success");
  });
});

describe("resolveUrlStep", () => {
  it("returns cart when urlStep is null", () => {
    expect(resolveUrlStep(null, validData())).toBe("cart");
  });

  it("returns requested step when data supports it", () => {
    expect(resolveUrlStep("review", validData())).toBe("review");
  });

  it("clamps to details when cart is pre-filled but details are empty", () => {
    // INITIAL_DATA has cart items, so cart guard passes; details are empty so it stops there
    expect(resolveUrlStep("payment", INITIAL_DATA)).toBe("details");
  });

  it("never returns success even if requested", () => {
    expect(resolveUrlStep("success", validData())).toBe("review");
  });
});

describe("URL param cannot force invalid state", () => {
  it("?step=payment with empty details falls back to valid step", () => {
    const data = {
      ...validData(),
      details: { email: "", name: "" },
    };
    const safe = resolveUrlStep("payment", data);
    expect(safe).not.toBe("payment");
    // Should stop at details (first failing guard)
    expect(safe).toBe("details");
  });

  it("?step=success is always blocked", () => {
    const safe = resolveUrlStep("success", validData());
    expect(safe).toBe("review");
  });

  it("?step=review with invalid shipping falls back", () => {
    const data = {
      ...validData(),
      shipping: { address1: "", city: "", zip: "", country: "" },
    };
    const safe = resolveUrlStep("review", data);
    expect(safe).toBe("shipping");
  });
});
