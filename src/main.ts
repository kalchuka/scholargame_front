import Phaser from 'phaser';
import { WorldScene } from './game/scenes/WorldScene';

const BASE_HEIGHT = 540;
const isMobileDevice = () =>
  window.matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0;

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

const rotateOverlay = document.getElementById('rotate-overlay');
let pausedForPortrait = false;

const tryLockLandscape = () => {
  if (!isMobileDevice()) return;
  const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
  orientation?.lock?.('landscape').catch(() => {});
};

const syncOrientationAndSize = () => {
  const portraitOnMobile = isMobileDevice() && window.innerHeight > window.innerWidth;
  rotateOverlay?.classList.toggle('visible', portraitOnMobile);
  if (portraitOnMobile) {
    if (!pausedForPortrait) {
      for (const scene of game.scene.getScenes(true)) game.scene.pause(scene.scene.key);
      pausedForPortrait = true;
    }
    return;
  }
  if (pausedForPortrait) {
    for (const scene of game.scene.getScenes(false)) {
      if (game.scene.isPaused(scene.scene.key)) game.scene.resume(scene.scene.key);
    }
    pausedForPortrait = false;
  }
  const nextWidth = viewportWidth();
  if (game.scale.width !== nextWidth) game.scale.resize(nextWidth, BASE_HEIGHT);
};

window.addEventListener('resize', syncOrientationAndSize);
window.addEventListener('orientationchange', () => setTimeout(syncOrientationAndSize, 150));
window.addEventListener('pointerdown', tryLockLandscape, { passive: true });
syncOrientationAndSize();
