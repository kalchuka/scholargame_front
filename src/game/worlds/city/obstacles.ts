import Phaser from 'phaser';
import type { WorldScene } from '../../scenes/WorldScene';

// Realistic 2.5D street obstructions placed across the Metro City asphalt road
// at random block transitions so the player scales crates, utility boxes, and dumpsters.
export function createCityObstacles(this: WorldScene) {
  const count = Math.max(1, this.activityPlan.length);
  const floorY = this.floorY;

  // Extend ground-level roadblocks forward across the yellow center line toward the foreground curb
  const ROAD_FRONT_DROP = 20;

  const addSolidBox = (x: number, bottomY: number, w: number, h: number) => {
    const zone = this.add.zone(x, bottomY - h / 2, w, h).setName('city-obstacle');
    this.physics.add.existing(zone, true);
    this.physics.add.collider(this.p, zone);
  };

  const drawRoadShadow = (x: number, w: number) => {
    const sg = this.add.graphics().setDepth(1.45);
    sg.fillStyle(0x0c1118, 0.46).fillEllipse(x + 2, floorY + ROAD_FRONT_DROP + 1, w + 26, 18);
  };

  // Foreground safety-orange traffic cone standing near the front edge of the road (depth 2.15)
  const placeTrafficCone = (x: number, yOffset = ROAD_FRONT_DROP - 1) => {
    const by = floorY + yOffset;
    const sg = this.add.graphics().setDepth(2.12);
    sg.fillStyle(0x0c1118, 0.38).fillEllipse(x, by + 1, 24, 7);
    this.add.image(x, by + 2, 'city-cone')
      .setOrigin(0.5, 1)
      .setDisplaySize(24, 34)
      .setDepth(2.15);
  };

  // 2.5D weathered wooden shipping crate (top ~15% of image is the walkable 3D top deck)
  const placeCrate = (x: number, bottomY: number, w: number, h: number, depth = 1.85) => {
    const isGround = bottomY >= floorY - 1;
    if (isGround) drawRoadShadow(x, w);
    const visualBottomY = isGround ? bottomY + ROAD_FRONT_DROP : bottomY + 10;
    const visualH = Math.round(h + (isGround ? ROAD_FRONT_DROP + 10 : 12));
    this.add.image(x, visualBottomY, 'city-crate')
      .setOrigin(0.5, 1)
      .setDisplaySize(w, visualH)
      .setDepth(depth);
    addSolidBox(x, bottomY, w - 4, h);
  };

  // Tall 2.5D urban steel electrical utility cabinet
  const placeUtilityBox = (x: number, bottomY: number, w: number, h: number) => {
    drawRoadShadow(x, w);
    const visualBottomY = bottomY + ROAD_FRONT_DROP;
    const visualH = Math.round(h + ROAD_FRONT_DROP + 8);
    this.add.image(x, visualBottomY, 'city-utility-box')
      .setOrigin(0.5, 1)
      .setDisplaySize(w, visualH)
      .setDepth(1.85);
    addSolidBox(x, bottomY, w - 4, h);
  };

  // Heavy 2.5D dark slate-blue municipal street dumpster
  const placeDumpster = (x: number, bottomY: number, w: number, h: number) => {
    drawRoadShadow(x, w);
    const visualBottomY = bottomY + ROAD_FRONT_DROP + 2;
    const visualH = Math.round(h + ROAD_FRONT_DROP + 14);
    this.add.image(x, visualBottomY, 'city-dumpster')
      .setOrigin(0.5, 1)
      .setDisplaySize(w + 10, visualH)
      .setDepth(1.85);
    addSolidBox(x, bottomY, w - 6, h);
  };

  // Optional intro roadblock early in section 0 (50% chance when the opening activity leaves clean road space)
  const firstActivity = this.activityPlan[0];
  let placedCount = 0;
  if (Math.random() < 0.5) {
    if (firstActivity && firstActivity.kind === 'claw') {
      const introX = 248;
      placeCrate(introX - 36, floorY, 48, 46);
      placeCrate(introX + 18, floorY, 54, 54);
      placeCrate(introX + 18, floorY - 54, 48, 44, 1.88);
      placeTrafficCone(introX - 74);
      placeTrafficCone(introX + 60);
      placedCount++;
    } else if (firstActivity && firstActivity.kind === 'basketball' && firstActivity.question.type !== 'sorting') {
      placeCrate(196, floorY, 50, 46);
      placeTrafficCone(156);
      placedCount++;
    }
  }

  // Randomly select ~45% of the block transitions to place roadblocks (never after every single question)
  const indices = Array.from({ length: count }, (_, i) => i);
  Phaser.Utils.Array.Shuffle(indices);
  const targetCount = Math.max(placedCount > 0 ? 1 : Math.min(1, count), Math.round(count * 0.45));
  const selected = new Set(indices.slice(0, targetCount));

  for (let i = 0; i < count; i++) {
    if (!selected.has(i)) continue;
    // Leave generous usable pushing space in front of any Awning section's pushable wooden crate!
    const nextIsAwning = this.activityPlan[i + 1]?.kind === 'awning';
    const bx = nextIsAwning ? (i + 1) * 960 - 125 : (i + 1) * 960 - 16;
    const pattern = Phaser.Math.Between(0, 2);
    if (pattern === 0) {
      // Shipping crate pyramid spanning the road + foreground traffic cones
      placeCrate(bx - 54, floorY, 52, 48);
      placeCrate(bx, floorY, 58, 56);
      placeCrate(bx, floorY - 56, 52, 50, 1.88);
      placeCrate(bx + 54, floorY, 50, 46);
      placeTrafficCone(bx - 92);
      placeTrafficCone(bx + 90);
    } else if (pattern === 1) {
      // Tall steel utility cabinet flanked by climbable shipping crates
      placeCrate(bx - 58, floorY, 50, 46);
      placeUtilityBox(bx, floorY, 64, 96);
      placeCrate(bx + 58, floorY, 50, 46);
      placeTrafficCone(bx - 96);
      placeTrafficCone(bx + 96);
    } else {
      // Municipal street dumpster + stacked top crate flanked by step crates
      placeCrate(bx - 74, floorY, 50, 46);
      placeDumpster(bx, floorY, 96, 72);
      placeCrate(bx, floorY - 72, 48, 42, 1.88);
      placeCrate(bx + 74, floorY, 50, 46);
      placeTrafficCone(bx - 110);
      placeTrafficCone(bx + 110);
    }
  }
}
