"use client";

import { useReducer, useEffect, useRef, useCallback, useState } from "react";
import {
  type CheckoutEvent,
  type CheckoutStep,
  INITIAL_STATE,
  INITIAL_META,
} from "@/lib/checkout-types";
import { checkoutReducer } from "@/lib/fsm";
import { syncStepToUrl, parseStepFromUrl, resolveUrlStep } from "@/lib/checkout-url";
import {
  saveCheckoutState,
  loadCheckoutState,
  clearCheckoutState,
} from "@/lib/checkout-storage";

import { Stepper } from "./Stepper";
import { CartStep } from "./CartStep";
import { DetailsStep } from "./DetailsStep";
import { ShippingStep } from "./ShippingStep";
import { PaymentStep } from "./PaymentStep";
import { ReviewStep } from "./ReviewStep";
import { SuccessStep } from "./SuccessStep";
import { NavigationControls } from "./NavigationControls";

export function CheckoutShell() {
  const initialized = useRef(false);
  const [hydrated, setHydrated] = useState(false);
  const [state, rawDispatch] = useReducer(checkoutReducer, INITIAL_STATE);

  const dispatch = useCallback(
    (event: CheckoutEvent) => {
      rawDispatch(event);
    },
    []
  );

  // ── Hydration: restore from localStorage then reconcile with URL ───
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const stored = loadCheckoutState();
    const urlStep = parseStepFromUrl(new URLSearchParams(window.location.search));

    if (stored) {
      // URL takes advisory priority over stored step, then validate
      const baseData = stored.data;
      const candidate = urlStep ?? stored.step;
      const safeStep = resolveUrlStep(candidate, baseData);

      rawDispatch({
        type: "HYDRATE",
        state: { step: safeStep, data: baseData, meta: INITIAL_META },
      });
    } else if (urlStep) {
      const safeStep = resolveUrlStep(urlStep, INITIAL_STATE.data);
      if (safeStep !== "cart") {
        rawDispatch({ type: "GO_TO", target: safeStep });
      }
    }

    setHydrated(true);
  }, []);

  // ── Sync step to URL and localStorage on every state change ────────
  useEffect(() => {
    if (!hydrated) return;
    syncStepToUrl(state.step);
    if (state.step === "success") {
      clearCheckoutState();
    } else {
      saveCheckoutState(state);
    }
  }, [state, hydrated]);

  // ── Step rendering ─────────────────────────────────────────────────
  const renderStep = () => {
    switch (state.step) {
      case "cart":
        return <CartStep state={state} dispatch={dispatch} />;
      case "details":
        return <DetailsStep state={state} dispatch={dispatch} />;
      case "shipping":
        return <ShippingStep state={state} dispatch={dispatch} />;
      case "payment":
        return <PaymentStep state={state} dispatch={dispatch} />;
      case "review":
        return <ReviewStep state={state} />;
      case "success":
        return <SuccessStep state={state} dispatch={dispatch} />;
    }
  };

  const handleGoTo = (step: CheckoutStep) => {
    dispatch({ type: "GO_TO", target: step });
  };

  if (!hydrated) {
    return (
      <div className="container">
        <h1 style={{ marginBottom: "1.5rem", fontSize: "1.5rem" }}>Checkout</h1>
        <div className="card" style={{ textAlign: "center", padding: "3rem" }}>
          Loading...
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 style={{ marginBottom: "1.5rem", fontSize: "1.5rem" }}>Checkout</h1>
      <Stepper state={state} onGoTo={handleGoTo} />
      <div className="card">{renderStep()}</div>
      <NavigationControls state={state} dispatch={dispatch} />
    </div>
  );
}
