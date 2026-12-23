import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import type { TrueFalseQuestion } from '../systems/questionPlan';
import type { WorldScene } from '../scenes/WorldScene';

const FIRE_MOUTH_OFFSET_X = 64;
const FIRE_START_Y = 404;
const FIRE_SIZE = 90;
export const SHIELD_KNOCKBACK_SPEED = 200;
const SHIELD_KNOCKBACK_MS = 220;

export type ShieldEncounter = {
  question: TrueFalseQuestion; offset: number; dragon: Phaser.GameObjects.Sprite;
  fire: Phaser.GameObjects.Sprite; object: Phaser.GameObjects.Container; message: Phaser.GameObjects.Text;
  indicator: Phaser.GameObjects.Text; x: number; fireStartX: number; patrolTime: number; nextShot: number;
  active: boolean; evaded: boolean; done: boolean;
};

export function createShield(this: WorldScene, question: TrueFalseQuestion, index: number) {
  const offset = index * 960;
  this.questionHeader('True or false?', index);
  this.add.text(offset + 480, 115, 'Hold K / DEF to block false statements. Let true statements hit you.',
    { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
  const message = this.add.text(offset + 480, 165, '', { ...style(20), backgroundColor: '#fff4d6',
    padding: { x: 8, y: 5 }, wordWrap: { width: 720 } }).setOrigin(0.5);
  for (const key of ['dragon-forward', 'dragon-backward', 'dragon-idle']) {
    if (!this.anims.exists(key)) {
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: 7 }), frameRate: key === 'dragon-idle' ? 5 : 8, repeat: -1 });
    }
  }
  const dragon = this.add.sprite(offset + 940, C.floorY, 'dragon-idle')
    .setOrigin(0.5, 0.84).setDisplaySize(190, 190).setDepth(0.9).play('dragon-idle');
  if (!this.anims.exists('dragon-fire-flight')) {
    this.anims.create({ key: 'dragon-fire-flight', frames: this.anims.generateFrameNumbers('dragon-fire', { start: 0, end: 2 }), frameRate: 8 });
  }
  const fire = this.add.sprite(0, 0, 'dragon-fire', 0).setOrigin(0.35, 0.5).setDisplaySize(FIRE_SIZE, FIRE_SIZE);
  const text = this.add.text(0, -52, '', { ...style(17, '#ffffff'), backgroundColor: '#80340e', padding: { x: 8, y: 4 } }).setOrigin(0.5);
  const object = this.add.container(0, C.floorY - 35, [fire, text]).setDepth(1).setVisible(false);
  const indicator = this.add.text(0, 0, '🛡', style(28)).setOrigin(0.5).setDepth(3).setVisible(false);
  this.shields.push({ question, offset, dragon, fire, object, message, indicator,
    x: 0, fireStartX: 0, patrolTime: 0, nextShot: 0, active: false, evaded: false, done: false });
}

export function updateShield(this: WorldScene, dt: number, defending: boolean) {
  for (const shield of this.shields) {
    const { offset, dragon, question } = shield;
    shield.indicator.setVisible(false);
    const engaged = !shield.done && this.p.x >= offset + 60 && this.p.x <= offset + 800;
    if (engaged) {
      shield.patrolTime = (shield.patrolTime + dt) % 5000;
      const phase = shield.patrolTime;
      if (phase < 1000) dragon.setX(offset + 940).play('dragon-idle', true);
      else if (phase < 2500) dragon.setX(offset + 940 - 35 * (phase - 1000) / 1500).play('dragon-forward', true);
      else if (phase < 3500) dragon.setX(offset + 905).play('dragon-idle', true);
      else dragon.setX(offset + 905 + 35 * (phase - 3500) / 1500).play('dragon-backward', true);
    } else dragon.play('dragon-idle', true);
    if (shield.done) continue;
    if (!engaged && !shield.evaded) {
      shield.active = false; shield.object.setVisible(false); continue;
    }
    if (!shield.active) {
      if (this.time.now < shield.nextShot) continue;
      shield.x = shield.fireStartX = dragon.x - FIRE_MOUTH_OFFSET_X;
      shield.object.setPosition(shield.x, FIRE_START_Y).setVisible(true);
      shield.fire.play('dragon-fire-flight');
      (shield.object.list[1] as Phaser.GameObjects.Text).setText(question.statement);
      shield.message.setText('True or false?');
      shield.active = true;
    }
    shield.x -= 130 * dt / 1000;
    const travel = shield.fireStartX - shield.x;
    shield.object.setPosition(shield.x, Phaser.Math.Linear(FIRE_START_Y, C.floorY - 35, Math.min(travel / 60, 1)));
    if (shield.evaded) {
      if (shield.object.getBounds().right < this.cameras.main.worldView.left) {
        shield.object.setVisible(false);
        shield.active = shield.evaded = false;
      }
      continue;
    }
    if (shield.x > this.p.x + 25) continue;
    const player = this.p.body as Phaser.Physics.Arcade.Body;
    if (player.bottom < C.floorY - 58) {
      shield.evaded = true;
      shield.nextShot = this.time.now + 1200;
      shield.message.setText('Missed! Try the same statement again.');
      continue;
    }
    const embers = this.add.sprite(shield.x, shield.object.y, 'dragon-fire', 3)
      .setOrigin(0.35, 0.5).setDisplaySize(FIRE_SIZE, FIRE_SIZE).setDepth(1);
    this.tweens.add({ targets: embers, alpha: 0, duration: 200, onComplete: () => embers.destroy() });
    shield.object.setVisible(false); shield.active = false;
    shield.nextShot = this.time.now + 1200;
    const success = question.truth ? !defending : defending;
    if (success) {
      this.completeActivity(question.id, 0.5);
      shield.done = true;
      shield.message.setText(`Correct! +0.5 points. ${question.explanation}`);
    } else {
      this.points -= 0.5;
      this.recordMistake(question.id, question.statement, question.explanation);
      shield.message.setText(`Try again! -0.5 points. ${question.explanation}`);
      this.shieldKnockbackUntil = this.time.now + SHIELD_KNOCKBACK_MS;
      this.p.setVelocityX(-SHIELD_KNOCKBACK_SPEED);
      this.playSkid(true);
    }
  }
}
