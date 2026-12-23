import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { style } from '../ui/style';
import type { SortingQuestion } from '../systems/questionPlan';
import type { WorldScene } from '../scenes/WorldScene';

const CHEST_SIZE = 100;
const CHEST_OPEN_DISTANCE = 40;
const CHEST_DROP_DISTANCE = 32;

export type Food = {
  id: string; questionId: string; name: string; group: string; explanation: string;
  x: number; view: Phaser.GameObjects.Container; message: Phaser.GameObjects.Text;
  collected: boolean; pickupBlocked: boolean;
};
export type Chest = { questionId: string; x: number; label: string; sprite: Phaser.GameObjects.Sprite };

export function createSorting(this: WorldScene, question: SortingQuestion, index: number) {
  const offset = index * 960;
  this.questionHeader(question.question, index);
  this.add.text(offset + 480, 115, 'Walk over sacks to pick them up. Press F / DROP to put one down.',
    { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
  const message = this.add.text(offset + 480, 165, '', { ...style(19), backgroundColor: '#fff4d6',
    padding: { x: 8, y: 5 }, wordWrap: { width: 720 } }).setOrigin(0.5);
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

export function dropFood(this: WorldScene) {
  if (!this.carriedFood) return;
  const food = this.carriedFood;
  food.x = this.p.x;
  food.pickupBlocked = true;
  food.view.setPosition(food.x, C.floorY - 25).setVisible(true);
  food.message.setText(`Dropped ${food.name}. Move away and return to pick it up.`);
  this.carriedFood = undefined;
}

export function updateSorting(this: WorldScene) {
  for (const chest of this.chests) {
    const near = Math.abs(this.p.x - chest.x) < CHEST_OPEN_DISTANCE && this.p.y > C.floorY - 105;
    const frame = near ? 1 : 0;
    if (String(chest.sprite.frame.name) !== String(frame)) chest.sprite.setFrame(frame);
  }
  for (const food of this.foods) {
    if (food.pickupBlocked && Math.abs(this.p.x - food.x) >= 28) food.pickupBlocked = false;
  }
  if (!this.carriedFood && !this.foods.some(food => food.pickupBlocked)) {
    this.carriedFood = this.foods.find(food => !food.collected && !food.pickupBlocked &&
      Math.abs(this.p.x - food.x) < 28 && this.p.y > C.floorY - 105);
    if (this.carriedFood) this.carriedFood.view.setVisible(false);
  }
  if (!this.carriedFood) return;
  const food = this.carriedFood;
  food.message.setText(`Carrying: ${food.name}`);
  const chest = this.chests.find(item => item.questionId === food.questionId &&
    Math.abs(this.p.x - item.x) < CHEST_DROP_DISTANCE && this.p.y > C.floorY - 105);
  if (!chest) return;
  if (food.group === chest.label) {
    food.collected = true;
    this.completeActivity(food.id);
    food.message.setText(`Correct! ${food.explanation}`);
  } else {
    food.view.setVisible(true);
    food.pickupBlocked = Math.abs(this.p.x - food.x) < 28;
    this.recordMistake(food.id, `Which chest should ${food.name} go in?`, food.explanation);
    food.message.setText(`${food.name} does not belong in this chest. Pick it up again!`);
    this.tone(180, 0);
  }
  this.carriedFood = undefined;
}
