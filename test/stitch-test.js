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
      [[-180, 60], [-60, 60], [60, 60], [-180, 60]], // North pole
      [[-180, -60], [60, -60], [-60, -60], [-180, -60]], // South pole
      [[-180, 30], [150, 0], [-180, -30], [-150, 0], [-180, 30]] // hole
    ]
  });
});

it("stitch(MultiPolygon) keeps a hole formed by joining two polygons at the antimeridian", () => {
  const a = [[[175, 5], [175, -5], [180, -5], [180, -10], [170, -10], [170, 10], [180, 10], [180, 5], [175, 5]]];
  const b = [[[-180, 10], [-170, 10], [-170, -10], [-180, -10], [-180, 10]]];
  const island = [[[176, 1], [178, 1], [178, -1], [176, -1], [176, 1]]];
  const hole = [[-180, 5], [175, 5], [175, -5], [-180, -5], [-180, 5]];
  for (const coordinates of [[a, b, island], [b, a, island]]) {
    const {coordinates: polygons} = geoStitch({type: "MultiPolygon", coordinates});
    assert.strictEqual(polygons.length, 2);
    assert.strictEqual(polygons[0].length, 2);
    assert.deepStrictEqual(polygons[0][1], hole);
    assert.deepStrictEqual(polygons[1], island);
  }
});

it("stitch(MultiPolygon) retains holes from both sides of the antimeridian", () => {
  const a = [[171, 1], [171, -1], [173, -1], [173, 1], [171, 1]];
  const b = [[-177, 1], [-177, -1], [-173, -1], [-173, 1], [-177, 1]];
  assert.deepStrictEqual(geoStitch({
    type: "MultiPolygon",
    coordinates: [
      [[[170, -10], [170, 10], [180, 10], [180, -10], [170, -10]], a],
      [[[-180, 10], [-170, 10], [-170, -10], [-180, -10], [-180, 10]], b]
    ]
  }), {
    type: "MultiPolygon",
    coordinates: [
      [[[-180, -10], [170, -10], [170, 10], [-180, 10], [-170, 10], [-170, -10], [-180, -10]], a, b]
    ]
  });
});

it("stitch(MultiPolygon) keeps a hole when three pieces join into one polygon", () => {
  const hole = [[-177, -6], [-177, -8], [-173, -8], [-173, -6], [-177, -6]];
  const {coordinates} = geoStitch({
    type: "MultiPolygon",
    coordinates: [
      [[[175, 5], [175, -5], [180, -5], [180, -10], [170, -10], [170, 10], [180, 10], [180, 5], [175, 5]]],
      [[[-180, 10], [-170, 10], [-170, 5], [-180, 5], [-180, 10]]],
      [[[-180, -5], [-170, -5], [-170, -10], [-180, -10], [-180, -5]], hole]
    ]
  });
  assert.strictEqual(coordinates.length, 1);
  assert.strictEqual(coordinates[0].length, 2);
  assert.deepStrictEqual(coordinates[0][1], hole);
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
