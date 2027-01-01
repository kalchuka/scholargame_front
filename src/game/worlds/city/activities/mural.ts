import Phaser from 'phaser';
import { style } from '../../../ui/style';
import { t } from '../../../i18n';
import { createActionSpot, createPickupArrow } from '../cues';
import type { ChoiceQuestion } from '../../../systems/questionPlan';
import type { WorldScene } from '../../../scenes/WorldScene';

const WALL_W = 540;
const WALL_H = 198;
const FRAME_W = 138;
const FRAME_H = 92;

const SPRAY_COLORS = [0x35d0f2, 0xf7be22, 0xf0569c] as const;

function drawSketchArtwork(ctx: CanvasRenderingContext2D, variant: number, w: number, h: number) {
  ctx.save();
  ctx.strokeStyle = '#252b33';
  ctx.fillStyle = '#252b33';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (variant === 0) {
    // Sketch 0: NYC Skyline & Sunburst street-art drawing
    ctx.lineWidth = 1.6;
    // Sunburst rays behind skyline
    ctx.strokeStyle = 'rgba(37, 43, 51, 0.35)';
    for (let a = -Math.PI; a <= 0; a += Math.PI / 7) {
      ctx.beginPath();
      ctx.moveTo(w / 2 + Math.cos(a) * 16, h * 0.44 + Math.sin(a) * 16);
      ctx.lineTo(w / 2 + Math.cos(a) * 58, h * 0.44 + Math.sin(a) * 44);
      ctx.stroke();
    }
    ctx.strokeStyle = '#252b33';
    // Sun circle
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.44, 15, 0, Math.PI * 2);
    ctx.stroke();
    // Puffy sketch clouds
    ctx.lineWidth = 1.5;
    for (const [cx, cy] of [[28, 22], [w - 28, 20]] as const) {
      ctx.beginPath();
      ctx.arc(cx - 7, cy, 6, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(cx, cy - 4, 7, Math.PI, Math.PI * 2);
      ctx.arc(cx + 8, cy, 5.5, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.stroke();
    }
    // Sketch buildings silhouette
    ctx.lineWidth = 2;
    const bldgs = [
      [10, 44, 22, 42],
      [34, 32, 22, 54],
      [58, 22, 24, 64],
      [84, 36, 20, 50],
      [106, 46, 22, 40]
    ];
    for (const [bx, by, bw, bh] of bldgs) {
      ctx.strokeRect(bx, by, bw, bh);
      // Tiny sketched window grid
      ctx.lineWidth = 1.1;
      for (let wy = by + 6; wy < by + bh - 8; wy += 9) {
        for (let wx = bx + 4; wx < bx + bw - 5; wx += 7) {
          ctx.strokeRect(wx, wy, 4, 5);
        }
      }
      ctx.lineWidth = 2;
    }
    // Spire on center skyscraper
    ctx.beginPath();
    ctx.moveTo(70, 22);
    ctx.lineTo(70, 10);
    ctx.stroke();
  } else if (variant === 1) {
    // Sketch 1: Retro NYC Boombox & Music Notes street-art sketch
    const bx = 26, by = 24, bw = w - 52, bh = 46;
    ctx.lineWidth = 2.1;
    ctx.strokeRect(bx, by, bw, bh);
    // Top carry handle
    ctx.beginPath();
    ctx.moveTo(bx + 16, by);
    ctx.lineTo(bx + 16, by - 9);
    ctx.lineTo(bx + bw - 16, by - 9);
    ctx.lineTo(bx + bw - 16, by);
    ctx.stroke();
    // Left & right circular speakers with concentric cones
    for (const sx of [bx + 20, bx + bw - 20]) {
      ctx.beginPath();
      ctx.arc(sx, by + bh / 2 + 2, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(sx, by + bh / 2 + 2, 8.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx, by + bh / 2 + 2, 3.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.1;
    }
    // Center cassette tape deck & equalizer bars
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w / 2 - 12, by + 8, 24, 15);
    ctx.beginPath();
    ctx.arc(w / 2 - 5, by + 15.5, 2.8, 0, Math.PI * 2);
    ctx.arc(w / 2 + 5, by + 15.5, 2.8, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.strokeRect(w / 2 - 11 + i * 6, by + 28, 4, 9);
    }
    // Floating sketched music notes & zig-zag sound sparks
    ctx.lineWidth = 1.7;
    for (const [nx, ny] of [[15, 26], [w - 16, 22], [w - 14, 58]] as const) {
      ctx.beginPath();
      ctx.ellipse(nx, ny, 3.6, 2.6, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(nx + 3, ny);
      ctx.lineTo(nx + 3, ny - 12);
      ctx.lineTo(nx + 8, ny - 10);
      ctx.stroke();
    }
  } else {
    // Sketch 2: Space Rocket, Ringed Planet & Stars street-art sketch
    ctx.lineWidth = 2;
    // Diagonal rocket body
    ctx.save();
    ctx.translate(w * 0.44, h * 0.48);
    ctx.rotate(-0.52);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(13, -8, 11, 16);
    ctx.lineTo(-11, 16);
    ctx.quadraticCurveTo(-13, -8, 0, -24);
    ctx.closePath();
    ctx.stroke();
    // Porthole window
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, -4, 5.5, 0, Math.PI * 2);
    ctx.stroke();
    // Side fins
    ctx.beginPath();
    ctx.moveTo(-11, 6); ctx.lineTo(-19, 18); ctx.lineTo(-10, 16);
    ctx.moveTo(11, 6); ctx.lineTo(19, 18); ctx.lineTo(10, 16);
    ctx.stroke();
    // Exhaust flame sketch lines
    ctx.beginPath();
    ctx.moveTo(-6, 17); ctx.lineTo(-3, 27); ctx.lineTo(0, 21); ctx.lineTo(3, 28); ctx.lineTo(6, 17);
    ctx.stroke();
    ctx.restore();

    // Ringed planet top-right
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(w - 30, 26, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w - 30, 26, 20, 5.5, -0.32, 0, Math.PI * 2);
    ctx.stroke();

    // Sketched 4-point stars
    ctx.lineWidth = 1.3;
    for (const [sx, sy, r] of [[22, 22, 6], [w - 22, 64, 5], [26, 68, 4.5]] as const) {
      ctx.beginPath();
      ctx.moveTo(sx, sy - r); ctx.lineTo(sx, sy + r);
      ctx.moveTo(sx - r, sy); ctx.lineTo(sx + r, sy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function ensureMuralTextures(scene: WorldScene) {
  if (!scene.textures.exists('mural-brick-wall')) {
    const tex = scene.textures.createCanvas('mural-brick-wall', WALL_W * 2, WALL_H * 2);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      const w = WALL_W;
      const h = WALL_H;

      // Ground contact shadow beneath concrete wall plinth
      ctx.fillStyle = 'rgba(10, 14, 20, 0.42)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h - 2, w * 0.49, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Recessed textured mortar bed
      const mortarGrad = ctx.createLinearGradient(0, 14, 0, h - 18);
      mortarGrad.addColorStop(0, '#857d73');
      mortarGrad.addColorStop(0.6, '#756d63');
      mortarGrad.addColorStop(1, '#59534b');
      ctx.fillStyle = mortarGrad;
      ctx.fillRect(6, 14, w - 12, h - 30);

      // Realistic staggered weathered NYC red, terracotta & burnt-clinker bricks
      const brickW = 28;
      const brickH = 12;
      const brickPalette = [
        '#9c4736', '#8a3d2d', '#ad5542', '#783427',
        '#944938', '#a34f3d', '#6e3226', '#8f4432'
      ];
      let rowIdx = 0;
      for (let by = 16; by < h - 20; by += brickH + 2.2) {
        const xOffset = (rowIdx % 2) * (brickW / 2);
        let colIdx = 0;
        for (let bx = 6 - xOffset; bx < w - 6; bx += brickW + 2.2) {
          const drawX = Math.max(8, bx);
          const drawR = Math.min(w - 8, bx + brickW);
          const bw = drawR - drawX;
          if (bw < 3) { colIdx++; continue; }

          const hash = (rowIdx * 31 + colIdx * 17) % 97;
          const color = brickPalette[(rowIdx * 7 + colIdx * 3 + (hash % 3)) % brickPalette.length];

          // Per-brick directional daylight gradient
          const bGrad = ctx.createLinearGradient(drawX, by, drawX, by + brickH);
          bGrad.addColorStop(0, color);
          bGrad.addColorStop(1, '#5c281e');
          ctx.fillStyle = bGrad;
          ctx.fillRect(drawX, by, bw, brickH);

          // Subtle top sun-catch highlight & bottom mortar shadow bevel
          ctx.fillStyle = 'rgba(255, 224, 198, 0.14)';
          ctx.fillRect(drawX, by, bw, 2);
          ctx.fillStyle = 'rgba(18, 9, 6, 0.24)';
          ctx.fillRect(drawX, by + brickH - 2, bw, 2);

          // Realistic weathered clay speckles & micro-pitting on bricks
          if (hash % 3 === 0 && bw > 10) {
            ctx.fillStyle = 'rgba(35, 16, 12, 0.22)';
            ctx.fillRect(drawX + (hash % Math.max(4, bw - 5)), by + 4, 3, 2);
          }
          if (hash % 5 === 0 && bw > 12) {
            ctx.fillStyle = 'rgba(235, 212, 190, 0.14)';
            ctx.fillRect(drawX + ((hash * 3) % Math.max(4, bw - 6)), by + 6, 4, 1.5);
          }
          colIdx++;
        }
        rowIdx++;
      }

      // Subtle vertical rainwater weathering streaks under the top concrete coping
      for (let sx = 28; sx < w - 24; sx += 44) {
        const streakLen = 24 + ((sx * 7) % 36);
        const sGrad = ctx.createLinearGradient(0, 14, 0, 14 + streakLen);
        sGrad.addColorStop(0, 'rgba(22, 24, 28, 0.24)');
        sGrad.addColorStop(1, 'rgba(22, 24, 28, 0)');
        ctx.fillStyle = sGrad;
        ctx.fillRect(sx, 14, 7, streakLen);
      }

      // Urban splash-zone weathering gradient toward the sidewalk base
      const grime = ctx.createLinearGradient(0, 14, 0, h - 14);
      grime.addColorStop(0, 'rgba(255, 248, 232, 0.08)');
      grime.addColorStop(0.68, 'rgba(0, 0, 0, 0)');
      grime.addColorStop(1, 'rgba(18, 22, 26, 0.36)');
      ctx.fillStyle = grime;
      ctx.fillRect(6, 14, w - 12, h - 30);

      // Beveled cast-concrete coping ledge along top of brick wall
      const topGrad = ctx.createLinearGradient(0, 2, 0, 15);
      topGrad.addColorStop(0, '#d8dee4');
      topGrad.addColorStop(0.45, '#aeb7c0');
      topGrad.addColorStop(1, '#717b85');
      ctx.fillStyle = topGrad;
      ctx.fillRect(2, 2, w - 4, 13);
      // Coping stone expansion joints
      ctx.strokeStyle = 'rgba(27, 35, 44, 0.45)';
      ctx.lineWidth = 1.2;
      for (let jx = 90; jx < w - 20; jx += 90) {
        ctx.beginPath();
        ctx.moveTo(jx, 2);
        ctx.lineTo(jx, 15);
        ctx.stroke();
      }
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(2, 2, w - 4, 13);

      // Under-ledge cast shadow onto upper bricks
      ctx.fillStyle = 'rgba(15, 18, 24, 0.32)';
      ctx.fillRect(6, 15, w - 12, 4);

      // Weathered concrete base curb plinth
      const baseGrad = ctx.createLinearGradient(0, h - 18, 0, h - 4);
      baseGrad.addColorStop(0, '#aeb6be');
      baseGrad.addColorStop(0.4, '#8d969f');
      baseGrad.addColorStop(1, '#5e6770');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(4, h - 18, w - 8, 14);
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, h - 18, w - 8, 14);

      // Outer brick wall ink border
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(6, 15, w - 12, h - 33);

      tex.refresh();
    }
  }

  // Bake 3 crisp charcoal street-art sketch textures (overlayed ON TOP of spray paint fill!)
  for (let v = 0; v < 3; v++) {
    const key = `mural-sketch-${v}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, FRAME_W * 2, FRAME_H * 2);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      drawSketchArtwork(ctx, v, FRAME_W, FRAME_H);
      tex.refresh();
    }
  }

  if (!scene.textures.exists('mural-spray-can')) {
    const tex = scene.textures.createCanvas('mural-spray-can', 48, 84);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);

      // Metallic silver can dome shoulder
      const domeGrad = ctx.createLinearGradient(5, 8, 19, 14);
      domeGrad.addColorStop(0, '#eef4f8');
      domeGrad.addColorStop(0.6, '#9eb0bf');
      domeGrad.addColorStop(1, '#586775');
      ctx.fillStyle = domeGrad;
      ctx.beginPath();
      ctx.moveTo(6, 14);
      ctx.quadraticCurveTo(12, 6, 18, 14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // White plastic spray nozzle button + black spray dot
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(9.5, 4, 5, 5);
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(9.5, 4, 5, 5);
      ctx.fillStyle = '#182028';
      ctx.fillRect(13, 5.5, 1.8, 1.8);

      // Cylindrical aerosol can body with vibrant turquoise-and-gold street-art wrap
      const bodyGrad = ctx.createLinearGradient(5, 14, 19, 14);
      bodyGrad.addColorStop(0, '#5ae0fc');
      bodyGrad.addColorStop(0.4, '#24a8cf');
      bodyGrad.addColorStop(1, '#125c78');
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(5.5, 14, 13, 24);
      ctx.fillStyle = '#f7be22';
      ctx.fillRect(5.5, 22, 13, 7);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(7, 14.5, 2.5, 23);
      ctx.fillStyle = '#8b9ba8';
      ctx.fillRect(5.5, 36.5, 13, 2.5);
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(5.5, 14, 13, 25);

      tex.refresh();
    }
  }
}

export function createMural(this: WorldScene, question: ChoiceQuestion, index: number) {
  ensureMuralTextures(this);

  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, t('hintMural'));
  const explanation = question.answers.find(a => a.correct)!.message;

  // Brick mural wall sits cleanly near the back of the interlocking-tile walkway
  const wallX = offset + 520;
  const baseY = this.floorY - 40;
  const frameCenterY = baseY - WALL_H * 0.51;

  this.add.image(wallX, baseY, 'mural-brick-wall')
    .setOrigin(0.5, 1)
    .setDisplaySize(WALL_W, WALL_H)
    .setDepth(0.58);

  // Build 2 or 3 taped primed mural canvases with street-art sketches across the brick wall
  const count = question.answers.length;
  const span = count === 2 ? 224 : 334;

  type StencilFrame = {
    x: number;
    y: number;
    correct: boolean;
    message: string;
    color: number;
    progress: number;
    finished: boolean;
    paintG: Phaser.GameObjects.Graphics;
    borderG: Phaser.GameObjects.Graphics;
    label: Phaser.GameObjects.Text;
    container: Phaser.GameObjects.Container;
    spot: Phaser.GameObjects.Container;
  };

  const frames: StencilFrame[] = [];

  const drawFrameBorder = (g: Phaser.GameObjects.Graphics, borderCol: number) => {
    g.clear();
    // Primed off-white chalk/plaster canvas patch taped onto the brick wall so the charcoal sketch pops!
    g.fillStyle(0xf5efe2, 0.92).fillRoundedRect(-FRAME_W / 2, -FRAME_H / 2, FRAME_W, FRAME_H, 4);
    // Faint warm-paper inner shade
    g.fillStyle(0xe5dac6, 0.35).fillRect(-FRAME_W / 2 + 3, FRAME_H / 2 - 14, FRAME_W - 6, 11);
    g.lineStyle(2.4, borderCol).strokeRoundedRect(-FRAME_W / 2, -FRAME_H / 2, FRAME_W, FRAME_H, 4);
    // Corner masking-tape strips holding the mural stencil onto the brick wall
    g.fillStyle(0xeeddb0, 0.95);
    g.fillRect(-FRAME_W / 2 - 5, -FRAME_H / 2 - 3, 18, 6);
    g.fillRect(FRAME_W / 2 - 13, -FRAME_H / 2 - 3, 18, 6);
    g.fillRect(-FRAME_W / 2 - 5, FRAME_H / 2 - 3, 18, 6);
    g.fillRect(FRAME_W / 2 - 13, FRAME_H / 2 - 3, 18, 6);
  };

  const redrawPaintFill = (f: StencilFrame) => {
    f.paintG.clear();
    if (f.progress <= 0) return;
    const innerW = FRAME_W - 8;
    const innerH = FRAME_H - 8;
    const fillW = Math.round(innerW * Math.min(1, f.progress));
    const left = -FRAME_W / 2 + 4;
    const top = -FRAME_H / 2 + 4;
    const col = f.finished ? (f.correct ? 0x2ec964 : 0xd93838) : f.color;
    // Vibrant main spray-paint color fill under the charcoal sketch lines
    f.paintG.fillStyle(col, f.finished ? 0.84 : 0.72).fillRoundedRect(left, top, fillW, innerH, 3);
    // Secondary accent color band across the upper sky/background of the sketch for rich multi-tone mural coloring
    const accentCol = f.finished ? (f.correct ? 0xffe46b : 0xff8a7a) : 0xfff08a;
    f.paintG.fillStyle(accentCol, 0.32).fillRect(left, top, fillW, Math.round(innerH * 0.42));
    // Soft feathered aerosol overspray edge while actively coloring
    if (!f.finished && fillW < innerW) {
      f.paintG.fillStyle(col, 0.28).fillRect(left + fillW, top + 3, Math.min(10, innerW - fillW), innerH - 6);
    }
    if (f.finished && f.correct) {
      f.paintG.fillStyle(0x35d0f2, 0.26).fillTriangle(0, 0, left + innerW, top + innerH, left + innerW - 54, top + innerH);
      f.paintG.fillStyle(0xffffff, 0.25).fillCircle(-FRAME_W / 2 + 18, -FRAME_H / 2 + 16, 6);
    }
  };

  question.answers.forEach((answer, i) => {
    const fx = count === 1 ? wallX : wallX - span / 2 + (i * span) / (count - 1);
    const borderG = this.add.graphics();
    drawFrameBorder(borderG, 0x3a352e);
    const paintG = this.add.graphics();
    const sketchImg = this.add.image(0, 0, `mural-sketch-${i % 3}`)
      .setDisplaySize(FRAME_W, FRAME_H)
      .setAlpha(0.88);
    // Crisp dark translucent pill behind the answer text so both the sketch drawing and text stay super legible!
    const labelPill = this.add.graphics();
    labelPill.fillStyle(0x161c24, 0.78).fillRoundedRect(-FRAME_W / 2 + 8, FRAME_H / 2 - 29, FRAME_W - 16, 23, 5);
    const label = this.add.text(0, FRAME_H / 2 - 17.5, answer.label, {
      ...style(12, '#ffffff'),
      wordWrap: { width: FRAME_W - 22 },
      align: 'center'
    }).setOrigin(0.5);
    const hit = this.add.zone(0, 0, FRAME_W + 8, FRAME_H + 8).setInteractive({ useHandCursor: true });
    const container = this.add.container(fx, frameCenterY, [borderG, paintG, sketchImg, labelPill, label, hit]).setDepth(0.76);

    const spot = createActionSpot(this, fx, this.floorY + 3, SPRAY_COLORS[i % SPRAY_COLORS.length], 34, 10);
    const frameObj: StencilFrame = {
      x: fx,
      y: frameCenterY,
      correct: answer.correct,
      message: answer.message,
      color: SPRAY_COLORS[i % SPRAY_COLORS.length],
      progress: 0,
      finished: false,
      paintG,
      borderG,
      label,
      container,
      spot
    };

    // Allow holding directly on a mural frame (great for mobile & mouse!)
    hit.on('pointerdown', () => {
      if (solved || frameObj.finished) return;
      if (!holdingCan && Math.abs(this.p.x - wallX) <= WALL_W * 0.65) {
        pickCan();
      }
      pointerSprayingFrame = frameObj;
    });
    hit.on('pointerup', () => { if (pointerSprayingFrame === frameObj) pointerSprayingFrame = null; });
    hit.on('pointerout', () => { if (pointerSprayingFrame === frameObj) pointerSprayingFrame = null; });

    frames.push(frameObj);
  });

  // Realistic Nano Banana sprites for holding the spray can & turning back-facing at the wall
  const hasSpraySprites = this.textures.exists('character-spray-hold') && this.textures.exists('character-spray-back');
  const sprayCharSprite = hasSpraySprites
    ? this.add.sprite(this.p.x, this.p.y, 'character-spray-hold', 0)
        .setScale(this.p.scaleX, this.p.scaleY)
        .setDepth(2.02)
        .setVisible(false)
    : undefined;

  // Waiting aerosol spray-paint can resting on the walkway run-up + glowing pickup arrow
  const canRestX = offset + 214;
  const canShadow = this.add.ellipse(canRestX, this.floorY + 2, 20, 5, 0x0c1118, 0.36).setDepth(1.42);
  const canSprite = this.add.image(canRestX, this.floorY - 12, 'mural-spray-can')
    .setDisplaySize(16, 28)
    .setDepth(2.08)
    .setInteractive({ useHandCursor: true });
  const canArrow = createPickupArrow(this, canRestX, this.floorY - 50, 0x38d9f5);

  // Floating prompt badge above the active frame when holding the spray can
  const promptBadge = this.add.text(wallX, baseY - WALL_H - 14, 'HOLD A • SPRAY', {
    ...style(12, '#ffffff'), backgroundColor: '#1f5c78', padding: { x: 7, y: 2 }
  }).setOrigin(0.5).setDepth(1.25).setVisible(false);

  let holdingCan = false;
  let solved = false;
  let showedPickHint = false;
  let ownedInteract = false;
  let ownedBackFacing = false;
  let pointerSprayingFrame: StencilFrame | null = null;
  let mistCooldown = 0;

  const setInteract = (mode: 'pick' | 'drop' | null) => {
    if (mode === null && !ownedInteract) return;
    ownedInteract = mode !== null;
    this.cityInteractMode = mode;
  };

  const setSprayCharVisible = (active: boolean) => {
    if (active === ownedBackFacing) return;
    ownedBackFacing = active;
    this.cityBackFacing = active && !!sprayCharSprite;
    sprayCharSprite?.setVisible(active);
  };

  const pickCan = () => {
    if (holdingCan || solved) return;
    holdingCan = true;
    this.citySuppressAttack = true;
    if (sprayCharSprite) {
      // Spray can is naturally held inside Metro Kid's hand in the Nano Banana sprites!
      canSprite.setVisible(false);
      setSprayCharVisible(true);
    } else {
      canSprite.setDisplaySize(11, 19);
    }
    canShadow.setVisible(false);
    canArrow.setVisible(false);
    this.playCanRattle();
  };

  const dropCan = (dropX: number) => {
    holdingCan = false;
    pointerSprayingFrame = null;
    this.citySuppressAttack = false;
    this.updateSprayHiss(false);
    setSprayCharVisible(false);
    sprayCharSprite?.anims.stop();
    promptBadge.setVisible(false);
    setInteract(null);
    const clampedX = Phaser.Math.Clamp(dropX, offset + 90, offset + 820);
    canSprite.setDisplaySize(16, 28).setPosition(clampedX, this.floorY - 12).setAngle(0).setDepth(2.08).setVisible(true);
    canShadow.setPosition(clampedX, this.floorY + 2).setVisible(true);
    canArrow.setAnchor(clampedX, this.floorY - 50);
    canArrow.setVisible(!solved);
  };

  canSprite.on('pointerup', () => {
    if (!holdingCan && !solved && Math.abs(this.p.x - canSprite.x) < 130) pickCan();
  });

  const emitPaintMist = (fromX: number, fromY: number, targetX: number, targetY: number, color: number) => {
    for (let i = 0; i < 3; i++) {
      const dot = this.add.circle(
        fromX + Phaser.Math.Between(-3, 3),
        fromY + Phaser.Math.Between(-3, 3),
        Phaser.Math.FloatBetween(2, 4.2),
        color,
        0.85
      ).setDepth(1.95);
      this.tweens.add({
        targets: dot,
        x: targetX + Phaser.Math.Between(-20, 20),
        y: targetY + Phaser.Math.Between(-18, 18),
        scale: Phaser.Math.FloatBetween(1.4, 2.2),
        alpha: 0,
        duration: Phaser.Math.Between(180, 290),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy()
      });
    }
  };

  const completeFrame = (f: StencilFrame) => {
    f.finished = true;
    f.spot.setVisible(false);
    f.progress = 1;
    redrawPaintFill(f);
    this.updateSprayHiss(false);
    pointerSprayingFrame = null;

    this.tweens.add({
      targets: f.container,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: 120,
      yoyo: true,
      ease: 'Back.easeOut'
    });

    if (f.correct) {
      solved = true;
      for (const fr of frames) fr.spot.setVisible(false);
      canArrow.setVisible(false);
      drawFrameBorder(f.borderG, 0x52ff88);
      redrawPaintFill(f);
      this.completeActivity(question.id);
      msg.setText(`${t('correctPrefix')} ${f.message}`).setVisible(true);
      this.tone(587, 0); this.tone(880, 0.08); this.tone(1175, 0.16);
      for (let i = 0; i < 16; i++) {
        const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const dist = Phaser.Math.Between(24, 72);
        const col = SPRAY_COLORS[i % SPRAY_COLORS.length];
        const splat = this.add.circle(f.x, f.y, Phaser.Math.Between(3, 6), col, 0.95).setDepth(2.2);
        this.tweens.add({
          targets: splat,
          x: f.x + Math.cos(ang) * dist,
          y: f.y + Math.sin(ang) * dist,
          alpha: 0,
          duration: Phaser.Math.Between(320, 560),
          ease: 'Quad.easeOut',
          onComplete: () => splat.destroy()
        });
      }
      dropCan(this.p.x + 18);
    } else {
      drawFrameBorder(f.borderG, 0xf25555);
      redrawPaintFill(f);
      this.recordMistake(question.id, question.question, explanation);
      msg.setText(f.message).setVisible(true);
      this.tone(180, 0);
    }
  };

  const updateMural = (_time: number, dt: number) => {
    if (solved) {
      promptBadge.setVisible(false);
      setSprayCharVisible(false);
      setInteract(null);
      return;
    }

    if (!holdingCan) {
      promptBadge.setVisible(false);
      setSprayCharVisible(false);
      const nearCan = Math.abs(this.p.x - canSprite.x) < 60 && this.p.y > this.floorY - 110;
      if (nearCan) {
        setInteract('pick');
        if (!showedPickHint) {
          showedPickHint = true;
          const promptText = this.sys.game.device.input.touch ? t('pressPickHint') : t('pressFHint');
          const toast = this.add.text(canSprite.x, this.floorY - 68, promptText, {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fff7e0',
            stroke: '#2c1b0e',
            strokeThickness: 4
          }).setOrigin(0.5).setDepth(3.2);
          this.tweens.add({
            targets: toast,
            y: toast.y - 36,
            alpha: 0,
            duration: 1100,
            ease: 'Quad.easeOut',
            onComplete: () => toast.destroy()
          });
        }
        if (this.cityInteractPressed) pickCan();
      } else {
        setInteract(null);
        showedPickHint = false;
      }
      return;
    }

    setInteract('drop');

    if (this.cityInteractPressed || this.p.x < offset + 40 || this.p.x > offset + 860) {
      dropCan(this.p.x);
      return;
    }

    // Find closest unfinished mural frame near the player
    let activeFrame: StencilFrame | null = pointerSprayingFrame && !pointerSprayingFrame.finished
      ? pointerSprayingFrame
      : null;
    if (!activeFrame) {
      let bestDist = FRAME_W * 0.56;
      for (const f of frames) {
        if (f.finished) continue;
        const dist = Math.abs(this.p.x - f.x);
        if (dist < bestDist) {
          bestDist = dist;
          activeFrame = f;
        }
      }
    }

    const body = this.p.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;
    const standingAtSpot = !!activeFrame && grounded && Math.abs(body.velocity.x) < 28;
    const spraying = !!activeFrame && (this.cityShootHeld || pointerSprayingFrame === activeFrame);
    const showBack = standingAtSpot || spraying;

    if (sprayCharSprite) {
      setSprayCharVisible(true);
      sprayCharSprite
        .setPosition(this.p.x, this.p.y)
        .setScale(this.p.scaleX, this.p.scaleY);

      if (showBack) {
        sprayCharSprite.setFlipX(false).setAngle(0);
        if (spraying && this.anims.exists('character-spray-back')) {
          sprayCharSprite.play('character-spray-back', true);
        } else {
          sprayCharSprite.anims.stop();
          sprayCharSprite.setTexture('character-spray-back', 0);
        }
      } else {
        sprayCharSprite.setFlipX(this.p.flipX).setAngle(this.p.angle);
        if (Math.abs(body.velocity.x) > 12 && this.anims.exists('character-spray-walk')) {
          sprayCharSprite.play('character-spray-walk', true);
        } else {
          sprayCharSprite.anims.stop();
          sprayCharSprite.setTexture('character-spray-hold', 0);
        }
      }
    } else {
      const handX = this.p.x + (this.p.flipX ? -15 : 15);
      const handY = this.p.y + 4;
      canSprite.setDepth(2.08).setPosition(handX, handY).setAngle(this.p.flipX ? -14 : 14);
    }

    if (activeFrame) {
      promptBadge.setPosition(activeFrame.x, activeFrame.y - FRAME_H / 2 - 16).setVisible(true);
    } else {
      promptBadge.setVisible(false);
    }

    this.updateSprayHiss(spraying);
    if (spraying && activeFrame) {
      const sweep = Math.sin(this.time.now * 0.025) * 14;
      activeFrame.progress = Math.min(1, activeFrame.progress + dt * 0.00118);
      redrawPaintFill(activeFrame);

      mistCooldown -= dt;
      if (mistCooldown <= 0) {
        mistCooldown = 45;
        const nozzleX = this.p.x + 30 * this.p.scaleX;
        const nozzleY = this.p.y - 36 * this.p.scaleY + sweep * 0.35;
        const targetX = activeFrame.x - FRAME_W / 2 + 8 + (FRAME_W - 16) * activeFrame.progress;
        emitPaintMist(nozzleX, nozzleY, targetX, activeFrame.y + sweep, activeFrame.color);
      }

      if (activeFrame.progress >= 1) {
        completeFrame(activeFrame);
      }
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateMural);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    this.updateSprayHiss(false);
    setSprayCharVisible(false);
    if (holdingCan) this.citySuppressAttack = false;
    setInteract(null);
    this.events.off(Phaser.Scenes.Events.UPDATE, updateMural);
  });
}
