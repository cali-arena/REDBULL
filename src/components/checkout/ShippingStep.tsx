"use client";

import type { CheckoutState, CheckoutEvent } from "@/lib/checkout-types";

interface ShippingStepProps {
  state: CheckoutState;
  dispatch: (event: CheckoutEvent) => void;
}

export function ShippingStep({ state, dispatch }: ShippingStepProps) {
  const { address1, city, zip, country } = state.data.shipping;

  const update = (field: string, value: string) =>
    dispatch({ type: "UPDATE_SHIPPING", shipping: { [field]: value } });

  const fields = [
    { id: "address1", label: "Address", value: address1, placeholder: "123 Main St" },
    { id: "city", label: "City", value: city, placeholder: "New York" },
    { id: "zip", label: "ZIP / Postal Code", value: zip, placeholder: "10001" },
    { id: "country", label: "Country", value: country, placeholder: "US" },
  ];

  return (
    <div>
      <h2>Shipping Address</h2>
      {fields.map((f) => (
        <div key={f.id} className="field">
          <label htmlFor={`shipping-${f.id}`}>{f.label}</label>
          <input
            id={`shipping-${f.id}`}
            type="text"
            value={f.value}
            onChange={(e) => update(f.id, e.target.value)}
            placeholder={f.placeholder}
          />
        </div>
      ))}
    </div>
  );
}
