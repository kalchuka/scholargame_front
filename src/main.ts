import Phaser from 'phaser';
import { WorldScene } from './game/scenes/WorldScene';
import { mountAppPages } from './ui/pages';
import type { LaunchPayload } from './ui/pages';
import { loadLevelQuestions } from './game/content/registry';
import { pickQuestionsForRun } from './game/systems/progress';
import { getLanguage } from './game/i18n';

const BASE_HEIGHT = 540;
const isMobileDevice = () =>
  window.matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  navigator.maxTouchPoints > 0;

const viewportWidth = () => {
  const w = window.innerWidth, h = window.innerHeight || 1;
  return w > h ? Math.max(960, Math.min(1600, Math.round(BASE_HEIGHT * w / h))) : 960;
};

let game: Phaser.Game | null = null;
const rotateOverlay = document.getElementById('rotate-overlay');
let pausedForPortrait = false;

const pages = mountAppPages(async (payload: LaunchPayload) => {
  await launchWorld(payload);
});

function exitToMenu() {
  if (game) {
    game.destroy(true);
    game = null;
    (window as any).game = null;
  }
  pausedForPortrait = false;
  pages.showStart();
}

async function launchWorld(payload: LaunchPayload) {
  const pool = await loadLevelQuestions(payload.subjectId, payload.level, getLanguage());
  const sampledQuestions = pickQuestionsForRun(payload.subjectId, payload.level, pool, payload.questionCount);

  if (game) {
    game.destroy(true);
    game = null;
  }
  pages.showGame();
  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'g',
    width: viewportWidth(),
    height: BASE_HEIGHT,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    physics: { default: 'arcade' },
    scene: []
  });
  (window as any).game = game;
  game.scene.add('WorldScene', WorldScene, true, {
    worldId: payload.worldId,
    characterId: payload.characterId,
    subjectId: payload.subjectId,
    level: payload.level,
    questions: sampledQuestions,
    poolSize: pool.length,
    onExitToMenu: exitToMenu,
    onRestartRun: () => { void launchWorld(payload); }
  });
  syncOrientationAndSize();
}

const tryLockLandscape = () => {
  if (!isMobileDevice()) return;
  const orientation = screen.orientation as ScreenOrientation & { lock?: (mode: string) => Promise<void> };
  orientation?.lock?.('landscape').catch(() => {});
};

const syncOrientationAndSize = () => {
  const portraitOnMobile = isMobileDevice() && window.innerHeight > window.innerWidth;
  rotateOverlay?.classList.toggle('visible', portraitOnMobile);
  if (!game) return;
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
