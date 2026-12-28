export default function(ring, point) {
  var x = point[0],
      y = point[1],
      contains = false;
  for (var i = 0, n = ring.length, pj = ring[n - 1], xj = pj[0], yj = pj[1]; i < n; ++i) {
    var pi = ring[i], xi = pi[0], yi = pi[1];
    if (((yi > y) ^ (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) contains = !contains;
    xj = xi, yj = yi;
  }
  return contains;
}
