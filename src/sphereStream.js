// Overrides the sphere of the projection p: sphere(stream) draws its outline on
// a stream that ignores the projection’s rotation.
export default function(p, sphere) {
  var stream_ = p.stream;

  p.stream = function(stream) {
    var rotate = p.rotate(),
        rotateStream = stream_(stream),
        sphereStream = (p.rotate([0, 0]), stream_(stream));
    p.rotate(rotate);
    rotateStream.sphere = function() { sphere(sphereStream); };
    return rotateStream;
  };
}
