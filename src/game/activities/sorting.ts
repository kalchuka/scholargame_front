import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import { t } from '../i18n';
import type { SortingQuestion } from '../systems/questionPlan';
import type { SectionHeader } from './questions';
import type { WorldScene } from '../scenes/WorldScene';

const CHEST_SIZE = 100;
const CHEST_OPEN_DISTANCE = 40;
const CHEST_DROP_DISTANCE = 32;
const PICKUP_DISTANCE = 46;

export type Food = {
  id: string; questionId: string; name: string; group: string; explanation: string;
  x: number; view: Phaser.GameObjects.Container; message: SectionHeader;
  collected: boolean; pickupBlocked: boolean;
};
export type Chest = { questionId: string; x: number; label: string; sprite: Phaser.GameObjects.Sprite };

export function createSorting(this: WorldScene, question: SortingQuestion, index: number) {
  const offset = index * 960;
  const message = this.questionHeader(question.question, index, t('hintSorting'));
  question.items.forEach((food, i) => {
    const x = offset + 180 + i * 130;
    const image = this.add.image(0, 25, 'carry-sack').setOrigin(0.5, 1).setDisplaySize(39, 48);
    const label = this.add.text(0, -28, food.label, { ...style(18), backgroundColor: '#fff4d6' }).setOrigin(0.5, 1);
    const view = this.add.container(x, C.floorY - 25, [image, label]);
    this.foods.push({ id: `${question.id}/${food.id}`, questionId: question.id, name: food.label,
      group: food.category, explanation: food.explanation, x, view, message, collected: false, pickupBlocked: false });
  });
  question.categories.forEach((label, i) => {
    const x = offset + 570 + i * 210;
    const sprite = this.add.sprite(x, C.floorY - 652 * CHEST_SIZE / 704, 'sorting-chest', 0)
      .setOrigin(0.5, 0).setDisplaySize(CHEST_SIZE, CHEST_SIZE).setDepth(1);
    this.chests.push({ questionId: question.id, x, label, sprite });
    this.add.text(x, C.floorY - CHEST_SIZE - 5, label,
      { ...style(19, '#ffffff'), backgroundColor: '#433321', padding: { x: 7, y: 3 } }).setOrigin(0.5);
  });
}

export function findNearbyFood(this: WorldScene): Food | undefined {
  if (this.p.y <= C.floorY - 115) return undefined;
  let closest: Food | undefined;
  let bestDist = PICKUP_DISTANCE;
  for (const food of this.foods) {
    if (food.collected) continue;
    const dist = Math.abs(this.p.x - food.x);
    if (dist < bestDist) {
      bestDist = dist;
      closest = food;
    }
  }
  return closest;
}

export function pickFood(this: WorldScene) {
  if (this.carriedFood) return;
  const food = this.findNearbyFood();
  if (!food) return;
  this.carriedFood = food;
  food.pickupBlocked = false;
  food.view.setVisible(false);
  food.message.setText(t('carryingItem', { item: food.name }));
  if (this.carrySound) {
    if (this.carrySound.isPlaying) this.carrySound.stop();
    if (!this.carrySound.play()) throw new Error('Could not start the bag lifting sound');
  }
}

export function dropFood(this: WorldScene) {
  if (!this.carriedFood) return;
  const food = this.carriedFood;
  food.x = this.p.x;
  food.pickupBlocked = false;
  food.view.setPosition(food.x, C.floorY - 25).setVisible(true);
  food.message.setText(t('droppedItem', { item: food.name }));
  this.carriedFood = undefined;
}

export function updateSorting(this: WorldScene) {
  for (const chest of this.chests) {
    const near = Math.abs(this.p.x - chest.x) < CHEST_OPEN_DISTANCE && this.p.y > C.floorY - 105;
    const frame = near ? 1 : 0;
    if (String(chest.sprite.frame.name) !== String(frame)) chest.sprite.setFrame(frame);
  }
  if (!this.carriedFood) return;
  const food = this.carriedFood;
  food.message.setText(t('carryingItem', { item: food.name }));
  const chest = this.chests.find(item => item.questionId === food.questionId &&
    Math.abs(this.p.x - item.x) < CHEST_DROP_DISTANCE && this.p.y > C.floorY - 105);
  if (!chest) return;
  if (food.group === chest.label) {
    food.collected = true;
    this.completeActivity(food.id);
    food.message.setText(`${t('correctPrefix')} ${food.explanation}`);
  } else {
    food.view.setVisible(true);
    food.pickupBlocked = false;
    this.recordMistake(food.id, `Which chest should ${food.name} go in?`, food.explanation);
    food.message.setText(t('wrongChest', { item: food.name }));
    this.tone(180, 0);
  }
  this.carriedFood = undefined;
}
