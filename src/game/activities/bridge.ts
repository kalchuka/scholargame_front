import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { INK, style } from '../ui/style';
import type { ChoiceQuestion } from '../systems/questionPlan';
import type { SectionHeader } from './questions';
import type { WorldScene } from '../scenes/WorldScene';

const PLATE_DROP_DISTANCE = 38;
const RAVINE_LEFT = 560;
const RAVINE_WIDTH = 276;

export type BridgeEncounter = {
  questionId: string;
  questionText: string;
  explanation: string;
  plateX: number;
  done: boolean;
  message: SectionHeader;
  onDeliver: (correct: boolean, label: string, answerMessage: string) => void;
};

export function createBridge(this: WorldScene, question: ChoiceQuestion, index: number) {
  const offset = index * 960;
  const message = this.questionHeader(
    question.question,
    index,
    'Carry the right answer sack onto the pulley plate to lower the bridge!'
  );
  const explanation = question.answers.find(a => a.correct)!.message;

  const ravineLeftX = offset + RAVINE_LEFT;
  const ravineRightX = ravineLeftX + RAVINE_WIDTH;
  const plateX = offset + 488;
  const pulleyX = offset + 544;
  const pulleyY = 236;

  // Deep painterly jungle pit cutting across the dirt walk path.
  this.add.image(ravineLeftX + RAVINE_WIDTH / 2, C.floorY + 10, 'jungle-pit')
    .setDisplaySize(RAVINE_WIDTH + 60, 96).setDepth(0.35);

  // Tropical bamboo-log pulley tower standing on the near bank (distinct segmented golden-green bamboo culms!).
  const drawBambooLog = (g: Phaser.GameObjects.Graphics, x: number, y: number, len: number, thick: number, vertical: boolean) => {
    const base = 0x7c8f3b, hi = 0xb4c25e, sh = 0x4c5e22, node = 0x384617;
    if (vertical) {
      g.fillStyle(base).fillRoundedRect(x - thick / 2, y, thick, len, 4);
      g.fillStyle(hi).fillRect(x - thick * 0.28, y + 2, thick * 0.34, len - 4);
      g.fillStyle(sh).fillRect(x + thick * 0.22, y + 2, thick * 0.26, len - 4);
      g.lineStyle(2, INK).strokeRoundedRect(x - thick / 2, y, thick, len, 4);
      for (let ny = y + 36; ny < y + len - 18; ny += 38) {
        g.lineStyle(3, node).lineBetween(x - thick / 2 - 1, ny, x + thick / 2 + 1, ny);
        g.lineStyle(1.4, 0xd8e38a).lineBetween(x - thick / 2 + 2, ny + 2.5, x + thick / 2 - 2, ny + 2.5);
      }
    } else {
      g.fillStyle(base).fillRoundedRect(x, y - thick / 2, len, thick, 4);
      g.fillStyle(hi).fillRect(x + 2, y - thick * 0.28, len - 4, thick * 0.34);
      g.fillStyle(sh).fillRect(x + 2, y + thick * 0.22, len - 4, thick * 0.26);
      g.lineStyle(2, INK).strokeRoundedRect(x, y - thick / 2, len, thick, 4);
      for (let nx = x + 32; nx < x + len - 16; nx += 34) {
        g.lineStyle(3, node).lineBetween(nx, y - thick / 2 - 1, nx, y + thick / 2 + 1);
        g.lineStyle(1.4, 0xd8e38a).lineBetween(nx + 2.5, y - thick / 2 + 2, nx + 2.5, y + thick / 2 - 2);
      }
    }
  };

  const post = this.add.graphics().setDepth(0.8);
  drawBambooLog(post, pulleyX, pulleyY - 14, C.floorY - pulleyY + 18, 18, true);
  drawBambooLog(post, plateX - 20, pulleyY - 6, 102, 16, false);
  // Diagonal bamboo corner brace & vine lashing at the joint.
  post.lineStyle(6, 0x6c7f31).lineBetween(pulleyX - 2, pulleyY + 34, pulleyX - 32, pulleyY - 4);
  post.lineStyle(2, INK).lineBetween(pulleyX - 4, pulleyY + 34, pulleyX - 34, pulleyY - 4);
  post.lineStyle(3, 0x3b5e22).lineBetween(pulleyX - 10, pulleyY - 16, pulleyX + 10, pulleyY + 4)
    .lineBetween(pulleyX + 10, pulleyY - 16, pulleyX - 10, pulleyY + 4);
  // Far bank bamboo anchor post.
  drawBambooLog(post, ravineRightX + 4, C.floorY - 58, 62, 16, true);

  // Spinning spoked bamboo & hardwood pulley wheel.
  const wheel = this.add.container(pulleyX, pulleyY).setDepth(1.2);
  const wheelG = this.add.graphics();
  wheelG.fillStyle(0x9ea84c).fillCircle(0, 0, 18).lineStyle(2.5, INK).strokeCircle(0, 0, 18);
  wheelG.fillStyle(0x63732c).fillCircle(0, 0, 12).lineStyle(1.8, INK).strokeCircle(0, 0, 12);
  wheelG.lineStyle(2.4, 0x354015).lineBetween(-13, 0, 13, 0).lineBetween(0, -13, 0, 13);
  wheelG.fillStyle(0xdbe494).fillCircle(0, 0, 4.5).lineStyle(1.5, INK).strokeCircle(0, 0, 4.5);
  wheel.add(wheelG);

  // Woven bamboo counterweight tray suspended from the pulley.
  const plateBaseY = C.floorY - 28;
  const plate = this.add.container(plateX, plateBaseY).setDepth(1.1);
  const plateG = this.add.graphics();
  drawBambooLog(plateG, -36, 1, 72, 14, false);
  plateG.lineStyle(2.5, 0x4c7c32).lineBetween(-26, -6, 0, -24).lineBetween(26, -6, 0, -24);
  const plateHint = this.add.text(0, 16, 'DROP', { ...style(12, '#3b2412'), backgroundColor: '#fff4d6', padding: { x: 4, y: 1 } }).setOrigin(0.5);
  const placedSack = this.add.image(0, -6, 'carry-sack').setOrigin(0.5, 1).setDisplaySize(39, 48).setVisible(false);
  plate.add([plateG, placedSack, plateHint]);

  // Lashed bamboo drawbridge pivoted at the left ravine bank (starts raised at -82°, lowers to 0° across the pit).
  const bridgePivotX = ravineLeftX + 2;
  const bridgePivotY = C.floorY - 2;
  const bridgeContainer = this.add.container(bridgePivotX, bridgePivotY).setAngle(-82).setDepth(1.0);
  const bridgeG = this.add.graphics();
  drawBambooLog(bridgeG, 0, 0, RAVINE_WIDTH, 14, false);
  for (let px = 6; px < RAVINE_WIDTH - 10; px += 22) {
    bridgeG.fillStyle(px % 44 === 6 ? 0x9aa84c : 0x7e8f38)
      .fillRoundedRect(px, -10, 18, 16, 3)
      .lineStyle(1.8, INK).strokeRoundedRect(px, -10, 18, 16, 3);
  }
  bridgeContainer.add(bridgeG);

  // Green vine ropes ('answer-vine' sprite) connecting counterweight plate -> pulley wheel -> drawbridge tip.
  const makeVineSegment = () => this.add.image(0, 0, 'answer-vine').setOrigin(0.5, 0).setDepth(0.95);
  const ropePlate = makeVineSegment();
  const ropeTop = makeVineSegment();
  const ropeBridge = makeVineSegment();
  const placeVine = (img: Phaser.GameObjects.Image, x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.max(4, Math.hypot(x2 - x1, y2 - y1));
    img.setPosition(x1, y1).setRotation(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
    img.setDisplaySize(img.width * 0.36, len);
  };
  const redrawRopes = () => {
    const rad = Phaser.Math.DegToRad(bridgeContainer.angle);
    const tipX = bridgePivotX + Math.cos(rad) * (RAVINE_WIDTH * 0.72);
    const tipY = bridgePivotY + Math.sin(rad) * (RAVINE_WIDTH * 0.72);
    placeVine(ropePlate, plate.x, pulleyY, plate.x, plate.y - 22);
    placeVine(ropeTop, plate.x, pulleyY, pulleyX, pulleyY);
    placeVine(ropeBridge, pulleyX + 6, pulleyY, tipX, tipY);
  };
  redrawRopes();

  // Invisible wall blocking the ravine until the bridge lowers.
  const wall = this.add.zone(ravineLeftX + 18, 135, 36, 670);
  this.physics.add.existing(wall, true);
  const wallCollider = this.physics.add.collider(this.p, wall);

  // Spawn answer sacks on the left bank (reusing this.foods so all carrying/dropping animations work seamlessly!).
  const spacing = question.answers.length === 2 ? 140 : 112;
  const startX = question.answers.length === 2 ? offset + 165 : offset + 118;
  question.answers.forEach((answer, i) => {
    const x = startX + i * spacing;
    const image = this.add.image(0, 25, 'carry-sack').setOrigin(0.5, 1).setDisplaySize(39, 48);
    const label = this.add.text(0, -28, answer.label, { ...style(17), backgroundColor: '#fff4d6', padding: { x: 5, y: 2 } }).setOrigin(0.5, 1);
    const view = this.add.container(x, C.floorY - 25, [image, label]).setDepth(1);
    this.foods.push({
      id: `${question.id}/${i}`,
      questionId: question.id,
      name: answer.label,
      group: answer.correct ? 'bridge-correct' : 'bridge-wrong',
      explanation: answer.message,
      x,
      view,
      message,
      collected: false,
      pickupBlocked: false
    });
  });

  const encounter: BridgeEncounter = {
    questionId: question.id,
    questionText: question.question,
    explanation,
    plateX,
    done: false,
    message,
    onDeliver: (correct, label, answerMessage) => {
      if (correct) {
        encounter.done = true;
        plateHint.setVisible(false);
        placedSack.setVisible(true);
        wallCollider.destroy();
        wall.destroy();
        this.completeActivity(question.id);
        this.playGateCreak();
        message.setText(`Correct! ${answerMessage} Cross the bridge!`);
        // Counterweight sinks, pulley wheel spins, and drawbridge lowers smoothly across the ravine!
        this.tweens.add({
          targets: plate,
          y: C.floorY - 6,
          duration: 750,
          ease: 'Quad.easeInOut'
        });
        this.tweens.add({
          targets: wheel,
          angle: 260,
          duration: 750,
          ease: 'Quad.easeInOut'
        });
        this.tweens.add({
          targets: bridgeContainer,
          angle: 0,
          duration: 800,
          ease: 'Back.easeOut',
          onUpdate: redrawRopes,
          onComplete: () => {
            redrawRopes();
            this.tone(330, 0);
          }
        });
      } else {
        this.recordMistake(question.id, question.question, explanation);
        this.tone(180, 0);
        message.setText(`"${label}" wasn't right! Try another sack on the pulley plate.`);
        // Counterweight dips slightly and bounces back up to reject the wrong sack.
        this.tweens.add({
          targets: plate,
          y: plateBaseY + 12,
          duration: 140,
          yoyo: true,
          ease: 'Quad.easeOut',
          onUpdate: redrawRopes,
          onComplete: redrawRopes
        });
      }
    }
  };
  this.bridges.push(encounter);
}

export function updateBridge(this: WorldScene) {
  if (!this.carriedFood) return;
  const food = this.carriedFood;
  const bridge = this.bridges.find(
    item => !item.done && item.questionId === food.questionId &&
      Math.abs(this.p.x - item.plateX) < PLATE_DROP_DISTANCE && this.p.y > C.floorY - 105
  );
  if (!bridge) return;
  const correct = food.group === 'bridge-correct';
  if (correct) {
    food.collected = true;
  } else {
    food.view.setVisible(true);
    food.pickupBlocked = Math.abs(this.p.x - food.x) < 28;
  }
  this.carriedFood = undefined;
  bridge.onDeliver(correct, food.name, food.explanation);
}
