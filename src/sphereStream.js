// Overrides the sphere of the projection p: sphere(stream) draws its outline on
// a stream that ignores the projection’s rotation.
export default function(p, sphere) {
  var stream_ = p.stream, cache, cacheStream;

  p.stream = function(stream) {
    if (stream !== cacheStream || stream_(stream) !== cache) { // the stream or the projection has changed
      var rotate = p.rotate(),
          sphereStream = (p.rotate([0, 0]), stream_(stream));
      p.rotate(rotate);
      (cache = stream_(cacheStream = stream)).sphere = function() { sphere(sphereStream); };
    }
    return cache;
  };
}
