import assert from "node:assert/strict";
import {geoIdentity} from "d3-geo";
import {it} from "vitest";
import {geoProject} from "d3-geo-projection";

const shell = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]];

it("geoProject preserves a touching hole regardless of its starting vertex", () => {
  const vertices = [[4, 2], [2, 1], [2, 3]];
  for (let i = 0; i < vertices.length; ++i) {
    const hole = [...vertices.slice(i), ...vertices.slice(0, i), vertices[i]];
    const polygon = {type: "Polygon", coordinates: [shell, hole]};
    assert.deepEqual(geoProject(polygon, geoIdentity()), polygon);
  }
});

it("geoProject assigns a hole to the right polygon at a shared vertex", () => {
  const other = [[4, 4], [8, 4], [8, 8], [4, 8], [4, 4]];
  const hole = [[4, 4], [3, 2], [2, 3], [4, 4]];
  const polygons = {type: "MultiPolygon", coordinates: [[other], [shell, hole]]};
  assert.deepEqual(geoProject(polygons, geoIdentity()), polygons);
});
