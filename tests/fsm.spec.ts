import { describe, it, expect } from "vitest";
import { checkoutReducer, nearestValidStep } from "@/lib/fsm";
import {
  type CheckoutState,
  INITIAL_STATE,
  INITIAL_DATA,
  INITIAL_META,
} from "@/lib/checkout-types";

// Helper: create a state with all forms filled (valid for all guards)
function fullyValidState(step: CheckoutState["step"] = "cart"): CheckoutState {
  return {
    step,
    data: {
      cart: { items: [{ id: "1", name: "Test", qty: 1, price: 10 }] },
      details: { email: "test@example.com", name: "Test User" },
      shipping: {
        address1: "123 Main St",
        city: "NYC",
        zip: "10001",
        country: "US",
      },
      payment: { cardNumber: "4111111111111111" },
    },
    meta: INITIAL_META,
  };
}

describe("checkoutReducer", () => {
  // ── NEXT transitions ───────────────────────────────────────────
  describe("NEXT", () => {
    it("advances from cart to details when cart is valid", () => {
      const state = fullyValidState("cart");
      const next = checkoutReducer(state, { type: "NEXT" });
      expect(next.step).toBe("details");
    });

    it("advances through all linear steps when data is valid", () => {
      let state = fullyValidState("cart");
      state = checkoutReducer(state, { type: "NEXT" });
      expect(state.step).toBe("details");
      state = checkoutReducer(state, { type: "NEXT" });
      expect(state.step).toBe("shipping");
      state = checkoutReducer(state, { type: "NEXT" });
      expect(state.step).toBe("payment");
      state = checkoutReducer(state, { type: "NEXT" });
      expect(state.step).toBe("review");
    });

    it("does not advance from cart when cart is empty", () => {
      const state: CheckoutState = {
        ...INITIAL_STATE,
        data: { ...INITIAL_DATA, cart: { items: [] } },
      };
      const next = checkoutReducer(state, { type: "NEXT" });
      expect(next.step).toBe("cart");
    });

    it("does not advance from details when email is invalid", () => {
      const state = fullyValidState("details");
      state.data.details.email = "notanemail";
      const next = checkoutReducer(state, { type: "NEXT" });
      expect(next.step).toBe("details");
    });

    it("does not advance from shipping when city is empty", () => {
      const state = fullyValidState("shipping");
      state.data.shipping.city = "";
      const next = checkoutReducer(state, { type: "NEXT" });
      expect(next.step).toBe("shipping");
    });

    it("does not advance from payment when card number is too short", () => {
      const state = fullyValidState("payment");
      state.data.payment.cardNumber = "1234";
      const next = checkoutReducer(state, { type: "NEXT" });
      expect(next.step).toBe("payment");
    });

    it("does not advance from review (review uses PLACE_ORDER)", () => {
      const state = fullyValidState("review");
      const next = checkoutReducer(state, { type: "NEXT" });
      expect(next.step).toBe("review");
    });

    it("does not advance from success", () => {
      const state = fullyValidState("success");
      const next = checkoutReducer(state, { type: "NEXT" });
      expect(next.step).toBe("success");
    });
  });

  // ── BACK transitions ───────────────────────────────────────────
  describe("BACK", () => {
    it("goes back from details to cart", () => {
      const state = fullyValidState("details");
      const next = checkoutReducer(state, { type: "BACK" });
      expect(next.step).toBe("cart");
    });

    it("goes back from review to payment", () => {
      const state = fullyValidState("review");
      const next = checkoutReducer(state, { type: "BACK" });
      expect(next.step).toBe("payment");
    });

    it("does not go back from cart", () => {
      const state = fullyValidState("cart");
      const next = checkoutReducer(state, { type: "BACK" });
      expect(next.step).toBe("cart");
    });

    it("does not go back from success", () => {
      const state = fullyValidState("success");
      const next = checkoutReducer(state, { type: "BACK" });
      expect(next.step).toBe("success");
    });
  });

  // ── GO_TO transitions ──────────────────────────────────────────
  describe("GO_TO", () => {
    it("allows backward jump from payment to cart", () => {
      const state = fullyValidState("payment");
      const next = checkoutReducer(state, {
        type: "GO_TO",
        target: "cart",
      });
      expect(next.step).toBe("cart");
    });

    it("allows forward jump when all intermediate guards pass", () => {
      const state = fullyValidState("cart");
      const next = checkoutReducer(state, {
        type: "GO_TO",
        target: "review",
      });
      expect(next.step).toBe("review");
    });

    it("blocks forward jump when intermediate guard fails", () => {
      const state = fullyValidState("cart");
      state.data.details.email = ""; // details guard will fail
      const next = checkoutReducer(state, {
        type: "GO_TO",
        target: "shipping",
      });
      expect(next.step).toBe("cart");
    });

    it("never allows direct jump to success", () => {
      const state = fullyValidState("review");
      const next = checkoutReducer(state, {
        type: "GO_TO",
        target: "success",
      });
      expect(next.step).toBe("review");
    });

    it("blocks GO_TO backward from success", () => {
      const state = fullyValidState("success");
      const next = checkoutReducer(state, {
        type: "GO_TO",
        target: "cart",
      });
      expect(next.step).toBe("success");
    });
  });

  // ── Data updates ───────────────────────────────────────────────
  describe("data updates", () => {
    it("updates cart item quantity", () => {
      const state = INITIAL_STATE;
      const next = checkoutReducer(state, {
        type: "UPDATE_CART_ITEM",
        item: { id: "1", name: "Energy Drink (4-pack)", qty: 5, price: 9.99 },
      });
      expect(next.data.cart.items.find((i) => i.id === "1")?.qty).toBe(5);
    });

    it("adds a new cart item", () => {
      const state = INITIAL_STATE;
      const next = checkoutReducer(state, {
        type: "UPDATE_CART_ITEM",
        item: { id: "99", name: "New Item", qty: 1, price: 1.0 },
      });
      expect(next.data.cart.items).toHaveLength(3);
    });

    it("removes a cart item", () => {
      const state = INITIAL_STATE;
      const next = checkoutReducer(state, {
        type: "REMOVE_CART_ITEM",
        itemId: "1",
      });
      expect(next.data.cart.items).toHaveLength(1);
      expect(next.data.cart.items[0].id).toBe("2");
    });

    it("updates details", () => {
      const state = INITIAL_STATE;
      const next = checkoutReducer(state, {
        type: "UPDATE_DETAILS",
        details: { name: "Alice" },
      });
      expect(next.data.details.name).toBe("Alice");
      expect(next.data.details.email).toBe(""); // unchanged
    });

    it("updates shipping", () => {
      const state = INITIAL_STATE;
      const next = checkoutReducer(state, {
        type: "UPDATE_SHIPPING",
        shipping: { city: "London" },
      });
      expect(next.data.shipping.city).toBe("London");
    });

    it("updates payment", () => {
      const state = INITIAL_STATE;
      const next = checkoutReducer(state, {
        type: "UPDATE_PAYMENT",
        payment: { cardNumber: "4111111111111111" },
      });
      expect(next.data.payment.cardNumber).toBe("4111111111111111");
    });
  });

  // ── Order submission lifecycle ─────────────────────────────────
  describe("order submission", () => {
    it("sets isSubmitting on PLACE_ORDER_START from review", () => {
      const state = fullyValidState("review");
      const next = checkoutReducer(state, { type: "PLACE_ORDER_START" });
      expect(next.meta.isSubmitting).toBe(true);
      expect(next.step).toBe("review");
    });

    it("rejects PLACE_ORDER_START from non-review step", () => {
      const state = fullyValidState("payment");
      const next = checkoutReducer(state, { type: "PLACE_ORDER_START" });
      expect(next.meta.isSubmitting).toBe(false);
    });

    it("rejects PLACE_ORDER_START when guards fail", () => {
      const state = fullyValidState("review");
      state.data.details.email = "";
      const next = checkoutReducer(state, { type: "PLACE_ORDER_START" });
      expect(next.meta.isSubmitting).toBe(false);
    });

    it("transitions to success on PLACE_ORDER_SUCCESS", () => {
      let state = fullyValidState("review");
      state = checkoutReducer(state, { type: "PLACE_ORDER_START" });
      state = checkoutReducer(state, {
        type: "PLACE_ORDER_SUCCESS",
        orderId: "ORD-123",
      });
      expect(state.step).toBe("success");
      expect(state.meta.orderId).toBe("ORD-123");
      expect(state.meta.isSubmitting).toBe(false);
    });

    it("stays on review with error on PLACE_ORDER_FAILURE", () => {
      let state = fullyValidState("review");
      state = checkoutReducer(state, { type: "PLACE_ORDER_START" });
      state = checkoutReducer(state, {
        type: "PLACE_ORDER_FAILURE",
        error: "Payment declined",
      });
      expect(state.step).toBe("review");
      expect(state.meta.submitError).toBe("Payment declined");
      expect(state.meta.isSubmitting).toBe(false);
    });

    it("ignores PLACE_ORDER_SUCCESS when not submitting", () => {
      const state = fullyValidState("review");
      const next = checkoutReducer(state, {
        type: "PLACE_ORDER_SUCCESS",
        orderId: "ORD-123",
      });
      expect(next.step).toBe("review"); // unchanged
    });

    it("ignores PLACE_ORDER_FAILURE when not submitting", () => {
      const state = fullyValidState("review");
      const next = checkoutReducer(state, {
        type: "PLACE_ORDER_FAILURE",
        error: "Something",
      });
      expect(next.meta.submitError).toBeUndefined();
    });
  });

  // ── HYDRATE ─────────────────────────────────────────────────────
  describe("HYDRATE", () => {
    it("replaces entire state with hydrated snapshot", () => {
      const hydrated = fullyValidState("shipping");
      const next = checkoutReducer(INITIAL_STATE, {
        type: "HYDRATE",
        state: hydrated,
      });
      expect(next).toEqual(hydrated);
    });
  });

  // ── RESET ──────────────────────────────────────────────────────
  describe("RESET", () => {
    it("resets to initial state", () => {
      const state = fullyValidState("success");
      const next = checkoutReducer(state, { type: "RESET" });
      expect(next).toEqual(INITIAL_STATE);
    });
  });

  // ── Submit retry after failure ─────────────────────────────────
  describe("submit retry after failure", () => {
    it("clears error and allows re-submit", () => {
      let state = fullyValidState("review");
      state = checkoutReducer(state, { type: "PLACE_ORDER_START" });
      state = checkoutReducer(state, {
        type: "PLACE_ORDER_FAILURE",
        error: "Network timeout",
      });
      expect(state.meta.submitError).toBe("Network timeout");
      expect(state.meta.isSubmitting).toBe(false);

      // Retry
      state = checkoutReducer(state, { type: "PLACE_ORDER_START" });
      expect(state.meta.isSubmitting).toBe(true);
      expect(state.meta.submitError).toBeUndefined();

      state = checkoutReducer(state, {
        type: "PLACE_ORDER_SUCCESS",
        orderId: "ORD-RETRY",
      });
      expect(state.step).toBe("success");
      expect(state.meta.orderId).toBe("ORD-RETRY");
    });
  });
});

describe("nearestValidStep", () => {
  it("returns details when cart is pre-filled but details are empty", () => {
    // INITIAL_DATA has cart items, so cart guard passes; details are empty so it stops there
    expect(nearestValidStep("payment", INITIAL_DATA)).toBe("details");
  });

  it("returns requested step when all guards pass", () => {
    const data = fullyValidState().data;
    expect(nearestValidStep("review", data)).toBe("review");
  });

  it("returns cart when cart is empty", () => {
    const data = { ...fullyValidState().data, cart: { items: [] } };
    expect(nearestValidStep("shipping", data)).toBe("cart");
  });

  it("never returns success", () => {
    const data = fullyValidState().data;
    expect(nearestValidStep("success", data)).toBe("review");
  });
});
