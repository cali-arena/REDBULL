import {
  type CheckoutState,
  type CheckoutStep,
  type CheckoutData,
  type CheckoutMeta,
  INITIAL_STATE,
  CHECKOUT_STEPS,
} from "./checkout-types";
import { nearestValidStep } from "./fsm";

const STORAGE_KEY = "checkout-state";

interface PersistedCheckout {
  step: CheckoutStep;
  data: CheckoutData;
  // Meta is NOT persisted (submission state is ephemeral)
}

/**
 * Mask card number for safe persistence.
 * Stores only last 4 digits prefixed with asterisks.
 */
function maskCardNumber(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 4) return "";
  return "****" + digits.slice(-4);
}

/**
 * Save checkout state to localStorage.
 * Payment card number is masked before storage.
 */
export function saveCheckoutState(state: CheckoutState): void {
  if (typeof window === "undefined") return;
  try {
    const persisted: PersistedCheckout = {
      step: state.step,
      data: {
        ...state.data,
        payment: {
          cardNumber: maskCardNumber(state.data.payment.cardNumber),
        },
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
  } catch {
    // Storage full or unavailable — silently degrade
  }
}

/**
 * Load checkout state from localStorage.
 * Validates restored data and downgrades to nearest valid step.
 * Returns null if nothing is stored or data is corrupt.
 */
export function loadCheckoutState(): CheckoutState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: PersistedCheckout = JSON.parse(raw);

    // Basic shape validation
    if (!parsed.step || !parsed.data) return null;
    if (!(CHECKOUT_STEPS as readonly string[]).includes(parsed.step))
      return null;

    // Reconstruct full state
    const data: CheckoutData = {
      cart: parsed.data.cart ?? INITIAL_STATE.data.cart,
      details: parsed.data.details ?? INITIAL_STATE.data.details,
      shipping: parsed.data.shipping ?? INITIAL_STATE.data.shipping,
      payment: {
        // Masked card is restored — user must re-enter
        cardNumber: "",
      },
    };

    const meta: CheckoutMeta = {
      isSubmitting: false,
      submitError: undefined,
      orderId: undefined,
    };

    // Validate that the restored step is reachable
    const safeStep = nearestValidStep(parsed.step, data);

    return { step: safeStep, data, meta };
  } catch {
    return null;
  }
}

/**
 * Clear persisted checkout state.
 */
export function clearCheckoutState(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Silently degrade
  }
}
