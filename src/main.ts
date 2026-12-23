import Phaser from 'phaser';
import forest from './forest.png';
import characterRun from './character-run.png';
import characterIdle from './character-idle.png';
import characterAttack from './character-attack.png';
import characterCarry from './character-carry.png';
import carrySack from './carry-sack.png';
import fallenLog from './fallen-log.png';
import fireAntagonist from './fire-antagonist.png';
import sortingChest from './sorting-chest.png';
import answerBricks from './answer-bricks.png';
import Q from './question.json';
import { CONFIG as C } from './config';

const INK = 0x1b1410;
const TOTAL_QUESTIONS = Q.length + 9;
const END_SECTION = Q.length + 7;
const BUG_SPEED = 75;
const CHEST_SIZE = 100;
const CHEST_OPEN_DISTANCE = 40;
const CHEST_DROP_DISTANCE = 32;
const BRICK_WIDTH = 190;
const BRICK_HEIGHT = 52;
const LOG_HITS = 5;
const LOG_SCALE = 0.72;
const LOG_WIDTH = 58;
const LOG_HEIGHT = 55;
const LOG_FRAGMENT_EDGES = [20, 35, 50, 65, 80, 96];
const FIRE_START_X = 868;
const FIRE_START_Y = 367;
const BUG_ANSWERS = [
  { label: 'Chicken', correct: false },
  { label: 'Egg', correct: false },
  { label: 'Apple', correct: true }
];
const SHIELD_QUESTIONS = [
  { text: 'Earth orbits the Sun.', truth: true, explanation: 'Earth orbits the Sun; the statement is true.' },
  { text: 'The Sun is a planet.', truth: false, explanation: 'The Sun is a star, not a planet.' }
];
const GUARDIAN_QUESTIONS = [
  { question: 'What is the star of our Solar System?', answers: ['Moon', 'Sun', 'Mars'], correct: 1, explanation: 'The Sun is the star of our Solar System.' },
  { question: 'Which planet has prominent rings?', answers: ['Saturn', 'Earth', 'Mercury'], correct: 0, explanation: 'Saturn is known for its rings.' },
  { question: "What is Earth's natural satellite?", answers: ['Sun', 'Venus', 'Moon'], correct: 2, explanation: "The Moon is Earth's natural satellite." }
];
const style = (size: number, color = '#2b1d10') => ({ fontFamily: 'Trebuchet MS, sans-serif',
  fontSize: size + 'px', fontStyle: 'bold', color, align: 'center', wordWrap: { width: 700 } });

class Play extends Phaser.Scene {
  p!: Phaser.Physics.Arcade.Sprite; keys: any;
  carryingSprite!: Phaser.GameObjects.Sprite;
  rewardGlow!: Phaser.GameObjects.Image;
  soundButton!: Phaser.GameObjects.Text;
  ambientGain?: GainNode;
  nextMusicTime = 0; nextAnimalTime = 0; musicStep = 0; animalStep = 0;
  result!: Phaser.GameObjects.Text; scoreText!: Phaser.GameObjects.Text;
  answered = new Set<number>();
  activityAnswers = new Set<string>();
  mistakes = new Map<string, { question: string; explanation: string }>();
  streak = 0; coins = 0;
  reviewIndex = 0; reviewText?: Phaser.GameObjects.Text;
  vines: { x: number; view: Phaser.GameObjects.Container; cut: boolean }[] = [];
  logs: { x: number; hits: number; view: Phaser.GameObjects.Image; hit: Phaser.GameObjects.Zone;
    collider: Phaser.Physics.Arcade.Collider; hint?: Phaser.GameObjects.Text }[] = [];
  foods: { name: string; group: string; x: number; view: Phaser.GameObjects.Container; collected: boolean }[] = [];
  chests: { x: number; label: string; sprite: Phaser.GameObjects.Sprite }[] = [];
  carriedFood?: typeof this.foods[number];
  foodLabel?: Phaser.GameObjects.Text;
  platforms: { sprite: Phaser.Physics.Arcade.Sprite; label: Phaser.GameObjects.Text; correct: boolean; startX: number }[] = [];
  platformCooldown = 0;
  shieldRound = 0; shieldX = 0; shieldActive = false;
  shieldObject?: Phaser.GameObjects.Container; shieldMessage?: Phaser.GameObjects.Text;
  shieldIndicator?: Phaser.GameObjects.Text;
  guardianRound = 0; guardianMessage?: Phaser.GameObjects.Text;
  guardianLabels: Phaser.GameObjects.Text[] = [];
  guardianWall?: Phaser.GameObjects.Zone; guardianWallView?: Phaser.GameObjects.Rectangle;
  bugs: { sprite: Phaser.Physics.Arcade.Sprite; label: Phaser.GameObjects.Text }[] = [];
  bugAnswered = false; bugCorrect = false; points = 0;
  coyote = 0; buffer = 0; wasJump = false; wasAttack = false;
  footstepBuffers: AudioBuffer[] = []; footstepIndex = 0;
  swordBuffer?: AudioBuffer;
  woodBreakBuffer?: AudioBuffer;
  skidBuffer?: AudioBuffer; skidding = false;
  lastRunFrame: string | number | null = null;
  pads: { x: number; k: 'l' | 'r' | 'j' | 'a' | 's' }[] = [
    { x: 60, k: 'l' }, { x: 160, k: 'r' }, { x: 665, k: 's' }, { x: 765, k: 'a' }, { x: 865, k: 'j' }
  ];
  preload() {
    this.load.image('bg', forest);
    this.load.spritesheet('character', characterRun, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('character-idle', characterIdle, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('character-attack', characterAttack, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('character-carry', characterCarry, { frameWidth: 352, frameHeight: 352 });
    this.load.image('carry-sack', carrySack);
    this.load.image('fallen-log', fallenLog);
    this.load.image('fire-antagonist', fireAntagonist);
    this.load.spritesheet('sorting-chest', sortingChest, { frameWidth: 704, frameHeight: 704 });
    this.load.spritesheet('answer-bricks', answerBricks, { frameWidth: 576, frameHeight: 553 });
  }
  create() {
    this.answered.clear();
    this.activityAnswers.clear(); this.mistakes.clear();
    this.streak = this.coins = this.reviewIndex = 0;
    this.vines = []; this.logs = []; this.foods = []; this.chests = []; this.carriedFood = undefined;
    this.platforms = []; this.platformCooldown = 0;
    this.shieldRound = this.shieldX = 0; this.shieldActive = false;
    this.guardianRound = 0; this.guardianLabels = [];
    this.bugs = []; this.bugAnswered = this.bugCorrect = false; this.points = 0;
    this.coyote = this.buffer = 0; this.wasJump = this.wasAttack = false;
    this.lastRunFrame = null; this.footstepIndex = 0; this.skidding = false;
    const worldWidth = (END_SECTION + 1) * 960;
    for (let i = 0; i <= END_SECTION; i++) {
      this.add.image(i * 960 + 480, 270, 'bg').setDisplaySize(960, 540).setFlipX(i % 2 === 1);
    }
    this.add.rectangle(worldWidth / 2, 270, worldWidth, 540, 0xffffff, 0.12);
    if (!this.anims.exists('character-run')) {
      this.anims.create({ key: 'character-run', frames: this.anims.generateFrameNumbers('character', { start: 0, end: 7 }), frameRate: 10, repeat: -1 });
    }
    if (!this.anims.exists('character-idle')) {
      this.anims.create({ key: 'character-idle', frames: this.anims.generateFrameNumbers('character-idle', { start: 0, end: 7 }), frameRate: 4, repeat: -1 });
    }
    if (!this.anims.exists('character-attack')) {
      this.anims.create({ key: 'character-attack', frames: this.anims.generateFrameNumbers('character-attack', { start: 0, end: 7 }), frameRate: 12, repeat: 0 });
    }
    this.physics.world.setBounds(0, -200, worldWidth, C.floorY + 200);
    this.p = this.physics.add.sprite(100, C.floorY - 37, 'character-idle', 0).setCollideWorldBounds(true).setDepth(2);
    if (!this.textures.exists('reward-glow')) {
      const texture = this.textures.createCanvas('reward-glow', 128, 128);
      if (!texture) throw new Error('Could not create the reward glow texture');
      const context = texture.getContext();
      const gradient = context.createRadialGradient(64, 64, 6, 64, 64, 64);
      gradient.addColorStop(0, 'rgba(255, 218, 75, 0.7)');
      gradient.addColorStop(1, 'rgba(255, 218, 75, 0)');
      context.fillStyle = gradient; context.fillRect(0, 0, 128, 128); texture.refresh();
    }
    if (!this.textures.exists('brick-glow')) {
      const texture = this.textures.createCanvas('brick-glow', BRICK_WIDTH + 60, BRICK_HEIGHT + 60);
      if (!texture) throw new Error('Could not create the brick glow texture');
      const context = texture.getContext();
      const radius = (BRICK_WIDTH + 60) / 2;
      context.scale(1, (BRICK_HEIGHT + 60) / (BRICK_WIDTH + 60));
      const gradient = context.createRadialGradient(radius, radius, 0, radius, radius, radius);
      gradient.addColorStop(0, 'rgba(255, 205, 50, 0.9)');
      gradient.addColorStop(0.55, 'rgba(255, 185, 35, 0.8)');
      gradient.addColorStop(1, 'rgba(255, 185, 35, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, radius * 2, radius * 2);
      texture.refresh();
    }
    this.rewardGlow = this.add.image(this.p.x, this.p.y, 'reward-glow')
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(1.9).setVisible(false);
    this.p.on(Phaser.Animations.Events.ANIMATION_UPDATE, (animation: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
      if (animation.key === 'character-attack' && frame.textureFrame === 3) {
        this.playSwordSwish(); this.cutVines(); this.hitLogs();
      }
    });
    const scale = 82 / this.p.height;
    this.p.setScale(scale);
    this.carryingSprite = this.add.sprite(this.p.x, this.p.y, 'character-carry', 0)
      .setScale(scale).setDepth(2).setVisible(false);
    const syncCarryingPosition = () => this.carryingSprite.setPosition(this.p.x, this.p.y);
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, syncCarryingPosition);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, syncCarryingPosition));
    (this.p.body as Phaser.Physics.Arcade.Body).setSize(30 / scale, 66 / scale)
      .setOffset((this.p.width - 30 / scale) / 2, 12 / scale).setGravityY(C.gravity)
      .setMaxVelocityX(C.speed).setDragX(C.drag);
    this.cameras.main.setBounds(0, 0, worldWidth, 540).startFollow(this.p);
    this.createObstacles();
    Q.forEach((question, index) => this.createQuestion(question, index));
    this.createBugQuestion();
    this.createVines();
    this.createSorting();
    this.createPlatforms();
    this.createShield();
    this.createGuardian();
    this.createCampfire();
    const endX = END_SECTION * 960 + 480;
    this.add.rectangle(endX, 220, 560, 240, 0xfff4d6).setStrokeStyle(5, INK);
    this.add.text(endX, 145, 'Fim da jornada!', style(38)).setOrigin(0.5);
    this.result = this.add.text(endX, 215, '', style(26)).setOrigin(0.5);
    this.scoreText = this.add.text(940, 20, '', { ...style(16), backgroundColor: '#fff4d6', padding: { x: 6, y: 3 } })
      .setOrigin(1, 0.5).setScrollFactor(0).setDepth(3);
    this.updateResult();
    this.add.text(endX, 285, 'Jogar de novo', { ...style(22, '#ffffff'), backgroundColor: '#1d4f91', padding: { x: 22, y: 10 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerup', () => this.scene.restart());
    this.keys = this.input.keyboard!.addKeys('LEFT,RIGHT,UP,SPACE,A,D,J,K,E');
    this.keys.M = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.createAudioControls();
    if (this.input.manager.pointers.length < 4) this.input.addPointer(4 - this.input.manager.pointers.length);
    if (this.sys.game.device.input.touch) this.pads.forEach(b => {
      this.add.circle(b.x, 485, 42, 0xfff4d6, 0.75).setStrokeStyle(4, INK).setScrollFactor(0).setDepth(3);
      this.add.text(b.x, 485, { l: '◀', r: '▶', j: '▲', a: 'ATQ', s: 'DEF' }[b.k], style(b.k === 'a' || b.k === 's' ? 20 : 32))
        .setOrigin(0.5).setScrollFactor(0).setDepth(3);
    }); else this.add.text(940, 520, 'J: atacar  |  K: defender', style(16, '#ffffff')).setOrigin(1).setScrollFactor(0).setDepth(3);
  }
  questionHeader(question: string, index: number) {
    const offset = index * 960;
    this.add.rectangle(offset + 480, 62, 760, 76, 0xfff4d6).setStrokeStyle(4, INK);
    this.add.text(offset + 480, 62, question, style(28)).setOrigin(0.5);
    if (index <= Q.length) this.add.text(offset + 30, 20, `Question ${index + 1}`, style(18)).setOrigin(0, 0.5);
    return this.add.text(offset + 480, 165, '', { ...style(22), backgroundColor: '#fff4d6', padding: { x: 14, y: 8 } }).setOrigin(0.5).setVisible(false);
  }
  createObstacles() {
    if (!this.textures.exists('log-fragment-0')) {
      const source = this.textures.get('fallen-log').getSourceImage();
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
    const obstacles = [
      { x: 960 - 40, key: 'fallen-log', width: LOG_WIDTH, height: LOG_HEIGHT },
      { x: 2 * 960 - 40, key: 'jungle-rock', width: 60, height: 40 },
      { x: Q.length * 960 - 40, key: 'fallen-log', width: LOG_WIDTH, height: LOG_HEIGHT },
      { x: (Q.length + 1) * 960 + 100, key: 'jungle-rock', width: 60, height: 40 },
      { x: (Q.length + 3) * 960 - 50, key: 'fallen-log', width: LOG_WIDTH, height: LOG_HEIGHT },
      { x: (Q.length + 5) * 960 - 40, key: 'jungle-rock', width: 60, height: 40 },
      { x: (Q.length + 6) * 960 + 30, key: 'fallen-log', width: LOG_WIDTH, height: LOG_HEIGHT }
    ];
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
  hitLogs() {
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
  createQuestion(question: typeof Q[number], index: number) {
    const offset = index * 960;
    const msg = this.questionHeader(question.question, index);
    question.answers.forEach((a, i) => {
      const x = offset + 240 + i * 240;
      const glow = this.add.image(0, 0, 'brick-glow').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setVisible(false);
      const r = this.add.sprite(0, 0, 'answer-bricks', 0).setDisplaySize(BRICK_WIDTH, BRICK_HEIGHT);
      const label = this.add.text(0, 0, a.label, { ...style(26, '#ffffff'), stroke: '#281912', strokeThickness: 4 }).setOrigin(0.5);
      const brick = this.add.container(x, 275, [glow, r, label]);
      const hit = this.add.zone(x, 275, BRICK_WIDTH, BRICK_HEIGHT); this.physics.add.existing(hit, true);
      this.physics.add.collider(this.p, hit, () => {
        const b = this.p.body as Phaser.Physics.Arcade.Body;
        if (!b.touching.up || this.answered.has(index)) return;
        this.p.setVelocityY(80); msg.setText(a.message).setVisible(true);
        if (a.correct) { glow.setVisible(true); this.win(index, x, r); } else {
          this.recordMistake(`original-${index}`, question.question, question.answers.find(answer => answer.correct)!.message);
          this.tone(180, 0);
          this.tweens.add({ targets: brick, x: { from: x - 9, to: x + 9 }, duration: 55, yoyo: true, repeat: 3, onComplete: () => brick.setX(x) });
        }
      });
    });
  }
  createBugQuestion() {
    const offset = Q.length * 960;
    const msg = this.questionHeader('Which food is not a significant source of protein?', Q.length);
    this.add.text(offset + 480, 115, 'Jump on the answer! Correct: +1 point | Wrong: -1 point',
      { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    if (!this.textures.exists('answer-bug')) {
      const g = this.add.graphics();
      g.lineStyle(3, INK).lineBetween(22, 32, 13, 41).lineBetween(34, 34, 32, 42)
        .lineBetween(48, 34, 54, 41).lineBetween(13, 16, 8, 7).lineBetween(21, 14, 22, 5);
      g.fillStyle(INK).fillEllipse(39, 25, 68, 34);
      g.fillStyle(0xa34f9f).fillEllipse(40, 24, 62, 28);
      g.lineStyle(2, INK).lineBetween(42, 10, 42, 38);
      g.fillStyle(0xfff4d6).fillCircle(15, 21, 5).fillCircle(26, 19, 5);
      g.fillStyle(INK).fillCircle(14, 21, 2).fillCircle(25, 19, 2);
      g.generateTexture('answer-bug', 76, 44);
      g.destroy();
    }
    BUG_ANSWERS.forEach((answer, i) => {
      const sprite = this.physics.add.sprite(offset + 200 + i * 280, C.floorY - 22, 'answer-bug')
        .setImmovable(true).setVelocityX(-BUG_SPEED);
      (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false).setSize(60, 30).setOffset(8, 14);
      const label = this.add.text(sprite.x, C.floorY - 62, answer.label,
        { ...style(20, '#ffffff'), backgroundColor: '#43224e', padding: { x: 8, y: 4 } }).setOrigin(0.5);
      this.bugs.push({ sprite, label });
      this.physics.add.overlap(this.p, sprite, () => {
        const player = this.p.body as Phaser.Physics.Arcade.Body;
        const bug = sprite.body as Phaser.Physics.Arcade.Body;
        if (this.bugAnswered || player.velocity.y <= 0 || player.prev.y + player.height > bug.top + 8) return;
        this.bugAnswered = true; this.bugCorrect = answer.correct;
        if (answer.correct) this.reward(); else {
          this.points--;
          this.recordMistake('bug', 'Which food is not a significant source of protein?', 'An apple is not a significant source of protein; eggs and chicken are.');
        }
        this.p.setVelocityY(-C.jump * 0.5);
        sprite.setTint(answer.correct ? 0x70ff70 : 0xff7777);
        this.bugs.forEach(b => b.sprite.setVelocityX(0).disableBody(false, false));
        msg.setText(answer.correct
          ? 'Well done! An apple is not a significant source of protein. +1 point!'
          : 'Not quite. The answer is apple. -1 point.').setVisible(true);
        if (answer.correct) { this.tone(988, 0); this.tone(1319, 0.1); }
        else this.tone(180, 0);
        this.updateResult();
      });
    });
  }
  createVines() {
    const offset = (Q.length + 1) * 960;
    this.questionHeader('Which planet is closest to the Sun?', Q.length + 1);
    this.add.text(offset + 480, 115, 'Cut the vines with your sword to find a hint and coins.',
      { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    this.add.text(offset + 480, 150, 'Earn a coin for every 3 correct answers in a row.',
      { ...style(17), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    const hint = this.add.text(offset + 480, 205, 'Hint: Mercury is the closest planet to the Sun.',
      { ...style(21), backgroundColor: '#fff4d6', padding: { x: 10, y: 6 } }).setOrigin(0.5).setVisible(false);
    [300, 480, 660].forEach((x, i) => {
      const vine = this.add.graphics();
      vine.lineStyle(12, 0x285e2d).lineBetween(0, -75, 0, 40);
      vine.fillStyle(0x519b45).fillEllipse(-17, -45, 37, 17).fillEllipse(17, -10, 37, 17).fillEllipse(-17, 25, 37, 17);
      const view = this.add.container(offset + x, C.floorY - 40, [vine]).setDepth(1);
      this.vines.push({ x: offset + x, view, cut: false });
      if (i === 1) view.setData('hint', hint);
    });
  }
  cutVines() {
    for (const vine of this.vines) {
      const distance = vine.x - this.p.x;
      if (vine.cut || Math.abs(distance) > 85 || (this.p.flipX ? distance > 15 : distance < -15)) continue;
      vine.cut = true; vine.view.setAlpha(0.25);
      const hint = vine.view.getData('hint') as Phaser.GameObjects.Text | undefined;
      if (hint) hint.setVisible(true);
      else { this.coins++; this.updateResult(); }
    }
  }
  createSorting() {
    const offset = (Q.length + 2) * 960;
    this.questionHeader('Sort the foods into the correct chests!', Q.length + 2);
    this.add.text(offset + 480, 115, 'Walk over the food sacks to pick them up and take each one to its chest.',
      { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    this.foodLabel = this.add.text(offset + 480, 165, '', { ...style(19), backgroundColor: '#fff4d6', padding: { x: 8, y: 5 } }).setOrigin(0.5);
    [{ name: 'Apple', group: 'Fruit', x: 180 }, { name: 'Egg', group: 'Protein', x: 310 }].forEach(food => {
      const image = this.add.image(0, 25, 'carry-sack').setOrigin(0.5, 1).setDisplaySize(39, 48);
      const label = this.add.text(0, -28, food.name, { ...style(18), backgroundColor: '#fff4d6' }).setOrigin(0.5, 1);
      const view = this.add.container(offset + food.x, C.floorY - 25, [image, label]);
      this.foods.push({ name: food.name, group: food.group, x: offset + food.x, view, collected: false });
    });
    [{ x: 570, label: 'Fruit' }, { x: 780, label: 'Protein' }].forEach(chest => {
      const x = offset + chest.x;
      const sprite = this.add.sprite(x, C.floorY - 652 * CHEST_SIZE / 704, 'sorting-chest', 0)
        .setOrigin(0.5, 0).setDisplaySize(CHEST_SIZE, CHEST_SIZE).setDepth(1);
      this.chests.push({ x, label: chest.label, sprite });
      this.add.text(x, C.floorY - CHEST_SIZE - 5, chest.label,
        { ...style(19, '#ffffff'), backgroundColor: '#433321', padding: { x: 7, y: 3 } }).setOrigin(0.5);
    });
  }
  updateSorting() {
    for (const chest of this.chests) {
      const near = Math.abs(this.p.x - chest.x) < CHEST_OPEN_DISTANCE && this.p.y > C.floorY - 105;
      const frame = near ? 1 : 0;
      if (chest.sprite.frame.name !== frame) chest.sprite.setFrame(frame);
    }
    if (!this.carriedFood) {
      this.carriedFood = this.foods.find(food => !food.collected && Math.abs(this.p.x - food.x) < 28 && this.p.y > C.floorY - 105);
      if (this.carriedFood) this.carriedFood.view.setVisible(false);
    }
    if (!this.carriedFood) return;
    const food = this.carriedFood;
    this.foodLabel?.setText(`Carrying: ${food.name}`);
    const chest = this.chests.find(item => Math.abs(this.p.x - item.x) < CHEST_DROP_DISTANCE && this.p.y > C.floorY - 105);
    if (!chest) return;
    const explanation = food.name === 'Apple' ? 'An apple is a fruit.' : 'An egg is a significant source of protein.';
    if (food.group === chest.label) {
      food.collected = true;
      this.completeActivity(`food-${food.name}`);
      this.foodLabel?.setText(`Correct! ${explanation}`);
    } else {
      food.view.setVisible(true);
      this.recordMistake(`food-${food.name}`, `Which chest should ${food.name} go in?`, explanation);
      this.foodLabel?.setText(`${food.name} does not belong in this chest. Pick it up again!`);
      this.tone(180, 0);
    }
    this.carriedFood = undefined;
  }
  createPlatforms() {
    const offset = (Q.length + 3) * 960;
    const msg = this.questionHeader('Which planet do we live on?', Q.length + 3);
    this.add.text(offset + 480, 115, 'Jump onto the platform with the correct answer.',
      { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    if (!this.textures.exists('answer-platform')) {
      const g = this.add.graphics();
      g.fillStyle(0x346b79).fillRoundedRect(0, 0, 140, 32, 8).lineStyle(4, INK).strokeRoundedRect(2, 2, 136, 28, 8);
      g.generateTexture('answer-platform', 140, 32); g.destroy();
    }
    ['Mars', 'Earth', 'Venus'].forEach((answer, i) => {
      const startX = offset + 240 + i * 240;
      const sprite = this.physics.add.sprite(startX, 380, 'answer-platform').setImmovable(true).setVelocityX(i === 1 ? -45 : 45);
      (sprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      const label = this.add.text(startX, 380, answer, style(19, '#ffffff')).setOrigin(0.5);
      this.platforms.push({ sprite, label, correct: answer === 'Earth', startX });
      this.physics.add.collider(this.p, sprite, () => {
        const player = this.p.body as Phaser.Physics.Arcade.Body;
        const platform = sprite.body as Phaser.Physics.Arcade.Body;
        if (!player.touching.down || !platform.touching.up || this.activityAnswers.has('platform') || this.time.now < this.platformCooldown) return;
        this.platformCooldown = this.time.now + 600;
        if (answer === 'Earth') {
          sprite.setTint(0x8fff8f); msg.setText('Correct! We live on planet Earth.').setVisible(true);
          this.completeActivity('platform');
        } else {
          this.recordMistake('platform', 'Which planet do we live on?', 'We live on planet Earth.');
          msg.setText('Not quite! Try another platform.').setVisible(true);
          this.p.setVelocityY(-300); this.tone(180, 0);
        }
      });
    });
  }
  createShield() {
    const offset = (Q.length + 4) * 960;
    this.questionHeader('True or false?', Q.length + 4);
    this.add.text(offset + 480, 115, 'Hold K / DEF to block true statements. Jump over false statements.',
      { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    this.shieldMessage = this.add.text(offset + 480, 165, '', { ...style(20), backgroundColor: '#fff4d6', padding: { x: 8, y: 5 } }).setOrigin(0.5);
    this.add.image(offset + 925, C.floorY, 'fire-antagonist')
      .setOrigin(0.5, 0.88).setDisplaySize(190, 190).setDepth(1);
    const flame = this.add.graphics();
    flame.fillStyle(0xd7380e).fillTriangle(-24, 0, 33, -19, 51, 0)
      .fillTriangle(-24, 0, 51, 0, 32, 19).fillCircle(-8, 0, 19);
    flame.fillStyle(0xff8a19).fillTriangle(-19, 0, 36, -10, 23, 0)
      .fillTriangle(-19, 0, 23, 0, 36, 10).fillCircle(-7, 0, 13);
    flame.fillStyle(0xffdf62).fillEllipse(-9, 0, 22, 16);
    const text = this.add.text(0, -52, '', { ...style(17, '#ffffff'), backgroundColor: '#80340e', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    this.shieldObject = this.add.container(0, C.floorY - 35, [flame, text]).setDepth(1).setVisible(false);
    this.shieldIndicator = this.add.text(0, 0, '🛡', style(28)).setOrigin(0.5).setDepth(3).setVisible(false);
  }
  updateShield(dt: number, defending: boolean) {
    const offset = (Q.length + 4) * 960;
    const indicator = this.shieldIndicator!;
    indicator.setPosition(this.p.x + (this.p.flipX ? -25 : 25), this.p.y - 5)
      .setVisible(defending && this.p.x >= offset && this.p.x < offset + 960);
    if (this.shieldRound >= SHIELD_QUESTIONS.length) return;
    if (this.p.x < offset + 60 || this.p.x > offset + 800) {
      this.shieldActive = false; this.shieldObject!.setVisible(false); return;
    }
    const question = SHIELD_QUESTIONS[this.shieldRound];
    if (!this.shieldActive) {
      this.shieldX = offset + FIRE_START_X;
      this.shieldObject!.setPosition(this.shieldX, FIRE_START_Y).setVisible(true);
      (this.shieldObject!.list[1] as Phaser.GameObjects.Text).setText(question.text);
      this.shieldMessage!.setText(`Statement ${this.shieldRound + 1}/${SHIELD_QUESTIONS.length}`);
      this.shieldActive = true;
    }
    this.shieldX -= 130 * dt / 1000;
    const travel = offset + FIRE_START_X - this.shieldX;
    this.shieldObject!.setPosition(this.shieldX, Phaser.Math.Linear(FIRE_START_Y, C.floorY - 35, Math.min(travel / 60, 1)));
    (this.shieldObject!.list[0] as Phaser.GameObjects.Graphics).setScale(1, 0.9 + 0.1 * Math.sin(this.time.now / 80));
    if (this.shieldX > this.p.x + 25) return;
    const player = this.p.body as Phaser.Physics.Arcade.Body;
    const jumped = player.bottom < C.floorY - 58;
    const success = question.truth ? defending && !jumped : jumped;
    this.shieldObject!.setVisible(false); this.shieldActive = false;
    if (success) {
      this.completeActivity(`shield-${this.shieldRound}`);
      this.shieldRound++;
      this.shieldMessage!.setText(`Correct! ${question.explanation}`);
    } else {
      this.recordMistake(`shield-${this.shieldRound}`, question.text, question.explanation);
      this.shieldMessage!.setText(`Try again! ${question.explanation}`);
      this.tone(180, 0);
    }
  }
  createGuardian() {
    const offset = (Q.length + 5) * 960;
    this.guardianMessage = this.questionHeader('', Q.length + 5);
    this.add.text(offset + 480, 115, 'Guardian: answer all three questions to open the path.',
      { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    const title = this.add.text(offset + 480, 62, '', style(26)).setOrigin(0.5);
    this.guardianMessage.setData('title', title);
    GUARDIAN_QUESTIONS[0].answers.forEach((_, i) => {
      const x = offset + 200 + i * 210;
      const glow = this.add.image(x, 275, 'brick-glow').setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35).setVisible(false);
      const brick = this.add.sprite(x, 275, 'answer-bricks', 0).setDisplaySize(BRICK_WIDTH, BRICK_HEIGHT);
      this.guardianLabels.push(this.add.text(x, 275, '', { ...style(23, '#ffffff'), stroke: '#281912', strokeThickness: 4 }).setOrigin(0.5));
      const hit = this.add.zone(x, 275, BRICK_WIDTH, BRICK_HEIGHT); this.physics.add.existing(hit, true);
      this.physics.add.collider(this.p, hit, () => {
        const body = this.p.body as Phaser.Physics.Arcade.Body;
        if (!body.touching.up || this.guardianRound >= GUARDIAN_QUESTIONS.length) return;
        this.p.setVelocityY(80);
        const question = GUARDIAN_QUESTIONS[this.guardianRound];
        if (i === question.correct) {
          glow.setVisible(true); brick.setFrame(1);
          this.time.delayedCall(500, () => { glow.setVisible(false); brick.setFrame(0); });
          this.completeActivity(`guardian-${this.guardianRound}`);
          this.guardianRound++;
          this.guardianMessage!.setText(question.explanation).setVisible(true);
          this.updateGuardian();
        } else {
          this.recordMistake(`guardian-${this.guardianRound}`, question.question, question.explanation);
          this.guardianMessage!.setText('Not quite! Try another answer.').setVisible(true);
          this.tone(180, 0);
        }
      });
    });
    this.guardianWallView = this.add.rectangle(offset + 800, 230, 36, 480, 0x395c37).setStrokeStyle(4, INK);
    this.add.text(offset + 800, 350, '🌳', style(38)).setOrigin(0.5);
    this.guardianWall = this.add.zone(offset + 800, 135, 36, 670); this.physics.add.existing(this.guardianWall, true);
    this.physics.add.collider(this.p, this.guardianWall);
    this.updateGuardian();
  }
  updateGuardian() {
    const title = this.guardianMessage!.getData('title') as Phaser.GameObjects.Text;
    if (this.guardianRound === GUARDIAN_QUESTIONS.length) {
      title.setText('The guardian opened the path!');
      this.guardianLabels.forEach(label => label.setText(''));
      this.guardianWall!.destroy(); this.guardianWallView!.setVisible(false);
      return;
    }
    const question = GUARDIAN_QUESTIONS[this.guardianRound];
    title.setText(question.question);
    this.guardianLabels.forEach((label, i) => label.setText(question.answers[i]));
  }
  createCampfire() {
    const offset = (Q.length + 6) * 960;
    this.questionHeader('Review campfire', Q.length + 6);
    this.add.text(offset + 480, 115, 'Review the questions you missed on your journey.',
      { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    this.add.text(offset + 190, 365, '🔥', style(65)).setOrigin(0.5);
    this.add.rectangle(offset + 530, 260, 650, 200, 0xfff4d6).setStrokeStyle(4, INK);
    this.reviewText = this.add.text(offset + 530, 245, '', { ...style(21), wordWrap: { width: 590 } }).setOrigin(0.5);
    this.add.text(offset + 530, 330, 'Next review (click or E)', { ...style(18, '#ffffff'), backgroundColor: '#1d4f91', padding: { x: 12, y: 7 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerup', () => this.nextReview());
    this.refreshReview();
  }
  nextReview() {
    if (this.mistakes.size) this.reviewIndex = (this.reviewIndex + 1) % this.mistakes.size;
    this.refreshReview();
  }
  refreshReview() {
    if (!this.reviewText) return;
    const items = [...this.mistakes.values()];
    if (!items.length) { this.reviewText.setText('No mistakes to review yet!'); return; }
    this.reviewIndex = Math.min(this.reviewIndex, items.length - 1);
    const item = items[this.reviewIndex];
    this.reviewText.setText(`${this.reviewIndex + 1}/${items.length}\n${item.question}\n\n${item.explanation}`);
  }
  recordMistake(id: string, question: string, explanation: string) {
    this.mistakes.set(id, { question, explanation });
    this.streak = 0;
    this.refreshReview(); this.updateResult();
  }
  reward(x = this.p.x, y = this.p.y - 40) {
    this.points++; this.streak++;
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
  completeActivity(id: string) {
    if (this.activityAnswers.has(id)) return;
    this.activityAnswers.add(id); this.reward();
    this.tone(988, 0); this.tone(1319, 0.1);
  }
  createAudioControls() {
    this.soundButton = this.add.text(18, 126, '', {
      ...style(16), backgroundColor: '#fff4d6', padding: { x: 8, y: 6 }
    }).setOrigin(0, 0.5).setScrollFactor(0).setDepth(5);
    const sound = this.sound;
    if (!('context' in sound)) {
      this.soundButton.setText('Som indisponível');
      return;
    }
    this.soundButton.setInteractive({ useHandCursor: true }).on('pointerup', () => this.toggleSound());
    this.updateSoundButton();
    const gain = sound.context.createGain();
    gain.gain.value = 0.5;
    gain.connect(sound.destination);
    this.ambientGain = gain;
    this.nextMusicTime = this.nextAnimalTime = this.musicStep = this.animalStep = 0;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gain.disconnect();
      this.ambientGain = undefined;
    });
  }
  updateSoundButton(muted = this.sound.mute) {
    const shortcut = this.sys.game.device.input.touch ? '' : ' (M)';
    this.soundButton.setText(`Som: ${muted ? 'desligado' : 'ligado'}${shortcut}`);
  }
  toggleSound() {
    if (!('context' in this.sound)) return;
    const muted = !this.sound.mute;
    this.sound.setMute(muted);
    this.updateSoundButton(muted);
  }
  updateAmbience() {
    const sound = this.sound;
    if (!this.ambientGain || !('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
    const now = sound.context.currentTime;
    if (now >= this.nextMusicTime) {
      const notes = [220, 261.63, 329.63, 392, 329.63, 261.63, 246.94, 220];
      const intervals = [3.2, 3.6, 3.3, 4];
      this.playAmbientNote(notes[this.musicStep % notes.length], 3.8, 0.025);
      if (this.musicStep % 4 === 0) this.playAmbientNote(this.musicStep % 8 === 0 ? 110 : 130.81, 6, 0.018);
      this.nextMusicTime = now + intervals[this.musicStep % intervals.length];
      this.musicStep++;
    }
    if (now >= this.nextAnimalTime) {
      this.playAnimalCall(this.animalStep % 3);
      this.animalStep++;
      this.nextAnimalTime = now + 7 + Math.random() * 5;
    }
  }
  playAmbientNote(frequency: number, duration: number, volume: number) {
    const sound = this.sound;
    if (!this.ambientGain || !('context' in sound)) return;
    const ctx = sound.context, time = ctx.currentTime;
    const oscillator = ctx.createOscillator(), gain = ctx.createGain();
    const harmonic = ctx.createOscillator(), harmonicGain = ctx.createGain();
    oscillator.type = 'sine'; oscillator.frequency.value = frequency;
    harmonic.type = 'sine'; harmonic.frequency.value = frequency * 2; harmonicGain.gain.value = 0.15;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(gain).connect(this.ambientGain);
    harmonic.connect(harmonicGain).connect(gain);
    oscillator.start(time); harmonic.start(time);
    oscillator.stop(time + duration); harmonic.stop(time + duration);
  }
  playAnimalCall(kind: number) {
    const sound = this.sound;
    if (!this.ambientGain || !('context' in sound)) return;
    const patterns = [
      [{ from: 1050, to: 1500, delay: 0, duration: 0.13 }, { from: 1250, to: 1750, delay: 0.2, duration: 0.12 },
        { from: 1350, to: 1050, delay: 0.38, duration: 0.16 }],
      [{ from: 260, to: 150, delay: 0, duration: 0.18 }, { from: 235, to: 140, delay: 0.27, duration: 0.2 }],
      [{ from: 540, to: 380, delay: 0, duration: 0.38 }, { from: 500, to: 350, delay: 0.6, duration: 0.45 }]
    ];
    const ctx = sound.context;
    for (const note of patterns[kind]) {
      const time = ctx.currentTime + note.delay;
      const oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.type = kind === 1 ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(note.from, time);
      oscillator.frequency.exponentialRampToValueAtTime(note.to, time + note.duration);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(kind === 0 ? 0.014 : 0.018, time + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + note.duration);
      oscillator.connect(gain).connect(this.ambientGain);
      oscillator.start(time); oscillator.stop(time + note.duration);
    }
  }
  tone(freq: number, at: number) {
    const sound = this.sound;
    if (!('context' in sound) || sound.mute) return;
    const ctx = sound.context;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.frequency.value = freq; g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g).connect(sound.destination); o.start(t); o.stop(t + 0.2);
  }
  playFootstep() {
    const sound = this.sound;
    if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
    const ctx = sound.context;
    if (this.footstepBuffers.length === 0) {
      for (let step = 0; step < 4; step++) {
        const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.13), ctx.sampleRate);
        const samples = buffer.getChannelData(0);
        let low = 0, mid = 0;
        for (let i = 0; i < samples.length; i++) {
          const time = i / ctx.sampleRate, noise = Math.random() * 2 - 1;
          low += 0.08 * (noise - low);
          mid += 0.3 * (noise - mid);
          const envelope = Math.min(time / 0.009, 1) * Math.exp(-time * 28);
          samples[i] = envelope * (low * 0.9 + (mid - low) * 0.16);
        }
        this.footstepBuffers.push(buffer);
      }
    }
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = this.footstepBuffers[this.footstepIndex];
    this.footstepIndex = (this.footstepIndex + 1) % this.footstepBuffers.length;
    source.playbackRate.value = 0.97 + Math.random() * 0.06;
    gain.gain.value = 0.16 + Math.random() * 0.04;
    source.connect(gain).connect(sound.destination);
    source.start();
  }
  playSwordSwish() {
    const sound = this.sound;
    if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
    const ctx = sound.context;
    if (!this.swordBuffer) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.18), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.swordBuffer = buffer;
    }
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    const time = ctx.currentTime;
    source.buffer = this.swordBuffer;
    filter.type = 'bandpass'; filter.Q.value = 0.8;
    filter.frequency.setValueAtTime(700, time);
    filter.frequency.exponentialRampToValueAtTime(2500, time + 0.07);
    filter.frequency.exponentialRampToValueAtTime(1000, time + 0.18);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.11, time + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
    source.connect(filter).connect(gain).connect(sound.destination);
    source.start(time);
  }
  playWoodBreak() {
    const sound = this.sound;
    if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
    const ctx = sound.context;
    if (!this.woodBreakBuffer) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.3), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      const cracks = [0, 0.045, 0.11, 0.17, 0.22];
      let filtered = 0;
      for (let i = 0; i < samples.length; i++) {
        const time = i / ctx.sampleRate;
        const noise = Math.random() * 2 - 1;
        filtered += 0.28 * (noise - filtered);
        const envelope = cracks.reduce((sum, start, index) =>
          sum + (time >= start ? Math.exp(-(time - start) * 70) * (1 - index * 0.13) : 0), 0);
        samples[i] = (filtered * 0.8 + noise * 0.2) * envelope +
          Math.sin(time * Math.PI * 2 * 170) * Math.exp(-time * 28) * 0.35;
      }
      this.woodBreakBuffer = buffer;
    }
    const source = ctx.createBufferSource(), gain = ctx.createGain();
    source.buffer = this.woodBreakBuffer;
    gain.gain.value = 0.2;
    source.connect(gain).connect(sound.destination);
    source.start();
  }
  playSkid() {
    const sound = this.sound;
    if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
    const ctx = sound.context;
    if (!this.skidBuffer) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.22), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      this.skidBuffer = buffer;
    }
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    const time = ctx.currentTime;
    source.buffer = this.skidBuffer;
    filter.type = 'bandpass'; filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(1500, time);
    filter.frequency.exponentialRampToValueAtTime(800, time + 0.22);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.07, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
    source.connect(filter).connect(gain).connect(sound.destination);
    source.start(time);
  }
  updateResult() {
    const correct = this.answered.size + (this.bugCorrect ? 1 : 0) + this.activityAnswers.size;
    this.result.setText(`Você acertou ${correct} de ${TOTAL_QUESTIONS} perguntas\nPontos: ${this.points}  |  Moedas: ${this.coins}`);
    this.scoreText.setText(`Pontos: ${this.points}  |  Moedas: ${this.coins}  |  Sequência: ${this.streak}`);
  }
  win(index: number, x: number, r: Phaser.GameObjects.Sprite) {
    this.answered.add(index); this.reward(x, 250);
    r.setFrame(1); this.tone(988, 0); this.tone(1319, 0.1);
  }
  update(_: number, dt: number) {
    this.updateAmbience();
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) this.toggleSound();
    if (this.rewardGlow.visible) this.rewardGlow.setPosition(this.p.x, this.p.y);
    for (const bug of this.bugs) {
      if (!this.bugAnswered && bug.sprite.x < Q.length * 960 + 40) {
        (bug.sprite.body as Phaser.Physics.Arcade.Body).reset(Q.length * 960 + 920, bug.sprite.y);
        bug.sprite.setVelocityX(-BUG_SPEED);
      }
      bug.label.setX(bug.sprite.x);
    }
    for (const platform of this.platforms) {
      if (platform.sprite.x > platform.startX + 55) platform.sprite.setVelocityX(-45);
      if (platform.sprite.x < platform.startX - 55) platform.sprite.setVelocityX(45);
      platform.label.setX(platform.sprite.x);
    }
    this.updateSorting();
    const held = { l: false, r: false, j: false, a: false, s: false };
    for (const q of this.input.manager.pointers) if (q.isDown)
      for (const b of this.pads) if (Phaser.Math.Distance.Between(q.x, q.y, b.x, 485) < 45) held[b.k] = true;
    const k = this.keys, b = this.p.body as Phaser.Physics.Arcade.Body;
    const left = held.l || k.LEFT.isDown || k.A.isDown, right = held.r || k.RIGHT.isDown || k.D.isDown;
    const jump = held.j || k.UP.isDown || k.SPACE.isDown;
    const attack = held.a || k.J.isDown;
    this.updateShield(dt, held.s || k.K.isDown);
    if (Math.abs(this.p.x - ((Q.length + 6) * 960 + 480)) < 480 && Phaser.Input.Keyboard.JustDown(k.E)) this.nextReview();
    this.p.setAccelerationX(left === right ? 0 : left ? -C.accel : C.accel);
    if (left !== right) this.p.setFlipX(left);
    const ground = b.blocked.down || b.touching.down;
    this.coyote = ground ? C.coyoteMs : this.coyote - dt;
    this.buffer = jump && !this.wasJump ? C.bufferMs : this.buffer - dt;
    if (this.buffer > 0 && this.coyote > 0) { this.p.setVelocityY(-C.jump); this.buffer = this.coyote = 0; }
    if (!jump && this.wasJump && b.velocity.y < 0) this.p.setVelocityY(b.velocity.y * C.jumpCut);
    this.wasJump = jump;
    const airborne = !ground || b.velocity.y < -1;
    const skid = ground && b.velocity.y >= 0 && left !== right &&
      (left ? b.velocity.x : -b.velocity.x) > C.speed * 0.6;
    if (skid && !this.skidding) this.playSkid();
    this.skidding = skid;
    const attacking = this.p.anims.isPlaying && this.p.anims.currentAnim?.key === 'character-attack';
    if (attack && !this.wasAttack && !attacking) this.p.play('character-attack');
    this.wasAttack = attack;
    if (this.p.anims.isPlaying && this.p.anims.currentAnim?.key === 'character-attack') {
      this.lastRunFrame = null;
    } else if (airborne) {
      this.lastRunFrame = null;
      this.p.anims.stop();
      this.p.setTexture('character', 0);
    } else if (Math.abs(b.velocity.x) > 10) {
      this.p.play('character-run', true);
      const frame = this.p.anims.currentFrame?.textureFrame ?? null;
      // Frames 1 and 5 show the planted foot in the running sprite sheet.
      if ((frame === 1 || frame === 5) && frame !== this.lastRunFrame) this.playFootstep();
      this.lastRunFrame = frame;
    } else {
      this.lastRunFrame = null;
      this.p.play('character-idle', true);
    }
    const carrying = !!this.carriedFood;
    this.p.setVisible(!carrying);
    this.carryingSprite.setVisible(carrying).setFlipX(this.p.flipX);
    if (carrying) {
      const frame = this.p.anims.isPlaying && this.p.anims.currentAnim?.key === 'character-run'
        ? this.p.anims.currentFrame?.textureFrame ?? 0 : 0;
      this.carryingSprite.setFrame(frame);
    }
  }
}
(window as any).game = new Phaser.Game({ type: Phaser.AUTO, parent: 'g', width: 960, height: 540,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  physics: { default: 'arcade' },
  scene: Play });
