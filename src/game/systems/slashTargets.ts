type TargetBase = {
  x: number;
  top: number;
  bottom: number;
  active: boolean;
  onHit: (cutAt: number) => void;
};

export type SlashTarget = TargetBase & (
  | { kind: 'rope'; rotation: () => number }
  | { kind: 'static' }
);

export function findSlashTarget(
  targets: readonly SlashTarget[],
  player: { x: number; top: number; bottom: number; flipX: boolean }
): { target: SlashTarget; cutAt: number } | undefined {
  let closest: { target: SlashTarget; cutAt: number } | undefined;
  let closestDistance = Infinity;
  for (const target of targets) {
    if (!target.active) continue;
    let targetX = target.x;
    let cutAt = 0;
    if (target.kind === 'rope') {
      const angle = target.rotation();
      const bladeY = player.top + 6;
      cutAt = (bladeY - target.top) / Math.cos(angle);
      if (cutAt < 0 || cutAt > target.bottom - target.top) continue;
      targetX -= Math.sin(angle) * cutAt;
    } else if (player.bottom <= target.top || player.top >= target.bottom) continue;
    const distance = targetX - player.x;
    if (Math.abs(distance) > 85 || (player.flipX ? distance > 15 : distance < -15)) continue;
    if (Math.abs(distance) < closestDistance) {
      closest = { target, cutAt };
      closestDistance = Math.abs(distance);
    }
  }
  return closest;
}
