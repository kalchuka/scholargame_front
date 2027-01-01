import Phaser from 'phaser';
import { style } from '../../../ui/style';
import { t } from '../../../i18n';
import type { ChoiceQuestion } from '../../../systems/questionPlan';
import type { WorldScene } from '../../../scenes/WorldScene';

const WALL_W = 540;
const WALL_H = 196;
const FRAME_W = 136;
const FRAME_H = 88;

const SPRAY_COLORS = [0x35d0f2, 0xf7be22, 0xf0569c] as const;

function ensureMuralTextures(scene: WorldScene) {
  if (!scene.textures.exists('mural-brick-wall')) {
    const tex = scene.textures.createCanvas('mural-brick-wall', WALL_W * 2, WALL_H * 2);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      const w = WALL_W;
      const h = WALL_H;

      // Sidewalk contact shadow beneath brick wall base
      ctx.fillStyle = 'rgba(10, 14, 20, 0.34)';
      ctx.fillRect(4, h - 5, w - 8, 5);

      // Mortar base background
      ctx.fillStyle = '#9e958a';
      ctx.fillRect(6, 12, w - 12, h - 18);

      // Staggered weathered NYC red/terracotta bricks
      const brickW = 30;
      const brickH = 13;
      const brickPalette = ['#9c4a38', '#8d4030', '#a95542', '#7e392b', '#964b3a'];
      let rowIdx = 0;
      for (let by = 14; by < h - 18; by += brickH + 2) {
        const xOffset = (rowIdx % 2) * (brickW / 2);
        let colIdx = 0;
        for (let bx = 6 - xOffset; bx < w - 6; bx += brickW + 2) {
          const drawX = Math.max(8, bx);
          const drawR = Math.min(w - 8, bx + brickW);
          if (drawR - drawX < 3) { colIdx++; continue; }
          const color = brickPalette[(rowIdx * 7 + colIdx * 3) % brickPalette.length];
          ctx.fillStyle = color;
          ctx.fillRect(drawX, by, drawR - drawX, brickH);
          // Subtle top highlight & bottom shade on each brick
          ctx.fillStyle = 'rgba(255, 232, 210, 0.12)';
          ctx.fillRect(drawX, by, drawR - drawX, 2.5);
          ctx.fillStyle = 'rgba(20, 10, 8, 0.16)';
          ctx.fillRect(drawX, by + brickH - 2, drawR - drawX, 2);
          colIdx++;
        }
        rowIdx++;
      }

      // Subtle urban weathering gradient (darker near sidewalk splash zone)
      const grime = ctx.createLinearGradient(0, 12, 0, h - 8);
      grime.addColorStop(0, 'rgba(255, 248, 235, 0.08)');
      grime.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
      grime.addColorStop(1, 'rgba(18, 20, 24, 0.34)');
      ctx.fillStyle = grime;
      ctx.fillRect(6, 12, w - 12, h - 20);

      // Top weathered concrete coping ledge
      const topGrad = ctx.createLinearGradient(0, 2, 0, 14);
      topGrad.addColorStop(0, '#c8cfd6');
      topGrad.addColorStop(1, '#7c8690');
      ctx.fillStyle = topGrad;
      ctx.fillRect(2, 2, w - 4, 12);
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2.2;
      ctx.strokeRect(2, 2, w - 4, 12);

      // Bottom concrete curb plinth
      const baseGrad = ctx.createLinearGradient(0, h - 18, 0, h - 4);
      baseGrad.addColorStop(0, '#9ba4ad');
      baseGrad.addColorStop(1, '#66707a');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(4, h - 18, w - 8, 14);
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2;
      ctx.strokeRect(4, h - 18, w - 8, 14);

      // Outer brick wall ink border
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(6, 14, w - 12, h - 32);

      // Subtle decorative street-art paint drips in bottom corners
      ctx.fillStyle = 'rgba(53, 208, 242, 0.45)';
      ctx.beginPath();
      ctx.arc(24, h - 28, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(22, h - 24, 3, 12);
      ctx.fillStyle = 'rgba(247, 190, 34, 0.45)';
      ctx.beginPath();
      ctx.arc(w - 26, h - 30, 8, 0, Math.PI * 2);
      ctx.fill();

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
      // Bright yellow paint band across middle
      ctx.fillStyle = '#f7be22';
      ctx.fillRect(5.5, 22, 13, 7);
      // Crisp specular highlight stripe
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(7, 14.5, 2.5, 23);
      // Metallic bottom rim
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

  // Brick mural wall sits cleanly on the far sidewalk behind the road (baseY = floorY - 32)
  const wallX = offset + 520;
  const baseY = this.floorY - 32;
  const frameCenterY = baseY - WALL_H * 0.52;

  this.add.image(wallX, baseY, 'mural-brick-wall')
    .setOrigin(0.5, 1)
    .setDisplaySize(WALL_W, WALL_H)
    .setDepth(0.58);

  // Build 2 or 3 taped stencil mural frames across the brick wall
  const count = question.answers.length;
  const span = count === 2 ? 220 : 328;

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
  };

  const frames: StencilFrame[] = [];

  const drawFrameBorder = (g: Phaser.GameObjects.Graphics, borderCol: number) => {
    g.clear();
    // Recessed dark-primer stencil backing
    g.fillStyle(0x1f262e, 0.86).fillRoundedRect(-FRAME_W / 2, -FRAME_H / 2, FRAME_W, FRAME_H, 5);
    g.lineStyle(2.5, borderCol).strokeRoundedRect(-FRAME_W / 2, -FRAME_H / 2, FRAME_W, FRAME_H, 5);
    // Corner masking-tape strips holding the stencil onto the brick wall
    g.fillStyle(0xf2e3b6, 0.92);
    g.fillRect(-FRAME_W / 2 - 4, -FRAME_H / 2 - 3, 18, 6);
    g.fillRect(FRAME_W / 2 - 14, -FRAME_H / 2 - 3, 18, 6);
    g.fillRect(-FRAME_W / 2 - 4, FRAME_H / 2 - 3, 18, 6);
    g.fillRect(FRAME_W / 2 - 14, FRAME_H / 2 - 3, 18, 6);
  };

  const redrawPaintFill = (f: StencilFrame) => {
    f.paintG.clear();
    if (f.progress <= 0) return;
    const fillW = Math.round((FRAME_W - 8) * Math.min(1, f.progress));
    const fillH = FRAME_H - 8;
    const left = -FRAME_W / 2 + 4;
    const top = -FRAME_H / 2 + 4;
    const col = f.finished ? (f.correct ? 0x2ec964 : 0xd93838) : f.color;
    f.paintG.fillStyle(col, f.finished ? 0.94 : 0.78).fillRoundedRect(left, top, fillW, fillH, 4);
    // Subtle street-art sunburst accent stripes once filled
    if (f.finished && f.correct) {
      f.paintG.fillStyle(0xfff4a8, 0.25).fillTriangle(0, 0, left, top, left + 46, top);
      f.paintG.fillStyle(0x35d0f2, 0.28).fillTriangle(0, 0, left + FRAME_W - 8, top + fillH, left + FRAME_W - 54, top + fillH);
      f.paintG.fillStyle(0xffffff, 0.22).fillCircle(-FRAME_W / 2 + 18, -FRAME_H / 2 + 16, 6);
      f.paintG.fillCircle(FRAME_W / 2 - 18, FRAME_H / 2 - 16, 5);
    }
  };

  question.answers.forEach((answer, i) => {
    const fx = count === 1 ? wallX : wallX - span / 2 + (i * span) / (count - 1);
    const borderG = this.add.graphics();
    drawFrameBorder(borderG, 0xe8dfd0);
    const paintG = this.add.graphics();
    const label = this.add.text(0, 0, answer.label, {
      ...style(14, '#ffffff'),
      stroke: '#161c24',
      strokeThickness: 3,
      wordWrap: { width: FRAME_W - 18 },
      align: 'center'
    }).setOrigin(0.5);
    const hit = this.add.zone(0, 0, FRAME_W + 8, FRAME_H + 8).setInteractive({ useHandCursor: true });
    const container = this.add.container(fx, frameCenterY, [borderG, paintG, label, hit]).setDepth(0.76);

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
      container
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

  // Waiting aerosol spray-paint can resting on the road run-up beside the mural wall
  const canRestX = offset + 214;
  const canShadow = this.add.ellipse(canRestX, this.floorY + 2, 24, 6, 0x0c1118, 0.36).setDepth(1.42);
  const canSprite = this.add.image(canRestX, this.floorY - 14, 'mural-spray-can')
    .setDisplaySize(20, 35)
    .setDepth(2.08)
    .setInteractive({ useHandCursor: true });

  // Floating prompt badge above the active frame when holding the spray can
  const promptBadge = this.add.text(wallX, baseY - WALL_H - 14, 'HOLD A • SPRAY', {
    ...style(12, '#ffffff'), backgroundColor: '#1f5c78', padding: { x: 7, y: 2 }
  }).setOrigin(0.5).setDepth(1.25).setVisible(false);

  let holdingCan = false;
  let solved = false;
  let showedPickHint = false;
  let ownedInteract = false;
  let pointerSprayingFrame: StencilFrame | null = null;
  let mistCooldown = 0;

  const setInteract = (mode: 'pick' | 'drop' | null) => {
    if (mode === null && !ownedInteract) return;
    ownedInteract = mode !== null;
    this.cityInteractMode = mode;
  };

  const pickCan = () => {
    if (holdingCan || solved) return;
    holdingCan = true;
    this.citySuppressAttack = true;
    canShadow.setVisible(false);
    this.playCanRattle();
  };

  const dropCan = (dropX: number) => {
    holdingCan = false;
    pointerSprayingFrame = null;
    this.citySuppressAttack = false;
    this.updateSprayHiss(false);
    promptBadge.setVisible(false);
    setInteract(null);
    const clampedX = Phaser.Math.Clamp(dropX, offset + 90, offset + 820);
    canSprite.setPosition(clampedX, this.floorY - 14).setAngle(0).setVisible(true);
    canShadow.setPosition(clampedX, this.floorY + 2).setVisible(true);
  };

  canSprite.on('pointerup', () => {
    if (!holdingCan && !solved && Math.abs(this.p.x - canSprite.x) < 130) pickCan();
  });

  const emitPaintMist = (fromX: number, fromY: number, targetX: number, targetY: number, color: number) => {
    for (let i = 0; i < 3; i++) {
      const dot = this.add.circle(
        fromX + Phaser.Math.Between(-3, 3),
        fromY + Phaser.Math.Between(-3, 3),
        Phaser.Math.FloatBetween(2, 4.5),
        color,
        0.85
      ).setDepth(2.15);
      this.tweens.add({
        targets: dot,
        x: targetX + Phaser.Math.Between(-24, 24),
        y: targetY + Phaser.Math.Between(-22, 22),
        scale: Phaser.Math.FloatBetween(1.4, 2.2),
        alpha: 0,
        duration: Phaser.Math.Between(180, 300),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy()
      });
    }
  };

  const completeFrame = (f: StencilFrame) => {
    f.finished = true;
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
      drawFrameBorder(f.borderG, 0x52ff88);
      redrawPaintFill(f);
      this.completeActivity(question.id);
      msg.setText(`${t('correctPrefix')} ${f.message}`).setVisible(true);
      this.tone(587, 0); this.tone(880, 0.08); this.tone(1175, 0.16);
      // Celebratory paint-splatter burst!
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
      setInteract(null);
      return;
    }

    if (!holdingCan) {
      promptBadge.setVisible(false);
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

    // Holding spray can: keep it positioned in front of Metro Kid's hand
    const handX = this.p.x + (this.p.flipX ? -18 : 18);
    const handY = this.p.y - 4;
    canSprite.setPosition(handX, handY).setAngle(this.p.flipX ? -18 : 18);
    setInteract('drop');

    if (this.cityInteractPressed || this.p.x < offset + 40 || this.p.x > offset + 860) {
      dropCan(this.p.x);
      return;
    }

    // Find closest unfinished stencil frame near the player
    let activeFrame: StencilFrame | null = pointerSprayingFrame && !pointerSprayingFrame.finished
      ? pointerSprayingFrame
      : null;
    if (!activeFrame) {
      let bestDist = FRAME_W * 0.62;
      for (const f of frames) {
        if (f.finished) continue;
        const dist = Math.abs(this.p.x - f.x);
        if (dist < bestDist) {
          bestDist = dist;
          activeFrame = f;
        }
      }
    }

    if (activeFrame) {
      promptBadge.setPosition(activeFrame.x, activeFrame.y - FRAME_H / 2 - 16).setVisible(true);
    } else {
      promptBadge.setVisible(false);
    }

    const spraying = !!activeFrame && (this.cityShootHeld || pointerSprayingFrame === activeFrame);
    this.updateSprayHiss(spraying);
    if (spraying && activeFrame) {
      // Sweep spray can slightly while spraying
      const sweep = Math.sin(this.time.now * 0.025) * 14;
      canSprite.setPosition(handX, handY - 6 + sweep * 0.35).setAngle(this.p.flipX ? -28 : 28);
      activeFrame.progress = Math.min(1, activeFrame.progress + dt * 0.00118);
      redrawPaintFill(activeFrame);

      mistCooldown -= dt;
      if (mistCooldown <= 0) {
        mistCooldown = 45;
        const targetX = activeFrame.x - FRAME_W / 2 + 8 + (FRAME_W - 16) * activeFrame.progress;
        emitPaintMist(handX, handY - 14, targetX, activeFrame.y + sweep, activeFrame.color);
      }

      if (activeFrame.progress >= 1) {
        completeFrame(activeFrame);
      }
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateMural);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    this.updateSprayHiss(false);
    if (holdingCan) this.citySuppressAttack = false;
    setInteract(null);
    this.events.off(Phaser.Scenes.Events.UPDATE, updateMural);
  });
}
