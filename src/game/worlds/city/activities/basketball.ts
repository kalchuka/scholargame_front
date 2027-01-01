import Phaser from 'phaser';
import { style } from '../../../ui/style';
import { t } from '../../../i18n';
import { createActionSpot } from '../cues';
import type { ChoiceQuestion, SortingQuestion } from '../../../systems/questionPlan';
import type { WorldScene } from '../../../scenes/WorldScene';

type CourtBall = {
  id: string;
  label?: string;
  targetCategory?: string;
  explanation?: string;
  scored: boolean;
  container: Phaser.GameObjects.Container;
  labelTag?: Phaser.GameObjects.Text;
};

export function createBasketball(this: WorldScene, question: ChoiceQuestion | SortingQuestion, index: number) {
  const offset = index * 960;
  const isSorting = question.type === 'sorting';
  const msg = this.questionHeader(question.question, index, t('hintBasketball'));
  const defaultExplanation = isSorting
    ? question.items[0].explanation
    : question.answers.find(a => a.correct)!.message;

  // Positioned at offset + 300 so all 2–3 basket boards fit cleanly inside the 960px camera from the throw point!
  const shooterX = offset + 300;
  const shootY = this.floorY - 46;

  // Painted street-court free-throw line + pulsing glowing action circle showing where to stand and shoot
  const courtG = this.add.graphics().setDepth(0.45);
  courtG.lineStyle(4, 0xfff4d6, 0.85);
  courtG.lineBetween(shooterX - 24, this.floorY + 3, shooterX + 24, this.floorY + 3);
  const shootSpot = createActionSpot(this, shooterX, this.floorY + 3, 0xf5be18, 40, 11);

  // Build 2 or 3 street basketball hoops tightly framed within [offset + 475 .. offset + 715]
  const hoopData = isSorting
    ? question.categories.map(cat => ({ label: cat, correct: false, message: '', category: cat }))
    : question.answers.map(a => ({ label: a.label, correct: a.correct, message: a.message, category: '' }));

  const hoopLayouts = this.isMobile
    ? (hoopData.length === 2
        ? [
            { x: offset + 465, y: this.floorY - 150, idealPower: 0.36 },
            { x: offset + 605, y: this.floorY - 166, idealPower: 0.78 }
          ]
        : [
            { x: offset + 430, y: this.floorY - 146, idealPower: 0.28 },
            { x: offset + 538, y: this.floorY - 158, idealPower: 0.58 },
            { x: offset + 646, y: this.floorY - 170, idealPower: 0.88 }
          ])
    : (hoopData.length === 2
        ? [
            { x: offset + 510, y: this.floorY - 194, idealPower: 0.36 },
            { x: offset + 685, y: this.floorY - 216, idealPower: 0.78 }
          ]
        : [
            { x: offset + 465, y: this.floorY - 186, idealPower: 0.28 },
            { x: offset + 597, y: this.floorY - 204, idealPower: 0.58 },
            { x: offset + 729, y: this.floorY - 222, idealPower: 0.88 }
          ]);

  const hoops: {
    x: number;
    y: number;
    idealPower: number;
    correct: boolean;
    message: string;
    category: string;
    boardBg: Phaser.GameObjects.Graphics;
    hoopSprite: Phaser.GameObjects.Image;
  }[] = [];

  const signW = this.isMobile ? 98 : 116;
  const drawSign = (g: Phaser.GameObjects.Graphics, fill: number, border: number) => {
    g.clear();
    g.fillStyle(fill).fillRoundedRect(-signW / 2, -19, signW, 38, 6);
    g.lineStyle(2.5, border).strokeRoundedRect(-signW / 2, -19, signW, 38, 6);
  };

  // Hoop sprite dimensions (237x240 native): scaled so rim opening (~38px) is commensurate with the basketball (~21-26px)
  const HOOP_W = 88;
  const HOOP_H = 90;
  const RIM_NORM_X = 0.22;
  const RIM_NORM_Y = 0.54;
  const POLE_NORM_X = 0.964;

  hoopData.forEach((entry, i) => {
    const pos = hoopLayouts[i];
    const rimX = pos.x - 14;
    const rimY = pos.y + 4;
    const spriteLeft = rimX - HOOP_W * RIM_NORM_X;
    const spriteTop = rimY - HOOP_H * RIM_NORM_Y;
    const poleX = spriteLeft + HOOP_W * POLE_NORM_X;
    const poleTopY = spriteTop + HOOP_H - 6;
    // Plant the hoop's steel pole right in the center of the interlocking-tile walkway behind the player
    const poleBottomY = this.floorY;
    const poleW = 6.5;

    // Shaded metallic steel support pole extending smoothly from the gooseneck stub down to a bolted base
    const poleG = this.add.graphics().setDepth(0.55);
    if (poleBottomY > poleTopY) {
      poleG.fillStyle(0x4c5864).fillRect(poleX - poleW / 2, poleTopY, poleW, poleBottomY - poleTopY);
      poleG.fillStyle(0x7c8a96, 0.7).fillRect(poleX - poleW / 2 + 1, poleTopY, 2, poleBottomY - poleTopY);
      poleG.fillStyle(0x28323c, 0.65).fillRect(poleX + poleW / 2 - 2, poleTopY, 2, poleBottomY - poleTopY);
      poleG.lineStyle(1.5, 0x1b232c).strokeRect(poleX - poleW / 2, poleTopY, poleW, poleBottomY - poleTopY);
    }
    // Walkway ground shadow + bolted steel base flange
    poleG.fillStyle(0x0c1118, 0.34).fillEllipse(poleX, poleBottomY + 2, 26, 7);
    poleG.fillStyle(0x3a4652).fillRoundedRect(poleX - 9, poleBottomY - 4, 18, 6, 2);
    poleG.lineStyle(1.5, 0x1b232c).strokeRoundedRect(poleX - 9, poleBottomY - 4, 18, 6, 2);

    // Realistic street-court backboard, orange rim, woven white net & gooseneck sprite
    const hoopSprite = this.add.image(rimX, rimY, 'basketball-hoop')
      .setOrigin(RIM_NORM_X, RIM_NORM_Y)
      .setDisplaySize(HOOP_W, HOOP_H)
      .setDepth(0.75);

    // Answer signboard cleanly bolted above the center of the backboard
    const signCenterX = spriteLeft + HOOP_W * 0.56;
    const signCenterY = spriteTop - 10;
    poleG.fillStyle(0x3a4652).fillRect(signCenterX - 18, signCenterY + 14, 4, 14);
    poleG.fillStyle(0x3a4652).fillRect(signCenterX + 14, signCenterY + 14, 4, 14);
    const boardBg = this.add.graphics();
    drawSign(boardBg, 0xfff4d6, 0x1b232c);
    const label = this.add.text(0, 0, entry.label, {
      ...style(this.isMobile ? 12 : 13, '#1b232c'), wordWrap: { width: signW - 10 }, align: 'center'
    }).setOrigin(0.5);
    const hit = this.add.zone(0, 26, signW + 8, 102).setInteractive({ useHandCursor: true });
    this.add.container(signCenterX, signCenterY, [boardBg, label, hit]).setDepth(0.95);

    hit.on('pointerup', () => {
      if (!activeBall || state !== 'ready' || solved) return;
      if (Math.abs(this.p.x - shooterX) > 220) return;
      fireBall(pos.idealPower);
    });

    hoops.push({
      x: rimX,
      y: rimY,
      idealPower: pos.idealPower,
      correct: entry.correct,
      message: entry.message,
      category: entry.category,
      boardBg,
      hoopSprite
    });
  });

  // Helper to spawn a realistic pebbled-leather street basketball sized to match the character's dribbling ball
  const ballSize = this.isMobile ? 26 : 21;
  const makeBall = (x: number, labelText?: string) => {
    const container = this.add.container(x, this.floorY - ballSize / 2).setDepth(1.06);
    const ballImg = this.add.image(0, 0, 'basketball-ball').setDisplaySize(ballSize, ballSize);
    container.add(ballImg);
    let labelTag: Phaser.GameObjects.Text | undefined;
    if (labelText) {
      labelTag = this.add.text(0, -24, labelText, {
        ...style(13, '#1b232c'), backgroundColor: '#fff4d6', padding: { x: 5, y: 2 }
      }).setOrigin(0.5);
      container.add(labelTag);
    }
    return { container, labelTag };
  };

  // Spawn 1 basketball for multiple-choice, OR multiple labeled basketballs for sorting!
  const balls: CourtBall[] = isSorting
    ? question.items.map((item, idx) => {
        const built = makeBall(offset + 215 + idx * 82, item.label);
        return {
          id: `${question.id}/${item.id}`,
          label: item.label,
          targetCategory: item.category,
          explanation: item.explanation,
          scored: false,
          container: built.container,
          labelTag: built.labelTag
        };
      })
    : (() => {
        const built = makeBall(shooterX + 18);
        return [{
          id: question.id,
          scored: false,
          container: built.container,
          labelTag: built.labelTag
        }];
      })();

  // Dotted aim trajectory preview + compact Shot Power Meter above the shooting spot
  const arcDotsG = this.add.graphics().setDepth(1.1);
  const meter = this.add.container(shooterX, this.floorY - 114).setDepth(1.25).setVisible(false);
  const meterBg = this.add.graphics();
  meterBg.fillStyle(0x1b232c, 0.88).fillRoundedRect(-52, -10, 104, 18, 5);
  meterBg.lineStyle(2, 0xfff4d6).strokeRoundedRect(-52, -10, 104, 18, 5);
  const meterFill = this.add.rectangle(-48, -1, 0, 12, 0xf2b705).setOrigin(0, 0.5);
  const meterHint = this.add.text(0, -24, 'HOLD A → SHOOT', {
    ...style(12, '#ffffff'), backgroundColor: '#2c5c7c', padding: { x: 6, y: 2 }
  }).setOrigin(0.5);
  meter.add([meterBg, meterFill, meterHint]);

  const maxBallX = offset + 790;
  let state: 'ready' | 'charging' | 'flying' = 'ready';
  let activeBall: CourtBall | null = null;
  let lastHintedBallId: string | null = null;
  let solved = false;
  let power = 0;
  let powerDir = 1;

  // Map normalized power [0..1] to target landing point along the hoop arc
  const shotTarget = (p: number) => {
    const minX = this.isMobile ? offset + 375 : offset + 395;
    const maxX = this.isMobile ? offset + 680 : offset + 770;
    const tx = Phaser.Math.Linear(minX, maxX, p);
    const ty = Phaser.Math.Linear(this.floorY - (this.isMobile ? 136 : 194), this.floorY - (this.isMobile ? 176 : 238), p);
    const peakY = Math.min(shootY, ty) - (this.isMobile ? 46 + p * 26 : 54 + p * 34);
    return { tx, ty, peakY };
  };

  const sampleArc = (tVal: number, sx: number, sy: number, tx: number, ty: number, peakY: number) => {
    const x = Phaser.Math.Linear(sx, tx, tVal);
    const cy = 2 * peakY - 0.5 * (sy + ty);
    const u = 1 - tVal;
    const y = u * u * sy + 2 * u * tVal * cy + tVal * tVal * ty;
    return { x, y };
  };

  const drawAimPreview = (p: number) => {
    arcDotsG.clear();
    const { tx, ty, peakY } = shotTarget(p);
    for (let i = 1; i <= 10; i++) {
      const pt = sampleArc(i / 10, this.p.x + 12, shootY, tx, ty, peakY);
      arcDotsG.fillStyle(0xfff4d6, 0.85 - i * 0.05).fillCircle(pt.x, pt.y, 4 - i * 0.18);
    }
  };

  let ownedHold = false;
  let ownedInteract = false;
  const setHolding = (active: boolean) => {
    if (active === ownedHold) return;
    if (active && this.skateRiding) this.dismountSkateboard(this.p.x);
    ownedHold = active;
    this.basketballHolding = active;
    this.basketballDribbling = active;
  };
  const setInteract = (mode: 'pick' | 'drop' | null) => {
    if (mode === null && !ownedInteract) return;
    ownedInteract = mode !== null;
    this.cityInteractMode = mode;
  };

  const settleBallAt = (thrown: CourtBall, landX: number) => {
    const clampedX = Phaser.Math.Clamp(landX, offset + 76, maxBallX);
    thrown.container.setPosition(clampedX, this.floorY - 14).setAngle(0).setAlpha(1).setVisible(true);
    thrown.labelTag?.setVisible(true);
    lastHintedBallId = null;
    state = 'ready';
    power = 0;
    meterFill.setSize(0, 12);
    arcDotsG.clear();
  };

  const finishCourt = () => {
    solved = true;
    shootSpot.setVisible(false);
  };

  const fireBall = (shotPower: number) => {
    if (!activeBall || state === 'flying' || solved) return;
    const thrown = activeBall;
    activeBall = null;
    state = 'flying';
    setHolding(false);
    setInteract(null);
    arcDotsG.clear();
    meter.setVisible(false);
    this.p.setFlipX(false).play('character-attack', true);
    this.tone(380 + shotPower * 220, 0);

    const hitHoop = hoops.find(h => Math.abs(h.idealPower - shotPower) <= 0.13);
    const fallback = shotTarget(shotPower);
    const tx = hitHoop ? hitHoop.x : fallback.tx;
    const ty = hitHoop ? hitHoop.y : this.floorY - 12;
    const peakY = Math.min(shootY, ty) - (90 + shotPower * 62);
    const sx = this.p.x + 14;

    thrown.labelTag?.setVisible(false);
    thrown.container.setPosition(sx, shootY).setVisible(true);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 540 + Math.round(shotPower * 180),
      ease: 'Linear',
      onUpdate: tween => {
        const tVal = tween.getValue() ?? 0;
        const pt = sampleArc(tVal, sx, shootY, tx, ty, peakY);
        thrown.container.setPosition(pt.x, pt.y).setAngle(tVal * 540);
      },
      onComplete: () => {
        if (!hitHoop) {
          this.playBallBounce(1);
          const landX = Phaser.Math.Clamp(tx + 34, offset + 76, maxBallX);
          this.tweens.add({
            targets: thrown.container,
            x: landX,
            y: this.floorY - 14,
            duration: 380,
            ease: 'Bounce.easeOut',
            onComplete: () => {
              this.playBallBounce(0.55);
              settleBallAt(thrown, landX);
            }
          });
          return;
        }

        // Hoop & net swish bounce!
        this.tweens.add({
          targets: hitHoop.hoopSprite,
          scaleY: hitHoop.hoopSprite.scaleY * 1.07,
          angle: -2.5,
          duration: 110,
          yoyo: true,
          ease: 'Quad.easeOut'
        });

        const isCorrect = isSorting
          ? hitHoop.category === thrown.targetCategory
          : hitHoop.correct;

        if (isCorrect) {
          thrown.scored = true;
          this.completeActivity(thrown.id);
          drawSign(hitHoop.boardBg, 0xdaf7de, 0x1f6e33);
          const feedback = isSorting ? (thrown.explanation ?? '') : hitHoop.message;
          msg.setText(`${t('correctPrefix')} ${feedback}`).setVisible(true);
          this.tone(587, 0); this.tone(880, 0.09); this.tone(1175, 0.18);

          this.tweens.add({
            targets: thrown.container,
            y: this.floorY - 14,
            alpha: isSorting ? 0.35 : 1,
            duration: 420,
            ease: 'Bounce.easeOut',
            onComplete: () => {
              this.playBallBounce(0.7);
              thrown.container.setAngle(0);
              thrown.labelTag?.setVisible(true);
              if (balls.every(b => b.scored)) {
                finishCourt();
              } else {
                state = 'ready';
                power = 0;
                meterFill.setSize(0, 12);
                this.time.delayedCall(500, () => {
                  if (!solved) drawSign(hitHoop.boardBg, 0xfff4d6, 0x1b232c);
                });
              }
            }
          });
        } else {
          const mistakePrompt = isSorting
            ? `${question.question} (${thrown.label})`
            : question.question;
          const mistakeExpl = isSorting
            ? (thrown.explanation ?? defaultExplanation)
            : defaultExplanation;
          this.recordMistake(thrown.id, mistakePrompt, mistakeExpl);
          this.tone(180, 0);
          drawSign(hitHoop.boardBg, 0xfde2e2, 0xa82525);
          msg.setText(isSorting ? t('wrongChest', { item: thrown.label ?? '' }) : hitHoop.message).setVisible(true);

          const landX = Phaser.Math.Clamp(hitHoop.x - 46, offset + 76, maxBallX);
          this.tweens.add({
            targets: thrown.container,
            x: landX,
            y: this.floorY - 14,
            duration: 440,
            ease: 'Bounce.easeOut',
            onComplete: () => {
              this.playBallBounce(0.85);
              settleBallAt(thrown, landX);
              this.time.delayedCall(450, () => {
                if (!solved) drawSign(hitHoop.boardBg, 0xfff4d6, 0x1b232c);
              });
            }
          });
        }
      }
    });
  };

  const findNearestBall = (): CourtBall | null => {
    if (this.p.y <= this.floorY - 110) return null;
    let best: CourtBall | null = null;
    let bestDist = 62;
    for (const b of balls) {
      if (b.scored || !b.container.visible) continue;
      const dist = Math.abs(this.p.x - b.container.x);
      if (dist < bestDist) {
        bestDist = dist;
        best = b;
      }
    }
    return best;
  };

  const updateBasketball = (_time: number, dt: number) => {
    if (solved || state === 'flying') {
      setHolding(false);
      setInteract(null);
      meter.setVisible(false);
      return;
    }
    const nearLine = Math.abs(this.p.x - shooterX) < 120 && this.p.y > this.floorY - 110;

    if (!activeBall) {
      setHolding(false);
      meter.setVisible(false);
      const nearBall = findNearestBall();
      if (nearBall) {
        setInteract('pick');
        if (lastHintedBallId !== nearBall.id) {
          lastHintedBallId = nearBall.id;
          const promptText = this.sys.game.device.input.touch ? t('pressPickHint') : t('pressFHint');
          const toast = this.add.text(nearBall.container.x, this.floorY - 68, promptText, {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fff7e0',
            stroke: '#2c1b0e',
            strokeThickness: 4
          }).setOrigin(0.5).setDepth(3.2);
          this.tweens.add({
            targets: toast,
            y: toast.y - 36,
            alpha: 0,
            duration: 1100,
            ease: 'Quad.easeOut',
            onComplete: () => toast.destroy()
          });
        }
        if (this.cityInteractPressed) {
          activeBall = nearBall;
          nearBall.container.setVisible(false);
          setHolding(true);
          if (nearBall.label) msg.setText(t('carryingItem', { item: nearBall.label })).setVisible(true);
          this.tone(520, 0);
        }
      } else {
        setInteract(null);
        lastHintedBallId = null;
      }
      return;
    }

    // Player is holding a basketball: dribble or run with ball, D drops it, hold/release A throws it!
    setHolding(true);
    setInteract('drop');
    if (this.cityInteractPressed) {
      const dropped = activeBall;
      activeBall = null;
      state = 'ready';
      power = 0;
      meterFill.setSize(0, 12);
      arcDotsG.clear();
      setHolding(false);
      dropped.container.setPosition(
        Phaser.Math.Clamp(this.p.x + (this.p.flipX ? -18 : 18), offset + 76, maxBallX),
        this.floorY - 14
      ).setAngle(0).setVisible(true);
      dropped.labelTag?.setVisible(true);
      this.playBallBounce(0.65);
      return;
    }

    meter.setVisible(nearLine);
    if (!nearLine) {
      if (state === 'charging') {
        state = 'ready';
        power = 0;
        meterFill.setSize(0, 12);
        arcDotsG.clear();
      }
      return;
    }

    const holding = this.cityShootHeld;
    if (holding) {
      if (state === 'ready') {
        state = 'charging';
        power = 0.08;
        powerDir = 1;
      }
      power += powerDir * 0.92 * (dt * 0.001);
      if (power >= 1) { power = 1; powerDir = -1; }
      if (power <= 0.08) { power = 0.08; powerDir = 1; }
      meterFill.setSize(Math.round(power * 96), 12);
      meterFill.setFillStyle(power > 0.72 ? 0xe85d26 : power > 0.4 ? 0xf2b705 : 0x52b862);
      drawAimPreview(power);
    } else if (state === 'charging') {
      fireBall(power);
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateBasketball);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    setHolding(false);
    setInteract(null);
    this.events.off(Phaser.Scenes.Events.UPDATE, updateBasketball);
  });
}
