import {geoProjection as projection} from "d3-geo";
import {abs, asin, cos, halfPi, pi, sin, sqrt} from "./math.js";

var cp = 2 + halfPi,
    cx = 2 / sqrt(pi * (4 + pi)),
    cy = 2 * sqrt(pi / (4 + pi));

// Solves θ + sin θ cos θ + 2 sin θ = cp sin φ by Newton's method; once a step is below 1e-8,
// the error is below 1e-16. Close to the poles both sides are close to cp, so it solves
// instead for t = π/2 − |θ| the equation of their differences to cp, which keep their digits:
// t − sin t cos t + 2 (1 − cos t) = 2 cp sin²(χ/2), with χ = π/2 − |φ|.
export function eckert4Raw(lambda, phi) {
  var s, c, d;
  if (abs(phi) < 1) {
    var theta = phi * cp / 4, k = cp * sin(phi);
    do {
      s = sin(theta), c = cos(theta);
      theta -= d = (theta + s * (c + 2) - k) / (2 * c * (1 + c));
    } while (abs(d) > 1e-8);
    return [cx * lambda * (1 + cos(theta)), cy * sin(theta)];
  }
  var h = sin((halfPi - abs(phi)) / 2), w = 2 * cp * h * h, t = sqrt(w); // t ≥ the root
  if (w) do {
    s = sin(t), c = cos(t);
    t -= d = (t - s * c + 2 * s * s / (1 + c) - w) / (2 * s * (1 + s));
  } while (abs(d) > 1e-8 * t);
  return [cx * lambda * (1 + sin(t)), (phi < 0 ? -cy : cy) * cos(t)];
}

eckert4Raw.invert = function(x, y) {
  if (abs(y) > cy / 2 && abs(y) <= cy) {
    // Close to the poles: cos t = |y| / cy, then χ from the equation above, instead of
    // asin() of a value close to 1.
    var t = 2 * asin(sqrt((cy - abs(y)) / (2 * cy))),
        st = sin(t),
        ct = cos(t),
        chi = 2 * asin(sqrt((t - st * ct + 2 * st * st / (1 + ct)) / (2 * cp)));
    return [x / (cx * (1 + st)), y < 0 ? chi - halfPi : halfPi - chi];
  }
  var A = y / cy,
      k = asin(A),
      c = cos(k);
  return [
    x / (cx * (1 + c)),
    asin((k + A * (c + 2)) / cp)
  ];
};

export default function() {
  return projection(eckert4Raw)
      .scale(180.739);
}
