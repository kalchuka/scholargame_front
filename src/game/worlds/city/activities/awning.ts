import Phaser from 'phaser';
import { style } from '../../../ui/style';
import { t } from '../../../i18n';
import type { ChoiceQuestion } from '../../../systems/questionPlan';
import type { WorldScene } from '../../../scenes/WorldScene';

const SHOP_W = 172;
const SHOP_H = 178;
const AWNING_W = 138;
const AWNING_H = 38;
const SIGN_W = 128;
const SIGN_H = 50;

const SHOP_THEMES = [
  {
    key: 'city-shop-0',
    awningKey: 'city-awning-0',
    title: 'BAKERY',
    brickTop: '#a6513b',
    brickBot: '#6b2e1e',
    trim: '#2d3a47',
    stripeA: '#d63e32',
    stripeB: '#fff6e0',
    glow: 0xff6b57,
    kind: 'bakery' as const
  },
  {
    key: 'city-shop-1',
    awningKey: 'city-awning-1',
    title: 'GEAR SHOP',
    brickTop: '#4c657a',
    brickBot: '#2d3f4f',
    trim: '#1e2c38',
    stripeA: '#287a58',
    stripeB: '#fff6e0',
    glow: 0x3ee08e,
    kind: 'gear' as const
  },
  {
    key: 'city-shop-2',
    awningKey: 'city-awning-2',
    title: 'VINYL & BOOKS',
    brickTop: '#b07b42',
    brickBot: '#734b22',
    trim: '#2b241d',
    stripeA: '#2b6cb0',
    stripeB: '#fff6e0',
    glow: 0x45c4ff,
    kind: 'records' as const
  }
] as const;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShopWindowGoods(
  ctx: CanvasRenderingContext2D,
  wx: number, wy: number, ww: number, wh: number,
  kind: 'bakery' | 'gear' | 'records'
) {
  // Warmly lit shop interior
  const bg = ctx.createLinearGradient(0, wy, 0, wy + wh);
  bg.addColorStop(0, '#4a3625');
  bg.addColorStop(0.45, '#664c34');
  bg.addColorStop(1, '#362619');
  ctx.fillStyle = bg;
  ctx.fillRect(wx, wy, ww, wh);

  const glow = ctx.createRadialGradient(wx + ww / 2, wy + 10, 4, wx + ww / 2, wy + 34, ww * 0.65);
  glow.addColorStop(0, 'rgba(255, 240, 178, 0.5)');
  glow.addColorStop(0.65, 'rgba(255, 206, 118, 0.16)');
  glow.addColorStop(1, 'rgba(255, 206, 118, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(wx, wy, ww, wh);

  // Two interior wooden shelves
  const s1 = wy + Math.round(wh * 0.44);
  const s2 = wy + Math.round(wh * 0.80);
  for (const sy of [s1, s2]) {
    ctx.fillStyle = '#9c6b3b';
    ctx.fillRect(wx + 3, sy, ww - 6, 4.5);
    ctx.fillStyle = 'rgba(20, 12, 6, 0.35)';
    ctx.fillRect(wx + 3, sy + 4.5, ww - 6, 2);
  }

  if (kind === 'bakery') {
    // Colorful jam jars + golden sourdough bread loaves + fruit crate
    const jars = ['#d94538', '#f5be18', '#52b848', '#e07a24'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = jars[i];
      roundRect(ctx, wx + 8 + i * 14, s1 - 12, 9, 12, 2);
      ctx.fill();
      ctx.fillStyle = '#eef2f5';
      ctx.fillRect(wx + 9 + i * 14, s1 - 14, 7, 2);
    }
    ctx.fillStyle = '#e0a24c';
    ctx.beginPath(); ctx.ellipse(wx + ww - 18, s1 - 5, 11, 5.5, 0, Math.PI, Math.PI * 2); ctx.fill();
    // Bottom shelf: tiered pastry stand & red apple basket
    ctx.fillStyle = '#b88246';
    ctx.fillRect(wx + 8, s2 - 12, 34, 12);
    for (let f = 0; f < 4; f++) {
      ctx.fillStyle = '#d93829';
      ctx.beginPath(); ctx.arc(wx + 13 + f * 7.5, s2 - 13, 3.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff3d6';
    ctx.fillRect(wx + ww - 36, s2 - 4, 26, 4);
    ctx.fillStyle = '#f2859c';
    ctx.beginPath(); ctx.arc(wx + ww - 23, s2 - 9, 6.5, Math.PI, Math.PI * 2); ctx.fill();
  } else if (kind === 'gear') {
    // Top shelf: sneaker boxes + orange basketball
    const cols = ['#3882c4', '#d64538', '#f5be18'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = cols[i];
      ctx.fillRect(wx + 8 + i * 20, s1 - 10, 17, 10);
      ctx.strokeStyle = '#1b232c'; ctx.lineWidth = 0.9; ctx.strokeRect(wx + 8 + i * 20, s1 - 10, 17, 10);
    }
    ctx.fillStyle = '#e06c24';
    ctx.beginPath(); ctx.arc(wx + ww - 16, s1 - 8, 7.5, 0, Math.PI * 2); ctx.fill();
    // Bottom shelf: red display sneaker + potted plant
    ctx.fillStyle = '#c9382e';
    roundRect(ctx, wx + 12, s2 - 10, 24, 8, 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(wx + 12, s2 - 3, 24, 3);
    ctx.fillStyle = '#b55636';
    ctx.fillRect(wx + ww - 28, s2 - 11, 15, 11);
    ctx.fillStyle = '#3ca84e';
    ctx.beginPath(); ctx.arc(wx + ww - 20.5, s2 - 16, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    // Top shelf: colorful stacked books & vinyl record sleeves
    const spines = ['#d94538', '#3882c4', '#f5be18', '#3ba36b', '#9b4dca', '#e07a24'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = spines[i];
      ctx.fillRect(wx + 9 + i * 11, s1 - 14 - (i % 2) * 3, 8, 14 + (i % 2) * 3);
    }
    // Bottom shelf: retro boombox + black vinyl disc
    ctx.fillStyle = '#2d3742';
    roundRect(ctx, wx + 10, s2 - 16, 34, 16, 2.5);
    ctx.fill();
    ctx.fillStyle = '#5c6d7e';
    ctx.beginPath(); ctx.arc(wx + 19, s2 - 8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(wx + 35, s2 - 8, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#181e24';
    ctx.beginPath(); ctx.arc(wx + ww - 22, s2 - 10, 9.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f5be18';
    ctx.beginPath(); ctx.arc(wx + ww - 22, s2 - 10, 3.2, 0, Math.PI * 2); ctx.fill();
  }

  // Subtle diagonal glass reflections
  ctx.fillStyle = 'rgba(210, 238, 255, 0.16)';
  ctx.beginPath();
  ctx.moveTo(wx + 8, wy); ctx.lineTo(wx + 24, wy);
  ctx.lineTo(wx + 8, wy + wh); ctx.lineTo(wx, wy + wh);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = '#182028';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(wx, wy, ww, wh);
}

function ensureAwningTextures(scene: WorldScene) {
  for (const st of SHOP_THEMES) {
    // 1. Independent complete NYC storefront with door, stocked display window & cornice
    if (!scene.textures.exists(st.key)) {
      const tex = scene.textures.createCanvas(st.key, SHOP_W * 2, SHOP_H * 2);
      if (tex) {
        const ctx = tex.getContext();
        ctx.scale(2, 2);
        const w = SHOP_W;
        const h = SHOP_H;

        // Ground contact shadow
        ctx.fillStyle = 'rgba(10, 14, 20, 0.36)';
        ctx.beginPath();
        ctx.ellipse(w / 2, h - 3, w * 0.48, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Brick/stone facade
        const wallGrad = ctx.createLinearGradient(0, 12, 0, h - 6);
        wallGrad.addColorStop(0, st.brickTop);
        wallGrad.addColorStop(1, st.brickBot);
        ctx.fillStyle = wallGrad;
        ctx.fillRect(6, 12, w - 12, h - 18);

        // Subtle brick mortar rows
        ctx.strokeStyle = 'rgba(24, 14, 10, 0.22)';
        ctx.lineWidth = 1;
        for (let by = 22; by < h - 22; by += 10) {
          ctx.beginPath(); ctx.moveTo(6, by); ctx.lineTo(w - 6, by); ctx.stroke();
        }

        // Cast-iron lower storefront surround + granite kickplate
        ctx.fillStyle = st.trim;
        ctx.fillRect(10, 44, w - 20, h - 50);
        ctx.strokeStyle = '#12181f';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(10, 44, w - 20, h - 50);

        const kickGrad = ctx.createLinearGradient(0, h - 26, 0, h - 6);
        kickGrad.addColorStop(0, '#6a7682');
        kickGrad.addColorStop(1, '#3d4650');
        ctx.fillStyle = kickGrad;
        ctx.fillRect(10, h - 26, w - 20, 20);
        ctx.strokeRect(10, h - 26, w - 20, 20);

        // Stocked illuminated display window (left-center)
        drawShopWindowGoods(ctx, 18, 58, 96, 86, st.kind);

        // Glass shop entrance door (right side) with brass handle & glowing OPEN sign
        const dx = 120;
        const dy = 58;
        const dw = 36;
        const dh = h - 64;
        ctx.fillStyle = '#24313d';
        ctx.fillRect(dx, dy, dw, dh);
        ctx.fillStyle = '#6b4e33';
        ctx.fillRect(dx + 5, dy + 6, dw - 10, 52);
        ctx.strokeStyle = '#141b22';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(dx, dy, dw, dh);
        ctx.strokeRect(dx + 5, dy + 6, dw - 10, 52);
        ctx.fillStyle = '#e5b842';
        ctx.fillRect(dx + 6, dy + 42, 4, 14);
        // Tiny green OPEN sign in door glass
        ctx.fillStyle = '#143822';
        roundRect(ctx, dx + 7, dy + 14, 22, 11, 2);
        ctx.fill();
        ctx.strokeStyle = '#47ff85'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#7dffaa';
        ctx.font = 'bold 6px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('OPEN', dx + 18, dy + 21.5);

        // Top cast-stone cornice ledge
        const corniceGrad = ctx.createLinearGradient(0, 2, 0, 14);
        corniceGrad.addColorStop(0, '#dce2e8');
        corniceGrad.addColorStop(1, '#68737e');
        ctx.fillStyle = corniceGrad;
        roundRect(ctx, 2, 2, w - 4, 12, 3);
        ctx.fill();
        ctx.strokeStyle = '#182028';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Storefront fascia signboard
        ctx.fillStyle = '#18293b';
        roundRect(ctx, 14, 18, w - 28, 20, 4);
        ctx.fill();
        ctx.strokeStyle = '#f5be18';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#fff4d6';
        ctx.font = 'bold 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`★ ${st.title} ★`, w / 2, 31.5);

        ctx.strokeStyle = '#182028';
        ctx.lineWidth = 2.2;
        ctx.strokeRect(6, 14, w - 12, h - 20);

        tex.refresh();
      }
    }

    // 2. Bouncy striped canvas awning bolted onto each independent store
    if (!scene.textures.exists(st.awningKey)) {
      const tex = scene.textures.createCanvas(st.awningKey, AWNING_W * 2, AWNING_H * 2);
      if (tex) {
        const ctx = tex.getContext();
        ctx.scale(2, 2);
        const w = AWNING_W;
        const h = AWNING_H;

        ctx.strokeStyle = '#202933';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(8, 10); ctx.lineTo(8, h - 4);
        ctx.moveTo(w - 8, 10); ctx.lineTo(w - 8, h - 4);
        ctx.moveTo(8, h - 6); ctx.lineTo(20, 15);
        ctx.moveTo(w - 8, h - 6); ctx.lineTo(w - 20, 15);
        ctx.stroke();

        const stripes = 8;
        const sw = (w - 8) / stripes;
        for (let i = 0; i < stripes; i++) {
          const sx = 4 + i * sw;
          ctx.fillStyle = i % 2 === 0 ? st.stripeA : st.stripeB;
          ctx.beginPath();
          ctx.moveTo(sx, 5);
          ctx.lineTo(sx + sw, 5);
          ctx.lineTo(sx + sw, 23);
          ctx.arc(sx + sw / 2, 23, sw / 2, 0, Math.PI);
          ctx.closePath();
          ctx.fill();
        }
        const topLight = ctx.createLinearGradient(0, 5, 0, 23);
        topLight.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
        topLight.addColorStop(0.65, 'rgba(255, 255, 255, 0)');
        topLight.addColorStop(1, 'rgba(15, 20, 28, 0.24)');
        ctx.fillStyle = topLight;
        ctx.fillRect(4, 5, w - 8, 19);

        ctx.strokeStyle = '#182028';
        ctx.lineWidth = 2.2;
        roundRect(ctx, 4, 5, w - 8, 19, 5);
        ctx.stroke();

        tex.refresh();
      }
    }
  }

  if (!scene.textures.exists('awning-step-box')) {
    const tex = scene.textures.createCanvas('awning-step-box', 120, 112);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      const grad = ctx.createLinearGradient(0, 2, 0, 54);
      grad.addColorStop(0, '#cfa063');
      grad.addColorStop(1, '#8c5d28');
      ctx.fillStyle = grad;
      roundRect(ctx, 3, 2, 54, 52, 4);
      ctx.fill();
      ctx.strokeStyle = '#2b1b0e';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = '#5c3916';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 7, 44, 42);
      ctx.beginPath(); ctx.moveTo(8, 7); ctx.lineTo(52, 49); ctx.moveTo(52, 7); ctx.lineTo(8, 49); ctx.stroke();
      tex.refresh();
    }
  }
}

export function createAwningParkour(this: WorldScene, question: ChoiceQuestion, index: number) {
  ensureAwningTextures(this);

  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, t('hintAwning'));
  const explanation = question.answers.find(a => a.correct)!.message;

  const count = question.answers.length;
  const signW = this.isMobile ? 108 : SIGN_W;
  const signH = this.isMobile ? 46 : SIGN_H;

  const baseY = this.floorY - 34;
  const awningY = baseY - 110;
  const signY = this.isMobile ? this.floorY - 216 : this.floorY - 252;

  // Wide separation between independent stores so players intentionally pick & climb ONLY the store they want!
  const shopXs = count === 2
    ? (this.isMobile ? [offset + 340, offset + 640] : [offset + 330, offset + 660])
    : (this.isMobile ? [offset + 235, offset + 495, offset + 755] : [offset + 215, offset + 495, offset + 775]);

  const boxTex = this.textures.exists('city-crate') ? 'city-crate' : 'awning-step-box';
  const boxW = 54;
  const boxH = 52;
  const boxStartX = offset + 126; // Generous clear space behind the crate so Metro Kid can always stand & push it!
  const boxRestY = this.floorY - boxH / 2 + 2;
  const boxMinX = offset + 86;
  const boxMaxX = offset + 880;

  // Single pushable wooden delivery crate — press D beside it to push it in the direction you're facing!
  const boxShadow = this.add.ellipse(boxStartX, this.floorY + 3, boxW + 10, 10, 0x0c1118, 0.36).setDepth(0.8);
  const pushBox = this.physics.add.image(boxStartX, boxRestY, boxTex)
    .setDisplaySize(boxW, boxH)
    .setDepth(0.88)
    .setInteractive({ useHandCursor: true });
  const boxBody = pushBox.body as Phaser.Physics.Arcade.Body;
  boxBody.setAllowGravity(false)
    .setImmovable(true)
    .setDragX(1600)
    .setMaxVelocityX(185);
  boxBody.setSize(pushBox.width * 0.92, pushBox.height * 0.94);
  this.physics.add.collider(this.p, pushBox);

  // Realistic Nano Banana 4-frame box-pushing sprite
  const hasPushSprite = this.textures.exists('character-push');
  const pushSprite = hasPushSprite
    ? this.add.sprite(this.p.x, this.p.y, 'character-push', 0)
        .setScale(this.p.scaleX, this.p.scaleY)
        .setDepth(2.04)
        .setVisible(false)
    : undefined;

  const pushBadge = this.add.text(boxStartX, boxRestY - boxH / 2 - 16, this.isMobile ? 'HOLD PICK • PUSH' : 'HOLD D • PUSH', {
    ...style(12, '#ffffff'), backgroundColor: '#2c5c7c', padding: { x: 7, y: 2 }
  }).setOrigin(0.5).setDepth(1.25).setVisible(false);

  type BounceAwning = {
    x: number;
    y: number;
    img: Phaser.GameObjects.Image;
    lastBounce: number;
  };
  type FloatingSign = {
    x: number;
    y: number;
    correct: boolean;
    message: string;
    bg: Phaser.GameObjects.Graphics;
    container: Phaser.GameObjects.Container;
    locked: boolean;
  };

  const awnings: BounceAwning[] = [];
  const signs: FloatingSign[] = [];
  let solved = false;
  let dustCooldown = 0;
  let pushingMode = false;
  let pushDir: 1 | -1 = 1;
  let ownedInteract = false;
  let ownedPushVisual = false;

  const setInteract = (mode: 'pick' | 'drop' | null) => {
    if (mode === null && !ownedInteract) return;
    ownedInteract = mode !== null;
    this.cityInteractMode = mode;
  };

  const setPushVisual = (active: boolean) => {
    if (active === ownedPushVisual) return;
    ownedPushVisual = active;
    this.cityBackFacing = active && !!pushSprite;
    if (pushSprite) {
      pushSprite.setVisible(active);
      if (!active) pushSprite.anims.stop();
    }
  };

  const stopPushing = () => {
    if (!pushingMode) return;
    pushingMode = false;
    setPushVisual(false);
    boxBody.setVelocityX(0);
    setInteract(null);
  };

  const startPushing = () => {
    if (pushingMode) return;
    pushDir = this.p.x <= pushBox.x ? 1 : -1;
    this.p.setFlipX(pushDir < 0);
    pushingMode = true;
    setPushVisual(true);
    this.tone(320, 0);
  };

  let pointerHoldingBox = false;
  pushBox.on('pointerdown', () => {
    const body = this.p.body as Phaser.Physics.Arcade.Body;
    const grounded = body.blocked.down || body.touching.down;
    if (grounded && Math.abs(this.p.x - pushBox.x) < boxW + 52) {
      pointerHoldingBox = true;
    }
  });
  pushBox.on('pointerup', () => { pointerHoldingBox = false; });
  pushBox.on('pointerout', () => { pointerHoldingBox = false; });

  const drawSign = (g: Phaser.GameObjects.Graphics, fill: number, border: number, glowCol: number) => {
    g.clear();
    g.fillStyle(glowCol, 0.18).fillRoundedRect(-signW / 2 - 4, -signH / 2 - 4, signW + 8, signH + 8, 11);
    g.fillStyle(fill, 0.96).fillRoundedRect(-signW / 2, -signH / 2, signW, signH, 8);
    g.lineStyle(2.8, border).strokeRoundedRect(-signW / 2, -signH / 2, signW, signH, 8);
  };

  const emitBurst = (x: number, y: number, color: number, amount = 14) => {
    for (let i = 0; i < amount; i++) {
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(20, 64);
      const dot = this.add.circle(x, y, Phaser.Math.Between(2, 5), color, 0.95).setDepth(2.3);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        duration: Phaser.Math.Between(260, 440),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy()
      });
    }
  };

  const triggerSign = (s: FloatingSign) => {
    if (solved || s.locked) return;
    s.locked = true;
    this.tweens.add({
      targets: s.container,
      scaleX: 1.14,
      scaleY: 0.88,
      duration: 110,
      yoyo: true,
      ease: 'Back.easeOut'
    });

    if (s.correct) {
      solved = true;
      drawSign(s.bg, 0x1d6b3c, 0x52ff88, 0x52ff88);
      emitBurst(s.x, s.y, 0x52ff88, 18);
      this.completeActivity(question.id);
      msg.setText(`${t('correctPrefix')} ${s.message}`).setVisible(true);
      this.tone(587, 0); this.tone(880, 0.08); this.tone(1175, 0.16);
    } else {
      drawSign(s.bg, 0x7a1e1e, 0xff6b6b, 0xff5a5a);
      emitBurst(s.x, s.y, 0xff6b6b, 10);
      this.recordMistake(question.id, question.question, explanation);
      msg.setText(s.message).setVisible(true);
      this.tone(180, 0);
      this.time.delayedCall(750, () => {
        if (!solved) {
          s.locked = false;
          drawSign(s.bg, 0x1f2d3d, 0x38d9f5, 0x38d9f5);
        }
      });
    }
  };

  question.answers.forEach((answer, i) => {
    const sx = shopXs[i];
    const st = SHOP_THEMES[i % SHOP_THEMES.length];

    // 1. Independent complete NYC storefront building with stocked window & door
    this.add.image(sx, baseY, st.key)
      .setOrigin(0.5, 1)
      .setDisplaySize(SHOP_W, SHOP_H)
      .setDepth(0.54);

    // 2. Bouncy striped awning bolted directly onto THIS independent store
    const img = this.add.image(sx, awningY, st.awningKey)
      .setDisplaySize(AWNING_W, AWNING_H)
      .setDepth(0.84);
    awnings.push({ x: sx, y: awningY, img, lastBounce: 0 });

    // 4. Floating rooftop neon answer sign directly above THIS store's awning
    const bg = this.add.graphics();
    drawSign(bg, 0x1f2d3d, st.glow, st.glow);
    const label = this.add.text(0, 0, answer.label, {
      ...style(this.isMobile ? 12 : 13, '#ffffff'),
      wordWrap: { width: signW - 16 },
      align: 'center'
    }).setOrigin(0.5);
    const hit = this.add.zone(0, 0, signW + 10, signH + 10).setInteractive({ useHandCursor: true });
    const container = this.add.container(sx, signY, [bg, label, hit]).setDepth(0.92);

    this.tweens.add({
      targets: container,
      y: signY - 5,
      duration: 1400 + i * 240,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    const signObj: FloatingSign = {
      x: sx,
      y: signY,
      correct: answer.correct,
      message: answer.message,
      bg,
      container,
      locked: false
    };

    // Allow tapping a floating sign on mobile/mouse when standing by that store to bounce up into it!
    hit.on('pointerup', () => {
      if (solved || signObj.locked) return;
      if (Math.abs(this.p.x - sx) > 220) return;
      const b = this.p.body as Phaser.Physics.Arcade.Body;
      b.setVelocityX(Phaser.Math.Clamp((sx - this.p.x) * 2.2, -260, 260));
      b.setVelocityY(-580);
      this.tone(420, 0);
    });

    signs.push(signObj);
  });

  const updateAwning = (_time: number, dt: number) => {
    if (this.burrowTrapped) return;
    const now = this.time.now;
    const body = this.p.body as Phaser.Physics.Arcade.Body;

    // 1. Hold-D continuous pushing: holding down D beside the crate pushes it in the direction
    //    Metro Kid is facing until D is released!
    const grounded = body.blocked.down || body.touching.down;
    const standingOnBox = body.bottom <= boxBody.top + 8 && Math.abs(this.p.x - pushBox.x) < boxW * 0.65;
    const nearSide = grounded && !standingOnBox && body.bottom > boxBody.top + 10 && Math.abs(this.p.x - pushBox.x) < boxW * 0.5 + 38;
    const holdingPush = this.cityInteractHeld || pointerHoldingBox;

    let activelyMovingBox = false;

    if (pushingMode) {
      // Stop pushing the instant D is released or player leaves the ground
      if (!holdingPush || !grounded || standingOnBox || Math.abs(this.p.x - pushBox.x) > boxW + 52) {
        stopPushing();
      } else {
        setInteract('drop');
        pushBadge.setVisible(false);

        const atLimit = (pushDir < 0 && pushBox.x <= boxMinX + 1) || (pushDir > 0 && pushBox.x >= boxMaxX - 1);
        if (!atLimit) {
          const pushSpeed = 165;
          boxBody.setVelocityX(pushDir * pushSpeed);
          body.setVelocityX(pushDir * pushSpeed);
          // Keep Metro Kid's outstretched palms cleanly pressed against the crate face
          const targetPlayerX = pushBox.x - pushDir * (boxW * 0.5 + 22);
          this.p.x = Phaser.Math.Linear(this.p.x, targetPlayerX, 0.4);
          activelyMovingBox = true;
        } else {
          boxBody.setVelocityX(0);
          body.setVelocityX(0);
        }

        if (pushSprite && pushingMode) {
          pushSprite
            .setPosition(this.p.x, this.p.y)
            .setScale(this.p.scaleX, this.p.scaleY)
            .setFlipX(pushDir < 0);
          if (activelyMovingBox && this.anims.exists('character-push')) {
            pushSprite.play('character-push', true);
          } else {
            pushSprite.anims.stop();
            pushSprite.setTexture('character-push', 0);
          }
        }
      }
    } else {
      boxBody.setVelocityX(0);
      if (nearSide && !solved) {
        setInteract('pick');
        pushBadge
          .setText(this.isMobile ? 'HOLD PICK • PUSH' : 'HOLD D • PUSH')
          .setPosition(pushBox.x, boxRestY - boxH / 2 - 16)
          .setVisible(true);
        if (holdingPush) {
          startPushing();
        }
      } else {
        setInteract(null);
        pushBadge.setVisible(false);
      }
    }

    // Keep crate firmly grounded on the walkway and clamped with clear pushing space at block edges
    pushBox.y = boxRestY;
    boxBody.setVelocityY(0);
    if (pushBox.x < boxMinX) { pushBox.x = boxMinX; boxBody.setVelocityX(0); }
    if (pushBox.x > boxMaxX) { pushBox.x = boxMaxX; boxBody.setVelocityX(0); }
    boxShadow.setPosition(pushBox.x, this.floorY + 3);

    if (activelyMovingBox) {
      dustCooldown -= dt;
      if (dustCooldown <= 0) {
        dustCooldown = 140;
        const puffX = pushBox.x - pushDir * (boxW / 2);
        const puff = this.add.circle(puffX, this.floorY - 2, Phaser.Math.Between(3, 5), 0xe6dcc8, 0.55).setDepth(0.85);
        this.tweens.add({
          targets: puff,
          y: puff.y - 12,
          x: puff.x - pushDir * 10,
          alpha: 0,
          scale: 1.6,
          duration: 280,
          ease: 'Quad.easeOut',
          onComplete: () => puff.destroy()
        });
      }
    }

    // 2. Bouncy striped awning trampoline on each independent store
    for (const aw of awnings) {
      const topY = aw.y - AWNING_H / 2 + 6;
      if (
        now - aw.lastBounce > 240 &&
        body.velocity.y > 0 &&
        Math.abs(this.p.x - aw.x) < AWNING_W * 0.54 &&
        body.bottom >= topY - 10 &&
        body.bottom <= topY + 26
      ) {
        aw.lastBounce = now;
        body.setVelocityY(this.isMobile ? -520 : -580);
        this.tone(440, 0);
        this.tone(660, 0.045);
        this.tweens.add({
          targets: aw.img,
          scaleY: aw.img.scaleY * 0.66,
          scaleX: aw.img.scaleX * 1.1,
          y: aw.y + 7,
          duration: 110,
          yoyo: true,
          ease: 'Back.easeOut'
        });
        emitBurst(aw.x, topY, 0xffe55c, 8);
      }
    }

    // Tag the floating rooftop answer sign above the store you jumped on!
    if (!solved) {
      for (const s of signs) {
        if (s.locked) continue;
        if (
          Math.abs(this.p.x - s.x) < signW * 0.52 &&
          Math.abs(this.p.y - s.y) < signH * 0.68 + 26
        ) {
          triggerSign(s);
          body.setVelocityY(Math.max(body.velocity.y, 80));
        }
      }
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateAwning);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    stopPushing();
    this.events.off(Phaser.Scenes.Events.UPDATE, updateAwning);
  });
}
