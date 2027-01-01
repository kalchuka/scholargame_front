import Phaser from 'phaser';
import { style } from '../../../ui/style';
import { t } from '../../../i18n';
import { createActionSpot, createPickupArrow } from '../cues';
import type { ChoiceQuestion } from '../../../systems/questionPlan';
import type { WorldScene } from '../../../scenes/WorldScene';

const RAMP_W = 168;
const RAMP_H = 86;
const BANNER_W = 136;
const BANNER_H = 60;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ensureSkateTextures(scene: WorldScene) {
  if (!scene.textures.exists('skate-ramp')) {
    const tex = scene.textures.createCanvas('skate-ramp', RAMP_W * 2, RAMP_H * 2);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      const w = RAMP_W;
      const h = RAMP_H;
      const baseY = h - 7;
      const lipX = w - 22;
      const lipY = 14;
      const backDx = -14;
      const backDy = -9;

      // Ground asphalt contact shadow stretching beneath and behind the ramp
      ctx.fillStyle = 'rgba(10, 14, 20, 0.42)';
      ctx.beginPath();
      ctx.ellipse(w * 0.52, baseY + 3, w * 0.47, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2.5D curved birch-plywood riding deck surface (visible receding plane behind the near edge!)
      const deckGrad = ctx.createLinearGradient(16, baseY, lipX + backDx, lipY + backDy);
      deckGrad.addColorStop(0, '#a67b4b');
      deckGrad.addColorStop(0.45, '#d1a46b');
      deckGrad.addColorStop(0.85, '#e2ba84');
      deckGrad.addColorStop(1, '#bd8f58');
      ctx.fillStyle = deckGrad;
      ctx.beginPath();
      ctx.moveTo(12, baseY);
      ctx.quadraticCurveTo(w * 0.54, baseY - 3, lipX, lipY);
      ctx.lineTo(lipX + backDx, lipY + backDy);
      ctx.quadraticCurveTo(w * 0.54 + backDx, baseY - 3 + backDy, 12 + backDx * 0.5, baseY + backDy * 0.7);
      ctx.closePath();
      ctx.fill();

      // Realistic plywood panel seams, wheel scuff marks & recessed screw rows on the riding deck
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(62, 38, 16, 0.24)';
      ctx.lineWidth = 1.4;
      for (let t = 0.2; t <= 0.85; t += 0.22) {
        const sx = 12 + (lipX - 12) * t;
        const sy = baseY - (baseY - lipY) * (t * t);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + backDx, sy + backDy);
        ctx.stroke();
      }
      // Curved rubber wheel scuff streaks along the ramp deck
      ctx.strokeStyle = 'rgba(30, 24, 18, 0.16)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(18, baseY - 3);
      ctx.quadraticCurveTo(w * 0.53, baseY - 6, lipX - 6, lipY - 3);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(12, baseY);
      ctx.quadraticCurveTo(w * 0.54, baseY - 3, lipX, lipY);
      ctx.lineTo(lipX + backDx, lipY + backDy);
      ctx.quadraticCurveTo(w * 0.54 + backDx, baseY - 3 + backDy, 12 + backDx * 0.5, baseY + backDy * 0.7);
      ctx.closePath();
      ctx.stroke();

      // Top rear deck platform ledge behind the coping
      ctx.fillStyle = '#8b6339';
      ctx.beginPath();
      ctx.moveTo(lipX, lipY);
      ctx.lineTo(w - 7, lipY);
      ctx.lineTo(w - 7 + backDx, lipY + backDy);
      ctx.lineTo(lipX + backDx, lipY + backDy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Brushed galvanized steel bottom entry transition plate bolted to the asphalt
      const plateGrad = ctx.createLinearGradient(4, baseY - 2, 24, baseY + 1);
      plateGrad.addColorStop(0, '#cfd9e2');
      plateGrad.addColorStop(0.55, '#8f9eaa');
      plateGrad.addColorStop(1, '#586673');
      ctx.fillStyle = plateGrad;
      ctx.beginPath();
      ctx.moveTo(4, baseY + 1);
      ctx.lineTo(24, baseY + 1);
      ctx.lineTo(24 + backDx * 0.45, baseY + backDy * 0.65);
      ctx.lineTo(4 + backDx * 0.45, baseY + backDy * 0.65);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Near side weathered timber plywood wall + exposed structural framing
      const drawSideWall = () => {
        ctx.beginPath();
        ctx.moveTo(12, baseY);
        ctx.quadraticCurveTo(w * 0.54, baseY - 3, lipX, lipY);
        ctx.lineTo(w - 7, lipY);
        ctx.lineTo(w - 7, baseY);
        ctx.closePath();
      };

      const sideGrad = ctx.createLinearGradient(0, lipY, 0, baseY);
      sideGrad.addColorStop(0, '#b9874f');
      sideGrad.addColorStop(0.5, '#996a38');
      sideGrad.addColorStop(1, '#6e4821');
      ctx.fillStyle = sideGrad;
      drawSideWall();
      ctx.fill();

      ctx.save();
      drawSideWall();
      ctx.clip();

      // Horizontal wood grain lines
      ctx.strokeStyle = 'rgba(48, 28, 10, 0.16)';
      ctx.lineWidth = 1;
      for (let gy = lipY + 6; gy < baseY; gy += 6) {
        ctx.beginPath();
        ctx.moveTo(14, gy);
        ctx.lineTo(w - 7, gy + (gy % 12 === 0 ? 1.5 : -1));
        ctx.stroke();
      }

      // Recessed dark timber shadow bay + exposed 2x4 vertical support studs & diagonal brace
      ctx.fillStyle = 'rgba(30, 18, 8, 0.22)';
      ctx.fillRect(w * 0.44, lipY + 4, w * 0.48, baseY - lipY - 8);
      for (const sx of [w * 0.46, w * 0.66, w * 0.85]) {
        const studGrad = ctx.createLinearGradient(sx - 3, 0, sx + 3, 0);
        studGrad.addColorStop(0, '#c6965d');
        studGrad.addColorStop(1, '#7c5228');
        ctx.fillStyle = studGrad;
        ctx.fillRect(sx - 3, lipY, 6, baseY - lipY);
        ctx.strokeStyle = '#2b1b0e';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(sx - 3, lipY, 6, baseY - lipY);
      }
      // Diagonal cross-brace beam
      ctx.strokeStyle = '#8b5e30';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.47, baseY - 5);
      ctx.lineTo(w * 0.84, lipY + 14);
      ctx.stroke();
      ctx.strokeStyle = '#2b1b0e';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle weathered street-skate decal & yellow-black caution corner strip
      ctx.fillStyle = 'rgba(242, 183, 5, 0.85)';
      ctx.fillRect(w - 28, baseY - 12, 19, 8);
      ctx.fillStyle = '#1b232c';
      for (let hx = w - 26; hx < w - 10; hx += 6) {
        ctx.fillRect(hx, baseY - 12, 2.5, 8);
      }
      ctx.restore();

      // Crisp dark outline on near side wall
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 2.4;
      drawSideWall();
      ctx.stroke();

      // Galvanized tubular steel coping rail along the top launch lip (with metallic highlight)
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 7.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lipX, lipY);
      ctx.lineTo(lipX + backDx, lipY + backDy);
      ctx.stroke();

      ctx.strokeStyle = '#9aaab8';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(lipX, lipY);
      ctx.lineTo(lipX + backDx, lipY + backDy);
      ctx.stroke();

      ctx.strokeStyle = '#eef5fa';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lipX - 0.5, lipY - 1.2);
      ctx.lineTo(lipX + backDx - 0.5, lipY + backDy - 1.2);
      ctx.stroke();

      // Bolted galvanized metal corner plates & rivets on side wall
      ctx.fillStyle = '#aebbc6';
      for (const [bx, by] of [[w * 0.46, baseY - 8], [w * 0.66, baseY - 8], [w * 0.85, baseY - 8], [w * 0.85, lipY + 12]]) {
        ctx.beginPath();
        ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      tex.refresh();
    }
  }

  // Realistic 2.5D metal-framed hanging street signboards (3 neon accent colors + correct/wrong glow states)
  const bannerSpecs: { key: string; topBar: string; glow: string; faceTop: string; faceBot: string; border: string }[] = [
    { key: 'skate-banner-0', topBar: '#38d2f0', glow: 'rgba(56, 210, 240, 0.28)', faceTop: '#243547', faceBot: '#16222e', border: '#6c7e90' },
    { key: 'skate-banner-1', topBar: '#f7c225', glow: 'rgba(247, 194, 37, 0.28)', faceTop: '#293545', faceBot: '#18212d', border: '#6c7e90' },
    { key: 'skate-banner-2', topBar: '#f26098', glow: 'rgba(242, 96, 152, 0.28)', faceTop: '#2c2f44', faceBot: '#191d2c', border: '#6c7e90' },
    { key: 'skate-banner-ok', topBar: '#3ce874', glow: 'rgba(60, 232, 116, 0.36)', faceTop: '#1b4f2d', faceBot: '#10321c', border: '#63e68d' },
    { key: 'skate-banner-bad', topBar: '#f54c4c', glow: 'rgba(245, 76, 76, 0.34)', faceTop: '#591c1c', faceBot: '#361010', border: '#f06e6e' }
  ];

  for (const spec of bannerSpecs) {
    if (scene.textures.exists(spec.key)) continue;
    const tex = scene.textures.createCanvas(spec.key, BANNER_W * 2, BANNER_H * 2);
    if (!tex) continue;
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    const w = BANNER_W;
    const h = BANNER_H;

    // Forged steel top suspension eye-bolts / shackle rings
    for (const rx of [22, w - 22]) {
      ctx.strokeStyle = '#9aa9b8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(rx, 5.5, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#141b22';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Outer brushed-aluminum urban sign housing with subtle 3D bottom lip
    const frameGrad = ctx.createLinearGradient(0, 7, 0, h - 2);
    frameGrad.addColorStop(0, '#8899aa');
    frameGrad.addColorStop(0.15, '#4b5a69');
    frameGrad.addColorStop(0.85, '#333f4c');
    frameGrad.addColorStop(1, '#1e2731');
    ctx.fillStyle = frameGrad;
    roundRect(ctx, 2, 7, w - 4, h - 9, 8);
    ctx.fill();

    // Recessed enamel/LED sign face
    const faceGrad = ctx.createLinearGradient(0, 11, 0, h - 6);
    faceGrad.addColorStop(0, spec.faceTop);
    faceGrad.addColorStop(1, spec.faceBot);
    ctx.fillStyle = faceGrad;
    roundRect(ctx, 6, 11, w - 12, h - 17, 5);
    ctx.fill();

    // Soft downward neon LED light wash across the upper half of the sign face
    const washGrad = ctx.createLinearGradient(0, 12, 0, 36);
    washGrad.addColorStop(0, spec.glow);
    washGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = washGrad;
    roundRect(ctx, 6, 11, w - 12, 26, 5);
    ctx.fill();

    // Glowing top neon LED tube strip + specular core
    ctx.fillStyle = spec.topBar;
    roundRect(ctx, 10, 13, w - 20, 5.5, 2.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    roundRect(ctx, 13, 14, w - 26, 1.8, 1);
    ctx.fill();

    // Subtle angled brushed glass reflection sheen across sign face
    ctx.save();
    roundRect(ctx, 6, 11, w - 12, h - 17, 5);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.beginPath();
    ctx.moveTo(14, 11);
    ctx.lineTo(38, 11);
    ctx.lineTo(22, h - 6);
    ctx.lineTo(-2, h - 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Inner metallic bezel & outer dark ink outline
    ctx.strokeStyle = spec.border;
    ctx.lineWidth = 1.4;
    roundRect(ctx, 6, 11, w - 12, h - 17, 5);
    ctx.stroke();
    ctx.strokeStyle = '#141b22';
    ctx.lineWidth = 2.4;
    roundRect(ctx, 2, 7, w - 4, h - 9, 8);
    ctx.stroke();

    // Four machined corner rivets on the aluminum casing
    ctx.fillStyle = '#c5d2de';
    for (const [rx, ry] of [[8, 13], [w - 8, 13], [8, h - 8], [w - 8, h - 8]]) {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    tex.refresh();
  }

  if (!scene.textures.exists('skate-board')) {
    const tex = scene.textures.createCanvas('skate-board', 160, 56);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);

      // Subtle contact shadow beneath wheels
      ctx.fillStyle = 'rgba(10, 14, 20, 0.26)';
      ctx.beginPath();
      ctx.ellipse(40, 25.5, 29, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brushed silver-gray metal trucks matching Metro Kid's shield skateboard
      for (const tx of [22, 58]) {
        ctx.fillStyle = '#6c757f';
        ctx.fillRect(tx - 5.5, 13.5, 11, 2.6);
        const truckGrad = ctx.createLinearGradient(tx - 4, 15, tx + 4, 21.5);
        truckGrad.addColorStop(0, '#cfd6dd');
        truckGrad.addColorStop(0.55, '#96a0aa');
        truckGrad.addColorStop(1, '#5d6670');
        ctx.fillStyle = truckGrad;
        ctx.beginPath();
        ctx.moveTo(tx - 3.8, 15.5);
        ctx.lineTo(tx + 3.8, 15.5);
        ctx.lineTo(tx + 2.4, 21.5);
        ctx.lineTo(tx - 2.4, 21.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#231a14';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Classic cream/off-white urethane wheels with dark comic outline & steel hub (matching shield skateboard)
      for (const wx of [22, 58]) {
        const wGrad = ctx.createRadialGradient(wx - 1.2, 20.2, 0.8, wx, 21.5, 4.6);
        wGrad.addColorStop(0, '#faf8f2');
        wGrad.addColorStop(0.65, '#dcd6c8');
        wGrad.addColorStop(1, '#a8a193');
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(wx, 21.5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#231a14';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Steel axle nut & hub
        ctx.fillStyle = '#7c858f';
        ctx.beginPath();
        ctx.arc(wx, 21.5, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#323942';
        ctx.beginPath();
        ctx.arc(wx, 21.5, 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Natural warm maple-wood deck with curved nose & tail kicktails (matching shield skateboard)
      const deckCurve = (yOff: number) => {
        ctx.beginPath();
        ctx.moveTo(5, 7.5 + yOff);
        ctx.quadraticCurveTo(11, 12.8 + yOff, 19, 12.8 + yOff);
        ctx.lineTo(61, 12.8 + yOff);
        ctx.quadraticCurveTo(69, 12.8 + yOff, 75, 7.5 + yOff);
      };

      // Crisp dark comic ink outline
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#231a14';
      ctx.lineWidth = 6.6;
      deckCurve(0.5);
      ctx.stroke();

      // Warm natural tan/maple wood deck body
      const woodGrad = ctx.createLinearGradient(0, 8, 0, 16);
      woodGrad.addColorStop(0, '#d8ad78');
      woodGrad.addColorStop(0.55, '#c4935c');
      woodGrad.addColorStop(1, '#9d6e3e');
      ctx.strokeStyle = woodGrad;
      ctx.lineWidth = 4.5;
      deckCurve(0.5);
      ctx.stroke();

      // Subtle wood-grain highlight along the laminated maple edge
      ctx.strokeStyle = 'rgba(255, 238, 208, 0.35)';
      ctx.lineWidth = 1.1;
      deckCurve(-0.1);
      ctx.stroke();

      // Dark charcoal grip tape along the top concave surface
      ctx.strokeStyle = '#292e36';
      ctx.lineWidth = 2.2;
      deckCurve(-1.1);
      ctx.stroke();

      // Subtle truck mounting bolts on top deck
      ctx.fillStyle = '#aeb7c0';
      for (const bx of [20, 24, 56, 60]) {
        ctx.beginPath();
        ctx.arc(bx, 11.4, 0.85, 0, Math.PI * 2);
        ctx.fill();
      }

      tex.refresh();
    }
  }
}

export function createSkateboard(this: WorldScene, question: ChoiceQuestion, index: number) {
  ensureSkateTextures(this);

  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, t('hintSkateboard'));
  const explanation = question.answers.find(a => a.correct)!.message;

  const boardRestX = offset + 184;
  const rampX = offset + 332;
  const rampLipX = rampX + RAMP_W / 2 - 22;
  const rampLipY = this.floorY - RAMP_H + 20;

  // Realistic 2.5D street skate ramp sitting on the asphalt road ready for launch
  this.add.image(rampX, this.floorY + 12, 'skate-ramp')
    .setOrigin(0.5, 1)
    .setDisplaySize(RAMP_W, RAMP_H)
    .setDepth(0.82);

  // Weathered steel street utility poles & braided steel suspension cable supporting the overhead signboards
  const bannerW = this.isMobile ? 104 : 124;
  const bannerH = this.isMobile ? 52 : 56;
  const leftPoleX = this.isMobile ? offset + 382 : offset + 404;
  const rightPoleX = this.isMobile ? offset + 726 : offset + 816;
  const wireTopY = this.isMobile ? 228 : 172;
  const poleBaseY = this.floorY - 12; // Planted in the center of the interlocking-tile walkway behind the player

  const polesG = this.add.graphics().setDepth(0.54);
  for (const px of [leftPoleX, rightPoleX]) {
    // Tapered metallic steel utility pole with highlight & shadow edge
    polesG.fillStyle(0x414f5e).fillRect(px - 4.5, wireTopY - 14, 9, poleBaseY - (wireTopY - 14));
    polesG.fillStyle(0x8899aa, 0.65).fillRect(px - 3, wireTopY - 14, 2.5, poleBaseY - (wireTopY - 14));
    polesG.fillStyle(0x212a33, 0.6).fillRect(px + 2, wireTopY - 14, 2.5, poleBaseY - (wireTopY - 14));
    polesG.lineStyle(1.6, 0x151c24).strokeRect(px - 4.5, wireTopY - 14, 9, poleBaseY - (wireTopY - 14));
    // Top steel cross-arm bracket & insulator cap
    polesG.fillStyle(0x526374).fillRoundedRect(px - 10, wireTopY - 16, 20, 6, 2);
    polesG.lineStyle(1.5, 0x151c24).strokeRoundedRect(px - 10, wireTopY - 16, 20, 6, 2);
    // Bolted steel curb base flange & shadow
    polesG.fillStyle(0x0c1118, 0.34).fillEllipse(px, poleBaseY + 2, 26, 7);
    polesG.fillStyle(0x323f4d).fillRoundedRect(px - 10, poleBaseY - 5, 20, 7, 2);
    polesG.lineStyle(1.5, 0x151c24).strokeRoundedRect(px - 10, poleBaseY - 5, 20, 7, 2);
  }
  // Double-braided sagging steel suspension cable with specular wire sheen
  const wirePath = new Phaser.Curves.QuadraticBezier(
    new Phaser.Math.Vector2(leftPoleX, wireTopY),
    new Phaser.Math.Vector2((leftPoleX + rightPoleX) / 2, wireTopY + 10),
    new Phaser.Math.Vector2(rightPoleX, wireTopY)
  );
  polesG.lineStyle(3.2, 0x182028);
  wirePath.draw(polesG, 28);
  polesG.lineStyle(1.2, 0x8fa1b2);
  wirePath.draw(polesG, 28);

  // 2 or 3 realistic aluminum-framed overhead neon street signboards hung high above the street in a rising jump arc
  const bannerLayouts = this.isMobile
    ? (question.answers.length === 2
        ? [
            { x: offset + 486, y: this.floorY - 178, idealPower: 0.36, idleKey: 'skate-banner-0' },
            { x: offset + 622, y: this.floorY - 200, idealPower: 0.80, idleKey: 'skate-banner-1' }
          ]
        : [
            { x: offset + 440, y: this.floorY - 172, idealPower: 0.28, idleKey: 'skate-banner-0' },
            { x: offset + 554, y: this.floorY - 190, idealPower: 0.58, idleKey: 'skate-banner-1' },
            { x: offset + 668, y: this.floorY - 208, idealPower: 0.88, idleKey: 'skate-banner-2' }
          ])
    : (question.answers.length === 2
        ? [
            { x: offset + 522, y: this.floorY - 226, idealPower: 0.36, idleKey: 'skate-banner-0' },
            { x: offset + 698, y: this.floorY - 252, idealPower: 0.80, idleKey: 'skate-banner-1' }
          ]
        : [
            { x: offset + 474, y: this.floorY - 216, idealPower: 0.28, idleKey: 'skate-banner-0' },
            { x: offset + 610, y: this.floorY - 236, idealPower: 0.58, idleKey: 'skate-banner-1' },
            { x: offset + 746, y: this.floorY - 256, idealPower: 0.88, idleKey: 'skate-banner-2' }
          ]);

  const banners: {
    x: number;
    y: number;
    idealPower: number;
    correct: boolean;
    message: string;
    idleKey: string;
    boardImg: Phaser.GameObjects.Image;
    container: Phaser.GameObjects.Container;
  }[] = [];

  question.answers.forEach((answer, i) => {
    const pos = bannerLayouts[i];

    // Braided steel hanger cables + turnbuckle clamps sampled accurately at each cable's exact X on the wire
    const hangG = this.add.graphics().setDepth(0.68);
    const shackleOffsetX = bannerW / 2 - 18;
    const shackleY = pos.y - bannerH / 2 + 5;
    for (const sx of [pos.x - shackleOffsetX, pos.x + shackleOffsetX]) {
      const tCable = Phaser.Math.Clamp((sx - leftPoleX) / (rightPoleX - leftPoleX), 0, 1);
      const cablePt = wirePath.getPoint(tCable);
      hangG.lineStyle(2.6, 0x1b232c).lineBetween(sx, cablePt.y, sx, shackleY);
      hangG.lineStyle(1, 0x9aaab8).lineBetween(sx - 0.5, cablePt.y, sx - 0.5, shackleY);
      // Small steel clamp on the overhead wire
      hangG.fillStyle(0x6b7c8c).fillRect(sx - 3, cablePt.y - 3, 6, 6);
      hangG.lineStyle(1.2, 0x151c24).strokeRect(sx - 3, cablePt.y - 3, 6, 6);
    }

    const boardImg = this.add.image(0, 0, pos.idleKey).setDisplaySize(bannerW, bannerH);
    const label = this.add.text(0, 5, answer.label, {
      ...style(this.isMobile ? 12 : 13, '#ffffff'), wordWrap: { width: bannerW - 18 }, align: 'center'
    }).setOrigin(0.5);
    const hit = this.add.zone(0, 2, bannerW + 6, bannerH + 6).setInteractive({ useHandCursor: true });
    const container = this.add.container(pos.x, pos.y, [boardImg, label, hit]).setDepth(0.92);

    hit.on('pointerup', () => {
      if (!riding || state !== 'ready' || solved) return;
      launchStunt(pos.idealPower);
    });

    banners.push({
      x: pos.x,
      y: pos.y,
      idealPower: pos.idealPower,
      correct: answer.correct,
      message: answer.message,
      idleKey: pos.idleKey,
      boardImg,
      container
    });
  });

  // Waiting realistic street skateboard on the walkway run-up + glowing pickup arrow & ramp launch circle
  const boardShadow = this.add.ellipse(boardRestX, this.floorY + 3, 62, 10, 0x0c1118, 0.36).setDepth(1.42);
  const boardSprite = this.add.image(boardRestX, this.floorY - 9, 'skate-board')
    .setDisplaySize(64, 22)
    .setDepth(1.98)
    .setInteractive({ useHandCursor: true });
  const boardArrow = createPickupArrow(this, boardRestX, this.floorY - 46, 0xffe14d);
  const launchSpot = createActionSpot(this, rampX - 66, this.floorY + 3, 0x38d9f5, 42, 11);

  // Stunt launch power meter + dotted arc preview
  const arcDotsG = this.add.graphics().setDepth(1.1);
  const meter = this.add.container(rampX - 30, this.floorY - 122).setDepth(1.25).setVisible(false);
  const meterBg = this.add.graphics();
  meterBg.fillStyle(0x1b232c, 0.9).fillRoundedRect(-56, -10, 112, 18, 5);
  meterBg.lineStyle(2, 0xfff4d6).strokeRoundedRect(-56, -10, 112, 18, 5);
  const meterFill = this.add.rectangle(-52, -1, 0, 12, 0x35c9e8).setOrigin(0, 0.5);
  const meterHint = this.add.text(0, -24, 'HOLD A → LAUNCH', {
    ...style(12, '#ffffff'), backgroundColor: '#1f4e73', padding: { x: 6, y: 2 }
  }).setOrigin(0.5);
  meter.add([meterBg, meterFill, meterHint]);

  let riding = false;
  let state: 'ready' | 'charging' | 'stunt' = 'ready';
  let solved = false;
  let power = 0;
  let powerDir = 1;
  let showedPickHint = false;
  let ownedInteract = false;

  const setInteract = (mode: 'pick' | 'drop' | null) => {
    if (mode === null && !ownedInteract) return;
    ownedInteract = mode !== null;
    this.cityInteractMode = mode;
  };

  const stuntTarget = (p: number) => {
    const minX = this.isMobile ? offset + 396 : offset + 422;
    const maxX = this.isMobile ? offset + 696 : offset + 784;
    const tx = Phaser.Math.Linear(minX, maxX, p);
    const ty = Phaser.Math.Linear(this.floorY - (this.isMobile ? 160 : 204), this.floorY - (this.isMobile ? 216 : 264), p);
    const peakY = Math.min(rampLipY, ty) - (this.isMobile ? 32 + p * 20 : 40 + p * 26);
    return { tx, ty, peakY };
  };

  const sampleArc = (tVal: number, sx: number, sy: number, tx: number, ty: number, peakY: number) => {
    const x = Phaser.Math.Linear(sx, tx, tVal);
    const cy = 2 * peakY - 0.5 * (sy + ty);
    const u = 1 - tVal;
    const y = u * u * sy + 2 * u * tVal * cy + tVal * tVal * ty;
    return { x, y };
  };

  const drawAimPreview = (p: number) => {
    arcDotsG.clear();
    const { tx, ty, peakY } = stuntTarget(p);
    for (let i = 1; i <= 10; i++) {
      const pt = sampleArc(i / 10, rampLipX, rampLipY, tx, ty, peakY);
      arcDotsG.fillStyle(0x35c9e8, 0.9 - i * 0.055).fillCircle(pt.x, pt.y, 4.2 - i * 0.2);
    }
  };

  const emitSparks = (x: number, y: number, color: number, amount = 10) => {
    for (let i = 0; i < amount; i++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(18, 52);
      const spark = this.add.circle(x, y, Phaser.Math.Between(2, 4), color, 1).setDepth(2.3);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(240, 420),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  };

  let deckLiftApplied = false;
  let baseBodyOffsetY = 0;
  const applyDeckLift = (active: boolean) => {
    const body = this.p.body as Phaser.Physics.Arcade.Body;
    if (active && !deckLiftApplied) {
      baseBodyOffsetY = body.offset.y;
      const liftWorldPx = this.isMobile ? 14 : 12;
      body.setOffset(body.offset.x, baseBodyOffsetY + liftWorldPx / this.p.scaleY);
      this.p.y -= liftWorldPx;
      deckLiftApplied = true;
    } else if (!active && deckLiftApplied) {
      const liftWorldPx = this.isMobile ? 14 : 12;
      body.setOffset(body.offset.x, baseBodyOffsetY);
      this.p.y += liftWorldPx;
      deckLiftApplied = false;
    }
  };

  const mountBoard = () => {
    if (riding || state === 'stunt') return;
    if (this.activeSkateboard) this.dismountSkateboard(this.p.x);
    if (this.basketballHolding) return;
    riding = true;
    this.skateRiding = true;
    applyDeckLift(true);
    this.activeSkateboard = { dismount: dismountBoard };
    boardShadow.setVisible(false);
    boardArrow.setVisible(false);
    this.tone(420, 0);
    this.tone(560, 0.05);
  };

  const dismountBoard = (dropX: number) => {
    if (!riding) return;
    riding = false;
    this.citySuppressAttack = false;
    this.skateRiding = false;
    applyDeckLift(false);
    if (this.activeSkateboard?.dismount === dismountBoard) this.activeSkateboard = undefined;
    state = 'ready';
    power = 0;
    meterFill.setSize(0, 12);
    meter.setVisible(false);
    arcDotsG.clear();
    setInteract(null);
    const maxWorldX = this.physics.world.bounds.width - 40;
    const clampedX = Phaser.Math.Clamp(dropX, 40, maxWorldX);
    boardSprite.setPosition(clampedX, this.floorY - 9).setAngle(0).setVisible(true);
    boardShadow.setPosition(clampedX, this.floorY + 3).setVisible(true);
    boardArrow.setAnchor(clampedX, this.floorY - 46);
    boardArrow.setVisible(!solved);
  };

  boardSprite.on('pointerup', () => {
    if (!riding && !this.basketballHolding && Math.abs(this.p.x - boardSprite.x) < 140) {
      mountBoard();
    }
  });

  const launchStunt = (launchPower: number) => {
    if (!riding || state === 'stunt' || solved) return;
    state = 'stunt';
    this.skateRiding = false;
    meter.setVisible(false);
    arcDotsG.clear();
    setInteract(null);

    const body = this.p.body as Phaser.Physics.Arcade.Body;
    const playerOffsetY = this.p.y - body.bottom; // preserves exact distance from boots to sprite center
    body.setAllowGravity(false).setVelocity(0, 0).setAcceleration(0, 0);
    this.p.setFlipX(false);

    const hitBanner = banners.find(b => Math.abs(b.idealPower - launchPower) <= 0.13);
    const fallback = stuntTarget(launchPower);
    const tx = hitBanner ? hitBanner.x : fallback.tx;
    const ty = hitBanner ? hitBanner.y + 18 : this.floorY - 10;
    const peakY = Math.min(rampLipY, ty) - (62 + launchPower * 44);

    // Phase 1: Carve swiftly up the wooden skate ramp to the steel lip while rolling sound accelerates!
    const startX = Math.min(this.p.x, rampX - RAMP_W / 2 + 12);
    const rampStartY = this.floorY;
    this.skateRampRollSpeed = 240;
    this.tone(300, 0);
    this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 280,
      ease: 'Quad.easeIn',
      onUpdate: tw => {
        const u = tw.getValue() ?? 0;
        this.skateRampRollSpeed = 240 + u * 200;
        const bx = Phaser.Math.Linear(startX, rampLipX, u);
        const by = rampStartY - (rampStartY - rampLipY) * (u * u);
        const tilt = -u * 34;
        this.p.setPosition(bx, by + playerOffsetY).setAngle(tilt);
        boardSprite.setPosition(bx, by - 9).setAngle(tilt);
      },
      onComplete: () => {
        // Wheels leave the ramp lip — cut rolling sound immediately as skater goes airborne!
        this.skateRampRollSpeed = 0;
        emitSparks(rampLipX, rampLipY, 0xffe159, 8);
        this.tone(480 + launchPower * 240, 0);

        // Phase 2: Mid-air parabolic stunt arc with a full 360° skateboard kickflip spin!
        this.tweens.addCounter({
          from: 0,
          to: 1,
          duration: 500 + Math.round(launchPower * 150),
          ease: 'Linear',
          onUpdate: tw => {
            const u = tw.getValue() ?? 0;
            const pt = sampleArc(u, rampLipX, rampLipY, tx, ty, peakY);
            const spinAngle = -34 + u * 394;
            this.p.setPosition(pt.x, pt.y + playerOffsetY).setAngle(Phaser.Math.Linear(-22, 16, u));
            boardSprite.setPosition(pt.x, pt.y - 8).setAngle(spinAngle);
          },
          onComplete: () => {
            const landX = Phaser.Math.Clamp(tx + 44, offset + 410, offset + 805);

            if (hitBanner) {
              // Banner bounce ripple on tag!
              this.tweens.add({
                targets: hitBanner.container,
                scaleX: 1.12,
                scaleY: 0.9,
                duration: 110,
                yoyo: true,
                ease: 'Quad.easeOut'
              });

              if (hitBanner.correct) {
                solved = true;
                launchSpot.setVisible(false);
                boardArrow.setVisible(false);
                this.completeActivity(question.id);
                hitBanner.boardImg.setTexture('skate-banner-ok');
                emitSparks(hitBanner.x, hitBanner.y, 0x52ff88, 16);
                msg.setText(`${t('correctPrefix')} ${hitBanner.message}`).setVisible(true);
                this.tone(587, 0); this.tone(880, 0.08); this.tone(1175, 0.16);
              } else {
                this.recordMistake(question.id, question.question, explanation);
                hitBanner.boardImg.setTexture('skate-banner-bad');
                emitSparks(hitBanner.x, hitBanner.y, 0xff5a5a, 10);
                msg.setText(hitBanner.message).setVisible(true);
                this.tone(180, 0);
                this.time.delayedCall(600, () => {
                  if (!solved) hitBanner.boardImg.setTexture(hitBanner.idleKey);
                });
              }
            }

            // Phase 3: Smooth landing arc back down onto the asphalt road
            const dropStartX = tx;
            const dropStartY = ty;
            this.tweens.addCounter({
              from: 0,
              to: 1,
              duration: 340,
              ease: 'Quad.easeIn',
              onUpdate: tw => {
                const u = tw.getValue() ?? 0;
                const lx = Phaser.Math.Linear(dropStartX, landX, u);
                const ly = Phaser.Math.Linear(dropStartY, this.floorY, u * u);
                this.p.setPosition(lx, ly + playerOffsetY).setAngle(Phaser.Math.Linear(14, 0, u));
                boardSprite.setPosition(lx, ly - 9).setAngle(0);
              },
              onComplete: () => {
                this.playBallBounce(0.6); // crisp deck-landing clack
                body.setAllowGravity(true);
                this.p.setAngle(0);
                // Keep riding continuously after landing (whether solved or missed) until jumping off or picking a ball!
                this.skateRiding = true;
                state = 'ready';
                power = 0;
                meterFill.setSize(0, 12);
              }
            });
          }
        });
      }
    });
  };

  const updateSkateboard = (_time: number, dt: number) => {
    if (state === 'stunt') {
      meter.setVisible(false);
      setInteract(null);
      return;
    }

    if (!riding) {
      meter.setVisible(false);
      if (this.basketballHolding) {
        setInteract(null);
        return;
      }
      const nearBoard = Math.abs(this.p.x - boardSprite.x) < 62 && this.p.y > this.floorY - 110;
      if (nearBoard) {
        setInteract('pick');
        if (!showedPickHint) {
          showedPickHint = true;
          const promptText = this.sys.game.device.input.touch ? t('pressPickHint') : t('pressFHint');
          const toast = this.add.text(boardSprite.x, this.floorY - 68, promptText, {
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
        if (this.cityInteractPressed) {
          mountBoard();
        }
      } else {
        setInteract(null);
        showedPickHint = false;
      }
      return;
    }

    // Dismount automatically if player picks up a basketball
    if (this.basketballHolding) {
      dismountBoard(this.p.x);
      return;
    }

    // Player is riding the skateboard continuously across Metro City!
    const body = this.p.body as Phaser.Physics.Arcade.Body;
    boardSprite.setPosition(this.p.x, body.bottom - 9).setFlipX(this.p.flipX).setAngle(this.p.angle * 0.55);

    const nearRamp = !solved && this.p.x >= offset + 110 && this.p.x <= rampX + 20 && body.bottom >= this.floorY - 16;
    this.citySuppressAttack = nearRamp;
    meter.setVisible(nearRamp);
    if (!nearRamp) {
      setInteract(null);
      if (state === 'charging') {
        state = 'ready';
        power = 0;
        meterFill.setSize(0, 12);
        arcDotsG.clear();
      }
      return;
    }

    setInteract('drop');
    if (this.cityInteractPressed) {
      dismountBoard(this.p.x);
      return;
    }

    if (this.cityShootHeld) {
      if (state === 'ready') {
        state = 'charging';
        power = 0.08;
        powerDir = 1;
      }
      power += powerDir * 0.94 * (dt * 0.001);
      if (power >= 1) { power = 1; powerDir = -1; }
      if (power <= 0.08) { power = 0.08; powerDir = 1; }
      meterFill.setSize(Math.round(power * 104), 12);
      meterFill.setFillStyle(power > 0.72 ? 0xf05d94 : power > 0.4 ? 0xf5be18 : 0x35c9e8);
      drawAimPreview(power);
    } else if (state === 'charging') {
      launchStunt(power);
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateSkateboard);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    this.skateRampRollSpeed = 0;
    if (riding) {
      applyDeckLift(false);
      this.citySuppressAttack = false;
      this.skateRiding = false;
      if (this.activeSkateboard?.dismount === dismountBoard) this.activeSkateboard = undefined;
    }
    setInteract(null);
    this.events.off(Phaser.Scenes.Events.UPDATE, updateSkateboard);
  });
}
