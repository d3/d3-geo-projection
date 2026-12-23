import {it} from "vitest";
import {geoRobinsonRaw} from "d3-geo-projection";
import {assertInDelta} from "./asserts.js";

it("geoRobinsonRaw.invert(x, y) returns the latitudes close to the poles", () => {
  assertInDelta(geoRobinsonRaw.invert(...geoRobinsonRaw(1, 1.57)), [1, 1.57], 1e-9);
});
