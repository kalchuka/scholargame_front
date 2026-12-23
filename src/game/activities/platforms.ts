import Phaser from 'phaser';
import { INK, style } from '../ui/style';
import type { ChoiceQuestion } from '../systems/questionPlan';
import type { WorldScene } from '../scenes/WorldScene';

export function createPlatforms(this: WorldScene, question: ChoiceQuestion, index: number) {
  const offset = index * 960;
  const msg = this.questionHeader(question.question, index);
  this.add.text(offset + 480, 115, 'Climb the sliding steps and stand on the correct answer.',
    { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
  if (!this.textures.exists('answer-platform')) {
    const g = this.add.graphics();
    g.fillStyle(0x346b79).fillRoundedRect(0, 0, 140, 32, 8).lineStyle(4, INK).strokeRoundedRect(2, 2, 136, 28, 8);
    g.generateTexture('answer-platform', 140, 32); g.destroy();
  }
  const platformAt = (x: number, y: number, name: string) => {
    const sprite = this.physics.add.staticSprite(offset + x, y, 'answer-platform').setName(name);
    const body = sprite.body as Phaser.Physics.Arcade.StaticBody;
    body.checkCollision.left = body.checkCollision.right = body.checkCollision.down = false;
    return sprite;
  };
  const addStep = (x: number, y: number, range: number, speed: number) => {
    const startX = offset + x;
    const sprite = this.physics.add.sprite(startX, y, 'log-step')
      .setDisplaySize(152, 47).setName('platform-step').setImmovable(true).setVelocityX(speed);
    const body = sprite.body as Phaser.Physics.Arcade.Body;
    // Align the walkable hitbox to the wooden log body, excluding the hanging vines below.
    body.setSize(296, 56).setOffset(12, 16).setAllowGravity(false).setFrictionX(1);
    body.checkCollision.left = body.checkCollision.right = body.checkCollision.down = false;
    this.platformSteps.push({ sprite, startX, range, speed: Math.abs(speed) });
    this.physics.add.collider(this.p, sprite);
    return sprite;
  };
  // Low logs lift you to a wide middle log that passes under the answers. One random answer
  // sits higher and needs an extra small log, so players plan a route (it is not always the right one).
  addStep(200, 416, 120, 70);
  const midStep = addStep(480, 336, 200, -95);
  addStep(760, 416, 120, -60);
  const raised = Phaser.Math.Between(0, question.answers.length - 1);

  let cooldown = 0;
  const explanation = question.answers.find(answer => answer.correct)!.message;
  question.answers.forEach((answer, i) => {
    const x = 240 + i * 240;
    const y = i === raised ? 200 : 256;
    if (i === raised) addStep(x, 280, 50, i % 2 ? 55 : -55);
    const sprite = platformAt(x, y, 'answer-platform');
    this.add.text(offset + x, y, answer.label, {
      ...style(19, '#ffffff'), wordWrap: { width: 126 }, align: 'center'
    }).setOrigin(0.5);
    this.physics.add.collider(this.p, sprite, () => {
      const player = this.p.body as Phaser.Physics.Arcade.Body;
      const platform = sprite.body as Phaser.Physics.Arcade.StaticBody;
      if (!player.touching.down || !platform.touching.up || this.activityAnswers.has(question.id) || this.time.now < cooldown) return;
      cooldown = this.time.now + 600;
      if (answer.correct) {
        sprite.setTint(0x8fff8f); msg.setText(`Correct! ${answer.message}`).setVisible(true);
        this.completeActivity(question.id);
      } else {
        this.recordMistake(question.id, question.question, explanation);
        msg.setText('Not quite! Try another platform.').setVisible(true);
        this.tone(180, 0);
        // Set the player back down on the middle log so they can try again without re-climbing.
        sprite.setTint(0xff9a9a);
        this.time.delayedCall(400, () => sprite.clearTint());
        this.p.setPosition(midStep.x, midStep.y - 50).setVelocity(0, 0);
      }
    });
  });
}
