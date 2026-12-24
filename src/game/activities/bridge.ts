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

  // Jungle ravine cutting across the dirt walk path.
  const chasm = this.add.graphics().setDepth(0.35);
  chasm.fillStyle(0x162118).fillRect(ravineLeftX, C.floorY - 8, RAVINE_WIDTH, 82);
  chasm.fillStyle(0x223326).fillRect(ravineLeftX + 12, C.floorY - 2, RAVINE_WIDTH - 24, 76);
  chasm.fillStyle(0x2f4837, 0.55).fillRect(ravineLeftX + 26, C.floorY + 14, RAVINE_WIDTH - 52, 56);
  // Rocky cliff banks & moss ledges on left and right edges of the ravine.
  for (const edgeX of [ravineLeftX, ravineRightX]) {
    const dir = edgeX === ravineLeftX ? -1 : 1;
    chasm.fillStyle(0x5c422c).fillRoundedRect(edgeX + (dir < 0 ? -18 : -4), C.floorY - 10, 22, 84, 5)
      .lineStyle(2, INK).strokeRoundedRect(edgeX + (dir < 0 ? -18 : -4), C.floorY - 10, 22, 84, 5);
    chasm.fillStyle(0x588a3a).fillEllipse(edgeX + dir * 4, C.floorY - 9, 24, 9);
  }

  // Sturdy timber pulley post standing on the near bank.
  const post = this.add.graphics().setDepth(0.8);
  post.fillStyle(0x6b4326).fillRect(pulleyX - 8, pulleyY - 16, 16, C.floorY - pulleyY + 18)
    .lineStyle(2, INK).strokeRect(pulleyX - 8, pulleyY - 16, 16, C.floorY - pulleyY + 18);
  // Horizontal top beam holding the pulley wheel out over the plate & ravine.
  post.fillStyle(0x7c502e).fillRoundedRect(plateX - 18, pulleyY - 14, 96, 16, 3)
    .lineStyle(2, INK).strokeRoundedRect(plateX - 18, pulleyY - 14, 96, 16, 3);
  // Far bank anchor post.
  post.fillStyle(0x6b4326).fillRect(ravineRightX - 4, C.floorY - 56, 14, 58)
    .lineStyle(2, INK).strokeRect(ravineRightX - 4, C.floorY - 56, 14, 58);

  // Spinning wooden pulley wheel.
  const wheel = this.add.container(pulleyX, pulleyY).setDepth(1.2);
  const wheelG = this.add.graphics();
  wheelG.fillStyle(0x8e5c34).fillCircle(0, 0, 17).lineStyle(2.5, INK).strokeCircle(0, 0, 17);
  wheelG.lineStyle(2, 0x3b2412).lineBetween(-14, 0, 14, 0).lineBetween(0, -14, 0, 14);
  wheelG.fillStyle(0xd2ab78).fillCircle(0, 0, 5).lineStyle(1.5, INK).strokeCircle(0, 0, 5);
  wheel.add(wheelG);

  // Wooden counterweight plate suspended from the pulley.
  const plateBaseY = C.floorY - 28;
  const plate = this.add.container(plateX, plateBaseY).setDepth(1.1);
  const plateG = this.add.graphics();
  plateG.fillStyle(0x8b5a34).fillRoundedRect(-36, -6, 72, 14, 4)
    .lineStyle(2.5, INK).strokeRoundedRect(-36, -6, 72, 14, 4);
  plateG.lineStyle(2.5, 0xc49b61).lineBetween(-26, -6, 0, -24).lineBetween(26, -6, 0, -24);
  const plateHint = this.add.text(0, 16, 'DROP', { ...style(12, '#3b2412'), backgroundColor: '#fff4d6', padding: { x: 4, y: 1 } }).setOrigin(0.5);
  const placedSack = this.add.image(0, -6, 'carry-sack').setOrigin(0.5, 1).setDisplaySize(39, 48).setVisible(false);
  plate.add([plateG, placedSack, plateHint]);

  // Wooden drawbridge pivoted at the left ravine bank (starts raised at -82°, lowers to 0° across the chasm).
  const bridgePivotX = ravineLeftX + 2;
  const bridgePivotY = C.floorY - 2;
  const bridgeContainer = this.add.container(bridgePivotX, bridgePivotY).setAngle(-82).setDepth(1.0);
  const bridgeG = this.add.graphics();
  // Two longitudinal log rails + lashed wooden deck planks.
  bridgeG.fillStyle(0x633d22).fillRoundedRect(0, -7, RAVINE_WIDTH, 14, 4)
    .lineStyle(2, INK).strokeRoundedRect(0, -7, RAVINE_WIDTH, 14, 4);
  for (let px = 6; px < RAVINE_WIDTH - 10; px += 22) {
    bridgeG.fillStyle(px % 44 === 6 ? 0x93633b : 0x825430)
      .fillRoundedRect(px, -10, 18, 16, 2)
      .lineStyle(1.8, INK).strokeRoundedRect(px, -10, 18, 16, 2);
  }
  bridgeContainer.add(bridgeG);

  // Dynamic taut ropes connecting counterweight plate -> pulley wheel -> drawbridge tip.
  const ropes = this.add.graphics().setDepth(0.95);
  const redrawRopes = () => {
    ropes.clear();
    const rad = Phaser.Math.DegToRad(bridgeContainer.angle);
    const tipX = bridgePivotX + Math.cos(rad) * (RAVINE_WIDTH * 0.72);
    const tipY = bridgePivotY + Math.sin(rad) * (RAVINE_WIDTH * 0.72);
    ropes.lineStyle(4, 0x4b321b);
    ropes.lineBetween(plate.x, plate.y - 24, plate.x, pulleyY);
    ropes.lineBetween(plate.x, pulleyY, pulleyX, pulleyY);
    ropes.lineBetween(pulleyX + 6, pulleyY, tipX, tipY);
    ropes.lineStyle(1.8, 0xc8a368);
    ropes.lineBetween(plate.x, plate.y - 24, plate.x, pulleyY);
    ropes.lineBetween(plate.x, pulleyY, pulleyX, pulleyY);
    ropes.lineBetween(pulleyX + 6, pulleyY, tipX, tipY);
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
