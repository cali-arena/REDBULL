import {
  type CheckoutStep,
  type CheckoutData,
  CHECKOUT_STEPS,
} from "./checkout-types";
import { nearestValidStep } from "./fsm";

/**
 * Parse `?step=...` from the URL search params.
 * Returns the parsed step or null if invalid/missing.
 */
export function parseStepFromUrl(
  searchParams: URLSearchParams
): CheckoutStep | null {
  const raw = searchParams.get("step");
  if (!raw) return null;
  if ((CHECKOUT_STEPS as readonly string[]).includes(raw)) {
    return raw as CheckoutStep;
  }
  return null;
}

/**
 * Given a URL-requested step and current data, return the safe step to use.
 * This is the core URL-safety function: it never allows bypassing guards.
 */
export function resolveUrlStep(
  urlStep: CheckoutStep | null,
  data: CheckoutData
): CheckoutStep {
  if (!urlStep) return "cart";
  return nearestValidStep(urlStep, data);
}

/**
 * Push the current step into the URL without triggering navigation.
 * Uses replaceState to avoid polluting history.
 */
export function syncStepToUrl(step: CheckoutStep): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  url.searchParams.set("step", step);
  window.history.replaceState(null, "", url.toString());
}
