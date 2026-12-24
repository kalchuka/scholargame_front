import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import type { ChoiceQuestion } from '../systems/questionPlan';
import type { WorldScene } from '../scenes/WorldScene';

const STREAM_LEFT = 220;
const STREAM_WIDTH = 560;

export function createStream(this: WorldScene, question: ChoiceQuestion, index: number) {
  const offset = index * 960;
  const msg = this.questionHeader(
    question.question,
    index,
    'Hop along the branch and drop onto the right lily pad to cross the stream!'
  );
  const explanation = question.answers.find(a => a.correct)!.message;

  const leftBankX = offset + STREAM_LEFT;
  const rightBankX = leftBankX + STREAM_WIDTH;

  // Painterly jungle stream with mossy banks and roots cutting across the dirt path.
  this.add.image(leftBankX + STREAM_WIDTH / 2, C.floorY + 2, 'jungle-stream')
    .setScale(0.54, 0.44).setDepth(0.4);

  // Animated water shimmer glints drifting gently along the creek.
  for (let r = 0; r < 6; r++) {
    const rx = leftBankX + 45 + r * 88;
    const ry = C.floorY + 6 + (r % 3) * 10;
    const glint = this.add.rectangle(rx, ry, 28, 3, 0xcff7ff, 0.45).setDepth(0.45);
    this.tweens.add({
      targets: glint,
      x: rx + 26,
      alpha: { from: 0.2, to: 0.65 },
      duration: Phaser.Math.Between(1200, 1800),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });
  }

  // Four symmetrically spaced mossy log perches suspended by flowery ropes, swinging slowly & independently.
  const branchY = 366;
  const swingingLogs: {
    anchorX: number;
    phase: number;
    speed: number;
    amp: number;
    log: Phaser.Physics.Arcade.Sprite;
    ropeL: Phaser.GameObjects.Image;
    ropeR: Phaser.GameObjects.Image;
    tieL: Phaser.GameObjects.Image;
    tieR: Phaser.GameObjects.Image;
    ropeW: number;
  }[] = [];

  for (const bx of [offset + 280, offset + 425, offset + 575, offset + 720]) {
    const ropeL = this.add.image(bx - 30, 0, 'answer-rope').setOrigin(0.5, 0).setDepth(0.9);
    const ropeR = this.add.image(bx + 30, 0, 'answer-rope').setOrigin(0.5, 0).setDepth(0.9);
    const ropeW = ropeL.width * 0.44;
    ropeL.setDisplaySize(ropeW, branchY + 2);
    ropeR.setDisplaySize(ropeW, branchY + 2);
    const tieL = this.add.image(bx - 30, branchY - 1, 'rope-tie').setDisplaySize(18, 24).setDepth(0.98);
    const tieR = this.add.image(bx + 30, branchY - 1, 'rope-tie').setDisplaySize(18, 24).setDepth(0.98);

    const log = this.physics.add.staticSprite(bx, branchY, 'log-step')
      .setDisplaySize(96, 32).setDepth(0.95);
    log.refreshBody();
    const body = log.body as Phaser.Physics.Arcade.StaticBody;
    body.setSize(88, 14, true);
    body.checkCollision.left = body.checkCollision.right = body.checkCollision.down = false;
    this.physics.add.collider(this.p, log);

    swingingLogs.push({
      anchorX: bx,
      phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      speed: Phaser.Math.FloatBetween(0.55, 0.95),
      amp: Phaser.Math.FloatBetween(0.06, 0.095),
      log,
      ropeL,
      ropeR,
      tieL,
      tieR,
      ropeW
    });
  }

  const updateSwingingLogs = (time: number) => {
    const t = time * 0.001;
    const pBody = this.p.body as Phaser.Physics.Arcade.Body;
    for (const s of swingingLogs) {
      // Smooth, slow pendulum swing with independent speed & phase per log.
      const angle = Math.sin(t * s.speed + s.phase) * s.amp;
      const targetX = s.anchorX + Math.sin(angle) * branchY;
      const targetY = Math.cos(angle) * branchY;
      const dx = targetX - s.log.x;
      const dy = targetY - s.log.y;
      const body = s.log.body as Phaser.Physics.Arcade.StaticBody;

      // Carry the knight smoothly if standing on this log.
      if (
        (pBody.touching.down || pBody.blocked.down) &&
        pBody.velocity.y >= 0 &&
        Math.abs(pBody.bottom - body.top) <= 8 &&
        pBody.right > body.left + 2 &&
        pBody.left < body.right - 2
      ) {
        this.p.x += dx;
        this.p.y += dy;
      }

      s.log.setPosition(targetX, targetY);
      body.x += dx;
      body.y += dy;
      body.updateCenter();

      // Keep both ropes and braided rope-tie knots locked onto the swinging log ends.
      const lx = targetX - 30;
      const rx = targetX + 30;
      s.tieL.setPosition(lx, targetY - 1);
      s.tieR.setPosition(rx, targetY - 1);
      const dxL = lx - (s.anchorX - 30);
      const dxR = rx - (s.anchorX + 30);
      s.ropeL.setRotation(Math.atan2(targetY, dxL) - Math.PI / 2).setDisplaySize(s.ropeW, Math.hypot(dxL, targetY) + 2);
      s.ropeR.setRotation(Math.atan2(targetY, dxR) - Math.PI / 2).setDisplaySize(s.ropeW, Math.hypot(dxR, targetY) + 2);
    }
  };
  this.events.on(Phaser.Scenes.Events.UPDATE, updateSwingingLogs);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off(Phaser.Scenes.Events.UPDATE, updateSwingingLogs));

  // Water surface clip mask so a sinking character genuinely submerges below the water line.
  const waterMaskShape = this.add.graphics().setVisible(false);
  waterMaskShape.fillStyle(0xffffff).fillRect(offset, 0, 960, C.floorY + 12);
  const waterMask = waterMaskShape.createGeometryMask();

  let splashing = false;
  const splashBurst = (x: number) => {
    // Expanding water ripple rings on the surface
    for (let r = 0; r < 2; r++) {
      const ring = this.add.ellipse(x, C.floorY + 4, 24, 8)
        .setStrokeStyle(2.5, 0xdffbff, 0.9).setDepth(2.3);
      this.tweens.add({
        targets: ring,
        scaleX: 3.6,
        scaleY: 2.2,
        alpha: 0,
        delay: r * 140,
        duration: 460,
        ease: 'Quad.easeOut',
        onComplete: () => ring.destroy()
      });
    }
    // Spray droplets
    for (let s = 0; s < 12; s++) {
      const drop = this.add.circle(x + Phaser.Math.Between(-24, 24), C.floorY + 2, Phaser.Math.Between(3, 6), s % 2 ? 0xaeefff : 0xffffff)
        .setDepth(2.4);
      this.tweens.add({
        targets: drop,
        x: drop.x + Phaser.Math.Between(-42, 42),
        y: C.floorY - Phaser.Math.Between(24, 68),
        alpha: 0,
        duration: Phaser.Math.Between(340, 560),
        ease: 'Quad.easeOut',
        onComplete: () => drop.destroy()
      });
    }
  };

  const resetToLeftBank = (splashX: number) => {
    if (splashing || this.burrowTrapped) return;
    splashing = true;
    this.burrowTrapped = true;
    const b = this.p.body as Phaser.Physics.Arcade.Body;
    b.setVelocity(0, 0).setAcceleration(0, 0).setAllowGravity(false);
    this.p.setCollideWorldBounds(false).setVisible(true).setMask(waterMask);
    this.carryingSprite.setVisible(false);
    this.defendingSprite.setVisible(false);
    splashBurst(splashX);
    this.tone(210, 0); this.tone(150, 0.12); this.tone(120, 0.24);
    // Rising air bubbles as the knight submerges beneath the water surface
    for (let i = 0; i < 6; i++) {
      const bubble = this.add.circle(splashX + Phaser.Math.Between(-16, 16), C.floorY + 8, Phaser.Math.Between(2, 5), 0xe6fbff, 0.85)
        .setStrokeStyle(1, 0x7fd4e6).setDepth(2.35);
      this.tweens.add({
        targets: bubble,
        y: C.floorY - Phaser.Math.Between(18, 42),
        x: bubble.x + Phaser.Math.Between(-10, 10),
        alpha: 0,
        delay: 120 + i * 70,
        duration: 420,
        ease: 'Sine.easeOut',
        onComplete: () => bubble.destroy()
      });
    }
    // Realistic submerged sink with a slight side-to-side struggle wobble before respawning on shore.
    const startY = this.p.y;
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 540,
      ease: 'Quad.easeIn',
      onUpdate: tween => {
        const t = tween.getValue() ?? 0;
        this.p.setY(startY + t * 92).setAngle(Math.sin(t * Math.PI * 4) * 12 * (1 - t * 0.5));
      },
      onComplete: () => {
        this.p.clearMask().setAngle(0)
          .setPosition(leftBankX - 24, C.floorY - (this.isMobile ? 50 : 37))
          .setCollideWorldBounds(true);
        b.setAllowGravity(true);
        this.tone(440, 0);
        this.p.setTintFill(0xffffff);
        this.time.delayedCall(120, () => this.p.clearTint());
        this.time.delayedCall(240, () => this.p.setTintFill(0xffffff));
        this.time.delayedCall(360, () => {
          this.p.clearTint();
          this.burrowTrapped = false;
          splashing = false;
        });
      }
    });
  };

  // Answer lily pads floating across the stream directly beneath the drop gaps between the 4 logs.
  const padXs = question.answers.length === 2
    ? [offset + 352, offset + 648]
    : [offset + 352, offset + 500, offset + 648];
  const padViews: { pad: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; baseY: number }[] = [];

  question.answers.forEach((answer, i) => {
    const x = padXs[i];
    const baseY = C.floorY + 4;
    const pad = this.add.image(x, baseY, 'lily-pad').setScale(0.5).setDepth(0.9);
    const label = this.add.text(x, C.floorY - 22, answer.label, {
      ...style(18, '#ffffff'), backgroundColor: '#1f4d36', padding: { x: 8, y: 3 },
      wordWrap: { width: 120 }, align: 'center'
    }).setOrigin(0.5).setDepth(1.2);
    padViews.push({ pad, label, baseY });

    // Gentle floating bob on the water.
    this.tweens.add({
      targets: pad,
      y: baseY + 3,
      duration: 1400 + i * 200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const zone = this.add.zone(x, C.floorY - 8, 92, 20);
    this.physics.add.existing(zone, true);
    let padCooldown = 0;
    this.physics.add.overlap(this.p, zone, () => {
      const player = this.p.body as Phaser.Physics.Arcade.Body;
      if (splashing || this.burrowTrapped || player.velocity.y < 0 || this.time.now < padCooldown) return;
      if (this.activityAnswers.has(question.id)) return;
      padCooldown = this.time.now + 700;
      msg.setText(answer.message).setVisible(true);

      if (answer.correct) {
        this.completeActivity(question.id);
        pad.setTint(0xa8ff9e);
        // Raise painterly mossy stepping stones across the entire creek so the player can walk straight across!
        for (let sx = leftBankX + 54; sx < rightBankX - 30; sx += 98) {
          const stone = this.add.image(sx, C.floorY + 14, 'stepping-stone')
            .setScale(0.48).setDepth(0.75).setAlpha(0);
          this.tweens.add({ targets: stone, y: C.floorY + 2, alpha: 1, duration: 320, ease: 'Back.easeOut' });
        }
        splashBurst(x);
      } else {
        this.recordMistake(question.id, question.question, explanation);
        pad.setTint(0xff9a9a);
        this.tweens.add({
          targets: pad,
          y: baseY + 24,
          alpha: 0.3,
          duration: 260,
          yoyo: true,
          hold: 320,
          ease: 'Quad.easeIn',
          onComplete: () => {
            pad.setY(baseY).setAlpha(1).clearTint();
          }
        });
        resetToLeftBank(x);
      }
    });
  });

  // Open water hazard: inset 70px from each bank so the knight can stand safely on the grassy shore edges and only sinks once moving into the open water.
  const waterZone = this.add.zone(leftBankX + STREAM_WIDTH / 2, C.floorY - 4, STREAM_WIDTH - 140, 20);
  this.physics.add.existing(waterZone, true);
  this.physics.add.overlap(this.p, waterZone, () => {
    if (splashing || this.burrowTrapped || this.activityAnswers.has(question.id)) return;
    const player = this.p.body as Phaser.Physics.Arcade.Body;
    if (player.bottom < C.floorY - 8) return;
    const onPad = padXs.some(px => Math.abs(this.p.x - px) < 46);
    if (onPad) return;
    resetToLeftBank(this.p.x);
  });
}
