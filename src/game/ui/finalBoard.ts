import Phaser from 'phaser';
import { style } from './style';
import { t } from '../i18n';
import { recordRunProgress } from '../systems/progress';
import { formatDuration } from '../systems/scoring';
import type { WorldScene } from '../scenes/WorldScene';

export type FinalBoardController = {
  sync: (playerX: number) => void;
  destroy: () => void;
};

export function createFinalBoard(scene: WorldScene, endSection: number): FinalBoardController {
  const sectionStartX = endSection * 960;
  const endX = sectionStartX + 480;
  // Fixed in world space at the center of the final screen, layered BEHIND the character (depth 2).
  const board = scene.add.container(endX, 240)
    .setDepth(1.2).setVisible(false);

  const plaque = scene.add.image(0, 0, 'hud-square-board').setDisplaySize(412, 392);
  const coinGlow = scene.add.image(0, -48, 'reward-glow')
    .setDisplaySize(220, 96).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);

  const title = scene.add.text(0, -122, '', {
    ...style(25, '#3b2412'), wordWrap: { width: 316 }, align: 'center'
  }).setOrigin(0.5);

  const subtitle = scene.add.text(0, -78, '', {
    ...style(14, '#6b4726'), wordWrap: { width: 306 }, align: 'center'
  }).setOrigin(0.5);

  const boardCoin = scene.add.image(-104, -30, 'gold-coin').setDisplaySize(30, 30).setVisible(false);
  const coinCounter = scene.add.text(-82, -30, '', {
    ...style(18, '#7a4b11')
  }).setOrigin(0, 0.5).setVisible(false);

  const statsText = scene.add.text(0, 30, '', {
    ...style(16, '#3b2412'), lineSpacing: 8, align: 'center', wordWrap: { width: 310 }
  }).setOrigin(0.5);

  const makeButton = (x: number, w: number, labelText: string, baseFill: number, hoverFill: number, onClick: () => void) => {
    const bg = scene.add.graphics();
    const draw = (fill: number) => {
      bg.clear();
      bg.fillStyle(fill).fillRoundedRect(-w / 2, -20, w, 40, 10);
      bg.lineStyle(3, 0x2c1b0e).strokeRoundedRect(-w / 2, -20, w, 40, 10);
    };
    draw(baseFill);
    const label = scene.add.text(0, 0, labelText, style(15, '#fff7e6')).setOrigin(0.5);
    const hit = scene.add.zone(0, 0, w, 40).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => draw(hoverFill));
    hit.on('pointerout', () => draw(baseFill));
    hit.on('pointerup', onClick);
    return scene.add.container(x, 122, [bg, label, hit]);
  };

  const newGameBtn = makeButton(-78, 146, t('startNewGame'), 0x2e6f3e, 0x3a874d, () => scene.restartRun());
  const menuBtn = makeButton(78, 146, t('mainMenu'), 0x6b4523, 0x82562d, () => scene.exitToMenu());

  board.add([plaque, coinGlow, title, subtitle, boardCoin, coinCounter, statsText, newGameBtn, menuBtn]);

  let visible = false;
  let activeTimers: Phaser.Time.TimerEvent[] = [];
  let activeCoins: Phaser.GameObjects.Image[] = [];

  const clearAnimations = () => {
    for (const timer of activeTimers) timer.remove(false);
    activeTimers = [];
    for (const coin of activeCoins) {
      scene.tweens.killTweensOf(coin);
      coin.destroy();
    }
    activeCoins = [];
    scene.tweens.killTweensOf(board);
    scene.tweens.killTweensOf(boardCoin);
    scene.tweens.killTweensOf(coinGlow);
    coinGlow.setAlpha(0);
  };

  const formatPoints = (val: number) => (Number.isInteger(val) ? `${val}` : val.toFixed(1));

  const launchCoinCountAnimation = (targetCoins: number, targetPoints: number) => {
    const steps = Math.max(1, Math.min(18, Math.max(targetCoins, Math.round(targetPoints))));
    const baseCoinScale = 30 / boardCoin.width;
    boardCoin.setVisible(true).setScale(baseCoinScale);
    coinCounter.setVisible(true).setText(`${t('hudCoins')}: 0  |  ${t('hudPoints')}: 0`);

    for (let i = 0; i < steps; i++) {
      const step = i + 1;
      const timer = scene.time.delayedCall(180 + i * 80, () => {
        if (!visible) return;
        const camera = scene.cameras.main;
        const startX = camera.scrollX + scene.scoreHud.x + scene.scoreCoin.x;
        const startY = camera.scrollY + scene.scoreHud.y + scene.scoreCoin.y;
        const destX = board.x + boardCoin.x;
        const destY = board.y + boardCoin.y;
        const flyCoin = scene.add.image(startX, startY, 'gold-coin')
          .setDisplaySize(28, 28).setDepth(1.8);
        activeCoins.push(flyCoin);
        const flyBaseScale = flyCoin.scaleX;

        scene.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 300,
          ease: 'Cubic.easeInOut',
          onUpdate: tween => {
            if (!flyCoin.active) return;
            const p = tween.getValue() ?? 0;
            const arcX = Math.sin(p * Math.PI) * 34;
            const arcY = -Math.sin(p * Math.PI) * 28;
            flyCoin.setPosition(
              Phaser.Math.Linear(startX, destX, p) + arcX,
              Phaser.Math.Linear(startY, destY, p) + arcY
            );
            const spin = Math.cos(p * Math.PI * 4);
            flyCoin.setScale(flyBaseScale * (0.35 + 0.65 * Math.abs(spin)), flyBaseScale);
          },
          onComplete: () => {
            if (flyCoin.active) flyCoin.destroy();
            if (!visible) return;
            const progress = step / steps;
            const shownCoins = step === steps ? targetCoins : Math.round(targetCoins * progress);
            const shownPoints = step === steps
              ? targetPoints
              : Math.round(targetPoints * progress * 2) / 2;
            coinCounter.setText(`${t('hudCoins')}: ${shownCoins}  |  ${t('hudPoints')}: ${formatPoints(shownPoints)}`);

            scene.tweens.killTweensOf(boardCoin);
            boardCoin.setScale(baseCoinScale);
            scene.tweens.add({
              targets: boardCoin,
              scaleX: baseCoinScale * 1.38,
              scaleY: baseCoinScale * 1.38,
              duration: 95,
              yoyo: true,
              ease: 'Back.easeOut'
            });
            scene.tweens.killTweensOf(coinGlow);
            coinGlow.setAlpha(0.95);
            scene.tweens.add({ targets: coinGlow, alpha: 0, duration: 360, ease: 'Quad.easeOut' });
            scene.tone(880 + Math.min(step, 12) * 55, 0);

            if (step === steps) {
              scene.tone(1047, 0.05);
              scene.tone(1319, 0.14);
              scene.tone(1568, 0.23);
            }
          }
        });
      });
      activeTimers.push(timer);
    }
  };

  const showBoard = () => {
    clearAnimations();
    visible = true;
    const attemptedIds = new Set<string>([...scene.activityAnswers, ...scene.mistakes.keys()]);
    const answered = attemptedIds.size;
    const correctCount = scene.activityAnswers.size;
    const total = scene.totalQuestions;
    const remaining = Math.max(0, total - answered);
    const finished = remaining === 0;

    if (!finished) {
      title.setText(t('notFinishedTitle')).setColor('#8b2c1d');
      subtitle.setText(t('notFinishedSub'));
      boardCoin.setVisible(false);
      coinCounter.setVisible(false);
      statsText.setPosition(0, 22).setText(
        `${t('questionsAnswered', { answered, total })}\n${t('questionsLeft', { remaining })}`
      );
    } else {
      const mistakes = scene.mistakes.size;
      const accuracy = total > 0 ? Math.round((Math.max(0, total - mistakes) / total) * 100) : 100;
      recordRunProgress(
        scene.selectedSubject,
        scene.selectedLevel,
        scene.activityAnswers,
        scene.mistakes.keys(),
        accuracy,
        scene.selectedPoolSize
      );
      title.setText(t('journeyCompleteTitle')).setColor('#24592a');
      subtitle.setText(t('journeyCompleteSub'));
      statsText.setPosition(0, 40).setText(
        `${t('statCorrect')}: ${correctCount} / ${total}   •   ${t('statAccuracy')}: ${accuracy}%\n${t('statMistakes')}: ${mistakes}   •   ${t('statBestStreak')}: ${scene.bestStreak}\n⏱ ${t('statTime')}: ${formatDuration(scene.runElapsedMs)}`
      );
      if (scene.coins > 0 || scene.points > 0) {
        launchCoinCountAnimation(scene.coins, scene.points);
      } else {
        boardCoin.setVisible(true).setDisplaySize(30, 30);
        coinCounter.setVisible(true).setText(`${t('hudCoins')}: ${scene.coins}  |  ${t('hudPoints')}: ${formatPoints(scene.points)}`);
      }
    }

    board.setVisible(true).setScale(0.84).setAlpha(0);
    scene.tweens.add({
      targets: board,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
      duration: 240,
      ease: 'Back.easeOut'
    });
  };

  const hideBoard = () => {
    if (!visible) return;
    visible = false;
    clearAnimations();
    board.setVisible(false);
  };

  return {
    sync: (playerX: number) => {
      if (!visible && playerX >= endX - 60) showBoard();
      else if (visible && playerX < sectionStartX) hideBoard();
    },
    destroy: () => {
      clearAnimations();
      board.destroy();
    }
  };
}
