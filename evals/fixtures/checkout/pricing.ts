export function lineTotal(price: number, quantity?: number) {
  return price * (quantity || 1);
}
