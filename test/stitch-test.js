import assert from "node:assert";
import {readFile} from "node:fs/promises";
import {it} from "vitest";
import {geoStitch} from "d3-geo-projection";

const epsilon = 1e-6;

it("stitch(Geometry) preserves the bbox of the input geometry", () => {
  assert.deepStrictEqual(geoStitch({
    type: "Polygon",
    bbox: [-180, -90, 180, 90],
    coordinates: [
      [[-180, -80], [-90, -80], [0, -80], [90, -80], [180, -80], [180, -90], [90, -90], [0, -90], [-90, -90], [-180, -90], [-180, -80]]
    ]
  }), {
    type: "Polygon",
    bbox: [-180, -90, 180, 90],
    coordinates: [
      [[-180, -80], [-90, -80], [0, -80], [90, -80], [-180, -80]]
    ]
  });
});

it("stitch(Feature) preserves the id, bbox and properties of the input feature", () => {
  assert.deepStrictEqual(geoStitch({
    type: "Feature",
    id: "polygon",
    bbox: [-180, -90, 180, 90],
    properties: {foo: 42},
    geometry: {
      type: "Polygon",
      coordinates: [
        [[-180, -80], [-90, -80], [0, -80], [90, -80], [180, -80], [180, -90], [90, -90], [0, -90], [-90, -90], [-180, -90], [-180, -80]]
      ]
    }
  }), {
    type: "Feature",
    id: "polygon",
    bbox: [-180, -90, 180, 90],
    properties: {foo: 42},
    geometry: {
      type: "Polygon",
      coordinates: [
        [[-180, -80], [-90, -80], [0, -80], [90, -80], [-180, -80]]
      ]
    }
  });
});

it("stitch(FeatureCollection) preserves bbox of the input feature collection", () => {
  assert.deepStrictEqual(geoStitch({
    type: "FeatureCollection",
    bbox: [-180, -90, 180, 90],
    features: [
      {
        type: "Feature",
        id: "polygon",
        bbox: [-180, -90, 180, 90],
        properties: {foo: 42},
        geometry: {
          type: "Polygon",
          coordinates: [
            [[-180, -80], [-90, -80], [0, -80], [90, -80], [180, -80], [180, -90], [90, -90], [0, -90], [-90, -90], [-180, -90], [-180, -80]]
          ]
        }
      }
    ]
  }), {
    type: "FeatureCollection",
    bbox: [-180, -90, 180, 90],
    features: [
      {
        type: "Feature",
        id: "polygon",
        bbox: [-180, -90, 180, 90],
        properties: {foo: 42},
        geometry: {
          type: "Polygon",
          coordinates: [
            [[-180, -80], [-90, -80], [0, -80], [90, -80], [-180, -80]]
          ]
        }
      }
    ]
  });
});

it("stitch(Polygon) applies an epsilon threshold to the poles and antimeridian", () => {
  assert.deepStrictEqual(geoStitch({
    type: "Polygon",
    coordinates: [
      [[-180 + epsilon, -80], [-90, -80], [0, -80], [90, -80], [180 - epsilon, -80], [180 - epsilon, -90 + epsilon], [90, -90 + epsilon], [0, -90 + epsilon], [-90, -90 + epsilon], [-180 - epsilon, -90 + epsilon], [-180 - epsilon, -80]]
    ]
  }), {
    type: "Polygon",
    coordinates: [
      [[-180, -80], [-90, -80], [0, -80], [90, -80], [-180, -80]]
    ]
  });
  assert.deepStrictEqual(geoStitch({
    type: "Polygon",
    coordinates: [
      [[-180 - epsilon, -80], [-90, -80], [0, -80], [90, -80], [180 + epsilon, -80], [180 + epsilon, -90 - epsilon], [90, -90 - epsilon], [0, -90 - epsilon], [-90, -90 - epsilon], [-180 + epsilon, -90 - epsilon], [-180 + epsilon, -80]]
    ]
  }), {
    type: "Polygon",
    coordinates: [
      [[-180, -80], [-90, -80], [0, -80], [90, -80], [-180, -80]]
    ]
  });
});

// A-----B-----C-----D-----E
// |                       |
// |                       |
// J-----I-----H-----G-----F
it("stitch(Polygon) surrounding the South pole with a cut along the antimeridian", () => {
  assert.deepStrictEqual(geoStitch({
    type: "Polygon",
    coordinates: [
      [[-180, -80], [-90, -80], [0, -80], [90, -80], [180, -80], [180, -90], [90, -90], [0, -90], [-90, -90], [-180, -90], [-180, -80]]
    ]
  }), {
    type: "Polygon",
    coordinates: [
      [[-180, -80], [-90, -80], [0, -80], [90, -80], [-180, -80]]
    ]
  });
});

// B-----C-----D-----E-----F
// |                       |
// |                       |
// A                       G
// |                       |
// |                       |
// L-----K-----J-----I-----H
it("stitch(Polygon) surrounding the South pole with a cut along the antimeridian", () => {
  assert.deepStrictEqual(geoStitch({
    type: "Polygon",
    coordinates: [
      [[-180, -85], [-180, -80], [-90, -80], [0, -80], [90, -80], [180, -80], [180, -85], [180, -90], [90, -90], [0, -90], [-90, -90], [-180, -90], [-180, -85]]
    ]
  }), {
    type: "Polygon",
    coordinates: [
      [[-180, -80], [-90, -80], [0, -80], [90, -80], [-180, -80]]
    ]
  });
});

// A-----B-----C-----D
// |                 |
// N                 E
//  \               /
//   M             F
//  /               \
// L                 G
// |                 |
// K-----J-----I-----H
it("stitch(Polygon) with a hole across the antimeridian and cut along the antimeridian", () => {
  assert.deepStrictEqual(geoStitch({
    type: "Polygon",
    coordinates: [
      [[-180, -60], [-180, -30], [-150, 0], [-180, 30], [-180, 60], [-60, 60], [60, 60], [180, 60], [180, 30], [150, 0], [180, -30], [180, -60], [60, -60], [-60, -60], [-180, -60]]
    ]
  }), {
    type: "Polygon",
    coordinates: [
      [[-180, 30], [150, 0], [-180, -30], [-150, 0], [-180, 30]], // hole, larger than either polar cap: it encloses the smallest area
      [[-180, 60], [-60, 60], [60, 60], [-180, 60]], // North pole
      [[-180, -60], [60, -60], [-60, -60], [-180, -60]] // South pole
    ]
  });
});

it("stitch(MultiPolygon) joins rings that start on the antimeridian, at a latitude that is not a multiple of epsilon", () => {
  assert.deepStrictEqual(geoStitch({
    type: "MultiPolygon",
    coordinates: [
      [[[180, 10.123456], [170, 10], [170, 20], [180, 19.654321], [180, 10.123456]]],
      [[[-180, 19.654321], [-170, 20], [-170, 10], [-180, 10.123456], [-180, 19.654321]]]
    ]
  }), {
    type: "MultiPolygon",
    coordinates: [
      [[[-180, 19.6543], [-170, 20], [-170, 10], [-180, 10.1234], [170, 10], [170, 20], [-180, 19.6543]]]
    ]
  });
});

// The number of points of each ring: here, the exterior ring has more points than the holes.
const ringLengths = (geometry) => geometry.coordinates.map((polygon) => polygon.map((ring) => ring.length));

it("stitch(MultiPolygon) keeps the holes with the polygons that it joins, after the exterior ring", () => {
  const east = [[-180, 10], [-170, 10], [-170, -10], [-180, -10], [-180, 10]];
  // a hole on each side
  assert.deepStrictEqual(ringLengths(geoStitch({type: "MultiPolygon", coordinates: [
    [[[170, -10], [170, 10], [180, 10], [180, -10], [170, -10]], [[172, -2], [176, -2], [176, 2], [172, 2], [172, -2]]],
    [east, [[-176, -2], [-172, -2], [-172, 2], [-176, 2], [-176, -2]]]
  ]})), [[7, 5, 5]]);
  // a hole formed at the antimeridian
  assert.deepStrictEqual(ringLengths(geoStitch({type: "MultiPolygon", coordinates: [
    [[[180, 10], [180, 4], [176, 4], [176, -4], [180, -4], [180, -10], [170, -10], [170, 10], [180, 10]]],
    [east]
  ]})), [[7, 5]]);
  // an island in a hole formed at the antimeridian, whatever the order of the pieces
  const notched = [[[175, 5], [175, -5], [180, -5], [180, -10], [170, -10], [170, 10], [180, 10], [180, 5], [175, 5]]];
  const island = [[[176, 1], [178, 1], [178, -1], [176, -1], [176, 1]]];
  for (const coordinates of [[notched, [east], island], [[east], notched, island]]) {
    assert.deepStrictEqual(ringLengths(geoStitch({type: "MultiPolygon", coordinates})), [[7, 5], [5]]);
  }
  // three pieces, one with a hole
  assert.deepStrictEqual(ringLengths(geoStitch({type: "MultiPolygon", coordinates: [
    notched,
    [[[-180, 10], [-170, 10], [-170, 5], [-180, 5], [-180, 10]]],
    [[[-180, -5], [-170, -5], [-170, -10], [-180, -10], [-180, -5]], [[-177, -6], [-177, -8], [-173, -8], [-173, -6], [-177, -6]]]
  ]})), [[13, 5]]);
});

it("stitch(Polygon) does not cut a ring where nothing lies on the other side of the antimeridian", () => {
  // a bay that opens on the antimeridian is not a hole
  assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [[[170, 10], [180, 10], [180, 5], [175, 0], [180, -5], [180, -10], [170, -10], [170, 10]]]}), {type: "Polygon", coordinates: [[[-180, -10], [170, -10], [170, 10], [-180, 10], [-180, 5], [175, 0], [-180, -5], [-180, -10]]]});
  assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [[[180, 10], [170, 11], [170, 19], [180, 20], [180, 19], [179, 15], [180, 11], [180, 10]]]}), {type: "Polygon", coordinates: [[[-180, 10], [170, 11], [170, 19], [-180, 20], [-180, 19], [179, 15], [-180, 11], [-180, 10]]]});
  // two pieces that share a part of their sides
  assert.deepStrictEqual(geoStitch({type: "MultiPolygon", coordinates: [[[[170, 10], [170, 20], [180, 20], [180, 10], [170, 10]]], [[[-180, 15], [-180, 25], [-170, 25], [-170, 15], [-180, 15]]]]}), {type: "MultiPolygon", coordinates: [[[[-180, 10], [170, 10], [170, 20], [-180, 20], [-180, 25], [-170, 25], [-170, 15], [-180, 15], [-180, 10]]]]});
});

["fiji", "antarctica", "russia"].forEach(function(name) {
  it("stitch(" + name + ")", async () => {
    const unstitched = JSON.parse(await readFile(`./test/data/unstitched-${name}.json`));
    const stitched = JSON.parse(await readFile(`./test/data/stitched-${name}.json`));
    const original = JSON.parse(JSON.stringify(unstitched));
    assert.deepStrictEqual(geoStitch(unstitched), stitched);
    assert.deepStrictEqual(unstitched, original);
  });
});

it("stitch(Whole Earth Polygon or MultiPolygon) yields the Sphere", () => {
  const ring = [[0, -90], [-180, 0], [0, 90], [180, 0], [0, -90]];
  assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [ring]}), {type: "Sphere"});
  assert.deepStrictEqual(geoStitch({type: "MultiPolygon", coordinates: [[ring]]}), {type: "Sphere"});
});

// The frame of the map, clockwise as d3’s exterior rings.
const frame = [[-180, -90], [-180, 0], [-180, 90], [0, 90], [180, 90], [180, 0], [180, -90], [0, -90], [-180, -90]];
const hole = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
const island = [[2, 2], [2, 8], [8, 8], [8, 2], [2, 2]];

it("stitch(Polygon) along the frame of the map yields the Sphere if the ring is clockwise", () => {
  for (let i = 0; i < 8; ++i) { // wherever the ring starts
    const ring = frame.slice(i, -1).concat(frame.slice(0, i + 1));
    assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [ring]}), {type: "Sphere"});
    assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [ring.reverse()]}), {type: "Polygon", coordinates: []});
  }
});

it("stitch(Polygon) along the frame of the map, with a hole, keeps the hole", () => {
  assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [frame, hole]}), {type: "Polygon", coordinates: [hole]});
  assert.deepStrictEqual(geoStitch({type: "MultiPolygon", coordinates: [[frame, hole], [island]]}), {type: "MultiPolygon", coordinates: [[hole], [island]]});
  // a hole across the antimeridian
  assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [frame, [[170, -10], [180, -10], [180, 10], [170, 10], [170, -10]], [[-180, -10], [-170, -10], [-170, 10], [-180, 10], [-180, -10]]]}), {type: "Polygon", coordinates: [[[-180, 10], [170, 10], [170, -10], [-180, -10], [-170, -10], [-170, 10], [-180, 10]]]});
});

it("stitch(Polygon) of zero area along the antimeridian or a pole is empty", () => {
  for (const ring of [
    [[180, 0], [180, 10], [180, 0]],
    [[180, 5], [180, 10], [180, -10], [180, 5]],
    [[-180, 90], [180, 90], [-180, 90]],
    [[-180, -90], [-180, 90], [-180, -90]]
  ]) {
    assert.deepStrictEqual(geoStitch({type: "Polygon", coordinates: [ring]}), {type: "Polygon", coordinates: []});
    assert.deepStrictEqual(geoStitch({type: "MultiPolygon", coordinates: [[ring]]}), {type: "MultiPolygon", coordinates: []});
    assert.deepStrictEqual(geoStitch({type: "MultiPolygon", coordinates: [[ring], [island]]}), {type: "MultiPolygon", coordinates: [[island]]});
  }
});
