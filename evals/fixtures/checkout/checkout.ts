import { lineTotal } from "./pricing.js";

export function checkout(price: number, quantity?: number, discount?: number) {
  const subtotal = lineTotal(price, quantity);
  return subtotal * (1 - (discount || 0.1));
}
