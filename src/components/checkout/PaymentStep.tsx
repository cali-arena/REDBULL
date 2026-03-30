"use client";

import type { CheckoutState, CheckoutEvent } from "@/lib/checkout-types";

interface PaymentStepProps {
  state: CheckoutState;
  dispatch: (event: CheckoutEvent) => void;
}

export function PaymentStep({ state, dispatch }: PaymentStepProps) {
  const { cardNumber } = state.data.payment;
  const digits = cardNumber.replace(/\D/g, "");
  const isValid = digits.length >= 13 && digits.length <= 19;
  const showError = cardNumber.length > 0 && !isValid;

  return (
    <div>
      <h2>Payment</h2>
      <div className={`field${showError ? " field-error" : ""}`}>
        <label htmlFor="payment-card">Card Number</label>
        <input
          id="payment-card"
          type="text"
          value={cardNumber}
          onChange={(e) =>
            dispatch({
              type: "UPDATE_PAYMENT",
              payment: { cardNumber: e.target.value },
            })
          }
          placeholder="4111 1111 1111 1111"
          maxLength={23}
          autoComplete="cc-number"
        />
        {showError && (
          <div className="field-error-message">
            Enter a valid card number (13-19 digits)
          </div>
        )}
      </div>
      <p style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>
        This is a demo — no real payment is processed.
      </p>
    </div>
  );
}
