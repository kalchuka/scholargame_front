import Phaser from 'phaser';
import { t } from '../i18n';
import type { WorldScene } from '../scenes/WorldScene';

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function checkStopTimer(scene: WorldScene) {
  if (scene.runTimerStopped || scene.totalQuestions <= 0) return;
  const attempted = new Set<string>([...scene.activityAnswers, ...scene.mistakes.keys()]).size;
  if (attempted >= scene.totalQuestions) {
    scene.runElapsedMs = scene.time.now - scene.runStartTime;
    scene.runTimerStopped = true;
  }
}

export function recordMistake(this: WorldScene, id: string, question: string, explanation: string) {
  this.mistakes.set(id, { question, explanation });
  this.streak = 0;
  checkStopTimer(this);
  this.updateResult();
}

export function flyCoinToHud(this: WorldScene, x = this.p.x, y = this.p.y - 40) {
  const camera = this.cameras.main;
  const startX = (x - camera.worldView.x) * camera.zoom;
  const startY = (y - camera.worldView.y) * camera.zoom;
  const targetX = this.scoreHud.x + this.scoreCoin.x;
  const targetY = this.scoreHud.y + this.scoreCoin.y;
  const coin = this.add.image(startX, startY, 'gold-coin').setDisplaySize(32, 32);
  this.hudCanvas.add(coin);
  const baseScale = coin.scaleX;
  // Fast spin + flight straight to the coin icon on the points plaque.
  this.tweens.addCounter({
    from: 0,
    to: 1,
    duration: 320,
    ease: 'Cubic.easeIn',
    onUpdate: tween => {
      const t = tween.getValue() ?? 0;
      const arcY = -Math.sin(t * Math.PI) * 38;
      coin.setPosition(startX + (targetX - startX) * t, startY + (targetY - startY) * t + arcY);
      const spin = Math.cos(t * Math.PI * 4);
      coin.setScale(baseScale * (0.35 + 0.65 * Math.abs(spin)), baseScale * (1 - 0.12 * t));
    },
    onComplete: () => {
      coin.destroy();
      // Burst golden glow on the points display + celebratory coin pop when the coin lands.
      this.tweens.killTweensOf(this.scoreGlow);
      this.scoreGlow.setAlpha(1);
      this.tweens.add({ targets: this.scoreGlow, alpha: 0, duration: 460, ease: 'Quad.easeOut' });
      this.tweens.killTweensOf(this.scoreCoin);
      this.scoreCoin.setDisplaySize(22, 22);
      const coinScale = this.scoreCoin.scaleX;
      this.tweens.add({
        targets: this.scoreCoin,
        scaleX: coinScale * 1.45,
        scaleY: coinScale * 1.45,
        duration: 120,
        yoyo: true,
        ease: 'Back.easeOut'
      });
      this.tweens.killTweensOf(this.scoreHud);
      this.scoreHud.setScale(1);
      this.tweens.add({
        targets: this.scoreHud,
        scaleX: 1.05,
        scaleY: 1.05,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut'
      });
      this.tone(1568, 0);
    }
  });
}

function ensureFireflyTexture(scene: WorldScene) {
  if (scene.textures.exists('firefly-glow')) return;
  const tex = scene.textures.createCanvas('firefly-glow', 64, 64);
  if (!tex) return;
  const ctx = tex.getContext();
  const grad = ctx.createRadialGradient(32, 32, 1.5, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 238, 1)');
  grad.addColorStop(0.22, 'rgba(232, 255, 138, 0.92)');
  grad.addColorStop(0.55, 'rgba(168, 238, 72, 0.34)');
  grad.addColorStop(1, 'rgba(130, 220, 50, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  tex.refresh();
}

export function streakFireflyBurst(this: WorldScene, x = this.p.x, y = this.p.y - 46) {
  ensureFireflyTexture(this);

  // Soft warm bioluminescent mist bloom behind the swarm
  const mist = this.add.image(x, y, 'firefly-glow')
    .setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(70, 70).setAlpha(0.85).setDepth(3.3);
  this.tweens.add({
    targets: mist,
    displayWidth: 220,
    displayHeight: 220,
    alpha: 0,
    duration: 720,
    ease: 'Quad.easeOut',
    onComplete: () => mist.destroy()
  });

  // Floating "+3" streak bonus callout
  const callout = this.add.text(x, y - 24, `${this.streak}x ${t('hudStreak')}! +3 ${t('hudCoins')}`, {
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '18px',
    fontStyle: 'bold',
    color: '#eeff9c',
    stroke: '#253814',
    strokeThickness: 5
  }).setOrigin(0.5).setDepth(3.6).setScale(0.6);
  this.tweens.add({
    targets: callout,
    y: y - 78,
    scaleX: 1.08,
    scaleY: 1.08,
    duration: 280,
    ease: 'Back.easeOut',
    onComplete: () => {
      this.tweens.add({
        targets: callout,
        y: y - 104,
        alpha: 0,
        delay: 460,
        duration: 400,
        ease: 'Quad.easeIn',
        onComplete: () => callout.destroy()
      });
    }
  });

  // Realistic jungle firefly swarm: 22 asynchronously pulsing, meandering bioluminescent fireflies
  for (let i = 0; i < 22; i++) {
    const startX = x + Phaser.Math.FloatBetween(-18, 18);
    const startY = y + Phaser.Math.FloatBetween(-14, 18);
    const driftX = Phaser.Math.FloatBetween(-125, 125);
    const riseY = Phaser.Math.FloatBetween(55, 155);
    const swayAmp = Phaser.Math.FloatBetween(10, 26);
    const swayFreq = Phaser.Math.FloatBetween(2.2, 4.4);
    const swayPhase = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const blinkFreq = Phaser.Math.FloatBetween(4.5, 9.5);
    const blinkPhase = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const haloSize = Phaser.Math.FloatBetween(18, 36);
    const duration = Phaser.Math.Between(1100, 1850);
    const delay = Phaser.Math.Between(0, 180);

    const halo = this.add.image(startX, startY, 'firefly-glow')
      .setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(haloSize, haloSize).setAlpha(0).setDepth(3.5);
    const core = this.add.circle(startX, startY, Phaser.Math.FloatBetween(1.4, 2.3), 0xffffea, 0)
      .setDepth(3.55);

    this.tweens.addCounter({
      from: 0,
      to: 1,
      delay,
      duration,
      ease: 'Sine.easeOut',
      onUpdate: tween => {
        const p = tween.getValue() ?? 0;
        // Organic curved flutter path with gentle upward buoyancy
        const fx = startX + driftX * p + Math.sin(p * Math.PI * swayFreq + swayPhase) * swayAmp * (0.35 + p);
        const fy = startY - riseY * Math.pow(p, 0.82) + Math.cos(p * Math.PI * (swayFreq * 0.7) + swayPhase) * 8;
        // Natural firefly pulse (fade in quickly, blink smoothly, linger, fade out)
        const envelope = Math.min(1, p * 6) * (1 - Math.pow(Math.max(0, (p - 0.55) / 0.45), 1.6));
        const pulse = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(p * Math.PI * blinkFreq + blinkPhase));
        const alpha = Phaser.Math.Clamp(envelope * pulse, 0, 1);
        const scalePulse = 0.72 + 0.48 * pulse;
        halo.setPosition(fx, fy).setDisplaySize(haloSize * scalePulse, haloSize * scalePulse).setAlpha(alpha);
        core.setPosition(fx, fy).setAlpha(Math.min(1, alpha * 1.25));
      },
      onComplete: () => {
        halo.destroy();
        core.destroy();
      }
    });
  }

  // Three bright guide fireflies dart up to the top-right HUD plaque to deliver the +3 bonus coins
  for (let i = 0; i < 3; i++) {
    this.time.delayedCall(160 + i * 95, () => {
      const cam = this.cameras.main;
      const sx = x - cam.scrollX + (i - 1) * 26;
      const sy = y - cam.scrollY - 12;
      const tx = this.scoreHud.x + this.scoreCoin.x;
      const ty = this.scoreHud.y + this.scoreCoin.y;
      const orb = this.add.image(sx, sy, 'firefly-glow')
        .setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(34, 34).setScrollFactor(0).setDepth(5);
      const dot = this.add.circle(sx, sy, 2.5, 0xffffea).setScrollFactor(0).setDepth(5.05);
      this.tweens.addCounter({
        from: 0,
        to: 1,
        duration: 420,
        ease: 'Cubic.easeInOut',
        onUpdate: tween => {
          const p = tween.getValue() ?? 0;
          const arcX = Math.sin(p * Math.PI) * (i === 1 ? 18 : (i - 1) * 44);
          const arcY = -Math.sin(p * Math.PI) * 34;
          const cx = Phaser.Math.Linear(sx, tx, p) + arcX;
          const cy = Phaser.Math.Linear(sy, ty, p) + arcY;
          orb.setPosition(cx, cy).setAlpha(0.75 + 0.25 * Math.sin(p * Math.PI * 6));
          dot.setPosition(cx, cy);
        },
        onComplete: () => {
          orb.destroy();
          dot.destroy();
          this.tweens.killTweensOf(this.scoreGlow);
          this.scoreGlow.setAlpha(1);
          this.tweens.add({ targets: this.scoreGlow, alpha: 0, duration: 420, ease: 'Quad.easeOut' });
        }
      });
    });
  }

  // Arcade jackpot fanfare + metallic coin-cascade clinks for the 3-streak burst
  this.playJackpot();
}

export function reward(this: WorldScene, x = this.p.x, y = this.p.y - 40, points = 1) {
  this.points += points;
  this.coins += 1;
  this.streak++;
  if (this.streak > this.bestStreak) this.bestStreak = this.streak;
  const hitThreeStreak = this.streak % 3 === 0;
  if (hitThreeStreak) this.coins += 3;
  this.updateResult();
  this.tweens.killTweensOf(this.rewardGlow);
  this.rewardGlow.setPosition(this.p.x, this.p.y).setAlpha(1).setVisible(true);
  this.tweens.add({ targets: this.rewardGlow, alpha: 0, duration: 700,
    onComplete: () => this.rewardGlow.setVisible(false) });
  this.flyCoinToHud(x, y);
  if (hitThreeStreak) streakFireflyBurst.call(this, x, y);
}

export function completeActivity(this: WorldScene, id: string, points = 1) {
  if (this.activityAnswers.has(id)) return;
  this.activityAnswers.add(id);
  checkStopTimer(this);
  this.reward(this.p.x, this.p.y - 40, points);
  this.tone(988, 0); this.tone(1319, 0.1);
}

export function updateResult(this: WorldScene) {
  const ptsStr = `${t('hudPoints')}: ${this.points}  |`;
  const restStr = `${t('hudCoins')}: ${this.coins}  |  ${t('hudStreak')}: ${this.streak}  |  ⏱ ${formatDuration(this.runElapsedMs)}`;
  this.scorePointsText.setText(ptsStr);
  this.scoreText.setText(restStr);

  // Dynamically position Points -> [coin icon] -> Coins | Streak | Time centered on the score HUD.
  const coinW = 20;
  const gap = 6;
  const totalW = this.scorePointsText.width + gap + coinW + gap + this.scoreText.width;
  if (this.scorePlaque) {
    const plaqueW = Math.max(360, totalW + 58);
    this.scorePlaque.setDisplaySize(plaqueW, 62);
    this.scoreGlow.setDisplaySize(plaqueW + 24, 110);
    this.scoreHud.setX(this.scale.width - plaqueW / 2 - 12);
  } else if (this.scorePillG) {
    const pillW = Math.max(310, Math.ceil(totalW + 34));
    const pillH = 40;
    const radius = 14;
    this.scorePillG.clear();
    this.scorePillG.fillStyle(0x0b1218, 0.24)
      .fillRoundedRect(-pillW / 2, -pillH / 2 + 3, pillW, pillH, radius);
    this.scorePillG.fillStyle(0x162230, 0.78)
      .fillRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, radius);
    this.scorePillG.fillStyle(0xf5be18, 0.85)
      .fillRoundedRect(-pillW / 2 + 14, -pillH / 2 + 1.5, pillW - 28, 2.5, 2);
    this.scorePillG.lineStyle(1.6, 0xd8ecff, 0.34)
      .strokeRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, radius);
    this.scoreGlow.setDisplaySize(pillW + 24, 84);
    this.scoreHud.setX(this.scale.width - pillW / 2 - 12);
  }

  const startX = -totalW / 2;
  this.scorePointsText.setX(startX);
  this.scoreCoin.setX(startX + this.scorePointsText.width + gap + coinW / 2);
  this.scoreText.setX(startX + this.scorePointsText.width + gap + coinW + gap);
}
