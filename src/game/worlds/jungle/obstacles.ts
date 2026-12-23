import Phaser from 'phaser';
import { CONFIG as C } from '../../../config';
import { style } from '../../ui/style';
import type { WorldScene } from '../../scenes/WorldScene';

const LOG_HITS = 5;
const LOG_SCALE = 0.72;
const LOG_WIDTH = 58;
const LOG_HEIGHT = 55;
const LOG_FRAGMENT_EDGES = [20, 35, 50, 65, 80, 96];

export function createObstacles(this: WorldScene) {
  if (!this.textures.exists('log-fragment-0')) {
    const source = this.textures.get('fallen-log').getSourceImage();
    if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) {
      throw new Error('The fallen-log texture must have an image or canvas source');
    }
    for (let i = 0; i < LOG_FRAGMENT_EDGES.length - 1; i++) {
      const top = LOG_FRAGMENT_EDGES[i] * 2;
      const height = (LOG_FRAGMENT_EDGES[i + 1] - LOG_FRAGMENT_EDGES[i]) * 2;
      const fragment = this.textures.createCanvas(`log-fragment-${i}`, 224, height);
      if (!fragment) throw new Error('Could not create log fragment texture');
      fragment.getContext().drawImage(source, 0, top, 224, height, 0, 0, 224, height);
      fragment.refresh();
    }
  }
  if (!this.textures.exists('jungle-rock')) {
    const texture = this.textures.createCanvas('jungle-rock', 200, 192);
    if (!texture) throw new Error('Could not create jungle rock texture');
    const ctx = texture.getContext();
    ctx.scale(2, 2);
    ctx.fillStyle = 'rgba(27,28,21,0.3)';
    ctx.beginPath(); ctx.ellipse(51, 72, 39, 23, 0, 0, Math.PI * 2); ctx.fill();
    const stone = ctx.createLinearGradient(25, 27, 75, 87);
    stone.addColorStop(0, '#a5aa95'); stone.addColorStop(0.45, '#7b8270'); stone.addColorStop(1, '#4c584a');
    ctx.fillStyle = stone; ctx.strokeStyle = '#495446'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(17, 74); ctx.lineTo(20, 55); ctx.lineTo(29, 34);
    ctx.lineTo(42, 25); ctx.lineTo(62, 24); ctx.lineTo(78, 37); ctx.lineTo(85, 57);
    ctx.lineTo(82, 75); ctx.lineTo(70, 90); ctx.lineTo(34, 92); ctx.lineTo(17, 83);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(230,232,210,0.14)';
    ctx.beginPath(); ctx.moveTo(29, 34); ctx.lineTo(42, 25); ctx.lineTo(62, 24);
    ctx.lineTo(69, 40); ctx.lineTo(50, 51); ctx.lineTo(24, 50); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(50,61,49,0.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(60, 37); ctx.lineTo(55, 50); ctx.lineTo(61, 58); ctx.lineTo(54, 76); ctx.stroke();
    ctx.strokeStyle = '#657d50'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(25, 43); ctx.quadraticCurveTo(32, 30, 43, 29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(32, 35); ctx.lineTo(39, 32); ctx.stroke();
    texture.refresh();
  }
  const obstacles = Array.from({ length: Math.floor((this.activityPlan.length + 1) / 2) }, (_, i) =>
    i % 2 === 0
      ? { x: (i * 2 + 1) * 960 - 40, key: 'fallen-log', width: LOG_WIDTH, height: LOG_HEIGHT }
      : { x: (i * 2 + 1) * 960 - 40, key: 'jungle-rock', width: 60, height: 40 });
  for (const obstacle of obstacles) {
    const view = this.add.image(obstacle.x, C.floorY + 30, obstacle.key).setOrigin(0.5, 1)
      .setScale(obstacle.key === 'fallen-log' ? LOG_SCALE : 0.5).setDepth(1);
    const hit = this.add.zone(obstacle.x, C.floorY - obstacle.height / 2, obstacle.width, obstacle.height)
      .setName('jungle-obstacle');
    this.physics.add.existing(hit, true);
    const collider = this.physics.add.collider(this.p, hit);
    if (obstacle.key === 'fallen-log') {
      const hint = this.logs.length === 0
        ? this.add.text(obstacle.x, C.floorY - 95, 'Hit logs 5 times for +0.5 points',
          { ...style(16), backgroundColor: '#fff4d6', padding: { x: 7, y: 4 } }).setOrigin(0.5)
        : undefined;
      this.logs.push({ x: obstacle.x, hits: 0, view, hit, collider, hint });
    }
  }
}

export function hitLogs(this: WorldScene) {
  const body = this.p.body as Phaser.Physics.Arcade.Body;
  if (body.bottom < C.floorY - LOG_HEIGHT - 10 || body.top >= C.floorY) return;
  for (const [index, log] of this.logs.entries()) {
    const distance = log.x - this.p.x;
    if (Math.abs(distance) > 85 || (this.p.flipX ? distance > 15 : distance < -15)) continue;
    log.hits++;
    const broken = log.hits === LOG_HITS;
    const message = this.add.text(log.x, C.floorY - 70, broken ? '+0.5 point' : `${log.hits}/${LOG_HITS}`,
      { ...style(18, '#ffffff'), stroke: '#281912', strokeThickness: 4 }).setOrigin(0.5).setDepth(3);
    this.tweens.add({ targets: message, y: message.y - 30, alpha: 0, duration: 700, onComplete: () => message.destroy() });
    if (broken) {
      this.logs.splice(index, 1);
      log.collider.destroy(); log.hit.destroy(); log.hint?.destroy();
      this.tweens.killTweensOf(log.view);
      log.view.destroy();
      this.playWoodBreak();
      for (let i = 0; i < LOG_FRAGMENT_EDGES.length - 1; i++) {
        const top = LOG_FRAGMENT_EDGES[i], height = LOG_FRAGMENT_EDGES[i + 1] - top;
        const startY = C.floorY + 30 + (top + height / 2 - 96) * 2 * LOG_SCALE;
        const landingX = log.x + (i - 2) * 19 + Phaser.Math.Between(-8, 8);
        const landingY = C.floorY + Phaser.Math.Between(0, 18);
        const piece = this.add.image(log.x, startY, `log-fragment-${i}`)
          .setScale(LOG_SCALE).setName('wood-splinter').setDepth(2);
        this.tweens.add({ targets: piece, x: landingX, angle: Phaser.Math.Between(-25, 25),
          duration: 650, ease: 'Sine.easeOut' });
        this.tweens.add({ targets: piece, y: Math.min(startY, C.floorY - 48) - Phaser.Math.Between(4, 16), duration: 200,
          ease: 'Quad.easeOut', onComplete: () => {
            this.tweens.add({ targets: piece, y: landingY, scaleY: LOG_SCALE * 0.8, duration: 450,
              ease: 'Quad.easeIn', onComplete: () => piece.setDepth(1) });
          } });
      }
      this.points += 0.5;
      this.updateResult();
    } else {
      this.tweens.add({ targets: log.view, x: log.x + (this.p.flipX ? -4 : 4), duration: 60, yoyo: true });
    }
    break;
  }
}

type VineQuestion = { id: string; question: string; answers: { label: string; correct: boolean }[]; explanation: string };

// Every question the student has met that fits on 2-3 vines.
function vineQuestions(scene: WorldScene): VineQuestion[] {
  return scene.activityPlan.flatMap((activity): VineQuestion[] => {
    if (activity.kind === 'sorting') return [];
    if (activity.kind === 'shield') {
      const q = activity.question;
      return [{ id: q.id, question: q.statement, explanation: q.explanation,
        answers: [{ label: 'True', correct: q.truth }, { label: 'False', correct: !q.truth }] }];
    }
    const list = activity.kind === 'guardian' ? activity.questions : [activity.question];
    return list.map(q => ({ id: q.id, question: q.question, answers: q.answers,
      explanation: q.answers.find(a => a.correct)!.message }));
  });
}

// A curtain of vines blocks the path to the end of the journey. Each hanging vine carries an answer to a
// question the student missed earlier (or any earlier one if they made no mistakes).
// Cut the right vine to open the curtain; wrong vines just fall away.
export function createVines(this: WorldScene) {
  const index = this.activityPlan.length;
  const offset = index * 960;
  const msg = this.questionHeader('', index);
  const title = this.add.text(offset + 480, 62, 'Jungle vines', { ...style(26), wordWrap: { width: 720 }, align: 'center' })
    .setOrigin(0.5).setDepth(3);
  const instruction = this.add.text(offset + 480, 115, 'Second chance! Cut the vine with the right answer to open the path.',
    { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);

  // The leafy wall itself.
  const wallX = offset + 880;
  const curtain = this.add.graphics().setDepth(1);
  for (let x = -40; x <= 40; x += 16) {
    curtain.lineStyle(10, 0x285e2d).lineBetween(x, 0, x + (x % 32 ? 4 : -4), C.floorY);
    curtain.fillStyle(x % 32 ? 0x519b45 : 0x3f7a35);
    for (let y = 20 + (x & 31); y < C.floorY; y += 48) curtain.fillEllipse(x + (y % 96 < 48 ? -9 : 9), y, 26, 12);
  }
  curtain.setPosition(wallX, 0);
  const wall = this.add.zone(wallX, C.floorY / 2, 90, C.floorY).setName('vine-curtain');
  this.physics.add.existing(wall, true);
  const wallCollider = this.physics.add.collider(this.p, wall);
  const open = () => {
    wallCollider.destroy(); wall.destroy();
    this.tweens.add({ targets: curtain, scaleY: 0.15, alpha: 0, duration: 600, ease: 'Quad.easeIn', onComplete: () => curtain.destroy() });
    this.tone(523, 0); this.tone(784, 0.08);
  };

  // The question is picked when the player arrives, so it can use mistakes made on the way.
  this.vineCurtain = { startX: offset + 40, armed: false, arm: () => {
    const pool = vineQuestions(this);
    const missed = pool.filter(q => this.mistakes.has(q.id));
    const choices = missed.length ? missed : pool;
    if (!choices.length) { title.setText('Jungle vines'); instruction.setText('The vines part for you.'); open(); return; }
    const q = Phaser.Utils.Array.GetRandom(choices);
    const fromMistake = missed.length > 0;
    title.setText(q.question);
    if (fromMistake) instruction.setText('You missed this one earlier. Cut the vine with the right answer!');
    let firstTry = true, solved = false;
    const xs = q.answers.length === 2 ? [360, 600] : [300, 480, 660];
    q.answers.forEach((answer, i) => {
      this.createAnswerTarget(offset + xs[i], answer.label, () => {
        if (solved) return;
        if (answer.correct) {
          solved = true; open();
          if (firstTry) { this.coins++; this.updateResult(); }
          msg.setText(firstTry
            ? `${fromMistake ? 'You remembered it!' : 'Correct!'} +1 coin. ${q.explanation}`
            : `Correct! ${q.explanation}`).setVisible(true);
        } else {
          firstTry = false; this.tone(180, 0);
          msg.setText('Not that vine. Try another!').setVisible(true);
        }
      }, 'vine');
    });
  } };
}
