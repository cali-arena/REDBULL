import { describe, it, expect } from "vitest";
import {
  canLeaveCart,
  canLeaveDetails,
  canLeaveShipping,
  canLeavePayment,
  canNavigateTo,
  canAdvance,
  canPlaceOrder,
  furthestReachableStep,
} from "@/lib/checkout-guards";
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

describe("canLeaveCart", () => {
  it("returns true when cart has items with qty > 0", () => {
    expect(canLeaveCart(validData())).toBe(true);
  });

  it("returns false when cart is empty", () => {
    const data = { ...validData(), cart: { items: [] } };
    expect(canLeaveCart(data)).toBe(false);
  });

  it("returns false when all items have qty 0", () => {
    const data = {
      ...validData(),
      cart: { items: [{ id: "1", name: "X", qty: 0, price: 10 }] },
    };
    expect(canLeaveCart(data)).toBe(false);
  });
});

describe("canLeaveDetails", () => {
  it("returns true with valid email and name", () => {
    expect(canLeaveDetails(validData())).toBe(true);
  });

  it("returns false with empty name", () => {
    const data = {
      ...validData(),
      details: { email: "a@b.com", name: "" },
    };
    expect(canLeaveDetails(data)).toBe(false);
  });

  it("returns false with whitespace-only name", () => {
    const data = {
      ...validData(),
      details: { email: "a@b.com", name: "   " },
    };
    expect(canLeaveDetails(data)).toBe(false);
  });

  it("returns false with invalid email", () => {
    const data = {
      ...validData(),
      details: { email: "notanemail", name: "Test" },
    };
    expect(canLeaveDetails(data)).toBe(false);
  });

  it("returns false with empty email", () => {
    const data = {
      ...validData(),
      details: { email: "", name: "Test" },
    };
    expect(canLeaveDetails(data)).toBe(false);
  });

  it("accepts email with subdomains", () => {
    const data = {
      ...validData(),
      details: { email: "user@mail.example.com", name: "Test" },
    };
    expect(canLeaveDetails(data)).toBe(true);
  });
});

describe("canLeaveShipping", () => {
  it("returns true when all fields filled", () => {
    expect(canLeaveShipping(validData())).toBe(true);
  });

  it("returns false when address1 is empty", () => {
    const data = validData();
    data.shipping.address1 = "";
    expect(canLeaveShipping(data)).toBe(false);
  });

  it("returns false when city is empty", () => {
    const data = validData();
    data.shipping.city = "";
    expect(canLeaveShipping(data)).toBe(false);
  });

  it("returns false when zip is empty", () => {
    const data = validData();
    data.shipping.zip = "";
    expect(canLeaveShipping(data)).toBe(false);
  });

  it("returns false when country is empty", () => {
    const data = validData();
    data.shipping.country = "";
    expect(canLeaveShipping(data)).toBe(false);
  });

  it("returns false when field is whitespace only", () => {
    const data = validData();
    data.shipping.city = "   ";
    expect(canLeaveShipping(data)).toBe(false);
  });
});

describe("canLeavePayment", () => {
  it("returns true with 16-digit card", () => {
    expect(canLeavePayment(validData())).toBe(true);
  });

  it("returns true with 13-digit card", () => {
    const data = validData();
    data.payment.cardNumber = "1234567890123";
    expect(canLeavePayment(data)).toBe(true);
  });

  it("returns true with 19-digit card", () => {
    const data = validData();
    data.payment.cardNumber = "1234567890123456789";
    expect(canLeavePayment(data)).toBe(true);
  });

  it("returns false with 12-digit card", () => {
    const data = validData();
    data.payment.cardNumber = "123456789012";
    expect(canLeavePayment(data)).toBe(false);
  });

  it("returns false with empty card", () => {
    const data = validData();
    data.payment.cardNumber = "";
    expect(canLeavePayment(data)).toBe(false);
  });

  it("strips non-digit characters before validation", () => {
    const data = validData();
    data.payment.cardNumber = "4111-1111-1111-1111";
    expect(canLeavePayment(data)).toBe(true);
  });
});

describe("canNavigateTo", () => {
  it("allows backward navigation unconditionally", () => {
    expect(canNavigateTo("payment", "cart", validData())).toBe(true);
  });

  it("allows same-step navigation", () => {
    expect(canNavigateTo("cart", "cart", validData())).toBe(true);
  });

  it("allows forward navigation when guards pass", () => {
    expect(canNavigateTo("cart", "review", validData())).toBe(true);
  });

  it("blocks forward navigation when intermediate guard fails", () => {
    const data = validData();
    data.details.email = "";
    expect(canNavigateTo("cart", "shipping", data)).toBe(false);
  });

  it("never allows navigation to success", () => {
    expect(canNavigateTo("review", "success", validData())).toBe(false);
  });

  it("blocks backward navigation from success", () => {
    expect(canNavigateTo("success", "cart", validData())).toBe(false);
  });

  it("blocks navigation from success to review", () => {
    expect(canNavigateTo("success", "review", validData())).toBe(false);
  });

  it("blocks same-step on success to success", () => {
    // success → success is target===current, but target==="success" check fires first
    expect(canNavigateTo("success", "success", validData())).toBe(false);
  });
});

describe("canAdvance", () => {
  it("returns true from cart with valid cart", () => {
    expect(canAdvance("cart", validData())).toBe(true);
  });

  it("returns false from cart with empty cart", () => {
    expect(canAdvance("cart", { ...validData(), cart: { items: [] } })).toBe(
      false
    );
  });

  it("returns false from review (advance is via PLACE_ORDER)", () => {
    expect(canAdvance("review", validData())).toBe(false);
  });

  it("returns false from success", () => {
    expect(canAdvance("success", validData())).toBe(false);
  });
});

describe("canPlaceOrder", () => {
  it("returns true when all sections valid", () => {
    expect(canPlaceOrder(validData())).toBe(true);
  });

  it("returns false when cart is invalid", () => {
    expect(
      canPlaceOrder({ ...validData(), cart: { items: [] } })
    ).toBe(false);
  });

  it("returns false when details invalid", () => {
    expect(
      canPlaceOrder({
        ...validData(),
        details: { email: "", name: "" },
      })
    ).toBe(false);
  });

  it("returns false when shipping invalid", () => {
    expect(
      canPlaceOrder({
        ...validData(),
        shipping: { address1: "", city: "", zip: "", country: "" },
      })
    ).toBe(false);
  });

  it("returns false when payment invalid", () => {
    expect(
      canPlaceOrder({
        ...validData(),
        payment: { cardNumber: "" },
      })
    ).toBe(false);
  });
});

describe("furthestReachableStep", () => {
  it("returns cart when cart guard fails", () => {
    expect(
      furthestReachableStep({ ...validData(), cart: { items: [] } })
    ).toBe("cart");
  });

  it("returns details when details guard fails", () => {
    expect(
      furthestReachableStep({
        ...validData(),
        details: { email: "", name: "" },
      })
    ).toBe("details");
  });

  it("returns review when all guards pass", () => {
    expect(furthestReachableStep(validData())).toBe("review");
  });
});
