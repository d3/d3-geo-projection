import {it} from "vitest";
import {geoLittrowRaw} from "d3-geo-projection";
import {assertInDelta} from "./asserts.js";

it("geoLittrowRaw.invert(x, y) is accurate close to the central meridian", () => {
  assertInDelta(geoLittrowRaw.invert(...geoLittrowRaw(1e-6, 1)), [1e-6, 1], 1e-12);
});
