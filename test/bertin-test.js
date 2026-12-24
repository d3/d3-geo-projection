import assert from "node:assert";
import {it} from "vitest";
import {geoBertin1953Raw} from "d3-geo-projection";

it("geoBertin1953Raw.invert(x, y) converges close to the poles", () => {
  const raw = geoBertin1953Raw();
  for (const phi of [-1.5707, 1.5707]) {
    for (let lambda = -3; lambda <= 3; lambda += 0.5) {
      const [x, y] = raw(lambda, phi);
      const [x1, y1] = raw(...raw.invert(x, y));
      assert(Math.hypot(x1 - x, y1 - y) < 1e-9, `[${lambda}, ${phi}]`);
    }
  }
});
