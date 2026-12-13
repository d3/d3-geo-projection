import assert from "node:assert";
import {it} from "vitest";
import {geoLagrangeRaw} from "d3-geo-projection";

it("geoLagrangeRaw.invert(x, y) returns a pole within epsilon of [0, ±2]", () => {
  const lagrange = geoLagrangeRaw(0.5);
  assert.deepStrictEqual(lagrange.invert(0, 2), [0, Math.PI / 2]);
  assert.deepStrictEqual(lagrange.invert(1e-12, 2 - 1e-12), [0, Math.PI / 2]);
  assert.deepStrictEqual(lagrange.invert(-1e-12, -2 - 1e-12), [0, -Math.PI / 2]);
  assert.strictEqual(lagrange.invert(1e-3, 2), null);
});
