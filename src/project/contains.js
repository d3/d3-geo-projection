export default function(ring, hole) {
  // A hole may touch another ring. A shared boundary point cannot tell
  // whether the hole is inside, so try its next vertex in that case.
  for (var i = 0, n = hole.length - 1; i < n; ++i) {
    var inside = containsPoint(ring, hole[i]);
    if (inside !== undefined) return inside;
  }
  return false;
}

function containsPoint(ring, point) {
  var x = point[0],
      y = point[1],
      contains = false;
  for (var i = 0, n = ring.length, j = n - 1; i < n; j = i++) {
    var pi = ring[i], xi = pi[0], yi = pi[1],
        pj = ring[j], xj = pj[0], yj = pj[1];
    if (Math.min(xi, xj) <= x && x <= Math.max(xi, xj)
        && Math.min(yi, yj) <= y && y <= Math.max(yi, yj)
        && (x - xi) * (yj - yi) === (y - yi) * (xj - xi)) return;
    if (((yi > y) ^ (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) contains = !contains;
  }
  return contains;
}
