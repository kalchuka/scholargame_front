import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { knight } from '../player/characters/knight/character';
import { jungleAssets, questions, BUG_SPEED } from '../worlds/jungle/world';
import { INK, style } from '../ui/style';
import { questionHeader, createQuestion, createBrickQuestion, createBugQuestion, burrowPuff } from '../activities/questions';
import { createObstacles, hitLogs, createVines } from '../worlds/jungle/obstacles';
import { createSorting, dropFood, updateSorting } from '../activities/sorting';
import type { Food, Chest } from '../activities/sorting';
import { createPlatforms } from '../activities/platforms';
import { createShield, updateShield } from '../activities/shield';
import type { ShieldEncounter } from '../activities/shield';
import { createGuardian } from '../activities/guardian';
import { createAnswerTarget, hitSlashTargets } from '../activities/slash';
import type { SlashTarget } from '../systems/slashTargets';
import { recordMistake, reward, completeActivity, updateResult } from '../systems/scoring';
import { parseQuestionBank, createQuestionPlan, countQuestions } from '../systems/questionPlan';
import { bugBurrowPosition, BURROW_DEPTH } from '../systems/bugBurrows';
import type { Activity } from '../systems/questionPlan';
import { createAudioControls, updateSoundButton, toggleSound, tone, playFootstep, playSwordSwish, playWoodBreak, playGateCreak, playSkid } from '../systems/audio';
import { updatePlayer } from '../player/controller';

export class WorldScene extends Phaser.Scene {
  p!: Phaser.Physics.Arcade.Sprite; keys: any;
  carryingSprite!: Phaser.GameObjects.Sprite;
  defendingSprite!: Phaser.GameObjects.Sprite;
  rewardGlow!: Phaser.GameObjects.Image;
  soundButton!: Phaser.GameObjects.Text;
  result!: Phaser.GameObjects.Text; scoreText!: Phaser.GameObjects.Text;
  activityPlan: Activity[] = []; totalQuestions = 0;
  activityAnswers = new Set<string>();
  mistakes = new Map<string, { question: string; explanation: string }>();
  streak = 0; coins = 0;
  vineCurtain?: { startX: number; armed: boolean; arm: () => void };
  logs: { x: number; hits: number; view: Phaser.GameObjects.Image; hit: Phaser.GameObjects.Zone;
    collider: Phaser.Physics.Arcade.Collider; hint?: Phaser.GameObjects.Text }[] = [];
  foods: Food[] = [];
  chests: Chest[] = [];
  carriedFood?: Food;
  dropButton?: Phaser.GameObjects.Container;
  platformSteps: { sprite: Phaser.Physics.Arcade.Sprite; startX: number; range: number; speed: number }[] = [];
  shields: ShieldEncounter[] = [];
  shieldKnockbackUntil = 0;
  bugs: { sprite: Phaser.Physics.Arcade.Sprite; label: Phaser.GameObjects.Text;
    left: number; right: number; state: { resolved: boolean }; visibility: number }[] = [];
  bugBurrows: { x: number; mask: Phaser.Display.Masks.GeometryMask }[] = [];
  burrowTrapped = false;
  burrowSafeUntil = 0;
  slashTargets: SlashTarget[] = [];
  points = 0;
  coyote = 0; buffer = 0; wasJump = false; wasAttack = false; wasDrop = false;
  footstepBuffers: AudioBuffer[] = []; footstepIndex = 0;
  swordBuffer?: AudioBuffer;
  woodBreakBuffer?: AudioBuffer;
  skidBuffer?: AudioBuffer; skidding = false;
  lastRunFrame: string | number | null = null;
  pads: { x: number; k: 'l' | 'r' | 'j' | 'a' | 's' | 'drop' }[] = [
    { x: 60, k: 'l' }, { x: 160, k: 'r' }, { x: 565, k: 'drop' },
    { x: 665, k: 's' }, { x: 765, k: 'a' }, { x: 865, k: 'j' }
  ];
  questionHeader = questionHeader;
  createQuestion = createQuestion;
  createBrickQuestion = createBrickQuestion;
  createBugQuestion = createBugQuestion;
  burrowPuff = burrowPuff;
  createObstacles = createObstacles;
  hitLogs = hitLogs;
  createVines = createVines;
  createSorting = createSorting;
  dropFood = dropFood;
  updateSorting = updateSorting;
  createPlatforms = createPlatforms;
  createShield = createShield;
  updateShield = updateShield;
  createGuardian = createGuardian;
  createAnswerTarget = createAnswerTarget;
  hitSlashTargets = hitSlashTargets;
  recordMistake = recordMistake;
  reward = reward;
  completeActivity = completeActivity;
  updateResult = updateResult;
  createAudioControls = createAudioControls;
  updateSoundButton = updateSoundButton;
  toggleSound = toggleSound;
  tone = tone;
  playFootstep = playFootstep;
  playSwordSwish = playSwordSwish;
  playWoodBreak = playWoodBreak;
  playGateCreak = playGateCreak;
  playSkid = playSkid;
  updatePlayer = updatePlayer;
  preload() {
    this.load.image('bg', jungleAssets.forest);
    this.load.audio('forest-music', jungleAssets.forestMusic);
    this.load.audio('forest-ambience', jungleAssets.forestAmbience);
    this.load.spritesheet('character', knight.run, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.spritesheet('character-idle', knight.idle, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.spritesheet('character-attack', knight.attack, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.spritesheet('character-carry', knight.carry, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.spritesheet('character-carry-idle', knight.carryIdle, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.spritesheet('character-carry-attack', knight.carryAttack, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.spritesheet('character-carry-shield', knight.carryShield, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.spritesheet('character-shield', knight.shield, { frameWidth: knight.frameWidth, frameHeight: knight.frameHeight });
    this.load.image('carry-sack', jungleAssets.carrySack);
    this.load.image('fallen-log', jungleAssets.fallenLog);
    this.load.image('log-step', jungleAssets.logStep);
    this.load.spritesheet('dragon-forward', jungleAssets.dragonForward, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('dragon-backward', jungleAssets.dragonBackward, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('dragon-idle', jungleAssets.dragonIdle, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('dragon-fire', jungleAssets.dragonFire, { frameWidth: 512, frameHeight: 512 });
    this.load.spritesheet('sorting-chest', jungleAssets.sortingChest, { frameWidth: 704, frameHeight: 704 });
    this.load.spritesheet('answer-bricks', jungleAssets.answerBricks, { frameWidth: 520, frameHeight: 520 });
    this.load.spritesheet('answer-bug-moving', jungleAssets.answerBugMoving, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('answer-bug-correct', jungleAssets.answerBugCorrect, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('answer-bug-other', jungleAssets.answerBugOther, { frameWidth: 352, frameHeight: 352 });
    this.load.spritesheet('bug-burrow', jungleAssets.bugBurrow, { frameWidth: 280, frameHeight: 100 });
  }
  create() {
    const bank = parseQuestionBank(questions);
    this.activityPlan = createQuestionPlan(bank);
    this.totalQuestions = countQuestions(bank);
    this.activityAnswers.clear(); this.mistakes.clear();
    this.streak = this.coins = 0;
    this.vineCurtain = undefined; this.logs = []; this.foods = []; this.chests = []; this.carriedFood = undefined; this.dropButton = undefined;
    this.platformSteps = []; this.shields = [];
    this.shieldKnockbackUntil = 0;
    this.bugs = []; this.bugBurrows = []; this.burrowTrapped = false; this.burrowSafeUntil = 0; this.slashTargets = []; this.points = 0;
    this.coyote = this.buffer = 0; this.wasJump = this.wasAttack = this.wasDrop = false;
    this.lastRunFrame = null; this.footstepIndex = 0; this.skidding = false;
    const endSection = this.activityPlan.length + 1;
    const worldWidth = (endSection + 1) * 960;
    if (!this.textures.exists('bg-seamless')) {
      const source = this.textures.get('bg').getSourceImage();
      if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) {
        throw new Error('The bg texture must have an image or canvas source');
      }
      const seamless = this.textures.createCanvas('bg-seamless', 1920, 540);
      if (!seamless) throw new Error('Could not create the seamless background texture');
      const ctx = seamless.getContext();
      ctx.drawImage(source, 0, 0, 960, 540);
      ctx.save();
      ctx.translate(1920, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(source, 0, 0, 960, 540);
      ctx.restore();
      seamless.refresh();
    }
    this.add.tileSprite(worldWidth / 2, 270, worldWidth, 540, 'bg-seamless');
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
    if (!this.anims.exists('answer-bug-walk')) {
      this.anims.create({ key: 'answer-bug-walk', frames: this.anims.generateFrameNumbers('answer-bug-moving', { start: 0, end: 7 }), frameRate: 10, repeat: -1 });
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
    this.rewardGlow = this.add.image(this.p.x, this.p.y, 'reward-glow')
      .setBlendMode(Phaser.BlendModes.ADD).setDepth(1.9).setVisible(false);
    this.p.on(Phaser.Animations.Events.ANIMATION_UPDATE, (animation: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
      if (animation.key === 'character-attack' && frame.textureFrame === 3) {
        this.playSwordSwish(); this.hitLogs(); this.hitSlashTargets();
      }
    });
    const scale = 82 / this.p.height;
    this.p.setScale(scale);
    this.carryingSprite = this.add.sprite(this.p.x, this.p.y, 'character-carry', 0)
      .setScale(scale).setDepth(2).setVisible(false);
    this.defendingSprite = this.add.sprite(this.p.x, this.p.y, 'character-shield', 0)
      .setScale(scale).setDepth(2).setVisible(false);
    const syncCharacterPositions = () => {
      this.carryingSprite.setPosition(this.p.x, this.p.y);
      this.defendingSprite.setPosition(this.p.x, this.p.y);
    };
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, syncCharacterPositions);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, syncCharacterPositions));
    (this.p.body as Phaser.Physics.Arcade.Body).setSize(30 / scale, 66 / scale)
      .setOffset((this.p.width - 30 / scale) / 2, 12 / scale).setGravityY(C.gravity)
      .setMaxVelocityX(C.speed).setDragX(C.drag);
    this.cameras.main.setBounds(0, 0, worldWidth, 540).startFollow(this.p);
    this.createObstacles();
    this.activityPlan.forEach((activity, index) => {
      switch (activity.kind) {
        case 'bricks': this.createBrickQuestion(activity.question, index); break;
        case 'ropes': this.createQuestion(activity.question, index); break;
        case 'bugs': this.createBugQuestion(activity.question, index); break;
        case 'platforms': this.createPlatforms(activity.question, index); break;
        case 'guardian': this.createGuardian(activity.questions, index); break;
        case 'shield': this.createShield(activity.question, index); break;
        case 'sorting': this.createSorting(activity.question, index); break;
      }
    });
    this.createVines();
    const endX = endSection * 960 + 480;
    this.add.rectangle(endX, 220, 560, 240, 0xfff4d6).setStrokeStyle(5, INK);
    this.add.text(endX, 145, 'Fim da jornada!', style(38)).setOrigin(0.5);
    this.result = this.add.text(endX, 215, '', style(26)).setOrigin(0.5);
    this.scoreText = this.add.text(940, 20, '', { ...style(16), backgroundColor: '#fff4d6', padding: { x: 6, y: 3 } })
      .setOrigin(1, 0.5).setScrollFactor(0).setDepth(3);
    this.updateResult();
    this.add.text(endX, 285, 'Jogar de novo', { ...style(22, '#ffffff'), backgroundColor: '#1d4f91', padding: { x: 22, y: 10 } })
      .setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerup', () => this.scene.restart());
    this.keys = this.input.keyboard!.addKeys('LEFT,RIGHT,UP,SPACE,A,D,J,K,E,F');
    this.keys.M = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.createAudioControls();
    if (this.input.manager.pointers.length < 4) this.input.addPointer(4 - this.input.manager.pointers.length);
    if (this.sys.game.device.input.touch) this.pads.forEach(b => {
      if (b.k === 'drop') {
        const circle = this.add.circle(0, 0, 42, 0xfff4d6, 0.75).setStrokeStyle(4, INK);
        const text = this.add.text(0, 0, 'DROP', style(18)).setOrigin(0.5);
        this.dropButton = this.add.container(b.x, 485, [circle, text]).setScrollFactor(0).setDepth(3).setVisible(false);
        return;
      }
      this.add.circle(b.x, 485, 42, 0xfff4d6, 0.75).setStrokeStyle(4, INK).setScrollFactor(0).setDepth(3);
      this.add.text(b.x, 485, { l: '◀', r: '▶', j: '▲', a: 'ATQ', s: 'DEF' }[b.k], style(b.k === 'a' || b.k === 's' ? 20 : 32))
        .setOrigin(0.5).setScrollFactor(0).setDepth(3);
    }); else this.add.text(940, 520, 'J: atacar  |  K: defender  |  F: soltar saco', style(16, '#ffffff')).setOrigin(1).setScrollFactor(0).setDepth(3);
  }
  update(_: number, dt: number) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) this.toggleSound();
    if (this.rewardGlow.visible) this.rewardGlow.setPosition(this.p.x, this.p.y);
    for (const bug of this.bugs) {
      if (!bug.state.resolved) {
        const { x, visibility } = bugBurrowPosition(bug.sprite.x, bug.left, bug.right);
        const y = C.floorY + 12 + (1 - visibility) * BURROW_DEPTH;
        // Tip nose-first into the left burrow, nose-up out of the right one.
        bug.sprite.setAngle((1 - visibility) * (x < (bug.left + bug.right) / 2 ? -22 : 22));
        if ((bug.visibility > 0) !== (visibility > 0)) this.burrowPuff(visibility > 0 ? bug.right : bug.left);
        bug.visibility = visibility;
        if (x !== bug.sprite.x) {
          (bug.sprite.body as Phaser.Physics.Arcade.Body).reset(x, y);
          bug.sprite.setVelocityX(-BUG_SPEED);
        } else {
          bug.sprite.setY(y);
        }
        bug.label.setAlpha(Math.max(0, visibility * 1.4 - 0.4));
        bug.label.setY(C.floorY - 54 + (1 - visibility) * 20);
      }
      bug.label.setX(bug.sprite.x);
    }
    for (const step of this.platformSteps) {
      if (step.sprite.x >= step.startX + step.range) step.sprite.setVelocityX(-step.speed);
      if (step.sprite.x <= step.startX - step.range) step.sprite.setVelocityX(step.speed);
    }
    if (this.vineCurtain && !this.vineCurtain.armed && this.p.x > this.vineCurtain.startX) {
      this.vineCurtain.armed = true; this.vineCurtain.arm();
    }
    this.updatePlayer(dt);
  }
}
