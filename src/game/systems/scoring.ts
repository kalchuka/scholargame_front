import type { WorldScene } from '../scenes/WorldScene';

export function recordMistake(this: WorldScene, id: string, question: string, explanation: string) {
  this.mistakes.set(id, { question, explanation });
  this.streak = 0;
  this.updateResult();
}

export function flyCoinToHud(this: WorldScene, x = this.p.x, y = this.p.y - 40) {
  const camera = this.cameras.main;
  const startX = x - camera.scrollX;
  const startY = y - camera.scrollY;
  const targetX = this.scoreHud.x + this.scoreCoin.x;
  const targetY = this.scoreHud.y + this.scoreCoin.y;
  const coin = this.add.image(startX, startY, 'gold-coin')
    .setDisplaySize(32, 32).setScrollFactor(0).setDepth(5);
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
      this.scoreCoin.setDisplaySize(28, 28);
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

export function reward(this: WorldScene, x = this.p.x, y = this.p.y - 40, points = 1) {
  this.points += points; this.streak++;
  if (this.streak % 3 === 0) this.coins++;
  this.updateResult();
  this.tweens.killTweensOf(this.rewardGlow);
  this.rewardGlow.setPosition(this.p.x, this.p.y).setAlpha(1).setVisible(true);
  this.tweens.add({ targets: this.rewardGlow, alpha: 0, duration: 700,
    onComplete: () => this.rewardGlow.setVisible(false) });
  this.flyCoinToHud(x, y);
}

export function completeActivity(this: WorldScene, id: string, points = 1) {
  if (this.activityAnswers.has(id)) return;
  this.activityAnswers.add(id); this.reward(this.p.x, this.p.y - 40, points);
  this.tone(988, 0); this.tone(1319, 0.1);
}

export function updateResult(this: WorldScene) {
  const correct = this.activityAnswers.size;
  this.result.setText(`Você acertou ${correct} de ${this.totalQuestions} perguntas\nPontos: ${this.points}  |  Moedas: ${this.coins}`);
  this.scoreText.setText(`Pontos: ${this.points}  |  Moedas: ${this.coins}  |  Seq: ${this.streak}`);
}
