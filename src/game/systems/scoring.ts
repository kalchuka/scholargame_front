import type { WorldScene } from '../scenes/WorldScene';

export function recordMistake(this: WorldScene, id: string, question: string, explanation: string) {
  this.mistakes.set(id, { question, explanation });
  this.streak = 0;
  this.updateResult();
}

export function reward(this: WorldScene, x = this.p.x, y = this.p.y - 40, points = 1) {
  this.points += points; this.streak++;
  if (this.streak % 3 === 0) this.coins++;
  this.updateResult();
  this.tweens.killTweensOf(this.rewardGlow);
  this.rewardGlow.setPosition(this.p.x, this.p.y).setAlpha(1).setVisible(true);
  this.tweens.add({ targets: this.rewardGlow, alpha: 0, duration: 700,
    onComplete: () => this.rewardGlow.setVisible(false) });
  const camera = this.cameras.main;
  const coin = this.add.circle(x - camera.scrollX, y - camera.scrollY, 14, 0xffd23f)
    .setStrokeStyle(3, 0x8a5200).setScrollFactor(0).setDepth(4);
  this.tweens.add({ targets: coin, x: this.scoreText.x - this.scoreText.width + 40, y: this.scoreText.y,
    scale: 0.4, alpha: 0, duration: 800, ease: 'Sine.easeInOut', onComplete: () => coin.destroy() });
}

export function completeActivity(this: WorldScene, id: string, points = 1) {
  if (this.activityAnswers.has(id)) return;
  this.activityAnswers.add(id); this.reward(this.p.x, this.p.y - 40, points);
  this.tone(988, 0); this.tone(1319, 0.1);
}

export function updateResult(this: WorldScene) {
  const correct = this.activityAnswers.size;
  this.result.setText(`Você acertou ${correct} de ${this.totalQuestions} perguntas\nPontos: ${this.points}  |  Moedas: ${this.coins}`);
  this.scoreText.setText(`Pontos: ${this.points}  |  Moedas: ${this.coins}  |  Sequência: ${this.streak}`);
}
