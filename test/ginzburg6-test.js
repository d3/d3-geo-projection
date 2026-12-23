import {it} from "vitest";
import {geoGinzburg6Raw} from "d3-geo-projection";
import {assertInDelta} from "./asserts.js";

it("geoGinzburg6Raw.invert(x, y) converges close to the poles", () => {
  assertInDelta(geoGinzburg6Raw.invert(...geoGinzburg6Raw(3, 1.55)), [3, 1.55], 1e-6);
});
