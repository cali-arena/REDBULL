"use client";

import type { CheckoutState, CheckoutStep } from "@/lib/checkout-types";
import { STEP_INDEX } from "@/lib/checkout-types";
import { canNavigateTo } from "@/lib/checkout-guards";

const VISIBLE_STEPS: { key: CheckoutStep; label: string }[] = [
  { key: "cart", label: "Cart" },
  { key: "details", label: "Details" },
  { key: "shipping", label: "Shipping" },
  { key: "payment", label: "Payment" },
  { key: "review", label: "Review" },
];

interface StepperProps {
  state: CheckoutState;
  onGoTo: (step: CheckoutStep) => void;
}

export function Stepper({ state, onGoTo }: StepperProps) {
  const currentIdx = STEP_INDEX[state.step];

  return (
    <nav className="stepper" aria-label="Checkout progress">
      {VISIBLE_STEPS.map((s, i) => {
        const stepIdx = STEP_INDEX[s.key];
        const isActive = state.step === s.key;
        const isCompleted = stepIdx < currentIdx;
        const canClick =
          !isActive && canNavigateTo(state.step, s.key, state.data);

        return (
          <div key={s.key} style={{ display: "flex", alignItems: "center" }}>
            {i > 0 && <div className="stepper-connector" />}
            <button
              type="button"
              className="stepper-step"
              data-active={isActive}
              data-completed={isCompleted}
              disabled={!canClick && !isActive}
              onClick={() => canClick && onGoTo(s.key)}
              aria-current={isActive ? "step" : undefined}
            >
              <span className="stepper-dot" />
              {s.label}
            </button>
          </div>
        );
      })}
    </nav>
  );
}
