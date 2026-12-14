import {extent, merge} from "d3-array";
import {geoBounds as bounds, geoCentroid as centroid, geoInterpolate as interpolate, geoProjection as projection} from "d3-geo";
import {abs, cos, degrees, epsilon, max, min, pi, radians, sin} from "../math.js";
import {default as matrix, multiply, inverse} from "./matrix.js";

// Creates a polyhedral projection.
//  * root: a spanning tree of polygon faces.  Nodes are automatically
//    augmented with a transform matrix.
//  * face: a function that returns the appropriate node for a given {lambda, phi}
//    point (radians).
export default function(root, face) {
  var nodes = [];

  recurse(root, {transform: null});

  function recurse(node, parent) {
    nodes.push(node);
    node.edges = faceEdges(node.face);
    node.centroid = faceCentroid(node.face);
    // Find shared edge.
    if (parent.face) {
      var shared = node.shared = sharedEdge(node.face, parent.face),
          m = matrix(shared.map(parent.project), shared.map(node.project));
      node.transform = parent.transform ? multiply(parent.transform, m) : m;
      // Replace shared edge in parent edges array.
      var edges = parent.edges;
      for (var i = 0, n = edges.length; i < n; ++i) {
        if (pointEqual(shared[0], edges[i][1]) && pointEqual(shared[1], edges[i][0])) edges[i] = node;
        if (pointEqual(shared[0], edges[i][0]) && pointEqual(shared[1], edges[i][1])) edges[i] = node;
      }
      edges = node.edges;
      for (i = 0, n = edges.length; i < n; ++i) {
        if (pointEqual(shared[0], edges[i][0]) && pointEqual(shared[1], edges[i][1])) edges[i] = parent;
        if (pointEqual(shared[0], edges[i][1]) && pointEqual(shared[1], edges[i][0])) edges[i] = parent;
      }
    } else {
      node.transform = parent.transform;
    }
    if (node.children) {
      node.children.forEach(function(child) {
        recurse(child, node);
      });
    }
    return node;
  }

  function forward(lambda, phi) {
    var node = face(lambda, phi),
        point = node.project([lambda * degrees, phi * degrees]),
        t;
    if (t = node.transform) {
      return [
        t[0] * point[0] + t[1] * point[1] + t[2],
        -(t[3] * point[0] + t[4] * point[1] + t[5])
      ];
    }
    point[1] = -point[1];
    return point;
  }

  if (hasInverse(root)) {
    // The inverse transform and the projected centroid of each face; the centroid
    // in cartesian coordinates, and the cosine of the angle to the farthest vertex.
    nodes.forEach(function(node) {
      var t = node.transform, c = node.project(node.centroid), a = cartesian(node.centroid);
      node.inverse = t && inverse(t);
      node.center = t ? [t[0] * c[0] + t[1] * c[1] + t[2], t[3] * c[0] + t[4] * c[1] + t[5]] : c;
      node.axis = a;
      node.cosRadius = node.face.reduce(function(m, v) { return min(m, dot(a, cartesian(v))); }, 1);
    });

    forward.invert = function(x, y) {
      var candidates = [],
          coordinates = faceInvert(x, -y, candidates) || faceInvertNear(candidates);
      return coordinates && (coordinates[0] *= radians, coordinates[1] *= radians, coordinates);
    };
  }

  // Tries first the face whose projected centroid is nearest, then the face
  // that contains the inverted point, and so on; then all the other faces.
  function faceInvert(x, y, candidates) {
    var tried = new Set(), next = nearest(x, y), node, invert, t, p, f;
    for (var i = 0, n = nodes.length; next || i < n;) {
      node = next || nodes[i++], next = null;
      if (tried.has(node)) continue;
      if (tried.size === 2 && !inOutline(x, y)) return; // two faces failed: is the point on the map?
      tried.add(node);
      invert = node.project.invert, t = node.inverse;
      p = invert && invert(t ? [t[0] * x + t[1] * y + t[2], t[3] * x + t[4] * y + t[5]] : [x, y]);
      if (p && !isNaN(p[0])) {
        if (node === (f = faceDegrees(p))) return p;
        candidates.push([node, p]);
        if (nodes.includes(f)) next = f; // the tree might not hold all the faces
      }
    }
  }

  // The face whose projected centroid is nearest to the point.
  function nearest(x, y) {
    for (var i = 0, n = nodes.length, d, d0 = Infinity, c, node; i < n; ++i) {
      c = nodes[i].center;
      if ((d = (x - c[0]) * (x - c[0]) + (y - c[1]) * (y - c[1])) < d0) d0 = d, node = nodes[i];
    }
    return node;
  }

  // A point on the edge of a face can be assigned to a neighboring face by
  // rounding; accept it if it is in the face once moved slightly towards the
  // face’s centroid. Skip the points that are farther from the centroid than all
  // the vertices of the face, even after that move (shorter than π ε): they are
  // not in the face, if the face function agrees with the face’s polygon.
  function faceInvertNear(candidates) {
    for (var i = 0, n = candidates.length, node, p; i < n; ++i) {
      node = candidates[i][0], p = candidates[i][1];
      if (dot(node.axis, cartesian(p)) >= node.cosRadius - pi * epsilon
          && node === faceDegrees(interpolate(p, node.centroid)(epsilon))) return p;
    }
  }

  function faceDegrees(coordinates) {
    return face(coordinates[0] * radians, coordinates[1] * radians);
  }

  var proj = projection(forward),
      stream_ = proj.stream;

  proj.stream = function(stream) {
    var rotate = proj.rotate(),
        rotateStream = stream_(stream),
        sphereStream = (proj.rotate([0, 0]), stream_(stream));
    proj.rotate(rotate);
    rotateStream.sphere = function() {
      sphereStream.polygonStart();
      sphereStream.lineStart();
      outline(sphereStream, root);
      sphereStream.lineEnd();
      sphereStream.polygonEnd();
    };
    return rotateStream;
  };

  // Whether a point of the plane is on the map: inside the outline of the map,
  // resampled to within 1e-6, or near it, within epsilon of the map’s size, as
  // the outline is moved into the faces by epsilon (see outline).
  var rings, tolerance2;
  function inOutline(x, y) {
    if (!rings) {
      var c = forward(0, 0), // d3 centers the plane on [0°, 0°]
          ring,
          stream = projection(forward).scale(1).translate([0, 0]).precision(1e-6).stream({
            polygonStart: noop, polygonEnd: noop, lineEnd: noop,
            lineStart: function() { rings.push(ring = []); },
            point: function(x, y) { ring.push([x + c[0], y - c[1]]); }
          });
      rings = [];
      stream.polygonStart(), stream.lineStart(), outline(stream, root), stream.lineEnd(), stream.polygonEnd();
      var points = merge(rings),
          ex = extent(points, function(d) { return d[0]; }),
          ey = extent(points, function(d) { return d[1]; });
      tolerance2 = (epsilon * max(ex[1] - ex[0], ey[1] - ey[0])) ** 2;
    }
    var inside = false, d2 = Infinity;
    for (var j = 0; j < rings.length; ++j) {
      for (var r = rings[j], i = 0, n = r.length, x0 = r[n - 1][0], y0 = r[n - 1][1], x1, y1, dx, dy, t; i < n; ++i) {
        x1 = r[i][0], y1 = r[i][1], dx = x1 - x0, dy = y1 - y0;
        t = max(0, min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy) || 0));
        if ((y1 > y) !== (y0 > y) && x < x0 + dx * (y - y0) / dy) inside = !inside;
        d2 = min(d2, (x - x0 - t * dx) ** 2 + (y - y0 - t * dy) ** 2);
        x0 = x1, y0 = y1;
      }
    }
    return inside || d2 < tolerance2;
  }

  return proj.angle(-30);
}

function outline(stream, node, parent) {
  var point,
      edges = node.edges,
      n = edges.length,
      edge,
      c = node.centroid,
      inside = false,
      j = -1;
  // First find the shared edge…
  if (parent) while (++j < n) {
    if (edges[j] === parent) break;
  }
  ++j;
  for (var i = 0; i < n; ++i) {
    edge = edges[(i + j) % n];
    if (Array.isArray(edge)) {
      if (!inside) {
        stream.point((point = interpolate(edge[0], c)(epsilon))[0], point[1]);
        inside = true;
      }
      stream.point((point = interpolate(edge[1], c)(epsilon))[0], point[1]);
    } else {
      inside = false;
      if (edge !== parent) outline(stream, edge, node);
    }
  }
}

function noop() {}

// The centroid of a face.
function faceCentroid(face) {
  var notPoles = face.filter(function(d) { return abs(d[1]) !== 90; }),
      b = bounds({type: "MultiPoint", coordinates: notPoles}),
      dx = b[1][0] - b[0][0];
  // TODO
  return dx === 180 || dx === 360
      ? [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2]
      : centroid({type: "MultiPoint", coordinates: face});
}

// The cartesian coordinates of a point given in degrees.
function cartesian(coordinates) {
  var lambda = coordinates[0] * radians, phi = coordinates[1] * radians, cosPhi = cos(phi);
  return [cosPhi * cos(lambda), cosPhi * sin(lambda), sin(phi)];
}

function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// Tests equality of two spherical points.
function pointEqual(a, b) {
  return a && b && a[0] === b[0] && a[1] === b[1];
}

// Finds a shared edge given two clockwise polygons.
function sharedEdge(a, b) {
  var x, y, n = a.length, found = null;
  for (var i = 0; i < n; ++i) {
    x = a[i];
    for (var j = b.length; --j >= 0;) {
      y = b[j];
      if (x[0] === y[0] && x[1] === y[1]) {
        if (found) return [found, x];
        found = x;
      }
    }
  }
}

// Converts an array of n face vertices to an array of n + 1 edges.
function faceEdges(face) {
  var n = face.length,
      edges = [];
  for (var a = face[n - 1], i = 0; i < n; ++i) edges.push([a, a = face[i]]);
  return edges;
}

function hasInverse(node) {
  return node.project.invert || node.children && node.children.some(hasInverse);
}
