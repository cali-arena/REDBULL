# REDBULL Checkout — FSM-Driven Single-Page Flow

A Next.js App Router demo implementing a typed finite-state-machine checkout flow with guarded progression, safe URL sync, localStorage persistence, and simulated order placement.

## Architecture

```
app/page.tsx              thin entrypoint → renders CheckoutShell
app/actions.ts            "use server" placeOrder boundary (simulated)
components/checkout/
  CheckoutShell.tsx       "use client" runtime orchestrator
  Stepper.tsx             step indicator (presentational)
  CartStep.tsx            cart editing
  DetailsStep.tsx         name/email form
  ShippingStep.tsx        address form
  PaymentStep.tsx         card number (placeholder)
  ReviewStep.tsx          order summary + error display
  SuccessStep.tsx         confirmation + reset
  NavigationControls.tsx  next/back/place-order controls
lib/
  checkout-types.ts       canonical types, events, defaults
  fsm.ts                  pure reducer + nearestValidStep
  checkout-guards.ts      step guards + reachability
  checkout-url.ts         URL parse/sync helpers
  checkout-storage.ts     localStorage persist/hydrate
  checkout-selectors.ts   derived state helpers
```

## What works

- Single-page checkout flow at `/` (one route, one shell)
- Typed FSM with exhaustive event handling
- Guarded step progression (cart → details → shipping → payment → review → success)
- Safe URL sync (`?step=...`) — query params are advisory, never authoritative
- Invalid URL params are clamped to highest reachable step
- Simulated server action with latency (500–800ms) and ~15% failure rate
- Discriminated union result contract (`{ ok: true; orderId } | { ok: false; error }`)
- Explicit pending/success/failure submit lifecycle
- Retry after failure without losing state
- localStorage draft persistence with masked card numbers
- Guarded hydration — restored step cannot exceed what data supports
- Loading state during hydration (no flash of initial state)
- Stepper navigation with guard-aware click targets
- Business-rule test coverage (guards, FSM transitions, URL safety, storage)
- **Playwright E2E coverage**: happy path, URL manipulation defense, persistence across reload, failure recovery, success terminal behavior
- Deterministic E2E test mode via `e2e-submit-mode` cookie (success/fail)

## Known gaps

- No real payment gateway
- No database or server-side persistence
- No inventory/stock validation
- No authentication or session management
- No PCI-grade card handling (placeholder validation only)
- No idempotency keys on order submission
- No analytics or observability
- Accessibility is basic (semantic HTML, labels, aria-current, role="alert")

## Production hardening path

1. Real backend persistence (database for orders, sessions)
2. Provider-based payment abstraction (Stripe, etc.)
3. Tokenized payment flow (never handle raw card on server)
4. Server-side authoritative validation (guards re-checked on submit)
5. Idempotency keys to prevent duplicate orders
6. Observability (structured logging, error tracking, metrics)
7. E2E tests (Playwright/Cypress)
8. Accessibility audit (WCAG 2.1 AA)
9. Rate limiting and abuse prevention
10. Mobile-responsive polish

## E2E test mode

The server action supports a deterministic test mode via the `e2e-submit-mode` cookie:
- `success` — always succeeds with 50ms latency
- `fail` — always fails with 50ms latency
- absent — normal behavior (500–800ms latency, ~15% random failure)

This cookie is never set in normal usage. Playwright tests set it per-scenario.

## Scripts

```bash
npm run dev          # development server
npm run build        # production build
npm run lint         # ESLint
npm test             # vitest (run once)
npm run test:watch   # vitest (watch mode)
npm run test:e2e     # playwright E2E tests
```
