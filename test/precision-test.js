import assert from "node:assert";
import {it} from "vitest";
import {geoAitoffRaw, geoEckert4Raw, geoMollweideRaw, geoVanDerGrintenRaw, geoWagner4Raw, geoWinkel3Raw} from "d3-geo-projection";

// Raw projections (unit sphere, radians) close to the poles and the origin,
// where some formulas lost digits or did not converge. Expected values are
// from a 50-digit computation on the same double inputs. The inverse is
// checked as an angular distance, and its tolerance is at least 1e-12 rad
// (6 micrometres on the Earth), more where moving the input by 1 ulp moves
// the exact inverse by about as much (close to the poles of eckert4).
it("geoWinkel3Raw.invert is within 1e-14 of the exact value away from the origin", () => {
  // The Newton iteration stopped at a step of 1e-6, up to 7e-13 from the root
  for (const [x, y, lambda, phi] of [
    [2.480461807194891, 0.3985069805439714, 3.12413936106985, 0.3141592653589793],
    [2.3663412109851203, 0.3665419951700499, 2.9670597283903604, 0.29670597283903605]
  ]) {
    const [l, p] = geoWinkel3Raw.invert(x, y);
    assert(distance(l, p, lambda, phi) < 1e-14, `${[l, p]} should be ${[lambda, phi]}`);
  }
});

const cases = [
  // mollweide: near the poles the Newton iteration stopped early; the inverse used asin() near 1
  [geoMollweideRaw, -3.12413936106985, -1.5707961522619713, -0.0000927763917557302, -1.4142135616037717, -3.1241392851043446, -1.570796152261965, 3.5e-13],
  // mollweide: near the poles the Newton iteration stopped early; the inverse used asin() near 1
  [geoMollweideRaw, 1.7453292519943295, 1.5706217938696971, 0.005183033000974222, 1.4142058691353312, 1.7453292519840475, 1.5706217938696956, 1.0e-13],
  // mollweide, wagner4: away from the poles the Newton iteration stopped at a step of 1e-6, up to 4e-13 from the root
  [geoMollweideRaw, 2.9670597283903604, 0.8203047484373349, 2.1044310706625105, 0.8710669577575865, 2.9670597283903604, 0.8203047484373349, 1.0e-13],
  [geoMollweideRaw, 1.7453292519943295, 0.8203047484373349, 1.2379006298014767, 0.8710669577575865, 1.7453292519943295, 0.8203047484373349, 1.0e-13],
  [geoWagner4Raw, 2.9670597283903604, 0.9424777960769379, 1.9518549997384094, 1.0134218114491647, 2.9670597283903604, 0.9424777960769379, 1.0e-13],
  [geoWagner4Raw, 1.7453292519943295, 0.9424777960769379, 1.148149999846123, 1.0134218114491647, 1.7453292519943295, 0.9424777960769379, 1.0e-13],
  // eckert4: near the poles the Newton iteration stopped early; the inverse used asin() near 1
  [geoEckert4Raw, -2.6179938779914944, 1.5707945814656445, -1.1054196014084596, 1.3265004281733952, -2.6179938780283303, 1.5707945814761748, 2.1e-10],
  // eckert4: near the poles the Newton iteration stopped early; the inverse used asin() near 1
  [geoEckert4Raw, 1.0471975511965979, -1.5707788735023767, 0.44217712103068807, -1.3265004278162904, 1.0471975511959306, -1.5707788735018999, 2.1e-11],
  // eckert4: away from the poles the Newton iteration stopped at a step of 1e-6, up to 2e-12 from the root
  [geoEckert4Raw, 2.9670597283903604, 1.2042771838760873, 1.7789213394141954, 1.2038620427090934, 2.9670597283903604, 1.2042771838760873, 1.0e-13],
  [geoEckert4Raw, 2.9670597283903604, 1.3962634015954636, 1.5239242561473767, 1.2950661179993328, 2.96705972839036, 1.3962634015954634, 1.0e-13],
  [geoEckert4Raw, 1.7453292519943295, 0.8203047484373349, 1.2762599553236749, 0.9039988183531129, 1.7453292519943295, 0.8203047484373348, 1.0e-13],
  // eckert4: on either side of |phi| = 1, where the solver changes variable
  [geoEckert4Raw, 1.7453292519943295, 1, 1.1799004125717465, 1.060133813306466, 1.7453292519943295, 1, 1.0e-13],
  [geoEckert4Raw, 1.7453292519943295, 0.9999999999999999, 1.1799004125717465, 1.060133813306466, null, null, null],
  // vanDerGrinten: close to the origin the formulas lost the digits; within 1e-6 of the equator or the central meridian y or the longitude was 0
  [geoVanDerGrintenRaw, 0.000000017453292519943295, 0.000000017453292519943295, 0.000000017453292519943295, 0.000000017453292519943295, 0.000000017453292519943295, 0.000000017453292519943295, 1.0e-13],
  // vanDerGrinten: close to the origin the formulas lost the digits; within 1e-6 of the equator or the central meridian y or the longitude was 0
  [geoVanDerGrintenRaw, 0.17453292519943295, 0.000000000052359877559829887, 0.17453292519943295, 0.00000000005235987755983258, 0.17453292519943295, 0.00000000005235987755982989, 1.0e-13],
  // vanDerGrinten: close to the origin the formulas lost the digits; within 1e-6 of the equator or the central meridian y or the longitude was 0
  [geoVanDerGrintenRaw, 0.00000000017453292519943295, 0.0087266462599716477, 0.00000000017453157847398032, 0.008726713596244278, 0.00000000017453292519943295, 0.008726646259971648, 1.0e-13],
  // vanDerGrinten: close to the origin the formulas lost the digits; within 1e-6 of the equator or the central meridian y or the longitude was 0
  [geoVanDerGrintenRaw, -0.0000052359877559829886, 0.00000099483767363676799, -0.0000052359877559824634, 0.0000009948376736368677, -0.000005235987755982989, 0.000000994837673636768, 1.0e-13],
  // vanDerGrinten: beyond |lambda| = pi, with the same formulas as within
  [geoVanDerGrintenRaw, 4, 0.5235987755982988, 2.4124051415940135, 0.5938487755277346, null, null, null],
  [geoVanDerGrintenRaw, -4, -1.0471975511965976, -2.135597875702014, -1.4268185448138688, null, null, null],
  // winkel3: close to the origin the inverse lost half the digits (1 - D * D, acos(D))
  [geoWinkel3Raw, 0.000000017453292519943295, 0.0000000069813170079773182, 0.000000014282201815527202, 0.0000000069813170079773182, 0.000000017453292519943295, 0.000000006981317007977318, 1.0e-13],
  // aitoff: the Newton inverse did not converge close to the outline and the poles
  [geoAitoffRaw, 3.1232552154532316, 1.1542953259956774, 1.2679265060368414, 1.4331267916473949, 3.123255215453231, 1.1542953259956774, 1.0e-13],
  // aitoff: the Newton inverse did not converge close to the outline and the poles
  [geoAitoffRaw, -2.8058900282090216, 1.5534150695075768, -0.05373541593216531, 1.5676624602814557, -2.805890028209012, 1.5534150695075768, 1.0e-13]
];

const names = [
  [geoAitoffRaw, "geoAitoffRaw"],
  [geoEckert4Raw, "geoEckert4Raw"],
  [geoMollweideRaw, "geoMollweideRaw"],
  [geoVanDerGrintenRaw, "geoVanDerGrintenRaw"],
  [geoWagner4Raw, "geoWagner4Raw"],
  [geoWinkel3Raw, "geoWinkel3Raw"]
];

function distance(l1, p1, l2, p2) {
  const a = Math.sin((p2 - p1) / 2), b = Math.sin((l2 - l1) / 2);
  return 2 * Math.asin(Math.sqrt(a * a + Math.cos(p1) * Math.cos(p2) * b * b));
}

it("geoVanDerGrintenRaw is exact at the poles, and close to the exact value next to them", () => {
  assert.deepStrictEqual(geoVanDerGrintenRaw(1, Math.PI / 2), [0, Math.PI]);
  assert.deepStrictEqual(geoVanDerGrintenRaw(1, -Math.PI / 2), [0, -Math.PI]);
  assert.deepStrictEqual(geoVanDerGrintenRaw.invert(0, Math.PI), [0, Math.PI / 2]);
  // 5e-11 rad from the pole, where 1 ulp of the latitude moves the exact value by about 1e-10
  const [x, y] = geoVanDerGrintenRaw(1.7453292519943295, 1.5707963267448966);
  assert(Math.hypot(x - 0.000024996853157809468, y - 3.1415770998543233) < 1e-10, `${[x, y]}`);
});

for (const [raw, lambda, phi, x, y, lambdaInv, phiInv, tolerance] of cases) {
  const name = names.find(([r]) => r === raw)[1];
  it(`${name}(${lambda}, ${phi}) is within 1e-13 of the exact value`, () => {
    const [px, py] = raw(lambda, phi);
    assert(Math.hypot(px - x, py - y) < 1e-13, `${[px, py]} should be ${[x, y]}`);
  });
  if (lambdaInv !== null) {
    it(`${name}.invert(${x}, ${y}) is within ${Math.max(tolerance, 1e-12)} rad of the exact value`, () => {
      const [l, p] = raw.invert(x, y);
      assert(distance(l, p, lambdaInv, phiInv) < Math.max(tolerance, 1e-12), `${[l, p]} should be ${[lambdaInv, phiInv]}`);
    });
  }
}

it("geoEckert4Raw is exact at the poles and on the equator", () => {
  const cx = 2 / Math.sqrt(Math.PI * (4 + Math.PI)), cy = 2 * Math.sqrt(Math.PI / (4 + Math.PI));
  assert.deepStrictEqual(geoEckert4Raw(1, Math.PI / 2), [cx, cy]);
  assert.deepStrictEqual(geoEckert4Raw(1, -Math.PI / 2), [cx, -cy]);
  assert.deepStrictEqual(geoEckert4Raw(1, 0), [2 * cx, 0]);
  assert.deepStrictEqual(geoEckert4Raw.invert(cx, cy), [1, Math.PI / 2]);
  assert.deepStrictEqual(geoEckert4Raw.invert(2 * cx, 0), [1, 0]);
});
