import Phaser from 'phaser';
import { WorldScene } from './game/scenes/WorldScene';
import { mountAppPages } from './ui/pages';
import type { LaunchPayload } from './ui/pages';
import { loadLevelQuestions } from './game/content/registry';
import { pickQuestionsForRun } from './game/systems/progress';
import { getLanguage, t } from './game/i18n';
import { getWorld } from './game/worlds/registry';
import { getCharacter } from './game/player/characters/registry';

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
const loadingOverlay = document.getElementById('loading-overlay');
const loadingHero = document.getElementById('loading-hero');
const loadingWorld = document.getElementById('loading-world');
const loadingFill = document.getElementById('loading-fill');
const loadingLabel = document.getElementById('loading-label');
let loadingHideTimer: number | null = null;
let pausedForPortrait = false;

function showLoading(worldId: string, characterId: string) {
  if (loadingHideTimer !== null) {
    window.clearTimeout(loadingHideTimer);
    loadingHideTimer = null;
  }
  const world = getWorld(worldId);
  const character = getCharacter(characterId);
  if (loadingHero) loadingHero.style.backgroundImage = `url('${character.sprites.idle}')`;
  if (loadingWorld) loadingWorld.textContent = t(world.nameKey);
  setLoadingProgress(0.06);
  loadingOverlay?.classList.remove('hidden', 'fading');
}

function setLoadingProgress(progress: number) {
  const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
  if (loadingFill) loadingFill.style.width = `${pct}%`;
  if (loadingLabel) loadingLabel.textContent = `${t('loadingQuestions')} ${pct}%`;
}

function hideLoading() {
  if (!loadingOverlay || loadingOverlay.classList.contains('hidden')) return;
  setLoadingProgress(1);
  loadingOverlay.classList.add('fading');
  loadingHideTimer = window.setTimeout(() => {
    loadingOverlay.classList.add('hidden');
    loadingOverlay.classList.remove('fading');
    loadingHideTimer = null;
  }, 280);
}

const pages = mountAppPages(async (payload: LaunchPayload) => {
  await launchWorld(payload);
});

function exitToMenu() {
  hideLoading();
  if (game) {
    game.destroy(true);
    game = null;
    (window as any).game = null;
  }
  pausedForPortrait = false;
  pages.showStart();
}

async function launchWorld(payload: LaunchPayload) {
  requestMobileFullscreen();
  showLoading(payload.worldId, payload.characterId);
  const pool = await loadLevelQuestions(payload.subjectId, payload.level, getLanguage());
  const sampledQuestions = pickQuestionsForRun(payload.subjectId, payload.level, pool, payload.questionCount);
  setLoadingProgress(0.12);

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
    onLoadProgress: (value: number) => setLoadingProgress(0.12 + value * 0.86),
    onWorldReady: hideLoading,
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

const requestMobileFullscreen = () => {
  if (!isMobileDevice()) return;
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
  };
  const root = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  const isFullscreen = Boolean(document.fullscreenElement || doc.webkitFullscreenElement);
  if (!isFullscreen) {
    try {
      const req = root.requestFullscreen
        ? root.requestFullscreen({ navigationUI: 'hide' })
        : root.webkitRequestFullscreen?.();
      if (req && typeof (req as Promise<void>).then === 'function') {
        (req as Promise<void>).then(() => tryLockLandscape()).catch(() => tryLockLandscape());
      } else {
        tryLockLandscape();
      }
    } catch {
      tryLockLandscape();
    }
  } else {
    tryLockLandscape();
  }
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
document.addEventListener('fullscreenchange', () => setTimeout(syncOrientationAndSize, 80));
window.addEventListener('pointerdown', requestMobileFullscreen, { passive: true });
window.addEventListener('touchstart', requestMobileFullscreen, { passive: true });
requestMobileFullscreen();
syncOrientationAndSize();
