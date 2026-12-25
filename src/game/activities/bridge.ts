import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import type { ChoiceQuestion } from '../systems/questionPlan';
import type { SectionHeader } from './questions';
import type { WorldScene } from '../scenes/WorldScene';

const PLATE_DROP_DISTANCE = 44;
const RAVINE_LEFT = 532;
const RAVINE_WIDTH = 342; // Too wide to jump across without hoisting the bamboo platform!
const HOIST_TRAVEL = 72;  // Exact 1:1 counterweight drop === bamboo platform lift.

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
    'Press F / PICK near the right answer sack, then carry it onto the bamboo tray!'
  );
  const explanation = question.answers.find(a => a.correct)!.message;

  const ravineLeftX = offset + RAVINE_LEFT;
  const ravineRightX = ravineLeftX + RAVINE_WIDTH;
  const bridgeCenterX = ravineLeftX + RAVINE_WIDTH / 2;
  const towerX = offset + 434;
  const towerBottomY = C.floorY + 12;
  // Exact wooden pulley wheel centers measured from bamboo-pulley.png (420x520 @ 0.5) & bamboo-beam-pulley.png (520x209 @ 304x122).
  const leftWheelX = (towerX - 105) + 0.8107 * 210;
  const wheelY = (towerBottomY - 260) + 0.2577 * 260;
  const rightWheelX = bridgeCenterX;
  // Center the counterweight tray directly under the left pulley wheel's left rim groove for a plumb vertical rope.
  const plateX = Math.round(leftWheelX - 16);
  const pitCenterY = C.floorY + 34;
  const pitDisplayW = 540;
  const pitDisplayH = 148;

  // Painterly Nano Banana square-walled jungle pit cutting cleanly through the walk path.
  this.add.image(bridgeCenterX, pitCenterY, 'jungle-pit')
    .setDisplaySize(pitDisplayW, pitDisplayH).setDepth(0.35);

  // Realistic bundled bamboo pulley tower on the left bank.
  const tower = this.add.image(towerX, towerBottomY, 'bamboo-pulley')
    .setOrigin(0.5, 1).setScale(0.5).setDepth(0.85);

  // Matching Nano Banana bamboo overhead hoist beam & carved wooden guide pulley centered above the pit.
  // Origin (0.8635, 0.823) pins the hanging wooden pulley wheel directly at (rightWheelX, wheelY).
  const overheadBeam = this.add.image(rightWheelX, wheelY, 'bamboo-beam-pulley')
    .setOrigin(0.8635, 0.823).setDisplaySize(304, 122).setDepth(0.93);

  // Lashed bamboo counterweight tray starting HIGH UP so dropping the heavy sack pulls it DOWN 72 px.
  const plateBaseY = C.floorY - 6 - HOIST_TRAVEL;
  const plate = this.add.container(plateX, plateBaseY).setDepth(1.1);
  const trayImg = this.add.image(0, 0, 'bamboo-tray').setScale(0.42);
  const plateHint = this.add.text(0, 22, 'DROP', { ...style(12, '#3b2412'), backgroundColor: '#fff4d6', padding: { x: 4, y: 1 } }).setOrigin(0.5);
  const placedSack = this.add.image(0, -4, 'carry-sack').setOrigin(0.5, 1).setDisplaySize(39, 48).setVisible(false);
  plate.add([trayImg, placedSack, plateHint]);

  // Horizontal lashed bamboo platform starting SUNK INSIDE the square pit; hoists UP 72 px in 1:1 lockstep.
  const bridgeRaisedY = C.floorY + 2;
  const bridgeSunkY = bridgeRaisedY + HOIST_TRAVEL;
  const bridgePlatform = this.add.container(bridgeCenterX, bridgeSunkY).setDepth(0.96);
  const bridgeImg = this.add.image(0, 0, 'bamboo-bridge')
    .setOrigin(0.5, 0.5).setDisplaySize(RAVINE_WIDTH - 10, 56);
  bridgePlatform.add(bridgeImg);

  // Clip the sunken bamboo platform cleanly inside the square pit shaft until it rises flush with the path.
  const pitMaskShape = this.make.graphics({ x: 0, y: 0 });
  pitMaskShape.fillStyle(0xffffff).fillRect(bridgeCenterX - 170, pitCenterY - 120, 340, 178);
  const pitMask = pitMaskShape.createGeometryMask();
  bridgePlatform.setMask(pitMask);

  // Foreground bottom rim of the Nano Banana pit so the sunken bamboo platform visibly sits INSIDE the hole.
  this.add.image(bridgeCenterX, pitCenterY, 'jungle-pit-front')
    .setDisplaySize(pitDisplayW, pitDisplayH).setDepth(1.05);

  // Plain braided hemp ropes ('plain-rope') tucked into the wooden pulley wheel grooves (depth 0.84 sits inside the wheel flanges).
  const makeRopeSegment = (depth = 0.84) => this.add.image(0, 0, 'plain-rope').setOrigin(0.5, 0).setDepth(depth);
  const ropePlate = makeRopeSegment(0.84);
  const ropeTop = makeRopeSegment(0.84);
  const ropeHoist = makeRopeSegment(0.84);
  const ropeBridleL = makeRopeSegment(0.94);
  const ropeBridleR = makeRopeSegment(0.94);

  const placeRope = (img: Phaser.GameObjects.Image, x1: number, y1: number, x2: number, y2: number, thickness = 7) => {
    const len = Math.max(4, Math.hypot(x2 - x1, y2 - y1));
    img.setPosition(x1, y1).setRotation(Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
    img.setDisplaySize(thickness, len);
  };

  const redrawRopes = () => {
    const hoistX = rightWheelX + 15;
    const bridleKnotY = bridgePlatform.y - 46;
    const deckAttachY = bridgePlatform.y - 12;
    // Left vertical drop from left wheel's outer groove straight down to the counterweight tray
    placeRope(ropePlate, plateX, wheelY - 8, plate.x, plate.y - 6, 6.5);
    // Horizontal span running cleanly along the top grooves of both wooden pulley wheels
    placeRope(ropeTop, leftWheelX - 6, wheelY - 17, rightWheelX + 6, wheelY - 17, 6);
    // Right vertical hoist from right wheel's outer groove straight down to the V-bridle knot
    placeRope(ropeHoist, hoistX, wheelY - 8, hoistX, bridleKnotY, 6.5);
    placeRope(ropeBridleL, hoistX, bridleKnotY, bridgeCenterX - 96, deckAttachY, 5.5);
    placeRope(ropeBridleR, hoistX, bridleKnotY, bridgeCenterX + 96, deckAttachY, 5.5);
  };
  redrawRopes();

  // Invisible full-height barrier blocking the wide pit until the bamboo platform rises flush.
  const wall = this.add.zone(ravineLeftX + 18, 135, 44, 670);
  this.physics.add.existing(wall, true);
  const wallCollider = this.physics.add.collider(this.p, wall);

  // Spawn answer sacks on the left bank (reusing this.foods so carrying/dropping animations work seamlessly).
  const spacing = question.answers.length === 2 ? 128 : 100;
  const startX = question.answers.length === 2 ? offset + 135 : offset + 96;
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
        this.completeActivity(question.id);
        this.tone(440, 0);
        this.playGateCreak();
        message.setText(`Correct! ${answerMessage} Cross the bridge!`);

        // Subtle wooden creak sway on the bamboo tower & overhead beam as the counterweight descends.
        this.tweens.add({ targets: [tower, overheadBeam], angle: 1.2, duration: 240, yoyo: true, ease: 'Sine.easeInOut' });

        // Exact 1:1 counterweight hoist: tray drops DOWN 72 px while the bamboo platform rises UP 72 px.
        this.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 780,
          ease: 'Cubic.easeInOut',
          onUpdate: tween => {
            const t = tween.getValue() ?? 0;
            plate.y = plateBaseY + t * HOIST_TRAVEL;
            bridgePlatform.y = bridgeSunkY - t * HOIST_TRAVEL;
            redrawRopes();
          },
          onComplete: () => {
            plate.y = plateBaseY + HOIST_TRAVEL;
            bridgePlatform.y = bridgeRaisedY;
            redrawRopes();
            bridgePlatform.clearMask(true);
            pitMaskShape.destroy();
            wallCollider.destroy();
            wall.destroy();
            this.tone(240, 0);

            // Small dust puffs at both pit ledges as the hoisted bamboo bridge locks flush.
            for (const edgeX of [ravineLeftX + 12, ravineRightX - 12]) {
              for (let d = 0; d < 4; d++) {
                const dust = this.add.circle(edgeX + Phaser.Math.Between(-12, 12), C.floorY + 2, Phaser.Math.Between(3, 5), 0xb89b72, 0.85).setDepth(1.5);
                this.tweens.add({
                  targets: dust,
                  x: dust.x + Phaser.Math.Between(-18, 18),
                  y: C.floorY - Phaser.Math.Between(12, 28),
                  alpha: 0,
                  duration: Phaser.Math.Between(280, 420),
                  ease: 'Quad.easeOut',
                  onComplete: () => dust.destroy()
                });
              }
            }
          }
        });
      } else {
        this.recordMistake(question.id, question.question, explanation);
        this.tone(180, 0);
        message.setText(`"${label}" wasn't right! The platform barely budged — try another sack.`);
        // 1:1 linked tug: tray dips down 14 px and sunken platform nudges up 14 px, then both rebound.
        this.tweens.addCounter({
          from: 0,
          to: Math.PI,
          duration: 300,
          ease: 'Sine.easeInOut',
          onUpdate: tween => {
            const delta = Math.sin(tween.getValue() ?? 0) * 14;
            plate.y = plateBaseY + delta;
            bridgePlatform.y = bridgeSunkY - delta;
            redrawRopes();
          },
          onComplete: () => {
            plate.y = plateBaseY;
            bridgePlatform.y = bridgeSunkY;
            redrawRopes();
          }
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
      Math.abs(this.p.x - item.plateX) < PLATE_DROP_DISTANCE && this.p.y > C.floorY - 140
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
