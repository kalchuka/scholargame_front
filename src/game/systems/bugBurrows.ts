/** Half the width of a burrow's opening: bugs only start to dip once they are over it. */
export const BURROW_OPENING = 42;
/** How deep a bug sinks to be fully hidden inside the burrow. */
export const BURROW_DEPTH = 46;
/** Distance a bug "walks" underground before it pops out of the other burrow. */
const TUNNEL_DISTANCE = 45;

export function bugBurrowPosition(x: number, left: number, right: number) {
  const position = x < left ? right + TUNNEL_DISTANCE : x;
  const raw = Math.max(0, Math.min(1, (position - left) / BURROW_OPENING, (right - position) / BURROW_OPENING));
  // Ease so the bug stays up near the rim, then drops in (or pops out) quickly near the middle.
  const visibility = 1 - (1 - raw) ** 2;
  return { x: position, visibility };
}
