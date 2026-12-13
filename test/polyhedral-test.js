import assert from "node:assert";
import {it} from "vitest";
import {geoDistance} from "d3-geo";
import {geoPolyhedralButterfly, geoPolyhedralCollignon, geoPolyhedralWaterman} from "d3-geo-projection";

function assertInverse(projection, location, delta = 1e-6) {
  const p = projection.invert(projection(location));
  assert(p && geoDistance(p, location) < delta, `[${location}] inverts to ${p}`);
}

function assertInverseGrid(projection, step, offset = 0, delta = 1e-6) {
  for (let y = -90 + offset; y <= 90; y += step) {
    for (let x = -180 + offset; x <= 180; x += step) {
      assertInverse(projection, [x, y], delta);
    }
  }
}

it("inverse Collignon, inside the faces", function () {
  assertInverseGrid(geoPolyhedralCollignon(), 5, 2.5);
});

it("inverse polyhedrals, on the edges of the faces", function () {
  [
    geoPolyhedralButterfly(),
    geoPolyhedralCollignon(),
    geoPolyhedralWaterman(),
    geoPolyhedralWaterman().angle(0)
  ].forEach((projection) => assertInverseGrid(projection, 5));
});
