import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import type { ChoiceQuestion, TrueFalseQuestion } from '../systems/questionPlan';
import type { SectionHeader } from './questions';
import type { WorldScene } from '../scenes/WorldScene';

const FIRE_MOUTH_OFFSET_X = 76;
const FIRE_START_Y = 408;
const FIRE_SIZE = 90;
const DRAGON_HOME_X = 760;
const DRAGON_PATROL_RANGE = 32;
export const SHIELD_KNOCKBACK_SPEED = 200;
const SHIELD_KNOCKBACK_MS = 220;

type ShieldShot = { label: string; correct: boolean; message: string };

export type ShieldEncounter = {
  id: string; prompt: string; explanation: string; shots: ShieldShot[]; shotIndex: number;
  isChoice: boolean; offset: number; dragon: Phaser.GameObjects.Sprite; dragonShadow: Phaser.GameObjects.Image;
  wall: Phaser.GameObjects.Zone; wallCollider: Phaser.Physics.Arcade.Collider;
  fire: Phaser.GameObjects.Sprite; object: Phaser.GameObjects.Container; message: SectionHeader;
  indicator: Phaser.GameObjects.Text; x: number; fireStartX: number; patrolTime: number; nextShot: number;
  active: boolean; evaded: boolean; done: boolean;
};

export function createShield(this: WorldScene, question: TrueFalseQuestion | ChoiceQuestion, index: number) {
  const offset = index * 960;
  const isChoice = question.type === 'multiple-choice';
  const prompt = isChoice ? question.question : 'True or false?';
  const shots: ShieldShot[] = isChoice
    ? question.answers.map(a => ({ label: a.label, correct: a.correct, message: a.message }))
    : [{ label: question.statement, correct: question.truth, message: question.explanation }];
  const explanation = isChoice
    ? question.answers.find(a => a.correct)!.message
    : question.explanation;

  const message = this.questionHeader(prompt, index,
    isChoice
      ? 'Hold K / DEF to block wrong answers. Let the correct answer hit you!'
      : 'Hold K / DEF to block false statements. Let true statements hit you.');
  for (const key of ['dragon-forward', 'dragon-backward', 'dragon-idle']) {
    if (!this.anims.exists(key)) {
      this.anims.create({ key, frames: this.anims.generateFrameNumbers(key, { start: 0, end: 7 }), frameRate: key === 'dragon-idle' ? 5 : 8, repeat: -1 });
    }
  }
  // Place the dragon large and low across the full dirt walking path so it visually blocks passage.
  const dragonSize = this.isMobile ? 265 : 230;
  const dragon = this.add.sprite(offset + DRAGON_HOME_X, C.floorY + 18, 'dragon-idle')
    .setOrigin(0.5, 0.84).setDisplaySize(dragonSize, dragonSize).setDepth(2.05).play('dragon-idle');
  const dragonShadow = this.add.image(dragon.x, C.floorY + 20, 'contact-shadow')
    .setDisplaySize(this.isMobile ? 168 : 144, 26).setDepth(1.4);
  // Block the path in front of the fire-spitting dragon until the question is answered correctly.
  const wall = this.add.zone(offset + DRAGON_HOME_X - 82, 135, 44, 670);
  this.physics.add.existing(wall, true);
  const wallCollider = this.physics.add.collider(this.p, wall);
  if (!this.anims.exists('dragon-fire-flight')) {
    this.anims.create({ key: 'dragon-fire-flight', frames: this.anims.generateFrameNumbers('dragon-fire', { start: 0, end: 2 }), frameRate: 8 });
  }
  const fire = this.add.sprite(0, 0, 'dragon-fire', 0).setOrigin(0.35, 0.5).setDisplaySize(FIRE_SIZE, FIRE_SIZE);
  const text = this.add.text(0, -52, '', { ...style(18, '#ffffff'), backgroundColor: '#80340e', padding: { x: 8, y: 4 } }).setOrigin(0.5);
  const object = this.add.container(0, C.floorY - 35, [fire, text]).setDepth(2.1).setVisible(false);
  const indicator = this.add.text(0, 0, '🛡', style(28)).setOrigin(0.5).setDepth(3).setVisible(false);
  this.shields.push({ id: question.id, prompt, explanation, shots,
    shotIndex: Phaser.Math.Between(0, shots.length - 1), isChoice,
    offset, dragon, dragonShadow, wall, wallCollider, fire, object, message, indicator,
    x: 0, fireStartX: 0, patrolTime: 0, nextShot: 0, active: false, evaded: false, done: false });
}

export function updateShield(this: WorldScene, dt: number, defending: boolean) {
  for (const shield of this.shields) {
    const { offset, dragon } = shield;
    shield.indicator.setVisible(false);
    const engaged = !shield.done && this.p.x >= offset + 60 && this.p.x <= offset + DRAGON_HOME_X;
    if (engaged) {
      shield.patrolTime = (shield.patrolTime + dt) % 5000;
      const phase = shield.patrolTime;
      if (phase < 1000) dragon.setX(offset + DRAGON_HOME_X).play('dragon-idle', true);
      else if (phase < 2500) dragon.setX(offset + DRAGON_HOME_X - DRAGON_PATROL_RANGE * (phase - 1000) / 1500).play('dragon-forward', true);
      else if (phase < 3500) dragon.setX(offset + DRAGON_HOME_X - DRAGON_PATROL_RANGE).play('dragon-idle', true);
      else dragon.setX(offset + DRAGON_HOME_X - DRAGON_PATROL_RANGE + DRAGON_PATROL_RANGE * (phase - 3500) / 1500).play('dragon-backward', true);
    } else if (!shield.done) {
      dragon.play('dragon-idle', true);
    }
    shield.dragonShadow.setX(dragon.x);
    if (shield.done) continue;
    if (!engaged && !shield.evaded) {
      shield.active = false; shield.object.setVisible(false); continue;
    }
    const pickNextShot = () => {
      if (shield.shots.length <= 1) return;
      const others = shield.shots.map((_, i) => i).filter(i => i !== shield.shotIndex);
      shield.shotIndex = Phaser.Utils.Array.GetRandom(others);
    };
    const shot = shield.shots[shield.shotIndex];
    if (!shield.active) {
      if (this.time.now < shield.nextShot) continue;
      shield.x = shield.fireStartX = dragon.x - FIRE_MOUTH_OFFSET_X;
      shield.object.setPosition(shield.x, FIRE_START_Y).setVisible(true);
      shield.fire.play('dragon-fire-flight');
      (shield.object.list[1] as Phaser.GameObjects.Text).setText(shot.label);
      if (!shield.message.text) shield.message.setText(shield.isChoice ? 'Block wrong answers, accept the right one!' : 'True or false?');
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
    const player = this.p.body as Phaser.Physics.Arcade.Body;
    // Only mark as evaded once the fireball has completely passed behind the player without touching them.
    if (shield.x + 28 < player.left) {
      shield.evaded = true;
      shield.nextShot = this.time.now + 1200;
      pickNextShot();
      shield.message.setText('Missed! Watch the next fireball.');
      continue;
    }
    const fireY = shield.object.y;
    const hitPlayer =
      shield.x + 28 >= player.left &&
      shield.x - 28 <= player.right &&
      fireY + 22 >= player.top &&
      fireY - 22 <= player.bottom;
    if (!hitPlayer) continue;
    const embers = this.add.sprite(shield.x, shield.object.y, 'dragon-fire', 3)
      .setOrigin(0.35, 0.5).setDisplaySize(FIRE_SIZE, FIRE_SIZE).setDepth(2.1);
    this.tweens.add({ targets: embers, alpha: 0, duration: 200, onComplete: () => embers.destroy() });
    shield.object.setVisible(false); shield.active = false;
    shield.nextShot = this.time.now + 1200;

    const completeDragon = (rewardPoints: number, msgText: string) => {
      this.completeActivity(shield.id, rewardPoints);
      shield.done = true;
      shield.wallCollider.destroy();
      shield.wall.destroy();
      dragon.setDepth(0.9).play('dragon-backward', true);
      shield.dragonShadow.setDepth(0.85);
      this.tweens.add({
        targets: dragon,
        x: offset + 895,
        y: C.floorY - 26,
        scaleX: dragon.scaleX * 0.82,
        scaleY: dragon.scaleY * 0.82,
        alpha: 0.85,
        duration: 650,
        ease: 'Quad.easeOut',
        onUpdate: () => shield.dragonShadow.setPosition(dragon.x, dragon.y + 4),
        onComplete: () => dragon.play('dragon-idle', true)
      });
      shield.message.setText(msgText);
    };

    if (shield.isChoice) {
      if (shot.correct && !defending) {
        completeDragon(1, `Correct! ${shot.message}`);
      } else if (!shot.correct && defending) {
        this.tone(520, 0);
        pickNextShot();
        shield.message.setText(`Blocked "${shot.label}"! Watch for the right answer.`);
      } else if (shot.correct && defending) {
        pickNextShot();
        shield.message.setText(`"${shot.label}" was right — lower your shield for the correct answer!`);
        this.tone(300, 0);
      } else {
        this.points -= 0.5;
        this.recordMistake(shield.id, shield.prompt, shield.explanation);
        pickNextShot();
        shield.message.setText(`Ouch! "${shot.label}" is wrong — block wrong answers with K / DEF! -0.5 pts`);
        this.shieldKnockbackUntil = this.time.now + SHIELD_KNOCKBACK_MS;
        this.p.setVelocityX(-SHIELD_KNOCKBACK_SPEED);
        this.playSkid(true);
      }
      continue;
    }

    const success = shot.correct ? !defending : defending;
    if (success) {
      completeDragon(0.5, `Correct! +0.5 points. ${shot.message}`);
    } else {
      this.points -= 0.5;
      this.recordMistake(shield.id, shot.label, shot.message);
      shield.message.setText(`Try again! -0.5 points. ${shot.message}`);
      this.shieldKnockbackUntil = this.time.now + SHIELD_KNOCKBACK_MS;
      this.p.setVelocityX(-SHIELD_KNOCKBACK_SPEED);
      this.playSkid(true);
    }
  }
}
