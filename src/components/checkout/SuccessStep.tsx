"use client";

import type { CheckoutState, CheckoutEvent } from "@/lib/checkout-types";

interface SuccessStepProps {
  state: CheckoutState;
  dispatch: (event: CheckoutEvent) => void;
}

export function SuccessStep({ state, dispatch }: SuccessStepProps) {
  return (
    <div className="success-container">
      <div className="success-icon" aria-hidden="true">
        &#10003;
      </div>
      <h2>Order Placed Successfully!</h2>
      <p>Thank you for your order.</p>
      {state.meta.orderId && (
        <div className="success-order-id" data-testid="order-id">
          Order ID: {state.meta.orderId}
        </div>
      )}
      <div style={{ marginTop: "2rem" }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => dispatch({ type: "RESET" })}
        >
          Start New Order
        </button>
      </div>
    </div>
  );
}
