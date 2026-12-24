import Phaser from 'phaser';
import { WorldScene } from './game/scenes/WorldScene';

const BASE_HEIGHT = 540;
const viewportWidth = () => {
  const w = window.innerWidth, h = window.innerHeight || 1;
  // In landscape (especially wide mobile screens), match the viewport aspect ratio so there are no side bars.
  return w > h ? Math.max(960, Math.min(1600, Math.round(BASE_HEIGHT * w / h))) : 960;
};

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'g',
  width: viewportWidth(),
  height: BASE_HEIGHT,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade' },
  scene: WorldScene
});
(window as any).game = game;

const syncSize = () => {
  const nextWidth = viewportWidth();
  if (game.scale.width !== nextWidth) game.scale.resize(nextWidth, BASE_HEIGHT);
};
window.addEventListener('resize', syncSize);
window.addEventListener('orientationchange', () => setTimeout(syncSize, 150));
