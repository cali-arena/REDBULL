"use client";

import type { CheckoutState, CheckoutEvent } from "@/lib/checkout-types";
import { canMoveNext, canMoveBack, isOrderReady, cartTotal, cartItemCount } from "@/lib/checkout-selectors";
import { placeOrder } from "@/app/actions";

interface NavigationControlsProps {
  state: CheckoutState;
  dispatch: (event: CheckoutEvent) => void;
}

export function NavigationControls({ state, dispatch }: NavigationControlsProps) {
  const showBack = canMoveBack(state);
  const showNext = state.step !== "review" && state.step !== "success";
  const showPlaceOrder = state.step === "review";
  const nextEnabled = canMoveNext(state);
  const orderReady = isOrderReady(state);

  const handlePlaceOrder = async () => {
    dispatch({ type: "PLACE_ORDER_START" });
    const result = await placeOrder({
      cartItemCount: cartItemCount(state),
      totalAmount: cartTotal(state),
      email: state.data.details.email,
    });
    if (result.ok) {
      dispatch({ type: "PLACE_ORDER_SUCCESS", orderId: result.orderId });
    } else {
      dispatch({ type: "PLACE_ORDER_FAILURE", error: result.error });
    }
  };

  if (state.step === "success") return null;

  return (
    <div className="nav-controls">
      <div>
        {showBack && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => dispatch({ type: "BACK" })}
          >
            Back
          </button>
        )}
      </div>
      <div>
        {showNext && (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!nextEnabled}
            onClick={() => dispatch({ type: "NEXT" })}
          >
            Continue
          </button>
        )}
        {showPlaceOrder && (
          <button
            type="button"
            className="btn btn-accent"
            disabled={!orderReady || state.meta.isSubmitting}
            onClick={handlePlaceOrder}
          >
            {state.meta.isSubmitting ? "Placing Order..." : "Place Order"}
          </button>
        )}
      </div>
    </div>
  );
}
