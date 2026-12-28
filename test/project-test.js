import assert from "node:assert";
import {geoEquirectangular, geoIdentity} from "d3-geo";
import {it} from "vitest";
import {geoProject, geoRobinson} from "d3-geo-projection";

// Rings as d3’s projected exteriors and holes: a square, clockwise on screen, and its reverse.
const square = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
const reverse = (ring) => ring.slice().reverse();
const shell = square(0, 0, 4, 4);

// From https://github.com/d3/d3-geo-projection/pull/238.
it("geoProject keeps a hole that touches its exterior, whatever its first point", () => {
  const vertices = [[4, 2], [2, 1], [2, 3]];
  for (let i = 0; i < vertices.length; ++i) {
    const hole = [...vertices.slice(i), ...vertices.slice(0, i), vertices[i]];
    const polygon = {type: "Polygon", coordinates: [shell, hole]};
    assert.deepStrictEqual(geoProject(polygon, geoIdentity()), polygon);
  }
});

// From https://github.com/d3/d3-geo-projection/pull/238.
it("geoProject keeps a hole with its polygon when it touches another polygon", () => {
  const other = [[4, 4], [8, 4], [8, 8], [4, 8], [4, 4]];
  const hole = [[4, 4], [3, 2], [2, 3], [4, 4]];
  const polygons = {type: "MultiPolygon", coordinates: [[other], [shell, hole]]};
  assert.deepStrictEqual(geoProject(polygons, geoIdentity()), polygons);
});

// https://github.com/d3/d3-geo-projection/issues/201
it("geoProject keeps a hole that shares a point with its exterior", () => {
  const polygon = {type: "Polygon", coordinates: [[[47, 41], [46, 40], [46, 41.5], [47, 41]], [[47, 41], [46.5, 41.1], [46.5, 40.8], [47, 41]]]};
  const projected = geoProject(polygon, geoRobinson());
  assert.strictEqual(projected.type, "Polygon");
  assert.strictEqual(projected.coordinates.length, 2);
});

it("geoProject keeps a hole that shares a point with its exterior when the antimeridian cuts the polygon", () => {
  const exterior = [[160, -5], [160, 10], [-170, 10], [-170, 5], [165, 5], [170, 0], [165, -5], [160, -5]];
  const hole = [[170, 0], [166, 1], [166, -1], [170, 0]];
  const projected = geoProject({type: "Polygon", coordinates: [exterior, hole]}, geoEquirectangular());
  assert.deepStrictEqual(projected.coordinates.map((polygon) => polygon.length).sort(), [1, 2]);
});

it("geoProject keeps the hole of an island in the lake of another polygon", () => {
  const polygons = {type: "MultiPolygon", coordinates: [
    [square(0, 0, 10, 10), reverse(square(2, 2, 8, 8))],
    [square(3, 3, 7, 7), reverse(square(4, 4, 6, 6))]
  ]};
  assert.deepStrictEqual(geoProject(polygons, geoIdentity()), polygons);
});
