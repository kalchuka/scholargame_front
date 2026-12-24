import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import { findSlashTarget } from '../systems/slashTargets';
import type { SlashTarget } from '../systems/slashTargets';
import type { WorldScene } from '../scenes/WorldScene';

const ROPE_LENGTH = 323;
const ANSWER_HEIGHT = 88;

export function createAnswerTarget(this: WorldScene, x: number, labelText: string, onHit: () => void, look: 'rope' | 'vine' = 'rope') {
  let text = labelText;
  let view: Phaser.GameObjects.Container | undefined;
  let label: Phaser.GameObjects.Text | undefined;

  const drawRope = (length: number, startY = 0) => {
    if (look === 'rope') {
      const img = this.add.image(0, -startY, 'answer-rope').setOrigin(0.5, 0).setScale(0.5);
      img.setCrop(0, startY * 2, img.width, Math.max(2, length * 2));
      return img;
    }
    const rope = this.add.graphics();
    rope.lineStyle(8, 0x285e2d).lineBetween(0, 0, 0, length);
    rope.lineStyle(2, 0x6fae4f).lineBetween(-1, 0, -1, length);
    rope.fillStyle(0x519b45);
    for (let y = 30; y < length - 10; y += 55) {
      rope.fillEllipse(y % 110 < 55 ? -13 : 13, y, 24, 11);
    }
    return rope;
  };
  const makeSign = (length: number) => {
    // Anchor near the top-center rope knot so the hanging rope flows directly into the knot.
    const board = this.add.image(0, length - 4, 'answer-sign').setOrigin(0.5, 0.1).setScale(0.5);
    if (look === 'vine') board.setTint(0xc8f0c0);
    const signLabel = this.add.text(0, length + ANSWER_HEIGHT / 2 - 2, text, {
      ...style(21, '#ffffff'), stroke: '#281912', strokeThickness: 4, wordWrap: { width: 118 }, align: 'center'
    }).setOrigin(0.5);
    return { board, signLabel };
  };
  const spawn = () => {
    const sign = makeSign(ROPE_LENGTH);
    label = sign.signLabel;
    view = this.add.container(x, 0, [drawRope(ROPE_LENGTH), sign.board, sign.signLabel]).setDepth(1).setName('answer-rope');
    const amplitude = Phaser.Math.FloatBetween(2.5, 4);
    const duration = Phaser.Math.Between(1600, 2400);
    const swing = this.tweens.add({ targets: view, angle: { from: -amplitude, to: amplitude }, duration,
      ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    swing.seek(Phaser.Math.Between(0, duration * 2));
  };
  const target: SlashTarget = {
    kind: 'rope', x, top: 0, bottom: ROPE_LENGTH, active: true,
    rotation: () => view?.rotation ?? 0,
    onHit: cutAt => {
      if (!view) return;
      const angle = view.rotation;
      const cutX = x - Math.sin(angle) * cutAt;
      const cutY = Math.cos(angle) * cutAt;
      this.tweens.killTweensOf(view);
      view.destroy(); view = undefined; label = undefined;
      target.active = false;

      const upperRope = this.add.container(x, 0, [drawRope(cutAt)]).setDepth(1).setRotation(angle).setName('cut-rope');
      this.tweens.add({ targets: upperRope, angle: upperRope.angle + (upperRope.angle >= 0 ? -3 : 3),
        duration: 1600, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
      const remainingLength = ROPE_LENGTH - cutAt;
      const sign = makeSign(remainingLength);
      const falling = this.add.container(cutX, cutY, [drawRope(remainingLength, cutAt), sign.board, sign.signLabel])
        .setDepth(1).setRotation(angle).setName('fallen-answer');
      this.tweens.add({ targets: falling, y: C.floorY - (remainingLength + ANSWER_HEIGHT) * Math.cos(angle),
        duration: 500, ease: 'Quad.easeIn' });
      onHit();
    }
  };
  this.slashTargets.push(target);
  spawn();
  return {
    target,
    reset: (nextLabel: string) => {
      text = nextLabel;
      if (view && label) label.setText(text);
      else spawn();
      target.active = true;
    }
  };
}

export function hitSlashTargets(this: WorldScene) {
  const body = this.p.body as Phaser.Physics.Arcade.Body;
  const hit = findSlashTarget(this.slashTargets, {
    x: this.p.x, top: body.top, bottom: body.bottom, flipX: this.p.flipX
  });
  hit?.target.onHit(hit.cutAt);
}
