import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import type { ChoiceQuestion } from '../systems/questionPlan';
import type { WorldScene } from '../scenes/WorldScene';

const MUSHROOM_BOUNCE = 840;

function ensureMushroomTextures(scene: WorldScene) {
  if (!scene.textures.exists('bounce-mushroom')) {
    const texture = scene.textures.createCanvas('bounce-mushroom', 160, 124);
    if (!texture) throw new Error('Could not create bounce mushroom texture');
    const ctx = texture.getContext();
    ctx.scale(2, 2);

    // Creamy-tan stalk
    const stalkGrad = ctx.createLinearGradient(26, 28, 54, 60);
    stalkGrad.addColorStop(0, '#f4e4c3');
    stalkGrad.addColorStop(0.6, '#dec294');
    stalkGrad.addColorStop(1, '#b89566');
    ctx.fillStyle = stalkGrad;
    ctx.strokeStyle = '#281912';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(30, 30);
    ctx.quadraticCurveTo(28, 48, 25, 58);
    ctx.quadraticCurveTo(40, 62, 55, 58);
    ctx.quadraticCurveTo(52, 48, 50, 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Pleated underside gills
    ctx.fillStyle = '#e7cf9e';
    ctx.beginPath();
    ctx.ellipse(40, 31, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Plump coral-red bouncy mushroom cap
    const capGrad = ctx.createRadialGradient(34, 14, 4, 40, 22, 36);
    capGrad.addColorStop(0, '#ef6d4b');
    capGrad.addColorStop(0.65, '#c9452c');
    capGrad.addColorStop(1, '#8c2818');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.moveTo(7, 30);
    ctx.bezierCurveTo(8, 3, 72, 3, 73, 30);
    ctx.quadraticCurveTo(40, 36, 7, 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Creamy polka dots on the cap
    ctx.fillStyle = '#fff3d4';
    for (const [x, y, rx, ry] of [[24, 17, 5, 3.6], [42, 12, 6, 4.2], [58, 19, 4.8, 3.4], [35, 24, 4.2, 3], [52, 26, 3.6, 2.5]] as const) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Soft moss tufts at the stalk base
    ctx.fillStyle = '#5c8a3b';
    ctx.beginPath(); ctx.ellipse(26, 58, 7, 3.5, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7eb24d';
    ctx.beginPath(); ctx.ellipse(53, 58, 8, 3.5, 0.15, 0, Math.PI * 2); ctx.fill();

    texture.refresh();
  }

  if (!scene.textures.exists('canopy-lantern')) {
    const texture = scene.textures.createCanvas('canopy-lantern', 128, 152);
    if (!texture) throw new Error('Could not create canopy lantern texture');
    const ctx = texture.getContext();
    ctx.scale(2, 2);

    // Warm outer firefly glow inside lantern
    const glow = ctx.createRadialGradient(32, 42, 4, 32, 42, 26);
    glow.addColorStop(0, 'rgba(255, 232, 125, 0.95)');
    glow.addColorStop(0.55, 'rgba(255, 194, 70, 0.45)');
    glow.addColorStop(1, 'rgba(255, 180, 50, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(32, 42, 26, 0, Math.PI * 2); ctx.fill();

    // Hanging wooden ring
    ctx.strokeStyle = '#3b2412';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(32, 9, 5, 0, Math.PI * 2); ctx.stroke();

    // Wooden lantern roof cap
    ctx.fillStyle = '#7a4d28';
    ctx.strokeStyle = '#281912';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(15, 24); ctx.quadraticCurveTo(32, 11, 49, 24); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Glowing glass body
    const bodyGrad = ctx.createRadialGradient(32, 41, 3, 32, 42, 18);
    bodyGrad.addColorStop(0, '#fff9d6');
    bodyGrad.addColorStop(0.6, '#ffd257');
    bodyGrad.addColorStop(1, '#d98a22');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.roundRect(18, 24, 28, 34, 6);
    ctx.fill(); ctx.stroke();

    // Rustic wooden cage ribs
    ctx.strokeStyle = '#4a2c16';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(27, 24); ctx.lineTo(27, 58);
    ctx.moveTo(37, 24); ctx.lineTo(37, 58);
    ctx.stroke();

    // Wooden lantern base
    ctx.fillStyle = '#6c4322';
    ctx.strokeStyle = '#281912';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(15, 57, 34, 8, 3);
    ctx.fill(); ctx.stroke();

    // Tiny leafy accent on the roof
    ctx.fillStyle = '#6ea544';
    ctx.beginPath(); ctx.ellipse(21, 18, 5, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();

    texture.refresh();
  }
}

export function createMushrooms(this: WorldScene, question: ChoiceQuestion, index: number) {
  ensureMushroomTextures(this);
  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, 'Bounce on the giant mushrooms to grab the right canopy lantern!');
  const explanation = question.answers.find(answer => answer.correct)!.message;
  const lanterns: { container: Phaser.GameObjects.Container; icon: Phaser.GameObjects.Image; baseX: number }[] = [];

  question.answers.forEach((answer, i) => {
    const x = offset + (i + 1) * 960 / (question.answers.length + 1);

    // Bouncy giant mushroom on the forest floor.
    this.add.image(x, C.floorY + 3, 'contact-shadow').setDisplaySize(72, 15).setDepth(0.5);
    const mushroom = this.add.image(x, C.floorY + 2, 'bounce-mushroom')
      .setOrigin(0.5, 1).setScale(0.5).setDepth(1.1).setName('bounce-mushroom');
    const pad = this.add.zone(x, C.floorY - 26, 66, 22);
    this.physics.add.existing(pad, true);
    let lastBounce = 0;
    this.physics.add.overlap(this.p, pad, () => {
      const body = this.p.body as Phaser.Physics.Arcade.Body;
      if (this.burrowTrapped || body.velocity.y < 0 || this.time.now - lastBounce < 260) return;
      lastBounce = this.time.now;
      this.p.setVelocityY(-MUSHROOM_BOUNCE);
      this.tone(240, 0); this.tone(420, 0.05); this.tone(620, 0.11);
      // Squash & stretch mushroom spring animation.
      this.tweens.killTweensOf(mushroom);
      mushroom.setScale(0.5);
      this.tweens.add({
        targets: mushroom,
        scaleX: 0.62,
        scaleY: 0.36,
        duration: 90,
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.tweens.add({ targets: mushroom, scaleX: 0.46, scaleY: 0.56, duration: 110, yoyo: true, ease: 'Sine.easeOut' });
        }
      });
      // Burst golden spores upward from the cap.
      for (let s = 0; s < 7; s++) {
        const spore = this.add.circle(x + Phaser.Math.Between(-24, 24), C.floorY - 28, Phaser.Math.Between(2, 4), 0xffe680)
          .setDepth(1.5);
        this.tweens.add({
          targets: spore,
          x: spore.x + Phaser.Math.Between(-26, 26),
          y: spore.y - Phaser.Math.Between(28, 62),
          alpha: 0,
          duration: Phaser.Math.Between(360, 560),
          ease: 'Quad.easeOut',
          onComplete: () => spore.destroy()
        });
      }
    });

    // Hanging glowing canopy lantern high above the mushroom (only reachable via bounce!).
    const lanternY = 198;
    const vine = this.add.graphics();
    vine.lineStyle(3, 0x3b6b2b).lineBetween(0, -lanternY, 0, -28);
    const halo = this.add.image(0, 0, 'reward-glow').setDisplaySize(96, 96).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55);
    const icon = this.add.image(0, 0, 'canopy-lantern').setScale(0.5);
    const label = this.add.text(0, 48, answer.label, {
      ...style(20, '#ffffff'), backgroundColor: '#3b2412', padding: { x: 10, y: 4 },
      wordWrap: { width: 150 }, align: 'center'
    }).setOrigin(0.5);
    const container = this.add.container(x, lanternY, [vine, halo, icon, label]).setDepth(1.2).setName('canopy-lantern');
    lanterns.push({ container, icon, baseX: x });

    // Gentle canopy breeze bobbing.
    this.tweens.add({
      targets: container,
      y: lanternY + 7,
      duration: Phaser.Math.Between(1400, 1900),
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
      delay: i * 240
    });

    const hit = this.add.zone(x, lanternY + 10, 84, 88);
    this.physics.add.existing(hit, true);
    let hitCooldown = 0;
    this.physics.add.overlap(this.p, hit, () => {
      if (this.activityAnswers.has(question.id) || this.time.now < hitCooldown) return;
      hitCooldown = this.time.now + 700;
      msg.setText(answer.message).setVisible(true);
      if (answer.correct) {
        this.completeActivity(question.id);
        lanterns.forEach(item => {
          if (item.container === container) {
            item.icon.setTint(0x9eff9e);
            this.tweens.add({ targets: item.container, scaleX: 1.18, scaleY: 1.18, duration: 150, yoyo: true, ease: 'Back.easeOut' });
          } else {
            item.container.setAlpha(0.45);
          }
        });
        // Release celebratory canopy fireflies!
        for (let f = 0; f < 12; f++) {
          const fly = this.add.circle(x + Phaser.Math.Between(-20, 20), lanternY + Phaser.Math.Between(-15, 15), 3.5, 0xfff08a)
            .setBlendMode(Phaser.BlendModes.ADD).setDepth(2.5);
          this.tweens.add({
            targets: fly,
            x: fly.x + Phaser.Math.Between(-75, 75),
            y: fly.y + Phaser.Math.Between(-65, 45),
            alpha: 0,
            duration: Phaser.Math.Between(550, 900),
            ease: 'Sine.easeOut',
            onComplete: () => fly.destroy()
          });
        }
      } else {
        this.recordMistake(question.id, question.question, explanation);
        this.tone(180, 0);
        icon.setTint(0xff8888);
        this.time.delayedCall(450, () => {
          if (!this.activityAnswers.has(question.id)) icon.clearTint();
        });
        this.tweens.addCounter({
          from: 0, to: 1, duration: 260,
          onUpdate: t => {
            const p = t.getValue() ?? 0;
            container.setX(x + Math.sin(p * Math.PI * 5) * 8 * (1 - p));
          },
          onComplete: () => container.setX(x)
        });
      }
    });
  });
}
