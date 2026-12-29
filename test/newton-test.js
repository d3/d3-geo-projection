import assert from "node:assert";
import {it} from "vitest";
import {assertInDelta} from "./asserts.js";
import {solve2d} from "../src/newton.js";

it("solve2d backtracks when it steps out of the domain of f", () => {
  // f is defined for a ≤ 1; the first step from a = 0.1 overshoots
  const f = (a, b) => (a <= 1 ? [a ** 3, b] : [NaN, NaN]);
  assertInDelta(solve2d(f)(0.97, 0, 0.1, 0), [Math.cbrt(0.97), 0]);
});

it("solve2d converges to a solution on a discontinuity of f", () => {
  // f jumps at a = 1, where the solution is; the steps from a < 1 overshoot
  const f = (a, b) => [a <= 1 ? a ** 3 : a ** 3 + 10, b];
  assertInDelta(solve2d(f)(1, 0, 0.1, 0), [1, 0], 1e-9);
});

it("solve2d solves a linear f in one step, whatever its determinant", () => {
  let n = 0;
  const f = (a, b) => (++n, [(a + b) / 4, (a - b) / 4]);
  assertInDelta(solve2d(f)(1, 0.5), [3, 1], 1e-12);
  assert(n < 10, `${n} evaluations of f`);
});
