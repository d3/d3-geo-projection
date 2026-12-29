import {it} from "vitest";
import {geoLarriveeRaw} from "d3-geo-projection";
import {assertInDelta} from "./asserts.js";

it("geoLarriveeRaw.invert(x, y) converges close to the poles", () => {
  assertInDelta(geoLarriveeRaw.invert(...geoLarriveeRaw(3, 1.5)), [3, 1.5], 1e-9);
});
