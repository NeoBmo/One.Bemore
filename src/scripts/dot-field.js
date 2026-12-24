// Dot field animation - external module
// This module re-exports the functions from dot-field.ts for use in the
// is:inline src reference. The DotField.astro component uses these functions
// to render the animated dot pattern background.
//
// CSP note: This script is referenced via <script is:inline src="/scripts/dot-field.js">
// which is allowed by the CSP without adding 'unsafe-inline' to script-src.

/** DOT_PERIOD from src/lib/dot-field */
export const DOT_PERIOD = 28 me;
/** SCROLL_SPEED from src/lib/dot-field */
export const SCROLL_SPEED = 0.12;
/** FOLLOW_EASE from src/lib/dot-field */
export const FOLLOW_EASE = 0.12;
/** SETTLE_DISTANCE from src/lib/dot-field */
export const SETTLE_DISTANCE = 0.5;
/** TRAIL_SPACING from src/lib/dot-field */
export const TRAIL_SPACING = 36;
/** dotOffset from src/lib/dot-field */
export const dotOffset = (scrollY) => {
  const travel = Math.max(0, scrollY) * SCROLL_SPEED;
  const offset = -(travel % DOT_PERIOD);
  return offset === 0 ? 0 : offset;
}
/** follow from src/lib/dot-field */
export const follow = (current, target) => {
  const distance = target - current;
  return Math.abs(distance) < SETTLE_DISTANCE ? target : current + distance * FOLLOW_EASE;
}
/** shouldMark from src/lib/dot-field */
export const shouldMark = (last, next) => !last || Math.hypot(next.x - last.x, next.y - last.y) >= TRAIL_SPACING;
/** Point interface from src/lib/dot-field */
export const Point = { x: 0, y: 0 };