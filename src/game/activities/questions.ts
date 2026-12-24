import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { BUG_SPEED } from '../worlds/jungle/world';
import { INK, style } from '../ui/style';
import type { ChoiceQuestion } from '../systems/questionPlan';
import { BURROW_OPENING, BURROW_DEPTH } from '../systems/bugBurrows';
import type { WorldScene } from '../scenes/WorldScene';

export type SectionHeader = {
  get text(): string;
  setText(value: string): SectionHeader;
  setVisible(visible: boolean): SectionHeader;
  setQuestion(value: string): SectionHeader;
  setHint(value: string): SectionHeader;
};

export function questionHeader(this: WorldScene, question: string, index: number, hint = ''): SectionHeader {
  const entry = { question, hint, feedback: '' };
  this.sectionHeaders.set(index, entry);
  const refresh = () => {
    if (this.activeSection === index) this.syncQuestionHud(true);
  };
  const handle: SectionHeader = {
    get text() { return entry.feedback; },
    setText(value: string) { entry.feedback = value; refresh(); return handle; },
    setVisible(visible: boolean) { if (!visible) entry.feedback = ''; refresh(); return handle; },
    setQuestion(value: string) { entry.question = value; refresh(); return handle; },
    setHint(value: string) { entry.hint = value; refresh(); return handle; }
  };
  return handle;
}

const BRICK_FRAME = { inactive: 0, normal: 1, correct: 2 } as const;
const BRICK_TILE_SIZE = 60;
const BRICK_TILES = 3;
const BRICK_WIDTH = BRICK_TILE_SIZE * BRICK_TILES;

export function createBrickQuestion(this: WorldScene, question: ChoiceQuestion, index: number) {
  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, 'Jump into the correct brick from below.');
  const explanation = question.answers.find(answer => answer.correct)!.message;
  const bricks: {
    x: number;
    view: Phaser.GameObjects.Container;
    tiles: Phaser.GameObjects.Sprite[];
    timer?: Phaser.Time.TimerEvent;
    wiggle?: Phaser.Tweens.Tween;
  }[] = [];
  const setFrame = (bar: (typeof bricks)[number], frame: number) => {
    bar.tiles.forEach(tile => tile.setFrame(frame));
  };
  const stopWiggle = (bar: (typeof bricks)[number]) => {
    bar.wiggle?.stop();
    bar.wiggle = undefined;
    bar.view.setPosition(bar.x, 275).setAngle(0);
  };
  const wiggleBrick = (bar: (typeof bricks)[number]) => {
    stopWiggle(bar);
    bar.wiggle = this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 280,
      onUpdate: tween => {
        const progress = tween.getValue() ?? 0;
        const decay = 1 - progress;
        const wave = Math.sin(progress * Math.PI * 5);
        bar.view.setPosition(bar.x + wave * 8 * decay, 275).setAngle(wave * 2.5 * decay);
      },
      onComplete: () => {
        bar.wiggle = undefined;
        bar.view.setPosition(bar.x, 275).setAngle(0);
      }
    });
  };
  question.answers.forEach((answer, i) => {
    const x = offset + (i + 1) * 960 / (question.answers.length + 1);
    const tiles = Array.from({ length: BRICK_TILES }, (_, tileIndex) =>
      this.add.sprite((tileIndex - (BRICK_TILES - 1) / 2) * BRICK_TILE_SIZE, 0, 'answer-bricks', BRICK_FRAME.normal)
        .setDisplaySize(BRICK_TILE_SIZE, BRICK_TILE_SIZE));
    const label = this.add.text(0, 0, answer.label, {
      ...style(23, '#ffffff'), stroke: '#281912', strokeThickness: 4, wordWrap: { width: BRICK_WIDTH - 16 }, align: 'center'
    }).setOrigin(0.5);
    const view = this.add.container(x, 275, [...tiles, label]).setName('answer-brick');
    const bar = { x, view, tiles } as (typeof bricks)[number];
    bricks.push(bar);
    const hit = this.add.zone(x, 275, BRICK_WIDTH, BRICK_TILE_SIZE);
    this.physics.add.existing(hit, true);
    this.physics.add.collider(this.p, hit, () => {
      const body = this.p.body as Phaser.Physics.Arcade.Body;
      if (!body.touching.up || this.activityAnswers.has(question.id)) return;
      this.p.setVelocityY(80);
      msg.setText(answer.message).setVisible(true);
      if (answer.correct) {
        bricks.forEach(other => {
          stopWiggle(other);
          other.timer?.remove(false);
          other.timer = undefined;
          setFrame(other, other === bar ? BRICK_FRAME.correct : BRICK_FRAME.inactive);
        });
        this.completeActivity(question.id);
      } else {
        bar.timer?.remove(false);
        setFrame(bar, BRICK_FRAME.inactive);
        bar.timer = this.time.delayedCall(500, () => {
          bar.timer = undefined;
          if (!this.activityAnswers.has(question.id)) setFrame(bar, BRICK_FRAME.normal);
        });
        wiggleBrick(bar);
        this.recordMistake(question.id, question.question, explanation);
        this.tone(180, 0);
      }
    });
  });
}

export function createQuestion(this: WorldScene, question: ChoiceQuestion, index: number) {
  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, 'Jump and slash an answer rope with J / ATQ.');
  const explanation = question.answers.find(answer => answer.correct)!.message;
  const targets: ReturnType<WorldScene['createAnswerTarget']>[] = [];
  question.answers.forEach((answer, i) => {
    const x = offset + (i + 1) * 960 / (question.answers.length + 1);
    const target = this.createAnswerTarget(x, answer.label, () => {
      if (this.activityAnswers.has(question.id)) return;
      msg.setText(answer.message).setVisible(true);
      if (answer.correct) {
        targets.forEach(item => { item.target.active = false; });
        this.completeActivity(question.id);
      } else {
        this.recordMistake(question.id, question.question, explanation);
        this.tone(180, 0);
      }
    });
    targets.push(target);
  });
}

export function createBugQuestion(this: WorldScene, question: ChoiceQuestion, index: number) {
  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, 'Jump on the answer! Correct: +1 point | Wrong: -1 point');
  const left = offset + 75, right = offset + 885;
  const openingW = BURROW_OPENING * 2, openingH = 22;
  // Bugs and a sinking player are visible above the ground line, and down inside the dark tunnel opening.
  const maskShape = this.add.graphics().setVisible(false);
  maskShape.fillStyle(0xffffff).fillRect(offset, 0, 960, C.floorY + 3);
  for (const x of [left, right]) maskShape.fillEllipse(x, C.floorY + 5, openingW, openingH);
  const groundMask = maskShape.createGeometryMask();
  for (const x of [left, right]) {
    // Full painterly burrow behind bugs/player (0.4), and its front dirt lip above both (2.2) so sinking happens inside the hole.
    this.add.sprite(x, C.floorY - 1, 'bug-burrow', 0).setDisplaySize(140, 50).setDepth(0.4);
    this.add.sprite(x, C.floorY - 1, 'bug-burrow', 1).setDisplaySize(140, 50).setDepth(2.2);
    this.bugBurrows.push({ x, mask: groundMask });
  }
  const state = { resolved: false };
  const group: { sprite: Phaser.Physics.Arcade.Sprite; label: Phaser.GameObjects.Text }[] = [];
  const explanation = question.answers.find(answer => answer.correct)!.message;
  const bugScale = this.isMobile ? 0.26 : 0.2;
  const bugLabelY = C.floorY - (this.isMobile ? 64 : 54);
  question.answers.forEach((answer, i) => {
    const x = offset + (i + 1) * 960 / (question.answers.length + 1);
    const sprite = this.physics.add.sprite(x, C.floorY + 12, 'answer-bug-moving')
      .setOrigin(0.5, 1).setScale(bugScale).setDepth(1).setImmovable(true).setVelocityX(-BUG_SPEED).play('answer-bug-walk');
    sprite.setMask(groundMask);
    (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setSize(250, 120).setOffset(45, 160);
    const shadow = this.add.image(x, C.floorY + 3, 'contact-shadow')
      .setDisplaySize(this.isMobile ? 66 : 52, this.isMobile ? 14 : 11).setDepth(0.6);
    const label = this.add.text(sprite.x, bugLabelY, answer.label,
      { ...style(20, '#ffffff'), backgroundColor: '#43224e', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    this.bugs.push({ sprite, label, shadow, left, right, state, visibility: 1 });
    group.push({ sprite, label });
    this.physics.add.overlap(this.p, sprite, () => {
      const player = this.p.body as Phaser.Physics.Arcade.Body;
      const bug = sprite.body as Phaser.Physics.Arcade.Body;
      if (state.resolved || player.velocity.y <= 0 || player.prev.y + player.height > bug.top + 8) return;
      if (sprite.y > C.floorY + 12 + BURROW_DEPTH / 2) return; // mostly inside a burrow: can't be stomped
      state.resolved = true;
      if (answer.correct) this.completeActivity(question.id);
      else {
        this.points--;
        this.recordMistake(question.id, question.question, explanation);
        this.tone(180, 0);
      }
      this.p.setVelocityY(-C.jump * 0.5);
      group.forEach(item => {
        item.sprite.stop().setTexture(item.sprite === sprite && answer.correct ? 'answer-bug-correct' : 'answer-bug-other', 1);
        item.sprite.setVelocityX(0).disableBody(false, false);
        item.sprite.setAngle(0);
        item.label.setAlpha(1).setY(C.floorY - 54);
        this.tweens.add({ targets: item.sprite, y: C.floorY + 12, duration: 180, ease: 'Quad.easeOut' });
      });
      if (!answer.correct) sprite.setTint(0xff7777);
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 240,
        onUpdate: tween => {
          const progress = tween.getValue() ?? 0;
          sprite.setAngle(Math.sin(progress * Math.PI * 2.5) * -7 * (1 - progress));
        },
        onComplete: () => sprite.setAngle(0)
      });
      msg.setText(answer.correct ? `Correct! ${answer.message} +1 point!` : `Not quite. ${explanation} -1 point.`).setVisible(true);
      this.updateResult();
    });
  });
}

/** A small burst of dirt at a burrow, when a bug goes in or comes out. */
export function burrowPuff(this: WorldScene, x: number) {
  for (let i = 0; i < 6; i++) {
    const dirt = this.add.circle(x + Phaser.Math.Between(-18, 18), C.floorY, Phaser.Math.Between(3, 6), 0x8d6b48).setDepth(1);
    this.tweens.add({ targets: dirt, x: dirt.x + Phaser.Math.Between(-22, 22), y: C.floorY - Phaser.Math.Between(12, 30),
      alpha: 0, scale: 0.4, duration: Phaser.Math.Between(300, 450), ease: 'Quad.easeOut', onComplete: () => dirt.destroy() });
  }
}
