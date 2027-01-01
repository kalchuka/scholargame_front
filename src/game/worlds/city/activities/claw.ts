import Phaser from 'phaser';
import { style } from '../../../ui/style';
import { t } from '../../../i18n';
import { createActionSpot } from '../cues';
import type { ChoiceQuestion } from '../../../systems/questionPlan';
import type { WorldScene } from '../../../scenes/WorldScene';

const CABINET_W = 330;
const CABINET_H = 272;
const RAIL_Y_OFFSET = -212;
const FLOOR_Y_OFFSET = -66;

const CAPSULE_PALETTES = [
  { top: '#f05a47', mid: '#c92e20', dark: '#7c1811' },
  { top: '#4da8e8', mid: '#236ea8', dark: '#133d61' },
  { top: '#5bc96c', mid: '#2b8a3e', dark: '#164d22' }
] as const;

function ensureClawTextures(scene: WorldScene) {
  if (!scene.textures.exists('claw-cabinet-back')) {
    const tex = scene.textures.createCanvas('claw-cabinet-back', CABINET_W * 2, CABINET_H * 2);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      const w = CABINET_W;
      const h = CABINET_H;

      // Sidewalk contact shadow under the cabinet feet
      ctx.fillStyle = 'rgba(10, 14, 20, 0.36)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h - 3, w * 0.48, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rubber leveling feet
      ctx.fillStyle = '#1d242d';
      ctx.fillRect(14, h - 8, 22, 6);
      ctx.fillRect(w - 36, h - 8, 22, 6);

      // Outer brushed-steel & painted cobalt arcade body with vertical daylight gradient
      const bodyGrad = ctx.createLinearGradient(0, 0, w, 0);
      bodyGrad.addColorStop(0, '#1e3e58');
      bodyGrad.addColorStop(0.12, '#2f5f82');
      bodyGrad.addColorStop(0.88, '#2b5778');
      bodyGrad.addColorStop(1, '#1a364d');
      ctx.fillStyle = bodyGrad;
      roundRect(ctx, 4, 2, w - 8, h - 8, 10);
      ctx.fill();

      // Top brushed-aluminum roof trim highlight
      const roofGrad = ctx.createLinearGradient(0, 2, 0, 14);
      roofGrad.addColorStop(0, '#a9bccb');
      roofGrad.addColorStop(1, '#586d7e');
      ctx.fillStyle = roofGrad;
      roundRect(ctx, 6, 3, w - 12, 8, 4);
      ctx.fill();

      // Outer dark metallic outline
      ctx.strokeStyle = '#151c24';
      ctx.lineWidth = 3;
      roundRect(ctx, 4, 2, w - 8, h - 8, 10);
      ctx.stroke();

      // Recessed dark-interior glass chamber
      const glassX = 16;
      const glassY = 48;
      const glassW = w - 32;
      const glassH = h - 108;

      const interiorGrad = ctx.createLinearGradient(0, glassY, 0, glassY + glassH);
      interiorGrad.addColorStop(0, '#1c2b3a');
      interiorGrad.addColorStop(0.18, '#263c52');
      interiorGrad.addColorStop(0.78, '#2e475f');
      interiorGrad.addColorStop(1, '#1b2b3a');
      ctx.fillStyle = interiorGrad;
      ctx.fillRect(glassX, glassY, glassW, glassH);

      // Warm overhead LED tube glow illuminating the inside of the glass box
      const ledGlow = ctx.createRadialGradient(w / 2, glassY + 8, 12, w / 2, glassY + 46, glassW * 0.56);
      ledGlow.addColorStop(0, 'rgba(255, 248, 214, 0.34)');
      ledGlow.addColorStop(0.6, 'rgba(180, 224, 255, 0.14)');
      ledGlow.addColorStop(1, 'rgba(180, 224, 255, 0)');
      ctx.fillStyle = ledGlow;
      ctx.fillRect(glassX, glassY, glassW, glassH);

      // Subtle vertical back-wall paneling lines inside the cabinet
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let px = glassX + 36; px < glassX + glassW; px += 36) {
        ctx.beginPath();
        ctx.moveTo(px, glassY);
        ctx.lineTo(px, glassY + glassH);
        ctx.stroke();
      }

      // Checkered metallic prize floor deck inside the bottom of the glass chamber
      const deckY = glassY + glassH - 22;
      const deckGrad = ctx.createLinearGradient(0, deckY, 0, glassY + glassH);
      deckGrad.addColorStop(0, '#8094a6');
      deckGrad.addColorStop(1, '#4c5d6d');
      ctx.fillStyle = deckGrad;
      ctx.fillRect(glassX, deckY, glassW, 22);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      for (let cx = glassX; cx < glassX + glassW; cx += 18) {
        ctx.fillRect(cx, deckY + 2, 9, 9);
        ctx.fillRect(cx + 9, deckY + 11, 9, 9);
      }

      // Prize drop chute box inside bottom-left of glass chamber
      const chuteX = glassX + 6;
      const chuteY = deckY - 26;
      const chuteW = 54;
      const chuteH = 48;
      ctx.fillStyle = '#18222c';
      ctx.fillRect(chuteX, chuteY, chuteW, chuteH);
      ctx.strokeStyle = '#9db1c2';
      ctx.lineWidth = 2;
      ctx.strokeRect(chuteX, chuteY, chuteW, chuteH);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fillRect(chuteX + 2, chuteY + 2, chuteW - 4, 8);

      // Twin-bar brushed steel overhead gantry rail inside the top of the glass chamber
      const railY = h + RAIL_Y_OFFSET;
      const railGrad = ctx.createLinearGradient(0, railY - 5, 0, railY + 5);
      railGrad.addColorStop(0, '#c6d4df');
      railGrad.addColorStop(0.5, '#6d7f90');
      railGrad.addColorStop(1, '#313d48');
      ctx.fillStyle = railGrad;
      ctx.fillRect(glassX + 2, railY - 5, glassW - 4, 10);
      ctx.strokeStyle = '#172028';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(glassX + 2, railY - 5, glassW - 4, 10);

      // Chrome frame bezel around the glass window
      ctx.strokeStyle = '#b4c5d3';
      ctx.lineWidth = 3;
      ctx.strokeRect(glassX - 1, glassY - 1, glassW + 2, glassH + 2);
      ctx.strokeStyle = '#151c24';
      ctx.lineWidth = 2;
      ctx.strokeRect(glassX, glassY, glassW, glassH);

      // Lower arcade control deck (metallic red console with chrome trim, coin door, joystick & button)
      const deckTop = glassY + glassH + 4;
      const deckH = h - deckTop - 8;
      const redGrad = ctx.createLinearGradient(0, deckTop, 0, deckTop + deckH);
      redGrad.addColorStop(0, '#d95240');
      redGrad.addColorStop(0.35, '#b83828');
      redGrad.addColorStop(1, '#7e2217');
      ctx.fillStyle = redGrad;
      roundRect(ctx, 10, deckTop, w - 20, deckH, 6);
      ctx.fill();
      // Top slanted chrome control shelf highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(14, deckTop + 2, w - 28, 7);
      ctx.strokeStyle = '#151c24';
      ctx.lineWidth = 2.5;
      roundRect(ctx, 10, deckTop, w - 20, deckH, 6);
      ctx.stroke();

      // Recessed prize-pickup flap on bottom-left
      const doorX = 22;
      const doorY = deckTop + 12;
      ctx.fillStyle = '#151c24';
      roundRect(ctx, doorX, doorY, 58, 30, 4);
      ctx.fill();
      const flapGrad = ctx.createLinearGradient(0, doorY, 0, doorY + 26);
      flapGrad.addColorStop(0, '#5a6c7d');
      flapGrad.addColorStop(1, '#2b3744');
      ctx.fillStyle = flapGrad;
      roundRect(ctx, doorX + 3, doorY + 3, 52, 22, 3);
      ctx.fill();
      ctx.fillStyle = '#d7e3ec';
      ctx.font = 'bold 8px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PRIZE', doorX + 29, doorY + 17);

      // 3D ball-top arcade joystick
      const joyX = w / 2 - 22;
      const joyY = deckTop + 24;
      ctx.fillStyle = '#1c242d';
      ctx.beginPath();
      ctx.ellipse(joyX, joyY + 6, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#cdd9e3';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(joyX, joyY + 5);
      ctx.lineTo(joyX, joyY - 8);
      ctx.stroke();
      const ballGrad = ctx.createRadialGradient(joyX - 2, joyY - 12, 1, joyX, joyY - 10, 7);
      ballGrad.addColorStop(0, '#ff8d7a');
      ballGrad.addColorStop(0.55, '#e03324');
      ballGrad.addColorStop(1, '#7d140c');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(joyX, joyY - 10, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#151c24';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Illuminated arcade DROP push button
      const btnX = w / 2 + 20;
      const btnY = deckTop + 26;
      ctx.fillStyle = '#1c242d';
      ctx.beginPath();
      ctx.ellipse(btnX, btnY + 3, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      const btnGrad = ctx.createRadialGradient(btnX - 2, btnY - 1, 1, btnX, btnY, 9);
      btnGrad.addColorStop(0, '#fff7b2');
      btnGrad.addColorStop(0.6, '#f5b800');
      btnGrad.addColorStop(1, '#a66d00');
      ctx.fillStyle = btnGrad;
      ctx.beginPath();
      ctx.ellipse(btnX, btnY, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#151c24';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Metallic coin acceptor plate on bottom-right
      const coinX = w - 66;
      const coinY = deckTop + 12;
      ctx.fillStyle = '#33414f';
      roundRect(ctx, coinX, coinY, 36, 30, 3);
      ctx.fill();
      ctx.strokeStyle = '#151c24';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#e04231';
      ctx.fillRect(coinX + 7, coinY + 6, 10, 8);
      ctx.fillStyle = '#12181f';
      ctx.fillRect(coinX + 22, coinY + 5, 4, 10);
      ctx.fillRect(coinX + 8, coinY + 19, 20, 7);

      // Corner metallic rivets
      ctx.fillStyle = '#9db0c0';
      for (const [rx, ry] of [[11, 15], [w - 11, 15], [11, h - 14], [w - 11, h - 14]]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      tex.refresh();
    }
  }

  // Realistic 3D glossy gashapon prize capsule textures
  CAPSULE_PALETTES.forEach((pal, idx) => {
    const key = `claw-capsule-${idx}`;
    if (scene.textures.exists(key)) return;
    const size = 96;
    const tex = scene.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const cx = size / 2;
    const cy = size / 2;
    const r = 40;

    // Lower frosted pearl-white plastic dome
    const botGrad = ctx.createRadialGradient(cx - 10, cy + 6, 4, cx, cy, r);
    botGrad.addColorStop(0, '#ffffff');
    botGrad.addColorStop(0.65, '#ece6d8');
    botGrad.addColorStop(1, '#b8b0a0');
    ctx.fillStyle = botGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Upper translucent glossy colored dome
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, size, cy + 2);
    ctx.clip();
    const topGrad = ctx.createRadialGradient(cx - 12, cy - 16, 4, cx, cy - 4, r);
    topGrad.addColorStop(0, pal.top);
    topGrad.addColorStop(0.6, pal.mid);
    topGrad.addColorStop(1, pal.dark);
    ctx.fillStyle = topGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Center interlocking plastic seam lip
    ctx.fillStyle = 'rgba(20, 26, 34, 0.35)';
    ctx.fillRect(cx - r + 2, cy - 1, (r - 2) * 2, 4);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fillRect(cx - r + 3, cy + 2, (r - 3) * 2, 2);

    // Curved glass specular reflection on upper-left
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath();
    ctx.ellipse(cx - 14, cy - 18, 12, 6, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(cx - 24, cy - 8, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp outer rim
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    tex.refresh();
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createClaw(this: WorldScene, question: ChoiceQuestion, index: number) {
  ensureClawTextures(this);

  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, t('hintClaw'));
  const explanation = question.answers.find(a => a.correct)!.message;

  // Positioned cleanly near the back of the interlocking-tile walkway behind the player
  const machineX = offset + 520;
  const baseY = this.floorY - 40;
  const railY = baseY + RAIL_Y_OFFSET;
  const capsuleRestY = baseY + FLOOR_Y_OFFSET;
  const minClawX = machineX - CABINET_W / 2 + 46;
  const maxClawX = machineX + CABINET_W / 2 - 46;
  const left = machineX - CABINET_W / 2;
  const top = baseY - CABINET_H;

  // High-detail painted 2.5D arcade claw cabinet sitting on the far sidewalk behind the player
  this.add.image(machineX, baseY, 'claw-cabinet-back')
    .setOrigin(0.5, 1)
    .setDisplaySize(CABINET_W, CABINET_H)
    .setDepth(0.65);

  // Pulsing glowing ground circle on the road directly in front of the claw machine
  const clawSpot = createActionSpot(this, machineX, this.floorY + 3, 0xf5be18, 44, 11);

  // Backlit LED marquee header (changes color on win/miss)
  const marqueeBg = this.add.graphics().setDepth(0.7);
  const drawMarquee = (fill: number) => {
    marqueeBg.clear();
    marqueeBg.fillStyle(fill).fillRoundedRect(left + 14, top + 12, CABINET_W - 28, 30, 5);
    marqueeBg.fillStyle(0xffffff, 0.28).fillRoundedRect(left + 17, top + 14, CABINET_W - 34, 9, 3);
    marqueeBg.lineStyle(2.5, 0x151c24).strokeRoundedRect(left + 14, top + 12, CABINET_W - 28, 30, 5);
  };
  drawMarquee(0xf5be18);
  this.add.text(machineX, top + 27, '★  METRO CLAW  ★', {
    ...style(15, '#182028')
  }).setOrigin(0.5).setDepth(0.75);

  // Glossy 3D gashapon answer capsules resting on the checkered prize floor inside the glass
  const capsules: {
    x: number;
    y: number;
    correct: boolean;
    message: string;
    container: Phaser.GameObjects.Container;
  }[] = [];

  const count = question.answers.length;
  const span = count === 2 ? 150 : 196;
  question.answers.forEach((answer, i) => {
    const cx = count === 1 ? machineX + 16 : machineX + 16 - span / 2 + (i * span) / (count - 1);
    const shadow = this.add.ellipse(0, 18, 36, 9, 0x0b1016, 0.45);
    const capImg = this.add.image(0, 0, `claw-capsule-${i % CAPSULE_PALETTES.length}`).setDisplaySize(40, 40);
    const label = this.add.text(0, -31, answer.label, {
      ...style(13, '#1b232c'), backgroundColor: '#fff4d6', padding: { x: 5, y: 2 },
      wordWrap: { width: 96 }, align: 'center'
    }).setOrigin(0.5);

    const container = this.add.container(cx, capsuleRestY, [shadow, capImg, label]).setDepth(0.88);
    capsules.push({ x: cx, y: capsuleRestY, correct: answer.correct, message: answer.message, container });
  });

  // Braided steel cable + articulated brushed-chrome 3-prong mechanical claw
  const cableG = this.add.graphics().setDepth(0.85);
  const clawHead = this.add.container(minClawX, railY + 20).setDepth(0.92);
  const clawG = this.add.graphics();
  const drawClaw = (openAmt: number) => {
    clawG.clear();
    const spread = 11 + openAmt * 15;
    // Left & right hinged metallic steel claws with bright chrome highlights
    clawG.lineStyle(5, 0x182028);
    clawG.lineBetween(-7, 4, -spread, 17);
    clawG.lineBetween(-spread, 17, -spread + 7, 30);
    clawG.lineBetween(7, 4, spread, 17);
    clawG.lineBetween(spread, 17, spread - 7, 30);
    clawG.lineStyle(2.5, 0xc9d7e3);
    clawG.lineBetween(-7, 4, -spread, 17);
    clawG.lineBetween(-spread, 17, -spread + 7, 30);
    clawG.lineBetween(7, 4, spread, 17);
    clawG.lineBetween(spread, 17, spread - 7, 30);
    // Center rear prong
    clawG.lineStyle(3.5, 0x4b5c6e).lineBetween(0, 4, 0, 24);
    clawG.lineStyle(1.5, 0xa8bac9).lineBetween(-0.5, 4, -0.5, 22);
    // Spring-coil neck & metallic actuator collar
    clawG.fillStyle(0x637688).fillRoundedRect(-13, -11, 26, 15, 4);
    clawG.fillStyle(0xc5d4e0, 0.55).fillRect(-10, -9, 20, 4);
    clawG.lineStyle(2, 0x151c24).strokeRoundedRect(-13, -11, 26, 15, 4);
    // Pivot bolts
    clawG.fillStyle(0xe5a928).fillCircle(-7, 2, 2.5).fillCircle(7, 2, 2.5).fillCircle(0, -4, 3);
  };
  drawClaw(1);
  clawHead.add(clawG);

  // Motorized yellow-and-gunmetal overhead gantry trolley
  const trolley = this.add.container(minClawX, railY).setDepth(0.93);
  const trolleyG = this.add.graphics();
  trolleyG.fillStyle(0x3a4756).fillRoundedRect(-16, -8, 32, 16, 4);
  trolleyG.fillStyle(0xf2b705).fillRoundedRect(-12, -5, 24, 10, 3);
  trolleyG.fillStyle(0x1b232c).fillCircle(-9, 0, 3).fillCircle(9, 0, 3);
  trolleyG.lineStyle(2, 0x151c24).strokeRoundedRect(-16, -8, 32, 16, 4);
  trolley.add(trolleyG);

  // Front glass reflection & inner frame sheen layered in front of claw & capsules
  const glassFront = this.add.graphics().setDepth(1.02);
  glassFront.fillStyle(0xd8f0ff, 0.08).fillRect(left + 16, top + 48, CABINET_W - 32, CABINET_H - 108);
  glassFront.lineStyle(8, 0xffffff, 0.16);
  glassFront.lineBetween(left + 32, top + 62, left + 92, top + 146);
  glassFront.lineStyle(3, 0xffffff, 0.22);
  glassFront.lineBetween(left + 52, top + 56, left + 98, top + 120);
  glassFront.lineStyle(5, 0xffffff, 0.11);
  glassFront.lineBetween(left + CABINET_W - 76, top + 64, left + CABINET_W - 30, top + 128);

  let state: 'gliding' | 'dropping' | 'solved' = 'gliding';
  let glideDir = 1;
  let wasTrigger = false;

  const aimGuideG = this.add.graphics().setDepth(0.84);
  const redrawCable = () => {
    trolley.setX(clawHead.x);
    cableG.clear();
    cableG.lineStyle(3.5, 0x182028).lineBetween(clawHead.x, railY + 7, clawHead.x, clawHead.y - 9);
    cableG.lineStyle(1.5, 0x9eb0bf).lineBetween(clawHead.x - 0.5, railY + 7, clawHead.x - 0.5, clawHead.y - 9);

    // Subtle precision alignment guide beam inside the glass while gliding
    aimGuideG.clear();
    if (state === 'gliding') {
      const aligned = capsules.some(c => Math.abs(c.x - clawHead.x) <= 18);
      aimGuideG.lineStyle(aligned ? 2 : 1.2, aligned ? 0xffe46b : 0xb8e4ff, aligned ? 0.65 : 0.24);
      for (let gy = clawHead.y + 18; gy < capsuleRestY - 12; gy += 10) {
        aimGuideG.lineBetween(clawHead.x, gy, clawHead.x, Math.min(gy + 5, capsuleRestY - 12));
      }
    }
  };
  redrawCable();

  // Floating prompt badge when player stands near the arcade machine
  const promptBadge = this.add.text(machineX, top - 14, 'A / D  •  DROP CLAW', {
    ...style(13, '#ffffff'), backgroundColor: '#c94a38', padding: { x: 8, y: 3 }
  }).setOrigin(0.5).setDepth(1.2).setVisible(false);

  // Tapping directly on the claw machine also drops the claw (great for mobile & mouse!)
  const tapZone = this.add.zone(machineX, baseY - CABINET_H / 2, CABINET_W, CABINET_H)
    .setInteractive({ useHandCursor: true }).setDepth(1.15);

  const triggerDrop = () => {
    if (state !== 'gliding') return;
    state = 'dropping';
    promptBadge.setVisible(false);
    drawClaw(1);
    this.tone(320, 0);

    const dropY = capsuleRestY - 20;
    this.tweens.add({
      targets: clawHead,
      y: dropY,
      duration: 420,
      ease: 'Quad.easeIn',
      onUpdate: redrawCable,
      onComplete: () => {
        // Precise claw drop: prongs must align directly over a capsule's crown (<= 18px)
        let caught: (typeof capsules)[number] | undefined;
        let bestDist = 18;
        for (const c of capsules) {
          const dist = Math.abs(c.x - clawHead.x);
          if (dist <= bestDist) {
            bestDist = dist;
            caught = c;
          }
        }
        drawClaw(0.15);
        this.tone(caught ? 520 : 240, 0);

        if (!caught) {
          this.tweens.add({
            targets: clawHead,
            y: railY + 20,
            duration: 360,
            ease: 'Quad.easeOut',
            onUpdate: redrawCable,
            onComplete: () => {
              drawClaw(1);
              state = 'gliding';
            }
          });
          return;
        }

        if (caught.correct) {
          state = 'solved';
          clawSpot.setVisible(false);
          this.completeActivity(question.id);
          drawMarquee(0x36c759);
          msg.setText(`${t('correctPrefix')} ${caught.message}`).setVisible(true);

          this.tweens.add({
            targets: clawHead,
            y: railY + 24,
            duration: 480,
            ease: 'Sine.easeOut',
            onUpdate: () => {
              redrawCable();
              caught.container.setPosition(clawHead.x, clawHead.y + 22);
            },
            onComplete: () => {
              const chuteX = left + 48;
              this.tweens.add({
                targets: clawHead,
                x: chuteX,
                duration: 420,
                ease: 'Sine.easeInOut',
                onUpdate: () => {
                  redrawCable();
                  caught.container.setPosition(clawHead.x, clawHead.y + 22);
                },
                onComplete: () => {
                  drawClaw(1);
                  this.tone(523, 0); this.tone(784, 0.08); this.tone(1047, 0.16);
                  this.tweens.add({
                    targets: caught.container,
                    y: baseY - 26,
                    alpha: 0,
                    duration: 300,
                    ease: 'Quad.easeIn'
                  });
                }
              });
            }
          });
        } else {
          this.recordMistake(question.id, question.question, explanation);
          drawMarquee(0xd93829);
          msg.setText(caught.message).setVisible(true);
          const midY = (railY + 20 + dropY) / 2;
          this.tweens.add({
            targets: clawHead,
            y: midY,
            duration: 300,
            ease: 'Sine.easeOut',
            onUpdate: () => {
              redrawCable();
              caught.container.setPosition(clawHead.x, clawHead.y + 22);
            },
            onComplete: () => {
              drawClaw(1);
              this.tone(180, 0);
              this.tweens.add({
                targets: caught.container,
                y: capsuleRestY,
                duration: 360,
                ease: 'Bounce.easeOut'
              });
              this.tweens.add({
                targets: clawHead,
                y: railY + 20,
                duration: 300,
                ease: 'Quad.easeOut',
                onUpdate: redrawCable,
                onComplete: () => {
                  drawMarquee(0xf5be18);
                  state = 'gliding';
                }
              });
            }
          });
        }
      }
    });
  };

  tapZone.on('pointerup', () => {
    if (Math.abs(this.p.x - machineX) <= CABINET_W * 0.72) triggerDrop();
  });

  const updateClaw = (_time: number, dt: number) => {
    if (state !== 'gliding') return;
    const speed = 135 * (dt * 0.001);
    clawHead.x += glideDir * speed;
    if (clawHead.x >= maxClawX) { clawHead.x = maxClawX; glideDir = -1; }
    if (clawHead.x <= minClawX) { clawHead.x = minClawX; glideDir = 1; }
    redrawCable();

    const near = Math.abs(this.p.x - machineX) <= CABINET_W * 0.58;
    promptBadge.setVisible(near);
    if (!near) {
      wasTrigger = false;
      return;
    }

    const triggerHeld = Boolean(this.keys.A?.isDown || this.keys.D?.isDown || this.cityShootHeld || this.cityInteractPressed);
    if (triggerHeld && !wasTrigger) triggerDrop();
    wasTrigger = triggerHeld;
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateClaw);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    this.events.off(Phaser.Scenes.Events.UPDATE, updateClaw);
  });
}
