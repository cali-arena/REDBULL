import {
  type CheckoutState,
  type CheckoutEvent,
  type CheckoutStep,
  CHECKOUT_STEPS,
  STEP_INDEX,
  INITIAL_STATE,
} from "./checkout-types";
import { canAdvance, canNavigateTo, canPlaceOrder } from "./checkout-guards";

/**
 * Pure FSM transition function.
 * Takes current state + event, returns next state.
 * No side effects. No React dependency.
 */
export function checkoutReducer(
  state: CheckoutState,
  event: CheckoutEvent
): CheckoutState {
  switch (event.type) {
    // ── Navigation ────────────────────────────────────────────────
    case "NEXT": {
      if (!canAdvance(state.step, state.data)) return state;
      const idx = STEP_INDEX[state.step];
      const nextStep = CHECKOUT_STEPS[idx + 1];
      if (!nextStep) return state;
      return { ...state, step: nextStep };
    }

    case "BACK": {
      const idx = STEP_INDEX[state.step];
      if (idx <= 0) return state;
      // From success, BACK is not allowed — use RESET instead
      if (state.step === "success") return state;
      const prevStep = CHECKOUT_STEPS[idx - 1];
      return { ...state, step: prevStep };
    }

    case "GO_TO": {
      if (!canNavigateTo(state.step, event.target, state.data)) return state;
      return { ...state, step: event.target };
    }

    // ── Data Updates ──────────────────────────────────────────────
    case "UPDATE_CART_ITEM": {
      const items = [...state.data.cart.items];
      const existingIdx = items.findIndex((i) => i.id === event.item.id);
      if (existingIdx >= 0) {
        items[existingIdx] = event.item;
      } else {
        items.push(event.item);
      }
      return {
        ...state,
        data: { ...state.data, cart: { items } },
      };
    }

    case "REMOVE_CART_ITEM": {
      return {
        ...state,
        data: {
          ...state.data,
          cart: {
            items: state.data.cart.items.filter((i) => i.id !== event.itemId),
          },
        },
      };
    }

    case "UPDATE_DETAILS": {
      return {
        ...state,
        data: {
          ...state.data,
          details: { ...state.data.details, ...event.details },
        },
      };
    }

    case "UPDATE_SHIPPING": {
      return {
        ...state,
        data: {
          ...state.data,
          shipping: { ...state.data.shipping, ...event.shipping },
        },
      };
    }

    case "UPDATE_PAYMENT": {
      return {
        ...state,
        data: {
          ...state.data,
          payment: { ...state.data.payment, ...event.payment },
        },
      };
    }

    // ── Order Submission Lifecycle ────────────────────────────────
    case "PLACE_ORDER_START": {
      if (state.step !== "review") return state;
      if (state.meta.isSubmitting) return state;
      if (!canPlaceOrder(state.data)) return state;
      return {
        ...state,
        meta: { ...state.meta, isSubmitting: true, submitError: undefined },
      };
    }

    case "PLACE_ORDER_SUCCESS": {
      if (!state.meta.isSubmitting) return state;
      return {
        ...state,
        step: "success",
        meta: {
          isSubmitting: false,
          submitError: undefined,
          orderId: event.orderId,
        },
      };
    }

    case "PLACE_ORDER_FAILURE": {
      if (!state.meta.isSubmitting) return state;
      return {
        ...state,
        meta: {
          isSubmitting: false,
          submitError: event.error,
          orderId: undefined,
        },
      };
    }

    // ── Hydration (restore persisted snapshot) ─────────────────────
    case "HYDRATE": {
      return event.state;
    }

    // ── Reset ─────────────────────────────────────────────────────
    case "RESET": {
      return INITIAL_STATE;
    }

    default: {
      // Exhaustiveness check
      const _exhaustive: never = event;
      return _exhaustive;
    }
  }
}

/**
 * Given a requested step and the current data, returns the nearest valid step.
 * Used for URL sync hydration and localStorage restore.
 */
export function nearestValidStep(
  requested: CheckoutStep,
  data: CheckoutState["data"]
): CheckoutStep {
  const requestedIdx = STEP_INDEX[requested];
  // Walk forward from cart, find the furthest reachable step
  for (let i = 0; i < requestedIdx; i++) {
    const step = CHECKOUT_STEPS[i];
    if (!canNavigateTo(step, CHECKOUT_STEPS[i + 1], data)) {
      return step;
    }
  }
  // Success can only be reached via PLACE_ORDER_SUCCESS
  if (requested === "success") return "review";
  return requested;
}
