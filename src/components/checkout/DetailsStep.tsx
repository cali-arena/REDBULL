"use client";

import type { CheckoutState, CheckoutEvent } from "@/lib/checkout-types";

interface DetailsStepProps {
  state: CheckoutState;
  dispatch: (event: CheckoutEvent) => void;
}

export function DetailsStep({ state, dispatch }: DetailsStepProps) {
  const { name, email } = state.data.details;

  return (
    <div>
      <h2>Your Details</h2>
      <div className="field">
        <label htmlFor="detail-name">Full Name</label>
        <input
          id="detail-name"
          type="text"
          value={name}
          onChange={(e) =>
            dispatch({ type: "UPDATE_DETAILS", details: { name: e.target.value } })
          }
          placeholder="John Doe"
        />
        {name.length > 0 && !name.trim() && (
          <div className="field-error-message">Name cannot be blank</div>
        )}
      </div>
      <div className="field">
        <label htmlFor="detail-email">Email Address</label>
        <input
          id="detail-email"
          type="email"
          value={email}
          onChange={(e) =>
            dispatch({
              type: "UPDATE_DETAILS",
              details: { email: e.target.value },
            })
          }
          placeholder="john@example.com"
        />
        {email.length > 0 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && (
          <div className="field-error-message">Enter a valid email address</div>
        )}
      </div>
    </div>
  );
}
