import Phaser from 'phaser';
import { CONFIG as C } from '../../config';
import { INK, style } from '../ui/style';
import type { ChoiceQuestion } from '../systems/questionPlan';
import type { WorldScene } from '../scenes/WorldScene';

const BRICK_FRAME = { inactive: 0, normal: 1, correct: 2 } as const;
const BRICK_TILE_SIZE = 60;
const BRICK_TILES = 3;
const BRICK_WIDTH = BRICK_TILE_SIZE * BRICK_TILES;

// The gate stands across the path (perpendicular to the player's left-right movement), drawn with a
// light oblique projection: one unit of depth (into the screen) moves a point up and to the right.
const GATE_WIDTH = 176;
const GATE_HEIGHT = 222;
const DEPTH_X = 0.5;
const DEPTH_Y = -0.28;
// Closed: the hinge post stands at the back of the path and the flap comes down toward the viewer and the
// player, its bottom edge about 45 degrees below horizontal on screen.
const GATE_CLOSED_ANGLE = -77.6;
const GATE_OPEN_ANGLE = 0;    // leaf lies along the far side of the path

export function createGuardian(this: WorldScene, questions: ChoiceQuestion[], index: number) {
  const offset = index * 960;
  const message = this.questionHeader('', index);
  this.add.text(offset + 480, 115, 'Jump into the correct bricks three times to open the wooden gate.',
    { ...style(18), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 } }).setOrigin(0.5).setDepth(2);
  const title = this.add.text(offset + 480, 62, '', { ...style(26), wordWrap: { width: 720 } }).setOrigin(0.5).setDepth(2);
  const labels: Phaser.GameObjects.Text[] = [];
  const bricks: {
    x: number;
    view: Phaser.GameObjects.Container;
    tiles: Phaser.GameObjects.Sprite[];
    timer?: Phaser.Time.TimerEvent;
    wiggle?: Phaser.Tweens.Tween;
  }[] = [];
  let round = 0;
  const setBrickFrame = (bar: (typeof bricks)[number], frame: number) => {
    bar.tiles.forEach(tile => tile.setFrame(frame));
  };
  const stopWiggle = (bar: (typeof bricks)[number]) => {
    bar.wiggle?.stop();
    bar.wiggle = undefined;
    bar.view.setPosition(bar.x, 275).setAngle(0);
  };
  const wiggleBrick = (bar: (typeof bricks)[number]) => {
    stopWiggle(bar);
    bar.wiggle = this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 280,
      onUpdate: tween => {
        const progress = tween.getValue() ?? 0;
        const decay = 1 - progress;
        const wave = Math.sin(progress * Math.PI * 5);
        bar.view.setPosition(bar.x + wave * 8 * decay, 275).setAngle(wave * 2.5 * decay);
      },
      onComplete: () => {
        bar.wiggle = undefined;
        bar.view.setPosition(bar.x, 275).setAngle(0);
      }
    });
  };
  const flashBrick = (bar: (typeof bricks)[number], frame: number) => {
    bar.timer?.remove(false);
    setBrickFrame(bar, frame);
    bar.timer = this.time.delayedCall(500, () => {
      bar.timer = undefined;
      setBrickFrame(bar, round >= questions.length ? BRICK_FRAME.inactive : BRICK_FRAME.normal);
    });
  };

  // Wooden gate across the path. Its hinge post stands at the back of the path; the closed flap comes down
  // toward the viewer, blocking left-right movement. When opened it swings away from the player and ends up
  // lying along the far side of the path, so the player walks past in front of it.
  const gateX = offset + 780; // keeps the opened 8-log leaf inside this section
  const hingeX = gateX;
  // Position the hinge on the far grass edge so the closed 8-log flap spans the entire walk path to the near grass.
  const hingeY = C.floorY - 22;
  let gateAngle = GATE_CLOSED_ANGLE;
  let litGems = 0;
  const post = this.add.graphics().setDepth(1).setName('guardian-gate-post');
  const leaf = this.add.graphics().setDepth(2.5).setName('guardian-gate');

  const postTop = hingeY - GATE_HEIGHT;
  // Ground shadow & mossy base around the hinge trunk
  post.fillStyle(0x1b1410, 0.32).fillEllipse(hingeX, hingeY + 3, 38, 10);
  // Cylindrical rough tree-trunk hinge post
  post.fillStyle(0x694225).fillRect(hingeX - 10, postTop, 20, hingeY + 4 - postTop);
  post.fillStyle(0x8e5f39).fillRect(hingeX - 6, postTop, 7, hingeY + 4 - postTop);
  post.fillStyle(0x4b2e18).fillRect(hingeX + 4, postTop, 6, hingeY + 4 - postTop);
  post.lineStyle(2, INK).strokeRect(hingeX - 10, postTop, 20, hingeY + 4 - postTop);
  // Bark fissure lines & knots on the hinge post
  post.lineStyle(1.3, 0x3b2312, 0.85);
  for (const [dx, y0, y1] of [[-5, 18, 72], [2, 48, 122], [-3, 104, 178], [4, 146, 208]] as const) {
    post.lineBetween(hingeX + dx, postTop + y0, hingeX + dx + (dx < 0 ? 1 : -1), postTop + y1);
  }
  // Cut log end-grain top on the hinge post
  post.fillStyle(0xcfa572).fillEllipse(hingeX, postTop, 20, 8)
    .lineStyle(2, INK).strokeEllipse(hingeX, postTop, 20, 8)
    .lineStyle(1.2, 0x8a6036).strokeEllipse(hingeX, postTop, 12, 4.5);
  // Moss tufts on the hinge trunk & base
  post.fillStyle(0x568736).fillEllipse(hingeX - 6, postTop + 34, 10, 6).fillEllipse(hingeX - 7, hingeY + 1, 14, 7);
  post.fillStyle(0x7cb04b).fillEllipse(hingeX + 5, hingeY + 2, 16, 7).fillEllipse(hingeX - 5, postTop + 32, 6, 3.5);
  // Thick rope hinge loops wrapped around the post
  for (const v of [0.21, 0.73]) {
    const y = hingeY - GATE_HEIGHT * (v + 0.045);
    for (const dy of [-5, 0, 5]) {
      post.fillStyle(dy === 0 ? 0xc7a466 : 0xa68248)
        .fillRoundedRect(hingeX - 12, y + dy - 2.5, 24, 5, 2)
        .lineStyle(1.4, 0x3b2714).strokeRoundedRect(hingeX - 12, y + dy - 2.5, 24, 5, 2);
    }
  }

  // Map a point on the leaf (u: 0 at the hinge to 1 at the latch edge, v: 0 at the bottom to 1 at the top) to the screen.
  const leafPoint = (u: number, v: number) => {
    const rad = Phaser.Math.DegToRad(gateAngle);
    const along = Math.cos(rad), depth = Math.sin(rad);
    return new Phaser.Math.Vector2(
      hingeX + GATE_WIDTH * u * (along + depth * DEPTH_X),
      hingeY - GATE_HEIGHT * v + GATE_WIDTH * u * depth * DEPTH_Y);
  };
  const shade = (color: number, k: number) => {
    const c = Phaser.Display.Color.IntegerToColor(color);
    return Phaser.Display.Color.GetColor(Math.round(c.red * k), Math.round(c.green * k), Math.round(c.blue * k));
  };
  const drawGate = () => {
    // The side facing the player is a little darker than the face seen once the gate lies open.
    const light = 0.84 + 0.16 * Math.max(0, Math.cos(Phaser.Math.DegToRad(gateAngle)));
    const fillPoly = (points: [number, number][], color: number) => {
      leaf.fillStyle(shade(color, light)).fillPoints(points.map(([u, v]) => leafPoint(u, v)), true);
    };
    const shape = (points: [number, number][], color: number, outline = INK, width = 2) => {
      const screen = points.map(([u, v]) => leafPoint(u, v));
      leaf.fillStyle(shade(color, light)).fillPoints(screen, true).lineStyle(width, outline).strokePoints(screen, true);
    };
    const line = (u0: number, v0: number, u1: number, v1: number, color: number, width = 1.4) => {
      const a = leafPoint(u0, v0), b = leafPoint(u1, v1);
      leaf.lineStyle(width, shade(color, light)).lineBetween(a.x, a.y, b.x, b.y);
    };
    leaf.clear();

    // 8 rough-hewn vertical jungle logs with cylindrical bark shading, cracks, and cut-wood end-grain tops
    const logs: { base: number; hi: number; sh: number; top: number }[] = [
      { base: 0x73492a, hi: 0x996a41, sh: 0x4d2f19, top: 0.98 },
      { base: 0x674023, hi: 0x8b5d36, sh: 0x452915, top: 0.94 },
      { base: 0x7a4e2d, hi: 0xa27146, sh: 0x52321b, top: 1.00 },
      { base: 0x643e22, hi: 0x875a34, sh: 0x432814, top: 0.92 },
      { base: 0x704628, hi: 0x94653d, sh: 0x4b2d18, top: 0.97 },
      { base: 0x684124, hi: 0x8d5f38, sh: 0x462a16, top: 0.93 },
      { base: 0x774b2b, hi: 0x9e6e44, sh: 0x50301a, top: 0.99 },
      { base: 0x6c4426, hi: 0x91623b, sh: 0x492c17, top: 0.95 }
    ];
    const logSpan = 0.96 / logs.length;
    logs.forEach((log, i) => {
      const u0 = 0.02 + i * logSpan, u1 = u0 + logSpan, w = u1 - u0;
      const top = log.top;
      fillPoly([[u0, 0], [u1, 0], [u1, top], [u0, top]], log.base);
      // Cylindrical highlight strip on the sunlit side and shadow strip on the far side of each log
      fillPoly([[u0 + w * 0.14, 0], [u0 + w * 0.48, 0], [u0 + w * 0.48, top], [u0 + w * 0.14, top]], log.hi);
      fillPoly([[u0 + w * 0.72, 0], [u1, 0], [u1, top], [u0 + w * 0.72, top]], log.sh);
      const outline = [[u0, 0], [u1, 0], [u1, top], [u0, top]].map(([u, v]) => leafPoint(u, v));
      leaf.lineStyle(2, INK).strokePoints(outline, true);
      // Bark cracks & knots
      line(u0 + w * 0.34, 0.08 + (i % 2) * 0.05, u0 + w * 0.30, 0.42 + (i % 3) * 0.04, 0x3b2312, 1.3);
      line(u0 + w * 0.62, 0.50 - (i % 2) * 0.06, u0 + w * 0.58, top - 0.08, 0x3b2312, 1.3);
      // Cut-wood end-grain oval at the top of each log
      const leftTop = leafPoint(u0 + w * 0.06, top), rightTop = leafPoint(u1 - w * 0.06, top);
      const cx = (leftTop.x + rightTop.x) / 2, cy = (leftTop.y + rightTop.y) / 2;
      const rx = Math.max(3, Math.hypot(rightTop.x - leftTop.x, rightTop.y - leftTop.y) * 0.5);
      leaf.fillStyle(shade(0xd1a774, light)).fillEllipse(cx, cy, rx * 2, 7)
        .lineStyle(1.6, INK).strokeEllipse(cx, cy, rx * 2, 7)
        .lineStyle(1, shade(0x8a6036, light)).strokeEllipse(cx, cy, rx * 1.15, 3.5);
    });

    // Diagonal branch brace with cylindrical highlight
    shape([[0.05, 0.27], [0.19, 0.27], [0.95, 0.73], [0.81, 0.73]], 0x674023);
    fillPoly([[0.09, 0.27], [0.15, 0.27], [0.91, 0.73], [0.85, 0.73]], 0x8e5f39);

    // Two rough horizontal cross-logs binding the vertical logs
    for (const v of [0.21, 0.73]) {
      fillPoly([[0, v], [1, v], [1, v + 0.09], [0, v + 0.09]], 0x714728);
      fillPoly([[0, v + 0.055], [1, v + 0.055], [1, v + 0.082], [0, v + 0.082]], 0x9b6b42);
      fillPoly([[0, v], [1, v], [1, v + 0.024], [0, v + 0.024]], 0x4b2e18);
      const rail = [[0, v], [1, v], [1, v + 0.09], [0, v + 0.09]].map(([u, vv]) => leafPoint(u, vv));
      leaf.lineStyle(2, INK).strokePoints(rail, true);
      // Cut log end on the free edge of each cross-log
      const endCenter = leafPoint(1, v + 0.045);
      leaf.fillStyle(shade(0xd1a774, light)).fillEllipse(endCenter.x, endCenter.y, 7, 17)
        .lineStyle(1.6, INK).strokeEllipse(endCenter.x, endCenter.y, 7, 17);
      // Criss-cross jungle rope lashings along the cross-log joints
      for (const u of [0.08, 0.36, 0.64, 0.92]) {
        line(u - 0.04, v - 0.01, u + 0.04, v + 0.10, 0xc7a466, 3.2);
        line(u + 0.04, v - 0.01, u - 0.04, v + 0.10, 0xa88449, 3.2);
        line(u - 0.04, v - 0.01, u + 0.04, v + 0.10, 0x4a3319, 1);
      }
    }

    // Jungle moss patches & hanging vine leaves on the logs
    for (const [u, v, rw, rh, col] of [
      [0.24, 0.82, 11, 7, 0x548536], [0.27, 0.83, 7, 4, 0x7cb04b],
      [0.64, 0.72, 10, 6, 0x4e7d32], [0.67, 0.73, 6, 4, 0x79ad49],
      [0.18, 0.18, 12, 7, 0x548536], [0.21, 0.19, 7, 4, 0x7cb04b]
    ] as const) {
      const m = leafPoint(u, v);
      leaf.fillStyle(shade(col, light)).fillEllipse(m.x, m.y, rw, rh);
    }

    // Rustic dark-wood/stone lock plaque tied onto the outer log holding the 3 progress gems
    shape([[0.82, 0.39], [0.96, 0.39], [0.96, 0.62], [0.82, 0.62]], 0x3b332d, 0x1b1613, 1.8);
    for (let i = 0; i < questions.length; i++) {
      const gem = leafPoint(0.89, 0.445 + i * 0.06);
      leaf.fillStyle(i < litGems ? 0x4e86ff : 0x241d19).fillCircle(gem.x, gem.y, 3.5)
        .lineStyle(1.5, i < litGems ? 0xffd96a : 0x16110e).strokeCircle(gem.x, gem.y, 3.5);
    }
  };
  drawGate();

  // Stop the player at the flap's free edge, so they stay fully visible in front of the closed gate.
  const freeEdgeX = leafPoint(1, 0).x;
  const wall = this.add.zone(freeEdgeX + 25, 135, 50, 670);
  this.physics.add.existing(wall, true);
  const wallCollider = this.physics.add.collider(this.p, wall);

  const openGate = () => {
    wallCollider.destroy();
    wall.destroy();
    this.playGateCreak();
    this.tone(523, 0); this.tone(659, 0.08); this.tone(784, 0.16);
    this.tweens.addCounter({
      from: GATE_CLOSED_ANGLE,
      to: GATE_OPEN_ANGLE,
      duration: 850,
      ease: 'Back.easeOut',
      onUpdate: tween => {
        gateAngle = tween.getValue() ?? GATE_OPEN_ANGLE;
        // Once the leaf has swung edge-on it is on the far side of the path, behind the player.
        if (gateAngle > -63) leaf.setDepth(1.05);
        drawGate();
      }
    });
  };

  const update = () => {
    litGems = round;
    drawGate();
    if (round === questions.length) {
      title.setText('The wooden gate swung open!');
      message.setText('All answers correct! Head through the open gate.').setVisible(true);
      labels.forEach(label => label.setText(''));
      openGate();
    } else {
      title.setText(questions[round].question);
      labels.forEach((label, i) => label.setText(questions[round].answers[i].label));
    }
  };
  questions[0].answers.forEach((_, i) => {
    const x = offset + 200 + i * 210;
    const tiles = Array.from({ length: BRICK_TILES }, (_, tileIndex) =>
      this.add.sprite((tileIndex - (BRICK_TILES - 1) / 2) * BRICK_TILE_SIZE, 0, 'answer-bricks', BRICK_FRAME.normal)
        .setDisplaySize(BRICK_TILE_SIZE, BRICK_TILE_SIZE));
    const label = this.add.text(0, 0, '', {
      ...style(23, '#ffffff'), stroke: '#281912', strokeThickness: 4, wordWrap: { width: BRICK_WIDTH - 16 }, align: 'center'
    }).setOrigin(0.5);
    const view = this.add.container(x, 275, [...tiles, label]).setName('guardian-brick');
    const bar = { x, view, tiles } as (typeof bricks)[number];
    bricks.push(bar);
    labels.push(label);
    const hit = this.add.zone(x, 275, BRICK_WIDTH, BRICK_TILE_SIZE);
    this.physics.add.existing(hit, true);
    this.physics.add.collider(this.p, hit, () => {
      const body = this.p.body as Phaser.Physics.Arcade.Body;
      if (!body.touching.up || round >= questions.length) return;
      this.p.setVelocityY(80);
      const question = questions[round], answer = question.answers[i];
      if (answer.correct) {
        this.completeActivity(question.id);
        round++;
        const restingFrame = round >= questions.length ? BRICK_FRAME.inactive : BRICK_FRAME.normal;
        bricks.forEach(other => {
          stopWiggle(other);
          if (other === bar) return;
          other.timer?.remove(false);
          other.timer = undefined;
          setBrickFrame(other, restingFrame);
        });
        flashBrick(bar, BRICK_FRAME.correct);
        message.setText(answer.message).setVisible(true);
        update();
      } else {
        flashBrick(bar, BRICK_FRAME.inactive);
        wiggleBrick(bar);
        this.recordMistake(question.id, question.question, question.answers.find(item => item.correct)!.message);
        message.setText('Not quite! Try another answer.').setVisible(true);
        this.tone(180, 0);
      }
    });
  });
  update();
}
