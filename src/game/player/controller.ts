import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { t } from '../i18n';
import { SHIELD_KNOCKBACK_SPEED } from '../activities/shield';
import type { WorldScene } from '../scenes/WorldScene';

export function updatePlayer(this: WorldScene, dt: number) {
  if (this.burrowTrapped) return;
  const held = { j: false, a: false, s: false, drop: false };
  const activePointers = this.input.manager.pointers.filter(p => p.isDown);
  // Update left-hand analog knob if present.
  let stickX = 0;
  if (this.stick) {
    const stick = this.stick;
    let pointer = stick.pointerId !== null ? activePointers.find(p => p.id === stick.pointerId) : undefined;
    if (!pointer) {
      pointer = activePointers.find(p => Phaser.Math.Distance.Between(p.x, p.y, stick.baseX, stick.baseY) <= stick.radius + 64);
      stick.pointerId = pointer ? pointer.id : null;
    }
    if (pointer) {
      const dx = pointer.x - stick.baseX;
      const dy = pointer.y - stick.baseY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, stick.radius);
      const angle = Math.atan2(dy, dx);
      stick.knob.setPosition(stick.baseX + Math.cos(angle) * clamped, stick.baseY + Math.sin(angle) * clamped);
      const rawX = Phaser.Math.Clamp(dx / (stick.radius * 0.65), -1, 1);
      stick.valueX = Math.abs(rawX) < 0.16 ? 0 : rawX;
    } else {
      stick.pointerId = null;
      stick.valueX = 0;
      stick.knob.setPosition(stick.baseX, stick.baseY);
    }
    stickX = stick.valueX;
  }
  for (const q of activePointers) {
    if (this.stick && q.id === this.stick.pointerId) continue;
    for (const b of this.pads) {
      if (Phaser.Math.Distance.Between(q.x, q.y, b.x, b.y) < 50) held[b.k] = true;
    }
  }
  const k = this.keys, b = this.p.body as Phaser.Physics.Arcade.Body;
  const interact = held.drop || k.D.isDown;
  const pressedInteract = interact && !this.wasDrop;
  this.cityInteractPressed = pressedInteract;
  this.cityShootHeld = held.a || k.A.isDown;
  if (pressedInteract) {
    if (this.carriedFood) this.dropFood();
    else this.pickFood();
  }
  this.wasDrop = interact;
  this.updateSorting();
  this.updateBridge();
  const nearbyFood = !this.carriedFood ? this.findNearbyFood() : undefined;
  if (nearbyFood) {
    if (this.lastPickHintFoodId !== nearbyFood.id) {
      this.lastPickHintFoodId = nearbyFood.id;
      const promptText = this.sys.game.device.input.touch
        ? t('pressPickHint')
        : t('pressFHint');
      const floatingHint = this.add.text(nearbyFood.x, C.floorY - 78, promptText, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fff7e0',
        stroke: '#2c1b0e',
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(3.2);
      this.tweens.add({
        targets: floatingHint,
        y: floatingHint.y - 38,
        alpha: 0,
        duration: 1150,
        ease: 'Quad.easeOut',
        onComplete: () => floatingHint.destroy()
      });
    }
  } else {
    this.lastPickHintFoodId = undefined;
  }
  const canPick = !!nearbyFood || this.cityInteractMode === 'pick';
  const showDrop = !!this.carriedFood || this.cityInteractMode === 'drop';
  if (this.dropButton) {
    this.dropButton.setVisible(showDrop || canPick);
    this.dropButtonLabel?.setText(showDrop ? t('btnDrop') : t('btnPick'));
  }
  const keyLeft = k.LEFT.isDown, keyRight = k.RIGHT.isDown;
  const moveX = keyLeft !== keyRight ? (keyLeft ? -1 : 1) : stickX;
  const left = moveX < -0.15, right = moveX > 0.15;
  const jump = held.j || k.UP.isDown || k.SPACE.isDown;
  // While holding the basketball or riding the skateboard, A is strictly for charging/launching (never punching).
  const attack = !this.basketballHolding && !this.citySuppressAttack && (held.a || k.A.isDown);
  const defending = held.s || k.S.isDown;
  this.updateShield(dt, defending);
  const knockedBack = this.time.now < this.shieldKnockbackUntil;
  if (knockedBack) this.p.setAccelerationX(0).setVelocityX(-SHIELD_KNOCKBACK_SPEED);
  else {
    if (this.shieldKnockbackUntil) {
      this.shieldKnockbackUntil = 0;
      this.p.setVelocityX(0);
    }
    const baseSpeed = this.isMobile ? Math.round(C.speed * 1.35) : C.speed;
    const baseAccel = this.isMobile ? Math.round(C.accel * 1.4) : C.accel;
    const maxSpeed = this.skateRiding ? Math.round(baseSpeed * 1.28) : baseSpeed;
    const accel = this.skateRiding ? Math.round(baseAccel * 0.72) : baseAccel;
    b.setDragX(this.skateRiding ? Math.round(C.drag * 0.22) : C.drag);
    this.p.setAccelerationX(moveX === 0 ? 0 : moveX * accel);
    b.setMaxVelocityX(Math.max(this.skateRiding ? 80 : 40, Math.abs(moveX) * maxSpeed));
  }
  if (left !== right) this.p.setFlipX(left);
  const ground = b.blocked.down || b.touching.down;
  if (ground && this.time.now >= this.burrowSafeUntil) {
    const hole = this.bugBurrows.find(item => Math.abs(this.p.x - item.x) < 24);
    if (hole) {
      const stepDir = b.velocity.x > 10 ? -1 : b.velocity.x < -10 ? 1 : (this.p.flipX ? 1 : -1);
      const respawnX = Phaser.Math.Clamp(hole.x + stepDir * 72, 40, this.physics.world.bounds.width - 40);
      this.burrowTrapped = true;
      this.p.setCollideWorldBounds(false).setVisible(true).setMask(hole.mask);
      this.carryingSprite.setVisible(false);
      this.defendingSprite.setVisible(false);
      b.setAllowGravity(false).setVelocity(0, 0).setAcceleration(0, 0);
      this.p.anims.stop();
      this.p.setTexture('character-idle', 0);
      this.burrowPuff(hole.x);
      this.tone(240, 0); this.tone(160, 0.12);
      this.tweens.add({
        targets: this.p,
        x: hole.x,
        y: C.floorY + 58,
        duration: 400,
        ease: 'Quad.easeIn',
        onComplete: () => {
          // Immediately place the character two steps away from the hole, then flash white twice before resuming control.
          this.p.clearMask();
          this.p.setCollideWorldBounds(true).setPosition(respawnX, C.floorY - (this.isMobile ? 50 : 37)).setVisible(true);
          b.setAllowGravity(true);
          this.tone(440, 0);
          this.p.setTintFill(0xffffff);
          this.time.delayedCall(120, () => this.p.clearTint());
          this.time.delayedCall(240, () => this.p.setTintFill(0xffffff));
          this.time.delayedCall(360, () => {
            this.p.clearTint();
            this.burrowSafeUntil = this.time.now + 800;
            this.burrowTrapped = false;
          });
        }
      });
      return;
    }
  }
  this.coyote = ground ? C.coyoteMs : this.coyote - dt;
  this.buffer = jump && !this.wasJump ? C.bufferMs : this.buffer - dt;
  if (this.buffer > 0 && this.coyote > 0) {
    if (this.skateRiding) this.dismountSkateboard(this.p.x);
    this.p.setVelocityY(-C.jump);
    this.buffer = this.coyote = 0;
  }
  // On touch devices, keep full jump arc when lifting off Jump so one thumb can smoothly tap Jump then ATQ to cut ropes.
  if (!jump && this.wasJump && b.velocity.y < 0 && !this.sys.game.device.input.touch) {
    this.p.setVelocityY(b.velocity.y * C.jumpCut);
  }
  this.wasJump = jump;
  const airborne = !ground || b.velocity.y < -1;
  const skid = !knockedBack && ground && b.velocity.y >= 0 && left !== right &&
    (left ? b.velocity.x : -b.velocity.x) > C.speed * 0.6;
  if (skid && !this.skidding) this.playSkid();
  this.skidding = skid;
  const attacking = this.p.anims.isPlaying && this.p.anims.currentAnim?.key === 'character-attack';
  if (attack && !this.wasAttack && !attacking) this.p.play('character-attack');
  this.wasAttack = attack;
  if (this.p.anims.isPlaying && this.p.anims.currentAnim?.key === 'character-attack') {
    this.lastRunFrame = null;
  } else if (knockedBack) {
    this.lastRunFrame = null;
    this.p.anims.stop();
    this.p.setTexture('character-idle', 0);
  } else if (airborne) {
    this.lastRunFrame = null;
    this.p.anims.stop();
    // Expressive velocity-driven jump pose: rising (frame 3, sword up), apex (frame 2), descending (frame 7, boots down).
    const jumpFrame = b.velocity.y < -120 ? 3 : b.velocity.y > 120 ? 7 : 2;
    this.p.setTexture('character', jumpFrame);
  } else if (this.skateRiding) {
    // Cruising stance on the skateboard — roll smoothly on wheels without walking or footsteps!
    this.lastRunFrame = null;
    this.p.anims.stop();
    this.p.setTexture('character-idle', 0);
  } else if (Math.abs(b.velocity.x) > 10) {
    this.p.play('character-run', true);
    const frame = this.p.anims.currentFrame?.textureFrame ?? null;
    // Frames 1 and 5 show the planted foot in the running sprite sheet.
    if (!knockedBack && (frame === 1 || frame === 5) && frame !== this.lastRunFrame) this.playFootstep();
    this.lastRunFrame = frame;
  } else {
    this.lastRunFrame = null;
    this.p.play('character-idle', true);
  }
  const rollSpeed = this.skateRampRollSpeed > 0 ? this.skateRampRollSpeed : Math.abs(b.velocity.x);
  const rollActive = this.skateRampRollSpeed > 0 || (this.skateRiding && ground && !knockedBack);
  this.updateSkateRoll(rollSpeed, rollActive, dt);
  const lean = airborne
    ? Phaser.Math.Clamp(b.velocity.y / 90, -6, 6) * (this.p.flipX ? -1 : 1)
    : this.skateRiding
      ? Phaser.Math.Clamp(b.velocity.x / 48, -7, 7)
      : 0;
  this.p.setAngle(lean);
  const carrying = !!this.carriedFood;
  const activeKey = this.p.anims.isPlaying ? this.p.anims.currentAnim?.key : undefined;
  const activeFrame = Number(this.p.anims.currentFrame?.textureFrame ?? 0);
  const holdingBallVisual = (this.basketballHolding || this.basketballDribbling) && !!this.dribbleSprite && !carrying && !defending && !attacking;
  this.p.setVisible(!carrying && !defending && !holdingBallVisual);
  this.carryingSprite.setVisible(carrying && !defending && !holdingBallVisual).setFlipX(this.p.flipX).setAngle(lean);
  this.defendingSprite.setVisible(defending && !holdingBallVisual).setFlipX(this.p.flipX).setAngle(lean);
  if (this.dribbleSprite) {
    this.dribbleSprite.setVisible(holdingBallVisual).setFlipX(this.p.flipX).setAngle(lean);
    if (holdingBallVisual) {
      const runningWithBall = (Math.abs(b.velocity.x) > 18 || airborne) && this.anims.exists('character-dribble-run');
      this.dribbleSprite.play(runningWithBall ? 'character-dribble-run' : 'character-dribble', true);
      if (ground) {
        const dFrame = this.dribbleSprite.anims.currentFrame?.textureFrame ?? null;
        // Frame 3 is ground bounce contact in character-dribble-run.png; frame 4 in character-dribble.png.
        const bounceFrame = runningWithBall ? 3 : 4;
        if (dFrame === bounceFrame && dFrame !== this.lastDribbleFrame) this.playBallBounce(runningWithBall ? 0.8 : 0.75);
        this.lastDribbleFrame = dFrame;
      } else {
        this.lastDribbleFrame = null;
      }
    } else {
      this.dribbleSprite.anims.stop();
      this.lastDribbleFrame = null;
    }
  }
  if (defending) {
    const shieldTexture = carrying ? 'character-carry-shield' : 'character-shield';
    this.defendingSprite.setTexture(shieldTexture, activeKey === 'character-run' ? activeFrame : 0);
  } else if (carrying) {
    if (activeKey === 'character-attack') {
      this.carryingSprite.setTexture('character-carry-attack', activeFrame);
    } else if (activeKey === 'character-run') {
      this.carryingSprite.setTexture('character-carry', activeFrame);
    } else if (airborne) {
      this.carryingSprite.setTexture('character-carry', 0);
    } else {
      this.carryingSprite.setTexture('character-carry-idle', activeKey === 'character-idle' ? activeFrame : 0);
    }
  }
}
