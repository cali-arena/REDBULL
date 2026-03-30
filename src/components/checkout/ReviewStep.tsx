"use client";

import type { CheckoutState } from "@/lib/checkout-types";
import { cartTotal } from "@/lib/checkout-selectors";

interface ReviewStepProps {
  state: CheckoutState;
}

export function ReviewStep({ state }: ReviewStepProps) {
  const { details, shipping, payment, cart } = state.data;
  const total = cartTotal(state);
  const maskedCard = payment.cardNumber.replace(/\D/g, "");
  const last4 = maskedCard.slice(-4);

  return (
    <div>
      <h2>Review Your Order</h2>

      <div className="review-section">
        <h3>Cart ({cart.items.length} items)</h3>
        {cart.items.map((item) => (
          <p key={item.id}>
            {item.name} x{item.qty} — ${(item.qty * item.price).toFixed(2)}
          </p>
        ))}
        <p style={{ fontWeight: 700, marginTop: "0.5rem" }}>
          Total: ${total.toFixed(2)}
        </p>
      </div>

      <div className="review-section">
        <h3>Details</h3>
        <p>{details.name}</p>
        <p>{details.email}</p>
      </div>

      <div className="review-section">
        <h3>Shipping</h3>
        <p>{shipping.address1}</p>
        <p>
          {shipping.city}, {shipping.zip}
        </p>
        <p>{shipping.country}</p>
      </div>

      <div className="review-section">
        <h3>Payment</h3>
        <p>Card ending in {last4 || "****"}</p>
      </div>

      {state.meta.submitError && (
        <div className="error-banner" role="alert">{state.meta.submitError}</div>
      )}
    </div>
  );
}
