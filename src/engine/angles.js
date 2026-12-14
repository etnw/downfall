// Angle helpers. All angles are in degrees, clockwise from 12 o'clock.

// Bring an angle into the range 0 (included) to 360 (excluded).
export function norm(a) {
  const r = ((a % 360) + 360) % 360;
  // Remove floating point dust so that 359.9999999 does not differ from 0.
  const rounded = Math.round(r * 1e6) / 1e6;
  return rounded === 360 ? 0 : rounded;
}

// Smallest absolute difference between two angles (0 to 180).
export function angleDiff(a, b) {
  const d = Math.abs(norm(a) - norm(b));
  return d > 180 ? 360 - d : d;
}

// Mirror an angle left to right (what the other side of the frame sees).
export function mirror(a) {
  return norm(360 - a);
}

// Clock angle of the direction from point (ax, ay) to point (bx, by), with y pointing down.
export function clockAngle(ax, ay, bx, by) {
  return norm((Math.atan2(bx - ax, -(by - ay)) * 180) / Math.PI);
}
