// ─── Canonical FSM States ────────────────────────────────────────────
export const CHECKOUT_STEPS = [
  "cart",
  "details",
  "shipping",
  "payment",
  "review",
  "success",
] as const;

export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

export const STEP_INDEX: Record<CheckoutStep, number> = {
  cart: 0,
  details: 1,
  shipping: 2,
  payment: 3,
  review: 4,
  success: 5,
};

// ─── Domain Data ─────────────────────────────────────────────────────
export interface CartItem {
  id: string;
  name: string;
  qty: number;
  price: number;
}

export interface CheckoutData {
  cart: {
    items: CartItem[];
  };
  details: {
    email: string;
    name: string;
  };
  shipping: {
    address1: string;
    city: string;
    zip: string;
    country: string;
  };
  payment: {
    cardNumber: string;
  };
}

// ─── Runtime / Meta State ────────────────────────────────────────────
export interface CheckoutMeta {
  isSubmitting: boolean;
  submitError?: string;
  orderId?: string;
}

// ─── Combined Machine State ──────────────────────────────────────────
export interface CheckoutState {
  step: CheckoutStep;
  data: CheckoutData;
  meta: CheckoutMeta;
}

// ─── Events ──────────────────────────────────────────────────────────
export type CheckoutEvent =
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "GO_TO"; target: CheckoutStep }
  | { type: "UPDATE_CART_ITEM"; item: CartItem }
  | { type: "REMOVE_CART_ITEM"; itemId: string }
  | { type: "UPDATE_DETAILS"; details: Partial<CheckoutData["details"]> }
  | { type: "UPDATE_SHIPPING"; shipping: Partial<CheckoutData["shipping"]> }
  | { type: "UPDATE_PAYMENT"; payment: Partial<CheckoutData["payment"]> }
  | { type: "PLACE_ORDER_START" }
  | { type: "PLACE_ORDER_SUCCESS"; orderId: string }
  | { type: "PLACE_ORDER_FAILURE"; error: string }
  | { type: "HYDRATE"; state: CheckoutState }
  | { type: "RESET" };

// ─── Defaults ────────────────────────────────────────────────────────
export const INITIAL_DATA: CheckoutData = {
  cart: {
    items: [
      { id: "1", name: "Energy Drink (4-pack)", qty: 2, price: 9.99 },
      { id: "2", name: "Limited Edition Can", qty: 1, price: 4.99 },
    ],
  },
  details: { email: "", name: "" },
  shipping: { address1: "", city: "", zip: "", country: "" },
  payment: { cardNumber: "" },
};

export const INITIAL_META: CheckoutMeta = {
  isSubmitting: false,
  submitError: undefined,
  orderId: undefined,
};

export const INITIAL_STATE: CheckoutState = {
  step: "cart",
  data: INITIAL_DATA,
  meta: INITIAL_META,
};
