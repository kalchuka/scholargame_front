import Phaser from 'phaser';
import { CONFIG as C } from '../../../config';
import { style } from '../../ui/style';
import { t } from '../../i18n';
import type { ChoiceQuestion } from '../../systems/questionPlan';
import type { WorldScene } from '../../scenes/WorldScene';

const LOG_HITS = 5;
const LOG_SCALE = 0.72;
const LOG_WIDTH = 58;
const LOG_HEIGHT = 55;
const LOG_FRAGMENT_EDGES = [20, 35, 50, 65, 80, 96];

export function createObstacles(this: WorldScene) {
  if (!this.textures.exists('log-fragment-0')) {
    const source = this.textures.get('fallen-log').getSourceImage();
    if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) {
      throw new Error('The fallen-log texture must have an image or canvas source');
    }
    for (let i = 0; i < LOG_FRAGMENT_EDGES.length - 1; i++) {
      const top = LOG_FRAGMENT_EDGES[i] * 2;
      const height = (LOG_FRAGMENT_EDGES[i + 1] - LOG_FRAGMENT_EDGES[i]) * 2;
      const fragment = this.textures.createCanvas(`log-fragment-${i}`, 224, height);
      if (!fragment) throw new Error('Could not create log fragment texture');
      fragment.getContext().drawImage(source, 0, top, 224, height, 0, 0, 224, height);
      fragment.refresh();
    }
  }
  if (!this.textures.exists('jungle-rock')) {
    const texture = this.textures.createCanvas('jungle-rock', 200, 192);
    if (!texture) throw new Error('Could not create jungle rock texture');
    const ctx = texture.getContext();
    ctx.scale(2, 2);
    ctx.fillStyle = 'rgba(27,28,21,0.3)';
    ctx.beginPath(); ctx.ellipse(51, 72, 39, 23, 0, 0, Math.PI * 2); ctx.fill();
    const stone = ctx.createLinearGradient(25, 27, 75, 87);
    stone.addColorStop(0, '#a5aa95'); stone.addColorStop(0.45, '#7b8270'); stone.addColorStop(1, '#4c584a');
    ctx.fillStyle = stone; ctx.strokeStyle = '#495446'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(17, 74); ctx.lineTo(20, 55); ctx.lineTo(29, 34);
    ctx.lineTo(42, 25); ctx.lineTo(62, 24); ctx.lineTo(78, 37); ctx.lineTo(85, 57);
    ctx.lineTo(82, 75); ctx.lineTo(70, 90); ctx.lineTo(34, 92); ctx.lineTo(17, 83);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(230,232,210,0.14)';
    ctx.beginPath(); ctx.moveTo(29, 34); ctx.lineTo(42, 25); ctx.lineTo(62, 24);
    ctx.lineTo(69, 40); ctx.lineTo(50, 51); ctx.lineTo(24, 50); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(50,61,49,0.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(60, 37); ctx.lineTo(55, 50); ctx.lineTo(61, 58); ctx.lineTo(54, 76); ctx.stroke();
    ctx.strokeStyle = '#657d50'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(25, 43); ctx.quadraticCurveTo(32, 30, 43, 29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, 35); ctx.lineTo(39, 32); ctx.stroke();
    texture.refresh();
  }
  const obstacles = Array.from({ length: Math.floor(this.activityPlan.length / 2) }, (_, i) =>
    i % 2 === 0
      ? { x: (i * 2 + 1) * 960 - 40, key: 'fallen-log', width: LOG_WIDTH, height: LOG_HEIGHT }
      : { x: (i * 2 + 1) * 960 - 40, key: 'jungle-rock', width: 60, height: 40 });
  for (const obstacle of obstacles) {
    const view = this.add.image(obstacle.x, C.floorY + 30, obstacle.key).setOrigin(0.5, 1)
      .setScale(obstacle.key === 'fallen-log' ? LOG_SCALE : 0.5).setDepth(1);
    const hit = this.add.zone(obstacle.x, C.floorY - obstacle.height / 2, obstacle.width, obstacle.height)
      .setName('jungle-obstacle');
    this.physics.add.existing(hit, true);
    const collider = this.physics.add.collider(this.p, hit);
    if (obstacle.key === 'fallen-log') {
      this.logs.push({ x: obstacle.x, hits: 0, view, hit, collider });
    }
  }
}

export function hitLogs(this: WorldScene) {
  const body = this.p.body as Phaser.Physics.Arcade.Body;
  if (body.bottom < C.floorY - LOG_HEIGHT - 10 || body.top >= C.floorY) return;
  for (const [index, log] of this.logs.entries()) {
    const distance = log.x - this.p.x;
    if (Math.abs(distance) > 85 || (this.p.flipX ? distance > 15 : distance < -15)) continue;
    log.hits++;
    const broken = log.hits === LOG_HITS;
    const message = this.add.text(log.x, C.floorY - 70, broken ? '+0.5 point' : `${log.hits}/${LOG_HITS}`,
      { ...style(18, '#ffffff'), stroke: '#281912', strokeThickness: 4 }).setOrigin(0.5).setDepth(3);
    this.tweens.add({ targets: message, y: message.y - 30, alpha: 0, duration: 700, onComplete: () => message.destroy() });
    if (broken) {
      this.logs.splice(index, 1);
      log.collider.destroy(); log.hit.destroy(); log.hint?.destroy();
      this.tweens.killTweensOf(log.view);
      log.view.destroy();
      this.playWoodBreak();
      for (let i = 0; i < LOG_FRAGMENT_EDGES.length - 1; i++) {
        const top = LOG_FRAGMENT_EDGES[i], height = LOG_FRAGMENT_EDGES[i + 1] - top;
        const startY = C.floorY + 30 + (top + height / 2 - 96) * 2 * LOG_SCALE;
        const landingX = log.x + (i - 2) * 19 + Phaser.Math.Between(-8, 8);
        const landingY = C.floorY + Phaser.Math.Between(0, 18);
        const piece = this.add.image(log.x, startY, `log-fragment-${i}`)
          .setScale(LOG_SCALE).setName('wood-splinter').setDepth(2);
        this.tweens.add({ targets: piece, x: landingX, angle: Phaser.Math.Between(-25, 25),
          duration: 650, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: piece, y: Math.min(startY, C.floorY - 48) - Phaser.Math.Between(4, 16), duration: 200,
          ease: 'Quad.easeOut', onComplete: () => {
            this.tweens.add({ targets: piece, y: landingY, scaleY: LOG_SCALE * 0.8, duration: 450,
              ease: 'Quad.easeIn', onComplete: () => piece.setDepth(1) });
          } });
      }
      this.points += 0.5;
      this.updateResult();
      this.flyCoinToHud(log.x, C.floorY - 40);
    } else {
      this.tweens.add({ targets: log.view, x: log.x + (this.p.flipX ? -4 : 4), duration: 60, yoyo: true });
    }
    break;
  }
}

const BAMBOO_STALKS = 6;

function ensureBambooStalkTextures(scene: WorldScene) {
  if (scene.textures.exists('bamboo-stalk-0')) return;
  const source = scene.textures.get('bamboo-guardian').getSourceImage();
  if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) return;
  const srcW = source.width;
  const srcH = source.height;
  // Crop the inner 6 stalks cleanly (skipping outer leaf margin so each stalk pivots cleanly on its own culm)
  const leftPad = Math.round(srcW * 0.14);
  const rightPad = Math.round(srcW * 0.14);
  const innerW = srcW - leftPad - rightPad;
  const sliceW = innerW / BAMBOO_STALKS;
  for (let i = 0; i < BAMBOO_STALKS; i++) {
    const sx = Math.round(leftPad + i * sliceW);
    const sw = Math.max(8, Math.round(sliceW + 4));
    const tex = scene.textures.createCanvas(`bamboo-stalk-${i}`, sw, srcH);
    if (!tex) continue;
    tex.getContext().drawImage(source, sx, 0, sw, srcH, 0, 0, sw, srcH);
    tex.refresh();
  }
}

// Realistic bundled Bamboo Guardian barrier blocking the path until the player slashes the right hanging answer.
// Uses its own unique question and appears at a random position in the run (never repeating earlier questions).
export function createVines(this: WorldScene, question: ChoiceQuestion, index: number) {
  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, t('hintVines'));
  const explanation = question.answers.find(a => a.correct)!.message;

  const wallX = offset + 868;
  const displayW = 230;
  const displayH = 464;
  const guardian = this.add.image(wallX, C.floorY + 24, 'bamboo-guardian')
    .setOrigin(0.5, 1).setDisplaySize(displayW, displayH).setDepth(1.05);

  const wall = this.add.zone(wallX, C.floorY / 2, 118, C.floorY + 200).setName('bamboo-guardian');
  this.physics.add.existing(wall, true);
  const wallCollider = this.physics.add.collider(this.p, wall);

  const open = () => {
    wallCollider.destroy();
    wall.destroy();
    ensureBambooStalkTextures(this);
    this.playWoodBreak();
    this.playGateCreak();
    this.tone(523, 0);
    this.tone(784, 0.08);
    guardian.destroy();

    // Snapped hemp rope bits flying outward from the three lashings
    for (const ry of [C.floorY - 75, C.floorY - 210, C.floorY - 340]) {
      for (let r = 0; r < 3; r++) {
        const bit = this.add.rectangle(wallX + Phaser.Math.Between(-45, 45), ry, Phaser.Math.Between(10, 18), 4, 0xa87d43)
          .setAngle(Phaser.Math.Between(-45, 45)).setDepth(1.45);
        this.tweens.add({
          targets: bit,
          x: bit.x + Phaser.Math.Between(-75, 75),
          y: C.floorY + Phaser.Math.Between(2, 16),
          angle: bit.angle + Phaser.Math.Between(-240, 240),
          alpha: 0,
          duration: Phaser.Math.Between(420, 640),
          ease: 'Quad.easeIn',
          onComplete: () => bit.destroy()
        });
      }
    }

    // Fluttering bamboo leaves shaking loose from the joints
    for (let i = 0; i < 10; i++) {
      const leaf = this.add.ellipse(
        wallX + Phaser.Math.Between(-80, 80),
        C.floorY - Phaser.Math.Between(40, 360),
        13, 5, i % 2 ? 0x5c8f38 : 0x8db854, 0.92
      ).setAngle(Phaser.Math.Between(-40, 40)).setDepth(1.4);
      this.tweens.add({
        targets: leaf,
        x: leaf.x + Phaser.Math.Between(-70, 70),
        y: C.floorY + 14,
        angle: leaf.angle + Phaser.Math.Between(-200, 200),
        alpha: 0,
        duration: Phaser.Math.Between(650, 1100),
        ease: 'Sine.easeInOut',
        onComplete: () => leaf.destroy()
      });
    }

    // Unbundle into 6 individual bamboo stalks that topple apart and settle flat on the jungle floor!
    const innerSpan = displayW * 0.72;
    const stalkDisplayW = innerSpan / BAMBOO_STALKS + 4;
    const stalkDisplayH = displayH * 0.92;
    for (let i = 0; i < BAMBOO_STALKS; i++) {
      const frac = (i + 0.5) / BAMBOO_STALKS - 0.5;
      const startX = wallX + frac * innerSpan;
      const baseY = C.floorY + 14 + (i % 2) * 5;
      const stalk = this.add.image(startX, baseY, `bamboo-stalk-${i}`)
        .setOrigin(0.5, 0.94)
        .setDisplaySize(stalkDisplayW, stalkDisplayH)
        .setDepth(0.72 + i * 0.01);

      // Left 3 stalks fall leftward, right 3 stalks fall rightward, spreading naturally along the dirt floor.
      const dir = i < BAMBOO_STALKS / 2 ? -1 : 1;
      const rank = dir < 0 ? (BAMBOO_STALKS / 2 - 1 - i) : (i - BAMBOO_STALKS / 2);
      const targetAngle = dir * Phaser.Math.FloatBetween(83, 93);
      const spreadX = startX + dir * (16 + rank * 22 + Phaser.Math.Between(-6, 8));
      const settleY = C.floorY + 16 + rank * 4;
      const delay = rank * 65 + Phaser.Math.Between(0, 35);

      this.tweens.add({
        targets: stalk,
        angle: targetAngle,
        x: spreadX,
        y: settleY,
        delay,
        duration: 540 + rank * 55,
        ease: 'Bounce.easeOut',
        onComplete: () => {
          // Kick up a small dirt puff where the fallen bamboo stalk hits the path.
          const tipX = spreadX + dir * (stalkDisplayH * 0.45);
          for (let d = 0; d < 3; d++) {
            const dust = this.add.circle(tipX + Phaser.Math.Between(-28, 28), C.floorY + 4, Phaser.Math.Between(3, 6), 0xb89b72, 0.75).setDepth(1.3);
            this.tweens.add({
              targets: dust,
              x: dust.x + dir * Phaser.Math.Between(8, 26),
              y: C.floorY - Phaser.Math.Between(10, 26),
              alpha: 0,
              duration: Phaser.Math.Between(280, 440),
              ease: 'Quad.easeOut',
              onComplete: () => dust.destroy()
            });
          }
        }
      });
    }
  };

  let solved = false;
  const xs = question.answers.length === 2 ? [340, 580] : [260, 450, 640];
  question.answers.forEach((answer, i) => {
    this.createAnswerTarget(offset + xs[i], answer.label, () => {
      if (solved) return;
      if (answer.correct) {
        solved = true;
        this.completeActivity(question.id);
        open();
        msg.setText(`${t('correctPrefix')} ${answer.message}`).setVisible(true);
      } else {
        this.recordMistake(question.id, question.question, explanation);
        this.tone(180, 0);
        this.tweens.add({ targets: guardian, x: wallX + 6, duration: 55, yoyo: true, repeat: 2 });
        msg.setText(t('wrongVine')).setVisible(true);
      }
    }, 'vine');
  });
}
