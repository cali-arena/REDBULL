import {
  type CheckoutData,
  type CheckoutStep,
  STEP_INDEX,
} from "./checkout-types";

// ─── Individual Step Guards ──────────────────────────────────────────

/** Cart is valid if there is at least one item with qty > 0 */
export function canLeaveCart(data: CheckoutData): boolean {
  return data.cart.items.some((item) => item.qty > 0);
}

/** Details are valid if email looks valid and name is non-empty */
export function canLeaveDetails(data: CheckoutData): boolean {
  const { email, name } = data.details;
  if (!name.trim()) return false;
  // Basic email: something@something.something
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/** Shipping is valid if all required fields are non-empty */
export function canLeaveShipping(data: CheckoutData): boolean {
  const { address1, city, zip, country } = data.shipping;
  return [address1, city, zip, country].every((v) => v.trim().length > 0);
}

/** Payment is valid if card number has at least 13 digits (placeholder) */
export function canLeavePayment(data: CheckoutData): boolean {
  const digits = data.payment.cardNumber.replace(/\D/g, "");
  return digits.length >= 13 && digits.length <= 19;
}

// ─── Guard Map ───────────────────────────────────────────────────────

/** Map from step to its "can leave" guard. Success has no guard. */
const STEP_GUARDS: Record<
  CheckoutStep,
  ((data: CheckoutData) => boolean) | null
> = {
  cart: canLeaveCart,
  details: canLeaveDetails,
  shipping: canLeaveShipping,
  payment: canLeavePayment,
  review: null, // leaving review is handled by PLACE_ORDER
  success: null,
};

/**
 * Returns the furthest step the user can validly reach given the current data.
 * A step is reachable if every step before it passes its guard.
 */
export function furthestReachableStep(data: CheckoutData): CheckoutStep {
  const ordered: CheckoutStep[] = [
    "cart",
    "details",
    "shipping",
    "payment",
    "review",
    "success",
  ];
  for (let i = 0; i < ordered.length - 1; i++) {
    const guard = STEP_GUARDS[ordered[i]];
    if (guard && !guard(data)) {
      return ordered[i];
    }
  }
  return "review"; // can never jump directly to success
}

/**
 * Can the user navigate to `target` given current data?
 * Forward navigation requires all prior guards to pass.
 * Backward navigation is always allowed (except into success).
 */
export function canNavigateTo(
  current: CheckoutStep,
  target: CheckoutStep,
  data: CheckoutData
): boolean {
  if (target === "success") return false; // never navigable directly
  if (target === current) return true;

  const targetIdx = STEP_INDEX[target];
  const currentIdx = STEP_INDEX[current];

  // Backward: always allowed, except from success (use RESET)
  if (targetIdx < currentIdx) {
    if (current === "success") return false;
    return true;
  }

  // Forward: every step from current up to (but not including) target must pass its guard
  const ordered: CheckoutStep[] = [
    "cart",
    "details",
    "shipping",
    "payment",
    "review",
    "success",
  ];
  for (let i = currentIdx; i < targetIdx; i++) {
    const guard = STEP_GUARDS[ordered[i]];
    if (guard && !guard(data)) return false;
  }
  return true;
}

/**
 * Can the user advance from the current step via NEXT?
 */
export function canAdvance(
  current: CheckoutStep,
  data: CheckoutData
): boolean {
  if (current === "success") return false;
  if (current === "review") return false; // review advances via PLACE_ORDER
  const guard = STEP_GUARDS[current];
  return guard ? guard(data) : true;
}

/**
 * Can place order? All prior steps must be valid.
 */
export function canPlaceOrder(data: CheckoutData): boolean {
  return (
    canLeaveCart(data) &&
    canLeaveDetails(data) &&
    canLeaveShipping(data) &&
    canLeavePayment(data)
  );
}
