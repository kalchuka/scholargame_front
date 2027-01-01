import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { getCharacter } from '../player/characters/registry';
import type { CharacterDef } from '../player/characters/registry';
import { getWorld } from '../worlds/registry';
import type { WorldDef } from '../worlds/registry';
import { BUG_SPEED } from '../worlds/jungle/world';
import { t } from '../i18n';
import { INK, style } from '../ui/style';
import { createFinalBoard } from '../ui/finalBoard';
import type { FinalBoardController } from '../ui/finalBoard';
import { questionHeader, createQuestion, createBrickQuestion, createBugQuestion, burrowPuff } from '../activities/questions';
import { createObstacles, hitLogs, createVines } from '../worlds/jungle/obstacles';
import { createJungleWildlife } from '../worlds/jungle/wildlife';
import { createCityObstacles } from '../worlds/city/obstacles';
import { createCityStreetLife } from '../worlds/city/streetLife';
import { createSorting, findNearbyFood, pickFood, dropFood, updateSorting } from '../activities/sorting';
import type { Food, Chest } from '../activities/sorting';
import { createPlatforms } from '../activities/platforms';
import { createMushrooms } from '../activities/mushrooms';
import { createBridge, updateBridge } from '../activities/bridge';
import type { BridgeEncounter } from '../activities/bridge';
import { createStream } from '../activities/stream';
import { createClaw } from '../worlds/city/activities/claw';
import { createBasketball } from '../worlds/city/activities/basketball';
import { createSkateboard } from '../worlds/city/activities/skateboard';
import { createMural } from '../worlds/city/activities/mural';
import { createFoodTruck } from '../worlds/city/activities/foodtruck';
import { createAwningParkour } from '../worlds/city/activities/awning';
import { createShield, updateShield } from '../activities/shield';
import type { ShieldEncounter } from '../activities/shield';
import { createGuardian } from '../activities/guardian';
import { createAnswerTarget, hitSlashTargets } from '../activities/slash';
import type { SlashTarget } from '../systems/slashTargets';
import { recordMistake, reward, flyCoinToHud, completeActivity, updateResult } from '../systems/scoring';
import { parseQuestionBank, createQuestionPlan, createCityQuestionPlan, countQuestions, dedupeQuestions } from '../systems/questionPlan';
import { bugBurrowPosition, BURROW_DEPTH } from '../systems/bugBurrows';
import type { Activity, Question } from '../systems/questionPlan';
import type { DifficultyLevel, SubjectId } from '../content/registry';
import { createAudioControls, updateSoundButton, toggleSound, tone, playFootstep, playSwordSwish, playWoodBreak, playGateCreak, playSkid, playJackpot, playBallBounce, updateSkateRoll, stopSkateRoll, playCanRattle, updateSprayHiss, stopSprayHiss } from '../systems/audio';
import { updatePlayer } from '../player/controller';

export class WorldScene extends Phaser.Scene {
  p!: Phaser.Physics.Arcade.Sprite; keys: any;
  carryingSprite!: Phaser.GameObjects.Sprite;
  defendingSprite!: Phaser.GameObjects.Sprite;
  dribbleSprite?: Phaser.GameObjects.Sprite;
  basketballDribbling = false;
  basketballHolding = false;
  citySuppressAttack = false;
  skateRiding = false;
  skateRampRollSpeed = 0;
  activeSkateboard?: { dismount: (dropX: number) => void };
  skateRollNode?: { source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode };
  sprayHissNode?: { source: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode };
  skateRollDist = 0;
  cityInteractMode: 'pick' | 'drop' | null = null;
  cityInteractPressed = false;
  cityInteractHeld = false;
  cityShootHeld = false;
  cityBackFacing = false;
  rewardGlow!: Phaser.GameObjects.Image;
  playerAura!: Phaser.GameObjects.Image;
  playerShadow!: Phaser.GameObjects.Image;
  isMobile = false;
  floorY = C.floorY;
  selectedWorld: WorldDef = getWorld();
  selectedCharacter: CharacterDef = getCharacter();
  selectedSubject: SubjectId = 'science';
  selectedLevel: DifficultyLevel = 1;
  selectedQuestions?: Question[];
  selectedPoolSize = 30;
  onLoadProgress?: (value: number) => void;
  onWorldReady?: () => void;
  onExitToMenu?: () => void;
  onRestartRun?: () => void;
  menuButton?: Phaser.GameObjects.Text;
  soundButton!: Phaser.GameObjects.Text;
  hudRoot!: Phaser.GameObjects.Container;
  hudCanvas!: Phaser.GameObjects.Container;
  scorePlaque?: Phaser.GameObjects.Image;
  scorePillG?: Phaser.GameObjects.Graphics;
  scorePointsText!: Phaser.GameObjects.Text;
  scoreText!: Phaser.GameObjects.Text;
  scoreHud!: Phaser.GameObjects.Container;
  scoreCoin!: Phaser.GameObjects.Image;
  scoreGlow!: Phaser.GameObjects.Image;
  runStartTime = 0;
  runElapsedMs = 0;
  runTimerStopped = false;
  lastTimerSec = -1;
  questionHud!: Phaser.GameObjects.Container;
  questionPillG!: Phaser.GameObjects.Graphics;
  questionHudTag!: Phaser.GameObjects.Text;
  questionHudTitle!: Phaser.GameObjects.Text;
  questionHudHint!: Phaser.GameObjects.Text;
  questionHudFeedback!: Phaser.GameObjects.Text;
  lastPickHintFoodId?: string;
  finalBoard?: FinalBoardController;
  sectionHeaders = new Map<number, { question: string; hint: string; feedback: string }>();
  activeSection = -1;
  activeHudPreviewNext = false;
  endSection = 0;
  activityPlan: Activity[] = []; totalQuestions = 0;
  activityAnswers = new Set<string>();
  mistakes = new Map<string, { question: string; explanation: string }>();
  streak = 0; bestStreak = 0; coins = 0;
  vineCurtain?: { startX: number; armed: boolean; arm: () => void };
  logs: { x: number; hits: number; view: Phaser.GameObjects.Image; hit: Phaser.GameObjects.Zone;
    collider: Phaser.Physics.Arcade.Collider; hint?: Phaser.GameObjects.Text }[] = [];
  foods: Food[] = [];
  chests: Chest[] = [];
  carriedFood?: Food;
  dropButton?: Phaser.GameObjects.Container;
  dropButtonLabel?: Phaser.GameObjects.Text;
  platformSteps: { sprite: Phaser.Physics.Arcade.Sprite; startX: number; range: number; speed: number }[] = [];
  shields: ShieldEncounter[] = [];
  bridges: BridgeEncounter[] = [];
  shieldKnockbackUntil = 0;
  bugs: { sprite: Phaser.Physics.Arcade.Sprite; label: Phaser.GameObjects.Text; shadow: Phaser.GameObjects.Image;
    left: number; right: number; state: { resolved: boolean }; visibility: number }[] = [];
  bugBurrows: { x: number; mask: Phaser.Display.Masks.GeometryMask }[] = [];
  burrowTrapped = false;
  burrowSafeUntil = 0;
  slashTargets: SlashTarget[] = [];
  points = 0;
  coyote = 0; buffer = 0; wasJump = false; wasAttack = false; wasDrop = false;
  footstepBuffers: AudioBuffer[] = []; footstepIndex = 0;
  streamedTracks: HTMLAudioElement[] = [];
  cityMusic?: { start: () => void; setMuted: (muted: boolean) => void; stop: () => void };
  carrySound?: Phaser.Sound.BaseSound;
  swordBuffer?: AudioBuffer;
  woodBreakBuffer?: AudioBuffer;
  skidBuffer?: AudioBuffer; skidding = false;
  lastRunFrame: string | number | null = null;
  lastDribbleFrame: string | number | null = null;
  pads: { x: number; y: number; k: 'j' | 'a' | 's' | 'drop' }[] = [
    { x: 788, y: 396, k: 'drop' },
    { x: 702, y: 482, k: 's' },
    { x: 788, y: 476, k: 'a' },
    { x: 878, y: 466, k: 'j' }
  ];
  stick?: {
    restX: number; restY: number;
    anchorX: number; anchorY: number;
    pointerId: number | null; valueX: number;
    container: Phaser.GameObjects.Container;
    leftBg: Phaser.GameObjects.Graphics;
    rightBg: Phaser.GameObjects.Graphics;
    leftArrow: Phaser.GameObjects.Text;
    rightArrow: Phaser.GameObjects.Text;
  };
  questionHeader = questionHeader;
  createQuestion = createQuestion;
  createBrickQuestion = createBrickQuestion;
  createBugQuestion = createBugQuestion;
  burrowPuff = burrowPuff;
  createObstacles = createObstacles;
  createJungleWildlife = createJungleWildlife;
  createCityObstacles = createCityObstacles;
  createCityStreetLife = createCityStreetLife;
  hitLogs = hitLogs;
  createVines = createVines;
  createSorting = createSorting;
  findNearbyFood = findNearbyFood;
  pickFood = pickFood;
  dropFood = dropFood;
  updateSorting = updateSorting;
  createPlatforms = createPlatforms;
  createMushrooms = createMushrooms;
  createBridge = createBridge;
  updateBridge = updateBridge;
  createStream = createStream;
  createClaw = createClaw;
  createBasketball = createBasketball;
  createSkateboard = createSkateboard;
  createMural = createMural;
  createFoodTruck = createFoodTruck;
  createAwningParkour = createAwningParkour;
  createShield = createShield;
  updateShield = updateShield;
  createGuardian = createGuardian;
  createAnswerTarget = createAnswerTarget;
  hitSlashTargets = hitSlashTargets;
  recordMistake = recordMistake;
  reward = reward;
  flyCoinToHud = flyCoinToHud;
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
  playJackpot = playJackpot;
  playBallBounce = playBallBounce;
  updateSkateRoll = updateSkateRoll;
  stopSkateRoll = stopSkateRoll;
  playCanRattle = playCanRattle;
  updateSprayHiss = updateSprayHiss;
  stopSprayHiss = stopSprayHiss;
  updatePlayer = updatePlayer;
  init(data?: {
    worldId?: string;
    characterId?: string;
    subjectId?: SubjectId;
    level?: DifficultyLevel;
    questions?: Question[];
    poolSize?: number;
    onLoadProgress?: (value: number) => void;
    onWorldReady?: () => void;
    onExitToMenu?: () => void;
    onRestartRun?: () => void;
  }) {
    this.selectedWorld = getWorld(data?.worldId);
    this.selectedCharacter = getCharacter(data?.characterId);
    this.selectedSubject = data?.subjectId ?? 'science';
    this.selectedLevel = data?.level ?? 1;
    this.selectedQuestions = data?.questions;
    this.selectedPoolSize = data?.poolSize ?? 30;
    if (data?.onLoadProgress) this.onLoadProgress = data.onLoadProgress;
    if (data?.onWorldReady) this.onWorldReady = data.onWorldReady;
    if (data?.onExitToMenu) this.onExitToMenu = data.onExitToMenu;
    if (data?.onRestartRun) this.onRestartRun = data.onRestartRun;
  }
  exitToMenu() {
    this.onExitToMenu?.();
  }
  restartRun() {
    if (this.onRestartRun) this.onRestartRun();
    else this.scene.restart();
  }
  dismountSkateboard(dropX?: number) {
    this.activeSkateboard?.dismount(dropX ?? this.p.x);
  }
  preload() {
    this.load.on('progress', (value: number) => this.onLoadProgress?.(value));
    const isJungle = this.selectedWorld.id === 'jungle';
    this.floorY = isJungle ? C.floorY : 490;
    const bank = dedupeQuestions(
      this.selectedQuestions?.length
        ? this.selectedQuestions
        : parseQuestionBank(this.selectedWorld.questions)
    );
    this.activityPlan = isJungle ? createQuestionPlan(bank) : createCityQuestionPlan(bank);
    if (isJungle) {
      // Pin jungle stream to section 1 (index 0) and rope-pulley bridge to section 2 (index 1) when available.
      const streamIdx = this.activityPlan.findIndex(a => a.kind !== 'guardian' && a.kind !== 'sorting' && a.question.type === 'multiple-choice');
      if (streamIdx !== -1) {
        const picked = this.activityPlan[streamIdx];
        if (picked.kind !== 'guardian' && picked.kind !== 'sorting' && picked.question.type === 'multiple-choice') {
          this.activityPlan.splice(streamIdx, 1);
          this.activityPlan.unshift({ kind: 'stream', question: picked.question });
        }
      }
      const bridgeIdx = this.activityPlan.findIndex((a, i) => i > 0 && a.kind !== 'guardian' && a.kind !== 'sorting' && a.question.type === 'multiple-choice');
      if (bridgeIdx !== -1) {
        const picked = this.activityPlan[bridgeIdx];
        if (picked.kind !== 'guardian' && picked.kind !== 'sorting' && picked.question.type === 'multiple-choice') {
          this.activityPlan.splice(bridgeIdx, 1);
          this.activityPlan.splice(Math.min(1, this.activityPlan.length), 0, { kind: 'bridge', question: picked.question });
        }
      }
      // Ensure pinning stream/bridge never leaves two identical mechanics adjacent
      for (let i = 1; i < this.activityPlan.length; i++) {
        if (this.activityPlan[i].kind === this.activityPlan[i - 1].kind) {
          const cur = this.activityPlan[i];
          if (cur.kind !== 'guardian' && cur.kind !== 'sorting' && cur.kind !== 'shield' && cur.question.type === 'multiple-choice') {
            const alts = (['bricks', 'ropes', 'bugs', 'platforms', 'mushrooms', 'vines'] as const)
              .filter(k => k !== this.activityPlan[i - 1].kind && k !== this.activityPlan[i + 1]?.kind);
            if (alts.length) this.activityPlan[i] = { kind: alts[0], question: cur.question };
          }
        }
      }
    }
    this.totalQuestions = countQuestions(bank);

    // Load only the assets actually needed by the active mechanics in this world/run.
    const kinds = new Set(this.activityPlan.map(a => a.kind));
    const needsCarry = kinds.has('sorting') || kinds.has('bridge');
    const worldAssets = this.selectedWorld.assets;
    const charSprites = this.selectedCharacter.sprites;

    const bgKey = `bg-seamless-${this.selectedWorld.id}`;
    if (!this.textures.exists(bgKey)) {
      this.load.image('bg', worldAssets.forest);
    }
    if (needsCarry) this.load.audio('bag-lift', worldAssets.bagLift);
    this.load.spritesheet('character', charSprites.run, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    this.load.spritesheet('character-idle', charSprites.idle, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    this.load.spritesheet('character-attack', charSprites.attack, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    this.load.spritesheet('character-shield', charSprites.shield, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    if (needsCarry) {
      this.load.spritesheet('character-carry', charSprites.carry, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
      this.load.spritesheet('character-carry-idle', charSprites.carryIdle, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
      this.load.spritesheet('character-carry-attack', charSprites.carryAttack, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
      this.load.spritesheet('character-carry-shield', charSprites.carryShield, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
      this.load.image('carry-sack', worldAssets.carrySack);
    }
    if (isJungle) {
      this.load.image('fallen-log', worldAssets.fallenLog);
      this.load.image('jungle-rock', worldAssets.jungleRock);
    } else {
      if (worldAssets.cityCrate) this.load.image('city-crate', worldAssets.cityCrate);
      if (worldAssets.cityUtilityBox) this.load.image('city-utility-box', worldAssets.cityUtilityBox);
      if (worldAssets.cityDumpster) this.load.image('city-dumpster', worldAssets.cityDumpster);
      if (worldAssets.cityCone) this.load.image('city-cone', worldAssets.cityCone);
    }
    this.load.image('hud-score-panel', worldAssets.hudScorePanel);
    this.load.image('hud-square-board', worldAssets.hudSquareBoard);
    this.load.image('gold-coin', worldAssets.goldCoin);

    if (kinds.has('platforms') || kinds.has('stream')) {
      this.load.image('log-step', worldAssets.logStep);
    }
    if (kinds.has('shield')) {
      this.load.spritesheet('dragon-forward', worldAssets.dragonForward, { frameWidth: 256, frameHeight: 256 });
      this.load.spritesheet('dragon-backward', worldAssets.dragonBackward, { frameWidth: 256, frameHeight: 256 });
      this.load.spritesheet('dragon-idle', worldAssets.dragonIdle, { frameWidth: 256, frameHeight: 256 });
      this.load.spritesheet('dragon-fire', worldAssets.dragonFire, { frameWidth: 192, frameHeight: 192 });
    }
    if (kinds.has('sorting')) {
      this.load.spritesheet('sorting-chest', worldAssets.sortingChest, { frameWidth: 256, frameHeight: 256 });
    }
    if (kinds.has('bricks') || kinds.has('guardian')) {
      this.load.spritesheet('answer-bricks', worldAssets.answerBricks, { frameWidth: 128, frameHeight: 128 });
    }
    if (kinds.has('bugs')) {
      this.load.spritesheet('answer-bug-moving', worldAssets.answerBugMoving, { frameWidth: 176, frameHeight: 176 });
      this.load.spritesheet('answer-bug-correct', worldAssets.answerBugCorrect, { frameWidth: 176, frameHeight: 176 });
      this.load.spritesheet('answer-bug-other', worldAssets.answerBugOther, { frameWidth: 176, frameHeight: 176 });
      this.load.spritesheet('bug-burrow', worldAssets.bugBurrow, { frameWidth: 280, frameHeight: 100 });
    }
    if (kinds.has('ropes') || kinds.has('stream') || kinds.has('vines')) {
      this.load.image('answer-rope', worldAssets.answerRope);
      this.load.image('rope-tie', worldAssets.ropeTie);
      this.load.image('answer-vine', worldAssets.answerVine);
      this.load.image('answer-sign', worldAssets.answerSign);
    }
    if (kinds.has('stream')) {
      this.load.image('jungle-stream', worldAssets.jungleStream);
      this.load.image('lily-pad', worldAssets.lilyPad);
      this.load.image('stepping-stone', worldAssets.steppingStone);
    }
    if (kinds.has('bridge')) {
      this.load.image('jungle-pit', worldAssets.junglePit);
      this.load.image('jungle-pit-front', worldAssets.junglePitFront);
      this.load.image('plain-rope', worldAssets.plainRope);
      this.load.image('bamboo-pulley', worldAssets.bambooPulley);
      this.load.image('bamboo-beam-pulley', worldAssets.bambooBeamPulley);
      this.load.image('bamboo-tray', worldAssets.bambooTray);
      this.load.image('bamboo-bridge', worldAssets.bambooBridge);
    }
    if (kinds.has('vines')) {
      this.load.image('bamboo-guardian', worldAssets.bambooGuardian);
    }
    if (kinds.has('basketball') && charSprites.dribble) {
      this.load.spritesheet('character-dribble', charSprites.dribble, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    }
    if (kinds.has('basketball') && charSprites.dribbleRun) {
      this.load.spritesheet('character-dribble-run', charSprites.dribbleRun, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    }
    if (kinds.has('basketball') && worldAssets.basketballBall) {
      this.load.image('basketball-ball', worldAssets.basketballBall);
    }
    if (kinds.has('basketball') && worldAssets.basketballHoop) {
      this.load.image('basketball-hoop', worldAssets.basketballHoop);
    }
    if (kinds.has('mural') && charSprites.sprayHold) {
      this.load.spritesheet('character-spray-hold', charSprites.sprayHold, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    }
    if (kinds.has('mural') && charSprites.sprayBack) {
      this.load.spritesheet('character-spray-back', charSprites.sprayBack, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    }
    if (kinds.has('foodtruck') && charSprites.foodTake) {
      this.load.spritesheet('character-food-take', charSprites.foodTake, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    }
    if (kinds.has('awning') && charSprites.push) {
      this.load.spritesheet('character-push', charSprites.push, { frameWidth: charSprites.frameWidth, frameHeight: charSprites.frameHeight });
    }
  }
  create() {
    this.activityAnswers.clear(); this.mistakes.clear();
    this.sectionHeaders.clear(); this.activeSection = -1; this.activeHudPreviewNext = false;
    this.streak = this.bestStreak = this.coins = 0;
    this.runStartTime = this.time.now;
    this.runElapsedMs = 0;
    this.runTimerStopped = false;
    this.lastTimerSec = -1;
    this.vineCurtain = undefined; this.logs = []; this.foods = []; this.chests = []; this.carriedFood = undefined; this.lastPickHintFoodId = undefined; this.dropButton = undefined; this.dropButtonLabel = undefined; this.stick = undefined;
    this.platformSteps = []; this.shields = []; this.bridges = [];
    this.shieldKnockbackUntil = 0;
    this.bugs = []; this.bugBurrows = []; this.burrowTrapped = false; this.burrowSafeUntil = 0; this.slashTargets = []; this.points = 0;
    this.coyote = this.buffer = 0; this.wasJump = this.wasAttack = this.wasDrop = false;
    this.lastRunFrame = null; this.lastDribbleFrame = null; this.footstepIndex = 0; this.skidding = false;
    this.cityBackFacing = false;
    const isJungle = this.selectedWorld.id === 'jungle';
    this.floorY = isJungle ? C.floorY : 490;
    this.endSection = this.activityPlan.length;
    const worldWidth = (this.endSection + 1) * 960;
    const bgKey = `bg-seamless-${this.selectedWorld.id}`;
    if (!this.textures.exists(bgKey)) {
      const source = this.textures.get('bg').getSourceImage();
      if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement)) {
        throw new Error('The bg texture must have an image or canvas source');
      }
      const seamless = this.textures.createCanvas(bgKey, 1920, 540);
      if (!seamless) throw new Error('Could not create the seamless background texture');
      const ctx = seamless.getContext();
      if (source.width / source.height > 2.5) {
        // Panoramic 2-screen strip already loops seamlessly without mirroring.
        ctx.drawImage(source, 0, 0, 1920, 540);
      } else {
        ctx.drawImage(source, 0, 0, 960, 540);
        ctx.save();
        ctx.translate(1920, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(source, 0, 0, 960, 540);
        ctx.restore();
      }
      seamless.refresh();
      // Free the raw background texture now that the seamless tile is baked.
      this.textures.remove('bg');
    }
    this.isMobile = this.sys.game.device.input.touch || window.innerWidth <= 900;
    this.add.tileSprite(worldWidth / 2, 270, worldWidth, 540, bgKey).setDepth(-10);
    if (isJungle) {
      if (!this.textures.exists('forest-sunbeams')) {
        const texture = this.textures.createCanvas('forest-sunbeams', 960, 540);
        if (!texture) throw new Error('Could not create the sunbeams texture');
        const ctx = texture.getContext();
        for (const [x, w, alpha] of [[150, 150, 0.14], [470, 190, 0.16], [790, 140, 0.12]] as const) {
          const grad = ctx.createLinearGradient(x, 0, x + 150, 500);
          grad.addColorStop(0, `rgba(255, 245, 200, ${alpha})`);
          grad.addColorStop(0.65, `rgba(255, 245, 200, ${alpha * 0.45})`);
          grad.addColorStop(1, 'rgba(255, 245, 200, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(x, 0); ctx.lineTo(x + w, 0);
          ctx.lineTo(x + w + 170, 540); ctx.lineTo(x + 120, 540);
          ctx.closePath(); ctx.fill();
        }
        texture.refresh();
      }
      this.add.tileSprite(worldWidth / 2, 270, worldWidth, 540, 'forest-sunbeams')
        .setBlendMode(Phaser.BlendModes.ADD).setDepth(-8);
    }
    if (!this.textures.exists('contact-shadow')) {
      const texture = this.textures.createCanvas('contact-shadow', 96, 28);
      if (!texture) throw new Error('Could not create the contact shadow texture');
      const ctx = texture.getContext();
      const grad = ctx.createRadialGradient(48, 14, 4, 48, 14, 46);
      grad.addColorStop(0, 'rgba(18, 12, 8, 0.42)');
      grad.addColorStop(0.6, 'rgba(18, 12, 8, 0.20)');
      grad.addColorStop(1, 'rgba(18, 12, 8, 0)');
      ctx.save(); ctx.scale(1, 28 / 96);
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(48, 48, 46, 0, Math.PI * 2); ctx.fill();
      ctx.restore(); texture.refresh();
    }
    if (!this.textures.exists('player-aura')) {
      const texture = this.textures.createCanvas('player-aura', 192, 192);
      if (!texture) throw new Error('Could not create the player aura texture');
      const ctx = texture.getContext();
      const grad = ctx.createRadialGradient(96, 96, 12, 96, 96, 96);
      grad.addColorStop(0, 'rgba(255, 246, 205, 0.24)');
      grad.addColorStop(0.55, 'rgba(255, 246, 205, 0.08)');
      grad.addColorStop(1, 'rgba(255, 246, 205, 0)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 192, 192); texture.refresh();
    }
    if (!this.textures.exists('screen-vignette')) {
      const texture = this.textures.createCanvas('screen-vignette', 960, 540);
      if (!texture) throw new Error('Could not create the screen vignette texture');
      const ctx = texture.getContext();
      const grad = ctx.createRadialGradient(480, 275, 250, 480, 275, 580);
      grad.addColorStop(0, 'rgba(12, 22, 10, 0)');
      grad.addColorStop(0.7, 'rgba(12, 22, 10, 0.03)');
      grad.addColorStop(1, 'rgba(12, 22, 10, 0.14)');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 960, 540); texture.refresh();
    }
    const vignette = this.add.image(480, 270, 'screen-vignette').setScrollFactor(0).setDepth(2.6);
    if (!this.anims.exists('character-run')) {
      this.anims.create({ key: 'character-run', frames: this.anims.generateFrameNumbers('character', { start: 0, end: 7 }), frameRate: 10, repeat: -1 });
    }
    if (!this.anims.exists('character-idle')) {
      this.anims.create({ key: 'character-idle', frames: this.anims.generateFrameNumbers('character-idle', { start: 0, end: 7 }), frameRate: 4, repeat: -1 });
    }
    if (!this.anims.exists('character-attack')) {
      this.anims.create({ key: 'character-attack', frames: this.anims.generateFrameNumbers('character-attack', { start: 0, end: 7 }), frameRate: 12, repeat: 0 });
    }
    if (this.textures.exists('answer-bug-moving') && !this.anims.exists('answer-bug-walk')) {
      this.anims.create({ key: 'answer-bug-walk', frames: this.anims.generateFrameNumbers('answer-bug-moving', { start: 0, end: 7 }), frameRate: 10, repeat: -1 });
    }
    this.physics.world.setBounds(0, -200, worldWidth, this.floorY + 200);
    this.p = this.physics.add.sprite(100, this.floorY - 37, 'character-idle', 0).setCollideWorldBounds(true).setDepth(2);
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
    this.playerAura = this.add.image(this.p.x, this.p.y - 6, 'player-aura')
      .setBlendMode(Phaser.BlendModes.ADD).setScale(this.isMobile ? 1.25 : 1).setDepth(-7);
    this.playerShadow = this.add.image(this.p.x, this.floorY + 3, 'contact-shadow')
      .setDisplaySize(this.isMobile ? 64 : 48, this.isMobile ? 16 : 13).setDepth(1.5);
    this.p.on(Phaser.Animations.Events.ANIMATION_UPDATE, (animation: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
      if (animation.key !== 'character-attack') return;
      if (frame.textureFrame === 3) {
        this.playSwordSwish(); this.hitLogs();
      }
      // Check rope/guardian slash hits across the full active blade swing (frames 2-4) so jump-slashing is forgiving on mobile.
      if (frame.textureFrame === 2 || frame.textureFrame === 3 || frame.textureFrame === 4) {
        this.hitSlashTargets();
      }
    });
    const playerHeight = this.isMobile ? 110 : 82;
    const scale = playerHeight / this.p.height;
    this.p.setScale(scale);
    const carryKey = this.textures.exists('character-carry') ? 'character-carry' : 'character-idle';
    this.carryingSprite = this.add.sprite(this.p.x, this.p.y, carryKey, 0)
      .setScale(scale).setDepth(2).setVisible(false);
    this.defendingSprite = this.add.sprite(this.p.x, this.p.y, 'character-shield', 0)
      .setScale(scale).setDepth(2).setVisible(false);
    this.basketballDribbling = false;
    this.basketballHolding = false;
    this.citySuppressAttack = false;
    this.skateRiding = false;
    this.skateRampRollSpeed = 0;
    this.activeSkateboard = undefined;
    this.skateRollDist = 0;
    this.cityInteractMode = null;
    this.cityInteractPressed = false;
    this.cityInteractHeld = false;
    this.cityShootHeld = false;
    if (this.textures.exists('character-dribble')) {
      if (!this.anims.exists('character-dribble')) {
        this.anims.create({ key: 'character-dribble', frames: this.anims.generateFrameNumbers('character-dribble', { start: 0, end: 7 }), frameRate: 11, repeat: -1 });
      }
      if (this.textures.exists('character-dribble-run') && !this.anims.exists('character-dribble-run')) {
        this.anims.create({ key: 'character-dribble-run', frames: this.anims.generateFrameNumbers('character-dribble-run', { start: 0, end: 7 }), frameRate: 10, repeat: -1 });
      }
      this.dribbleSprite = this.add.sprite(this.p.x, this.p.y, 'character-dribble', 0)
        .setScale(scale).setDepth(2).setVisible(false);
    } else {
      this.dribbleSprite = undefined;
    }
    if (this.textures.exists('character-spray-hold') && !this.anims.exists('character-spray-walk')) {
      this.anims.create({
        key: 'character-spray-walk',
        frames: [1, 2, 3, 2].map(frame => ({ key: 'character-spray-hold', frame })),
        frameRate: 8,
        repeat: -1
      });
    }
    if (this.textures.exists('character-spray-back') && !this.anims.exists('character-spray-back')) {
      this.anims.create({
        key: 'character-spray-back',
        frames: [0, 1, 2, 3, 2, 1].map(frame => ({ key: 'character-spray-back', frame })),
        frameRate: 9,
        repeat: -1
      });
    }
    if (this.textures.exists('character-food-take')) {
      if (!this.anims.exists('character-food-turn')) {
        this.anims.create({
          key: 'character-food-turn',
          frames: [0, 1].map(frame => ({ key: 'character-food-take', frame })),
          frameRate: 10,
          repeat: 0
        });
      }
      if (!this.anims.exists('character-food-grab')) {
        this.anims.create({
          key: 'character-food-grab',
          frames: [1, 2, 3].map(frame => ({ key: 'character-food-take', frame })),
          frameRate: 9,
          repeat: 0
        });
      }
    }
    if (this.textures.exists('character-push') && !this.anims.exists('character-push')) {
      this.anims.create({
        key: 'character-push',
        frames: [0, 1, 2, 3].map(frame => ({ key: 'character-push', frame })),
        frameRate: 9,
        repeat: -1
      });
    }
    const syncCharacterPositions = () => {
      this.carryingSprite.setPosition(this.p.x, this.p.y);
      this.defendingSprite.setPosition(this.p.x, this.p.y);
      this.dribbleSprite?.setPosition(this.p.x, this.p.y);
      this.playerAura.setPosition(this.p.x, this.p.y - 6).setVisible(!this.burrowTrapped);
      const body = this.p.body as Phaser.Physics.Arcade.Body;
      const heightAboveFloor = Math.max(0, this.floorY - body.bottom);
      const shrink = Math.max(0.45, 1 - heightAboveFloor / 260);
      this.playerShadow.setPosition(this.p.x, this.floorY + 3)
        .setDisplaySize((this.isMobile ? 64 : 48) * shrink, (this.isMobile ? 16 : 13) * shrink)
        .setAlpha(shrink).setVisible(!this.burrowTrapped);
    };
    this.events.on(Phaser.Scenes.Events.POST_UPDATE, syncCharacterPositions);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      this.events.off(Phaser.Scenes.Events.POST_UPDATE, syncCharacterPositions));
    // Anchor the 30x66 physics body at the knight's boots (scaled 0.5x to match 176x176 sprite frames).
    const footPadding = 8.5;
    (this.p.body as Phaser.Physics.Arcade.Body).setSize(30 / scale, 66 / scale)
      .setOffset((this.p.width - 30 / scale) / 2, this.p.height - footPadding - 66 / scale).setGravityY(C.gravity)
      .setMaxVelocityX(C.speed).setDragX(C.drag);
    const mobileZoom = this.isMobile ? (this.selectedWorld.id === 'city' ? 1.42 : 1.36) : 1;
    this.cameras.main.setZoom(mobileZoom);
    this.cameras.main.setBounds(0, 0, worldWidth, 540).startFollow(this.p);
    if (this.isMobile) this.cameras.main.setFollowOffset(0, 36);
    // Screen-space HUD root counter-scaled by 1/zoom so HUD & touch controls stay exact 1:1 on mobile while the world zooms in!
    this.hudCanvas = this.add.container(-this.scale.width / 2, -270);
    this.hudRoot = this.add.container(this.scale.width / 2, 270, [this.hudCanvas])
      .setScrollFactor(0).setDepth(4).setScale(1 / mobileZoom);
    vignette.setScrollFactor(1).setDepth(0);
    this.hudCanvas.add(vignette);
    if (isJungle) {
      this.createJungleWildlife();
      this.createObstacles();
    } else {
      this.createCityStreetLife();
      this.createCityObstacles();
    }
    this.activityPlan.forEach((activity, index) => {
      switch (activity.kind) {
        case 'bricks': this.createBrickQuestion(activity.question, index); break;
        case 'ropes': this.createQuestion(activity.question, index); break;
        case 'bugs': this.createBugQuestion(activity.question, index); break;
        case 'platforms': this.createPlatforms(activity.question, index); break;
        case 'mushrooms': this.createMushrooms(activity.question, index); break;
        case 'bridge': this.createBridge(activity.question, index); break;
        case 'stream': this.createStream(activity.question, index); break;
        case 'vines': this.createVines(activity.question, index); break;
        case 'claw': this.createClaw(activity.question, index); break;
        case 'basketball': this.createBasketball(activity.question, index); break;
        case 'skateboard': this.createSkateboard(activity.question, index); break;
        case 'mural': this.createMural(activity.question, index); break;
        case 'foodtruck': this.createFoodTruck(activity.question, index); break;
        case 'awning': this.createAwningParkour(activity.question, index); break;
        case 'guardian': this.createGuardian(activity.questions, index); break;
        case 'shield': this.createShield(activity.question, index); break;
        case 'sorting': this.createSorting(activity.question, index); break;
      }
    });
    this.scoreGlow = this.add.image(0, 0, 'reward-glow')
      .setDisplaySize(400, 110).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
    if (isJungle) {
      this.scorePlaque = this.add.image(0, 0, 'hud-score-panel').setDisplaySize(380, 62);
      this.scorePillG = undefined;
    } else {
      this.scorePlaque = undefined;
      this.scorePillG = this.add.graphics();
    }
    const scoreTextStyle = isJungle
      ? { ...style(14, '#3b2412') }
      : { fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#ffffff' };
    this.scorePointsText = this.add.text(0, 0, '', scoreTextStyle).setOrigin(0, 0.5);
    this.scoreCoin = this.add.image(0, 0, 'gold-coin').setDisplaySize(20, 20);
    this.scoreText = this.add.text(0, 0, '', scoreTextStyle).setOrigin(0, 0.5);
    const scoreBg = this.scorePlaque ?? this.scorePillG!;
    this.scoreHud = this.add.container(760, isJungle ? 32 : 30, [this.scoreGlow, scoreBg, this.scorePointsText, this.scoreCoin, this.scoreText]);
    // Sleek, auto-fitting translucent world-blended Question Pill so the sky, trees & skyline breathe behind it.
    this.questionPillG = this.add.graphics();
    this.questionHudTag = this.add.text(0, 0, 'CURRENT', {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffffff',
      backgroundColor: '#2d7a47',
      padding: { x: 8, y: 2 }
    }).setOrigin(0.5);
    this.questionHudTitle = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '17px',
      fontStyle: 'bold',
      color: isJungle ? '#24361c' : '#ffffff',
      wordWrap: { width: 470 },
      align: 'center'
    }).setOrigin(0.5);
    this.questionHudHint = this.add.text(0, 0, '', {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '12px',
      fontStyle: 'italic',
      color: isJungle ? '#4d613f' : '#cfe3f5',
      wordWrap: { width: 460 },
      align: 'center'
    }).setOrigin(0.5);
    this.questionHud = this.add.container(290, 50, [this.questionPillG, this.questionHudTag, this.questionHudTitle, this.questionHudHint])
      .setVisible(false);
    this.questionHudFeedback = this.add.text(290, 118, '', {
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: isJungle ? '#24361c' : '#ffffff',
      backgroundColor: isJungle ? 'rgba(255, 249, 232, 0.88)' : 'rgba(22, 34, 48, 0.86)',
      padding: { x: 12, y: 5 },
      wordWrap: { width: 480 },
      align: 'center'
    }).setOrigin(0.5).setVisible(false);
    this.hudCanvas.add([this.scoreHud, this.questionHud, this.questionHudFeedback]);
    this.finalBoard = createFinalBoard(this, this.endSection);
    this.updateResult();
    this.syncQuestionHud(true);
    this.keys = this.input.keyboard!.addKeys('LEFT,RIGHT,UP,SPACE,A,S,D');
    this.keys.M = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M);
    this.createAudioControls();
    this.soundButton.setScrollFactor(1);
    if (!isJungle) {
      this.soundButton.setStyle({
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: 'rgba(22, 34, 48, 0.78)',
        padding: { x: 9, y: 4 }
      });
    }
    this.hudCanvas.add(this.soundButton);
    this.menuButton = this.add.text(this.scale.width - 16, 106, `☰ ${t('mainMenu')}`, isJungle
      ? { ...style(13, '#3b2412'), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }
      : {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ffffff',
          backgroundColor: 'rgba(22, 34, 48, 0.78)',
          padding: { x: 9, y: 4 }
        }
    ).setOrigin(1, 0.5)
      .setInteractive({ useHandCursor: true }).on('pointerup', () => this.exitToMenu());
    this.hudCanvas.add(this.menuButton);
    if (this.input.manager.pointers.length < 4) this.input.addPointer(4 - this.input.manager.pointers.length);
    const rightPadOffsets: Record<(typeof this.pads)[number]['k'], number> = { drop: 172, s: 258, a: 172, j: 82 };
    const padViews: { pad: (typeof this.pads)[number]; rightOffset: number; objects: Phaser.GameObjects.Components.Transform[] }[] = [];
    let controlsHint: Phaser.GameObjects.Text | undefined;
    if (this.sys.game.device.input.touch) {
      // Dynamic floating large split Left/Right pad: touch anywhere on the left half of the screen
      // to anchor the split ◀ | ▶ pad right under your thumb (or tap either side directly at rest).
      const restX = 136, restY = 456;
      const halfW = 84, padH = 74;
      const leftBg = this.add.graphics();
      const rightBg = this.add.graphics();
      const drawHalf = (g: Phaser.GameObjects.Graphics, isLeft: boolean, active: boolean) => {
        g.clear();
        const x = isLeft ? -halfW - 3 : 3;
        g.fillStyle(active ? 0xf5c842 : 0xfff4d6, active ? 0.92 : 0.62)
          .fillRoundedRect(x, -padH / 2, halfW, padH, isLeft ? { tl: 22, bl: 22, tr: 8, br: 8 } : { tl: 8, bl: 8, tr: 22, br: 22 });
        g.lineStyle(4, INK, active ? 1 : 0.8)
          .strokeRoundedRect(x, -padH / 2, halfW, padH, isLeft ? { tl: 22, bl: 22, tr: 8, br: 8 } : { tl: 8, bl: 8, tr: 22, br: 22 });
      };
      drawHalf(leftBg, true, false);
      drawHalf(rightBg, false, false);
      const leftArrow = this.add.text(-halfW / 2 - 3, 0, '◀', style(28, '#3b2412')).setOrigin(0.5);
      const rightArrow = this.add.text(halfW / 2 + 3, 0, '▶', style(28, '#3b2412')).setOrigin(0.5);
      const stickContainer = this.add.container(restX, restY, [leftBg, rightBg, leftArrow, rightArrow]).setAlpha(0.52);
      this.hudCanvas.add(stickContainer);
      this.stick = {
        restX, restY,
        anchorX: restX, anchorY: restY,
        pointerId: null, valueX: 0,
        container: stickContainer,
        leftBg, rightBg, leftArrow, rightArrow
      };

      this.pads.forEach(b => {
        const rightOffset = rightPadOffsets[b.k];
        if (b.k === 'drop') {
          const circle = this.add.circle(0, 0, 36, 0xfff4d6, 0.78).setStrokeStyle(4, INK);
          const text = this.add.text(0, 0, t('btnPick'), style(15)).setOrigin(0.5);
          this.dropButtonLabel = text;
          this.dropButton = this.add.container(b.x, b.y, [circle, text]).setVisible(false);
          this.hudCanvas.add(this.dropButton);
          padViews.push({ pad: b, rightOffset, objects: [this.dropButton] });
          return;
        }
        const circle = this.add.circle(b.x, b.y, 40, 0xfff4d6, 0.78).setStrokeStyle(4, INK);
        const label = this.add.text(b.x, b.y, { j: '▲', a: t('btnAttack'), s: t('btnDefend') }[b.k], style(b.k === 'j' ? 30 : 17))
          .setOrigin(0.5);
        this.hudCanvas.add([circle, label]);
        padViews.push({ pad: b, rightOffset, objects: [circle, label] });
      });
    } else {
      controlsHint = this.add.text(940, 520, t('controlsDesktop'), style(16, '#ffffff')).setOrigin(1);
      this.hudCanvas.add(controlsHint);
    }
    const layoutHud = (width: number) => {
      this.hudRoot.setPosition(width / 2, 270);
      this.hudCanvas.setPosition(-width / 2, -270);
      vignette.setPosition(width / 2, 270).setDisplaySize(width, 540);
      this.updateResult();
      this.soundButton?.setPosition(width - 16, 76);
      this.menuButton?.setPosition(width - 16, 106);
      controlsHint?.setX(width - 20);
      for (const entry of padViews) {
        const x = width - entry.rightOffset;
        entry.pad.x = x;
        entry.objects.forEach(obj => obj.setX(x));
      }
    };
    layoutHud(this.scale.width);
    const onResize = (size: Phaser.Structs.Size) => layoutHud(size.width);
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.stopSkateRoll();
      this.stopSprayHiss();
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      this.finalBoard?.destroy();
    });
    this.onWorldReady?.();
  }
  isSectionSolved(section: number): boolean {
    const act = this.activityPlan[section];
    if (!act) return false;
    if (act.kind === 'guardian') return act.questions.every(q => this.activityAnswers.has(q.id));
    if (act.kind === 'sorting' || (act.kind === 'basketball' && act.question.type === 'sorting')) {
      return act.question.items.every(item => this.activityAnswers.has(`${act.question.id}/${item.id}`));
    }
    return this.activityAnswers.has(act.question.id);
  }
  syncQuestionHud(force = false) {
    if (!this.questionHud) return;
    const rawSection = Math.floor(this.p.x / 960);
    const localX = this.p.x - rawSection * 960;
    // Hysteresis around the exit zone (enter at 580, exit below 540) so walking near the threshold never flickers!
    const previewThreshold = this.activeHudPreviewNext && this.activeSection === rawSection + 1 ? 540 : 580;
    const previewNext =
      this.isSectionSolved(rawSection) &&
      localX >= previewThreshold &&
      this.sectionHeaders.has(rawSection + 1);
    const targetSection = previewNext ? rawSection + 1 : rawSection;
    const sectionChanged = targetSection !== this.activeSection;
    const tagChanged = previewNext !== this.activeHudPreviewNext;
    if (!force && !sectionChanged && !tagChanged) return;

    this.activeSection = targetSection;
    this.activeHudPreviewNext = previewNext;
    const entry = this.sectionHeaders.get(targetSection);
    if (!entry) {
      this.questionHud.setVisible(false);
      this.questionHudFeedback.setVisible(false);
      return;
    }

    // Always update the tag pill cleanly; if only the tag flipped from NEXT QUESTION -> CURRENT
    // for the exact same question, skip redrawing & scale-popping the pill so there is ZERO flicker!
    this.questionHudTag
      .setText(previewNext ? 'NEXT QUESTION' : 'CURRENT')
      .setBackgroundColor(previewNext ? '#1f76b5' : '#2d7a47');

    if (!force && !sectionChanged) {
      if (!previewNext && entry.feedback) this.questionHudFeedback.setText(entry.feedback).setVisible(true);
      else this.questionHudFeedback.setVisible(false);
      return;
    }

    this.questionHud.setVisible(true);
    this.questionHudTitle.setText(entry.question);
    this.questionHudHint.setText(entry.hint).setVisible(!!entry.hint);

    const isJungle = this.selectedWorld.id === 'jungle';
    const titleH = this.questionHudTitle.height;
    const hintH = entry.hint ? this.questionHudHint.height : 0;
    const tagH = 16;
    const gap1 = 5;
    const gap2 = hintH > 0 ? 4 : 0;
    const contentH = tagH + gap1 + titleH + gap2 + hintH;
    const maxTextW = Math.max(this.questionHudTitle.width, entry.hint ? this.questionHudHint.width : 0, 160);
    const pillW = Math.max(250, Math.min(520, Math.ceil(maxTextW + 40)));
    const pillH = Math.max(66, Math.ceil(contentH + 20));
    const radius = 16;

    // Draw sleek translucent world-blended frosted glass pill
    this.questionPillG.clear();
    // Soft ambient shadow halo
    this.questionPillG.fillStyle(0x0b1218, isJungle ? 0.14 : 0.24)
      .fillRoundedRect(-pillW / 2, -pillH / 2 + 3, pillW, pillH, radius);
    // Frosted translucent backdrop
    this.questionPillG.fillStyle(isJungle ? 0xfff9ea : 0x162230, isJungle ? 0.78 : 0.74)
      .fillRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, radius);
    // Subtle top sheen / NYC yellow accent bar
    this.questionPillG.fillStyle(isJungle ? 0xffffff : 0xf5be18, isJungle ? 0.32 : 0.8)
      .fillRoundedRect(-pillW / 2 + 16, -pillH / 2 + 1.5, pillW - 32, 2.5, 2);
    // Crisp hairline border
    this.questionPillG.lineStyle(1.6, isJungle ? 0x4e7a38 : 0xd8ecff, isJungle ? 0.52 : 0.34)
      .strokeRoundedRect(-pillW / 2, -pillH / 2, pillW, pillH, radius);

    // Vertically stack: compact CURRENT / NEXT QUESTION pill -> Question Title -> Subtle Hint
    const topY = -contentH / 2;
    this.questionHudTag.setPosition(0, topY + tagH / 2);
    this.questionHudTitle.setPosition(0, topY + tagH + gap1 + titleH / 2);
    this.questionHudHint.setPosition(0, topY + tagH + gap1 + titleH + gap2 + hintH / 2);

    // Center neatly in the open sky left of the score plaque
    const hudX = Math.max(pillW / 2 + 14, Math.min(300, (this.scale.width - 390) / 2 + 10));
    this.questionHud.setPosition(hudX, 10 + pillH / 2);
    this.questionHudFeedback.setPosition(hudX, 10 + pillH + 16);
    if (!previewNext && entry.feedback) this.questionHudFeedback.setText(entry.feedback).setVisible(true);
    else this.questionHudFeedback.setVisible(false);
    if (sectionChanged) {
      this.tweens.killTweensOf(this.questionHud);
      this.questionHud.setScale(0.95);
      this.tweens.add({ targets: this.questionHud, scaleX: 1, scaleY: 1, duration: 180, ease: 'Back.easeOut' });
    }
  }
  update(_: number, dt: number) {
    if (Phaser.Input.Keyboard.JustDown(this.keys.M)) this.toggleSound();
    if (!this.runTimerStopped) {
      this.runElapsedMs = this.time.now - this.runStartTime;
      const sec = Math.floor(this.runElapsedMs / 1000);
      if (sec !== this.lastTimerSec) {
        this.lastTimerSec = sec;
        this.updateResult();
      }
    }
    this.syncQuestionHud();
    this.finalBoard?.sync(this.p.x);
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
        bug.label.setY(C.floorY - (this.isMobile ? 64 : 54) + (1 - visibility) * 20);
        bug.shadow.setAlpha(visibility * 0.9);
      }
      bug.label.setX(bug.sprite.x);
      bug.shadow.setX(bug.sprite.x);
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
