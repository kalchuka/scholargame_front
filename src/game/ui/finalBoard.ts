import Phaser from 'phaser';
import { style } from './style';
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

  const plaque = scene.add.image(0, 0, 'hud-square-board').setDisplaySize(396, 384);
  const coinGlow = scene.add.image(0, -48, 'reward-glow')
    .setDisplaySize(220, 96).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);

  const title = scene.add.text(0, -118, '', {
    ...style(26, '#3b2412'), wordWrap: { width: 300 }, align: 'center'
  }).setOrigin(0.5);

  const subtitle = scene.add.text(0, -76, '', {
    ...style(14, '#6b4726'), wordWrap: { width: 292 }, align: 'center'
  }).setOrigin(0.5);

  const boardCoin = scene.add.image(-92, -32, 'gold-coin').setDisplaySize(32, 32).setVisible(false);
  const coinCounter = scene.add.text(-68, -32, '', {
    ...style(19, '#7a4b11')
  }).setOrigin(0, 0.5).setVisible(false);

  const statsText = scene.add.text(0, 26, '', {
    ...style(17, '#3b2412'), lineSpacing: 8, align: 'center', wordWrap: { width: 296 }
  }).setOrigin(0.5);

  // Carved-style Start New Game button inside the bottom of the square board.
  const btnBg = scene.add.graphics();
  const drawButton = (fill: number) => {
    btnBg.clear();
    btnBg.fillStyle(fill).fillRoundedRect(-108, -21, 216, 42, 10);
    btnBg.lineStyle(3, 0x2c1b0e).strokeRoundedRect(-108, -21, 216, 42, 10);
  };
  drawButton(0x2e6f3e);
  const btnLabel = scene.add.text(0, 0, 'Start New Game', style(18, '#fff7e6')).setOrigin(0.5);
  const btnHit = scene.add.zone(0, 0, 216, 42).setInteractive({ useHandCursor: true });
  btnHit.on('pointerover', () => drawButton(0x3a874d));
  btnHit.on('pointerout', () => drawButton(0x2e6f3e));
  btnHit.on('pointerup', () => scene.scene.restart());
  const newGameBtn = scene.add.container(0, 118, [btnBg, btnLabel, btnHit]);

  board.add([plaque, coinGlow, title, subtitle, boardCoin, coinCounter, statsText, newGameBtn]);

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
    const baseCoinScale = 32 / boardCoin.width;
    boardCoin.setVisible(true).setScale(baseCoinScale);
    coinCounter.setVisible(true).setText('Coins: 0   |   Points: 0');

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
            const t = tween.getValue() ?? 0;
            const arcX = Math.sin(t * Math.PI) * 34;
            const arcY = -Math.sin(t * Math.PI) * 28;
            flyCoin.setPosition(
              Phaser.Math.Linear(startX, destX, t) + arcX,
              Phaser.Math.Linear(startY, destY, t) + arcY
            );
            const spin = Math.cos(t * Math.PI * 4);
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
            coinCounter.setText(`Coins: ${shownCoins}   |   Points: ${formatPoints(shownPoints)}`);

            // Pop the board coin & glow on each landed coin.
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
    // Count any question with either a correct answer or a wrong attempt as answered.
    const attemptedIds = new Set<string>([...scene.activityAnswers, ...scene.mistakes.keys()]);
    const answered = attemptedIds.size;
    const correctCount = scene.activityAnswers.size;
    const total = scene.totalQuestions;
    const remaining = Math.max(0, total - answered);
    const finished = remaining === 0;

    if (!finished) {
      title.setText('Not Finished Yet!').setColor('#8b2c1d');
      subtitle.setText('You still have unanswered questions.\nHead back left to complete them!');
      boardCoin.setVisible(false);
      coinCounter.setVisible(false);
      statsText.setPosition(0, 22).setText(
        `Questions Answered: ${answered} / ${total}\nQuestions Left: ${remaining}`
      );
    } else {
      const mistakes = scene.mistakes.size;
      const accuracy = total > 0 ? Math.round((Math.max(0, total - mistakes) / total) * 100) : 100;
      title.setText('Journey Complete!').setColor('#24592a');
      subtitle.setText('You completed every question in the jungle!');
      statsText.setPosition(0, 38).setText(
        `Correct: ${correctCount} / ${total}   •   Accuracy: ${accuracy}%\nMistakes: ${mistakes}   •   Best Streak: ${scene.bestStreak}`
      );
      if (scene.coins > 0 || scene.points > 0) {
        launchCoinCountAnimation(scene.coins, scene.points);
      } else {
        boardCoin.setVisible(true).setDisplaySize(32, 32);
        coinCounter.setVisible(true).setText(`Coins: ${scene.coins}   |   Points: ${formatPoints(scene.points)}`);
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
