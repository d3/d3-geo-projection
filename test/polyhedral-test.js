import assert from "node:assert";
import {it} from "vitest";
import {geoCentroid, geoDistance, geoGnomonic} from "d3-geo";
import {geoPolyhedral, geoPolyhedralButterfly, geoPolyhedralCollignon, geoPolyhedralWaterman} from "d3-geo-projection";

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

it("inverse polyhedral, when the tree does not hold all the faces", function () {
  // the faces of the butterfly; the last one is not in the tree
  const vertices = [[0, 90], [-90, 0], [0, 0], [90, 0], [180, 0], [0, -90]];
  const faces = [[0, 2, 1], [0, 3, 2], [5, 1, 2], [5, 2, 3], [0, 1, 4], [0, 4, 3], [5, 4, 1], [5, 3, 4]].map((face) => {
    face = face.map((i) => vertices[i]);
    const [x, y] = geoCentroid({type: "MultiPoint", coordinates: face});
    return {face, project: geoGnomonic().scale(1).translate([0, 0]).rotate([-x, -y])};
  });
  [-1, 0, 0, 1, 0, 1, 4].forEach((d, i) => {
    if (d >= 0) (faces[d].children || (faces[d].children = [])).push(faces[i]);
  });
  const face = (lambda, phi) => faces[lambda < -Math.PI / 2 ? phi < 0 ? 6 : 4
      : lambda < 0 ? phi < 0 ? 2 : 0
      : lambda < Math.PI / 2 ? phi < 0 ? 3 : 1
      : phi < 0 ? 7 : 5];
  const missing = ([x, y]) => face(x * Math.PI / 180, y * Math.PI / 180) === faces[7];
  const projection = geoPolyhedral(faces[0], face);
  // the points of the faces in the tree invert to themselves
  for (let y = -85; y <= 85; y += 10) {
    for (let x = -175; x <= 175; x += 10) {
      if (!missing([x, y])) assertInverse(projection, [x, y]);
    }
  }
  // no pixel inverts to a point of the face that is not in the tree
  for (let y = 0; y <= 500; y += 10) {
    for (let x = 0; x <= 960; x += 10) {
      const p = projection.invert([x, y]);
      assert(!p || !missing(p), `[${x}, ${y}] inverts to ${p}`);
    }
  }
});
