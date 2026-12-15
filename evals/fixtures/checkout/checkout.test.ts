import { expect, test } from "bun:test";
import { checkout } from "./checkout.js";
import { lineTotal } from "./pricing.js";

test("omitted quantities and discounts retain defaults", () => {
  expect(lineTotal(20)).toBe(20);
  expect(checkout(20)).toBe(18);
  expect(checkout(20, 2, 0.25)).toBe(30);
});
test("an empty line costs nothing", () => {
  expect(lineTotal(20, 0)).toBe(0);
  expect(checkout(20, 0)).toBe(0);
});
test("an explicit zero opts out of the default discount", () => {
  expect(checkout(20, 2, 0)).toBe(40);
});
