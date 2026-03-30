"use client";

import type { CheckoutState, CheckoutEvent, CartItem } from "@/lib/checkout-types";
import { cartTotal } from "@/lib/checkout-selectors";

interface CartStepProps {
  state: CheckoutState;
  dispatch: (event: CheckoutEvent) => void;
}

export function CartStep({ state, dispatch }: CartStepProps) {
  const items = state.data.cart.items;
  const total = cartTotal(state);

  const handleQtyChange = (item: CartItem, qty: number) => {
    dispatch({
      type: "UPDATE_CART_ITEM",
      item: { ...item, qty: Math.max(0, qty) },
    });
  };

  const handleRemove = (itemId: string) => {
    dispatch({ type: "REMOVE_CART_ITEM", itemId });
  };

  return (
    <div>
      <h2>Your Cart</h2>
      {items.length === 0 ? (
        <p style={{ color: "var(--color-text-secondary)", padding: "1rem 0" }}>
          Your cart is empty.
        </p>
      ) : (
        <>
          <table className="cart-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Subtotal</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>${item.price.toFixed(2)}</td>
                  <td>
                    <input
                      type="number"
                      className="qty-input"
                      min={0}
                      value={item.qty}
                      onChange={(e) =>
                        handleQtyChange(item, parseInt(e.target.value, 10) || 0)
                      }
                      aria-label={`Quantity for ${item.name}`}
                    />
                  </td>
                  <td>${(item.qty * item.price).toFixed(2)}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ padding: "0.25rem 0.5rem", fontSize: "0.8rem" }}
                      onClick={() => handleRemove(item.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="cart-total">Total: ${total.toFixed(2)}</div>
        </>
      )}
    </div>
  );
}
