import {it} from "vitest";
import {geoVanDerGrinten4Raw} from "d3-geo-projection";
import {assertInDelta} from "./asserts.js";

it("geoVanDerGrinten4Raw.invert(x, y) returns the high latitudes", () => {
  assertInDelta(geoVanDerGrinten4Raw.invert(...geoVanDerGrinten4Raw(2, 1.4)), [2, 1.4], 1e-9);
});
