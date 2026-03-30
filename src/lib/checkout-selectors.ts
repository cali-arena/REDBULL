import type { CheckoutState, CheckoutStep } from "./checkout-types";
import { STEP_INDEX } from "./checkout-types";
import { canAdvance, canPlaceOrder } from "./checkout-guards";

/** Total price of all cart items */
export function cartTotal(state: CheckoutState): number {
  return state.data.cart.items.reduce(
    (sum, item) => sum + item.qty * item.price,
    0
  );
}

/** Number of items in cart */
export function cartItemCount(state: CheckoutState): number {
  return state.data.cart.items.reduce((sum, item) => sum + item.qty, 0);
}

/** Is the given step the current step? */
export function isCurrentStep(
  state: CheckoutState,
  step: CheckoutStep
): boolean {
  return state.step === step;
}

/** Is the given step before the current step? (completed) */
export function isCompletedStep(
  state: CheckoutState,
  step: CheckoutStep
): boolean {
  return STEP_INDEX[step] < STEP_INDEX[state.step];
}

/** Can the user move forward from the current step? */
export function canMoveNext(state: CheckoutState): boolean {
  return canAdvance(state.step, state.data);
}

/** Can the user move backward? */
export function canMoveBack(state: CheckoutState): boolean {
  return STEP_INDEX[state.step] > 0 && state.step !== "success";
}

/** Is the order ready to place? */
export function isOrderReady(state: CheckoutState): boolean {
  return state.step === "review" && canPlaceOrder(state.data);
}
