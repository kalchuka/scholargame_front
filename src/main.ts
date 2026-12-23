import Phaser from 'phaser';
import { WorldScene } from './game/scenes/WorldScene';

(window as any).game = new Phaser.Game({ type: Phaser.AUTO, parent: 'g', width: 960, height: 540,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade' },
  scene: WorldScene });
