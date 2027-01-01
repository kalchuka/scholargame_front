import Phaser from 'phaser';
import { style } from '../../../ui/style';
import { t } from '../../../i18n';
import { createActionSpot } from '../cues';
import type { ChoiceQuestion } from '../../../systems/questionPlan';
import type { WorldScene } from '../../../scenes/WorldScene';

const TRUCK_W = 486;
const TRUCK_H = 216;
const DISH_W = 122;
const DISH_H = 62;

const DISH_ACCENTS = [0xf5be18, 0x38d9f5, 0xf05d94] as const;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawDishArt(ctx: CanvasRenderingContext2D, variant: number, cx: number, cy: number) {
  // Soft counter contact shadow beneath ceramic serving plate
  ctx.fillStyle = 'rgba(12, 16, 22, 0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 9, 28, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Glazed porcelain serving plate with inner rim shading
  const plateGrad = ctx.createLinearGradient(cx - 26, cy, cx + 26, cy + 10);
  plateGrad.addColorStop(0, '#ffffff');
  plateGrad.addColorStop(0.65, '#f0ebe0');
  plateGrad.addColorStop(1, '#cfc6b6');
  ctx.fillStyle = plateGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, 27, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#182028';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140, 130, 118, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4.5, 20, 5, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (variant === 0) {
    // 0: Gourmet NYC Brioche Cheeseburger & Golden Fries in checkered paper boat
    // Red-and-white paper fry boat tucked right behind burger
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.moveTo(cx + 6, cy - 2);
    ctx.lineTo(cx + 22, cy - 2);
    ctx.lineTo(cx + 19, cy + 5);
    ctx.lineTo(cx + 8, cy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#d63a2e';
    ctx.fillRect(cx + 9, cy, 4, 4);
    ctx.fillRect(cx + 15, cy, 4, 4);
    // Crispy golden fries fanning out
    for (let f = 0; f < 5; f++) {
      ctx.fillStyle = f % 2 === 0 ? '#f7c325' : '#e0a319';
      ctx.fillRect(cx + 8 + f * 2.6, cy - 12 + (f % 2) * 2.2, 2.3, 11);
      ctx.strokeStyle = '#7c4d0e';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(cx + 8 + f * 2.6, cy - 12 + (f % 2) * 2.2, 2.3, 11);
    }

    // Bottom toasted brioche bun
    ctx.fillStyle = '#d48d3b';
    roundRect(ctx, cx - 18, cy - 1, 26, 6.5, 3);
    ctx.fill();
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Seared beef patty with grill char shading
    const pattyGrad = ctx.createLinearGradient(0, cy - 7, 0, cy - 1);
    pattyGrad.addColorStop(0, '#6e321a');
    pattyGrad.addColorStop(1, '#3d190b');
    ctx.fillStyle = pattyGrad;
    roundRect(ctx, cx - 19, cy - 6.5, 28, 6, 2.5);
    ctx.fill();
    ctx.stroke();

    // Melted cheddar cheese slice with triangular drips
    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy - 7.5);
    ctx.lineTo(cx + 8, cy - 7.5);
    ctx.lineTo(cx + 6, cy - 3);
    ctx.lineTo(cx + 1, cy - 5.5);
    ctx.lineTo(cx - 5, cy - 1.5);
    ctx.lineTo(cx - 10, cy - 5.5);
    ctx.lineTo(cx - 16, cy - 3);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9e6908';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Fresh tomato slice & ruffled green lettuce
    ctx.fillStyle = '#d93829';
    ctx.fillRect(cx - 16, cy - 9.8, 22, 2.6);
    ctx.fillStyle = '#47b844';
    ctx.beginPath();
    for (let lx = -18; lx <= 6; lx += 4) {
      ctx.arc(cx + lx + 2, cy - 10.5, 2.6, 0, Math.PI * 2);
    }
    ctx.fill();

    // Glossy domed sesame brioche top bun
    const bunGrad = ctx.createRadialGradient(cx - 9, cy - 18, 2, cx - 5, cy - 13, 15);
    bunGrad.addColorStop(0, '#f5be6b');
    bunGrad.addColorStop(0.6, '#d98f3a');
    bunGrad.addColorStop(1, '#9e5d1c');
    ctx.fillStyle = bunGrad;
    ctx.beginPath();
    ctx.arc(cx - 5, cy - 10.5, 13.5, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Specular brioche sheen & sesame seeds
    ctx.fillStyle = 'rgba(255, 248, 224, 0.4)';
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy - 18, 4.5, 1.8, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5d6';
    for (const [sx, sy] of [[-11, -15], [-6, -19], [-1, -17], [3, -14], [-5, -14]] as const) {
      ctx.beginPath();
      ctx.ellipse(cx + sx, cy + sy, 1.3, 0.7, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant === 1) {
    // 1: Three Gourmet NYC Street Tacos with grill marks, salsa, cilantro & fresh lime wedge
    for (const [tx, ty] of [[cx - 11, cy + 1], [cx + 1, cy + 2], [cx + 12, cy + 1]] as const) {
      // Toasted corn tortilla shell with subtle char flecks
      const tGrad = ctx.createLinearGradient(tx - 10, ty - 12, tx + 10, ty + 2);
      tGrad.addColorStop(0, '#fae08c');
      tGrad.addColorStop(0.6, '#e6b44c');
      tGrad.addColorStop(1, '#b88328');
      ctx.fillStyle = tGrad;
      ctx.beginPath();
      ctx.arc(tx, ty + 2, 11, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // Charred tortilla grill spots
      ctx.fillStyle = 'rgba(92, 48, 16, 0.4)';
      ctx.beginPath(); ctx.arc(tx - 4, ty - 3, 1.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(tx + 3, ty - 5, 1.1, 0, Math.PI * 2); ctx.fill();
      // Savory meat, diced red tomato salsa, white onion & green cilantro peeking out top
      ctx.fillStyle = '#6b331b';
      ctx.fillRect(tx - 7, ty - 9, 14, 3);
      ctx.fillStyle = '#47b844';
      ctx.fillRect(tx - 8, ty - 11, 16, 2.5);
      ctx.fillStyle = '#e03c2f';
      ctx.fillRect(tx - 5, ty - 12.5, 3.5, 3);
      ctx.fillRect(tx + 2, ty - 12, 3.5, 2.8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(tx - 1, ty - 11.5, 2.2, 2);
    }
    // Fresh green lime wedge resting on front-right rim
    ctx.fillStyle = '#3ca836';
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 4, 5.5, 0.2, Math.PI + 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#c4f57a';
    ctx.beginPath();
    ctx.arc(cx + 18, cy + 4, 3.6, 0.25, Math.PI + 0.15);
    ctx.closePath();
    ctx.fill();
  } else {
    // 2: Steaming Artisan Ramen Bowl with chashu, marinated egg, nori, scallions & wooden chopsticks
    const bowlGrad = ctx.createLinearGradient(cx - 19, cy - 8, cx + 19, cy + 7);
    bowlGrad.addColorStop(0, '#c9382b');
    bowlGrad.addColorStop(0.5, '#992218');
    bowlGrad.addColorStop(1, '#5e120c');
    ctx.fillStyle = bowlGrad;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 19, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Decorative gold rim stripe on ceramic bowl
    ctx.strokeStyle = '#f5be18';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy - 4, 17, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // Rich golden-amber broth oval
    const brothGrad = ctx.createRadialGradient(cx - 4, cy - 7, 2, cx, cy - 6, 18);
    brothGrad.addColorStop(0, '#f7d06b');
    brothGrad.addColorStop(1, '#c9882c');
    ctx.fillStyle = brothGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 6, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#182028';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Crisp dark-green nori seaweed sheet tucked in back-left
    ctx.fillStyle = '#1d3324';
    ctx.fillRect(cx - 15, cy - 17, 9, 10);
    ctx.strokeStyle = '#101c14';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - 15, cy - 17, 9, 10);

    // Sliced chashu pork roll
    ctx.fillStyle = '#d49a6a';
    ctx.beginPath(); ctx.ellipse(cx + 5, cy - 8, 6.5, 4.2, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#6e3a1a'; ctx.lineWidth = 1.2; ctx.stroke();

    // Soft-boiled egg half with glossy orange yolk
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(cx - 6, cy - 6.5, 5.5, 3.6, 0.15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f58c0b';
    ctx.beginPath(); ctx.arc(cx - 6, cy - 6.5, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.beginPath(); ctx.arc(cx - 7, cy - 7.3, 0.9, 0, Math.PI * 2); ctx.fill();

    // Green scallion rings
    ctx.fillStyle = '#3fb34f';
    for (const [gx, gy] of [[cx + 1, cy - 4], [cx + 8, cy - 4.5], [cx + 11, cy - 7]] as const) {
      ctx.beginPath(); ctx.arc(gx, gy, 1.8, 0, Math.PI * 2); ctx.fill();
    }

    // Bamboo chopsticks resting across rim
    ctx.strokeStyle = '#6e4522';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 4, cy - 11); ctx.lineTo(cx + 22, cy - 19);
    ctx.moveTo(cx - 1, cy - 9); ctx.lineTo(cx + 23, cy - 14);
    ctx.stroke();
  }
}

function ensureFoodTruckTextures(scene: WorldScene) {
  if (!scene.textures.exists('city-food-truck-open')) {
    const tex = scene.textures.createCanvas('city-food-truck-open', TRUCK_W * 2, TRUCK_H * 2);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      const w = TRUCK_W;
      const h = TRUCK_H;

      // Ground contact shadow beneath bus chassis & tires
      ctx.fillStyle = 'rgba(10, 14, 20, 0.44)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h - 5, w * 0.47, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Roof stainless HVAC exhaust hood + amber bus clearance lights
      const ventGrad = ctx.createLinearGradient(0, 6, 0, 21);
      ventGrad.addColorStop(0, '#c8d4de');
      ventGrad.addColorStop(1, '#5d6d7c');
      ctx.fillStyle = ventGrad;
      roundRect(ctx, 48, 7, 64, 15, 3);
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#36434f';
      for (let vy = 10; vy <= 17; vy += 3.5) ctx.fillRect(54, vy, 52, 1.8);
      // Amber clearance lights along top edge of bus roof
      for (const lx of [28, w - 34]) {
        ctx.fillStyle = '#ffae1a';
        roundRect(ctx, lx, 16, 10, 5, 2);
        ctx.fill();
        ctx.strokeStyle = '#182028';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Main vintage NYC food-bus body: brushed warm-cream upper hull with curved roofline
      const upperGrad = ctx.createLinearGradient(0, 20, 0, 134);
      upperGrad.addColorStop(0, '#fff9eb');
      upperGrad.addColorStop(0.2, '#f7ecd1');
      upperGrad.addColorStop(0.75, '#e6d4b0');
      upperGrad.addColorStop(1, '#c9b48a');
      ctx.fillStyle = upperGrad;
      roundRect(ctx, 16, 20, w - 32, 162, 14);
      ctx.fill();

      // Lower crimson enamel skirt + corrugated brushed-steel belly trim
      const lowerGrad = ctx.createLinearGradient(0, 132, 0, 182);
      lowerGrad.addColorStop(0, '#d9483b');
      lowerGrad.addColorStop(0.45, '#b32f24');
      lowerGrad.addColorStop(1, '#751a13');
      ctx.fillStyle = lowerGrad;
      ctx.beginPath();
      ctx.moveTo(16, 134);
      ctx.lineTo(w - 16, 134);
      ctx.lineTo(w - 16, 170);
      ctx.quadraticCurveTo(w - 16, 182, w - 28, 182);
      ctx.lineTo(28, 182);
      ctx.quadraticCurveTo(16, 182, 16, 170);
      ctx.closePath();
      ctx.fill();

      // Corrugated horizontal brushed-stainless rocker panel along bottom skirt
      const steelGrad = ctx.createLinearGradient(0, 164, 0, 180);
      steelGrad.addColorStop(0, '#cad5de');
      steelGrad.addColorStop(0.5, '#8c9ba8');
      steelGrad.addColorStop(1, '#4b5966');
      ctx.fillStyle = steelGrad;
      ctx.fillRect(20, 165, w - 40, 13);
      ctx.strokeStyle = 'rgba(20, 28, 36, 0.35)';
      ctx.lineWidth = 1;
      for (let ry = 168; ry <= 175; ry += 3.5) {
        ctx.beginPath(); ctx.moveTo(22, ry); ctx.lineTo(w - 22, ry); ctx.stroke();
      }

      // Vertical riveted aluminum panel seams on bus body
      ctx.strokeStyle = 'rgba(24, 32, 40, 0.2)';
      ctx.lineWidth = 1.2;
      for (const sx of [162, 396]) {
        ctx.beginPath(); ctx.moveTo(sx, 22); ctx.lineTo(sx, 164); ctx.stroke();
      }

      // Double chrome beltline molding strip
      const trimGrad = ctx.createLinearGradient(0, 129, 0, 138);
      trimGrad.addColorStop(0, '#ffffff');
      trimGrad.addColorStop(0.5, '#9fb0bf');
      trimGrad.addColorStop(1, '#435260');
      ctx.fillStyle = trimGrad;
      ctx.fillRect(16, 130, w - 32, 7);
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(16, 130, w - 32, 7);

      // Driver cab side window with steering-wheel silhouette, windshield glint & steel side mirror
      const cabX = w - 64;
      const winGrad = ctx.createLinearGradient(cabX, 44, cabX + 40, 118);
      winGrad.addColorStop(0, '#a6d8f5');
      winGrad.addColorStop(0.55, '#527c9c');
      winGrad.addColorStop(1, '#263d50');
      ctx.fillStyle = winGrad;
      roundRect(ctx, cabX, 46, 40, 72, 7);
      ctx.fill();
      // Subtle steering wheel silhouette inside cab
      ctx.strokeStyle = 'rgba(18, 26, 34, 0.5)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(cabX + 26, 102, 8, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
      // Diagonal sky reflection across cab glass
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.beginPath();
      ctx.moveTo(cabX + 6, 48); ctx.lineTo(cabX + 20, 48);
      ctx.lineTo(cabX + 9, 116); ctx.lineTo(cabX + 3, 116);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 2.2;
      roundRect(ctx, cabX, 46, 40, 72, 7);
      ctx.stroke();
      // Side-view mirror on steel bracket
      ctx.strokeStyle = '#2c3742';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(w - 18, 68); ctx.lineTo(w - 10, 68); ctx.lineTo(w - 10, 82); ctx.lineTo(w - 18, 82); ctx.stroke();
      ctx.fillStyle = '#3b4856';
      roundRect(ctx, w - 12, 65, 6, 18, 2);
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Outer bus body crisp outline
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 2.6;
      roundRect(ctx, 16, 20, w - 32, 162, 14);
      ctx.stroke();

      // Wide OPEN illuminated kitchen serving window
      const winX = 30;
      const winY = 44;
      const winW = w - 108;
      const winH = 88;
      const kitchenGrad = ctx.createLinearGradient(0, winY, 0, winY + winH);
      kitchenGrad.addColorStop(0, '#3d2b1f');
      kitchenGrad.addColorStop(0.35, '#59402d');
      kitchenGrad.addColorStop(1, '#2e2016');
      ctx.fillStyle = kitchenGrad;
      roundRect(ctx, winX, winY, winW, winH, 5);
      ctx.fill();

      // Subway-tile backsplash + stainless exhaust hood & hanging copper pans inside the open kitchen
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      for (let tx = winX + 20; tx < winX + winW; tx += 20) {
        ctx.beginPath(); ctx.moveTo(tx, winY); ctx.lineTo(tx, winY + winH); ctx.stroke();
      }
      for (let ty = winY + 14; ty < winY + winH; ty += 14) {
        ctx.beginPath(); ctx.moveTo(winX, ty); ctx.lineTo(winX + winW, ty); ctx.stroke();
      }
      // Small chalkboard specials menu on back kitchen wall
      ctx.fillStyle = '#1c242b';
      ctx.fillRect(winX + winW / 2 - 32, winY + 14, 64, 30);
      ctx.strokeStyle = '#a87d4b';
      ctx.lineWidth = 2;
      ctx.strokeRect(winX + winW / 2 - 32, winY + 14, 64, 30);
      ctx.fillStyle = 'rgba(255, 245, 214, 0.72)';
      ctx.fillRect(winX + winW / 2 - 24, winY + 21, 36, 2);
      ctx.fillRect(winX + winW / 2 - 24, winY + 27, 46, 2);
      ctx.fillRect(winX + winW / 2 - 24, winY + 33, 28, 2);

      // Warm hanging pendant kitchen lights casting soft golden cones
      for (const lx of [winX + winW * 0.25, winX + winW * 0.75]) {
        const lampGlow = ctx.createRadialGradient(lx, winY + 10, 6, lx, winY + 38, 102);
        lampGlow.addColorStop(0, 'rgba(255, 242, 182, 0.54)');
        lampGlow.addColorStop(0.6, 'rgba(255, 206, 112, 0.16)');
        lampGlow.addColorStop(1, 'rgba(255, 206, 112, 0)');
        ctx.fillStyle = lampGlow;
        ctx.fillRect(winX, winY, winW, winH);
        ctx.fillStyle = '#242d36';
        ctx.beginPath();
        ctx.moveTo(lx - 10, winY + 9); ctx.lineTo(lx + 10, winY + 9);
        ctx.lineTo(lx + 5, winY + 2); ctx.lineTo(lx - 5, winY + 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff5b8';
        ctx.beginPath(); ctx.arc(lx, winY + 10, 4, 0, Math.PI); ctx.fill();
      }

      // Hydraulic steel struts holding the awning/hatch propped open!
      ctx.strokeStyle = '#9aaab8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(winX + 4, winY + 28); ctx.lineTo(winX + 18, winY + 4);
      ctx.moveTo(winX + winW - 4, winY + 28); ctx.lineTo(winX + winW - 18, winY + 4);
      ctx.stroke();

      // Open window frame border
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 2.4;
      roundRect(ctx, winX, winY, winW, winH, 5);
      ctx.stroke();

      // Wide brushed stainless-steel serving window platform with specular reflection
      const shelfGrad = ctx.createLinearGradient(0, winY + winH - 4, 0, winY + winH + 12);
      shelfGrad.addColorStop(0, '#ffffff');
      shelfGrad.addColorStop(0.4, '#c2cfd9');
      shelfGrad.addColorStop(1, '#5d6d7c');
      ctx.fillStyle = shelfGrad;
      roundRect(ctx, winX - 8, winY + winH - 4, winW + 16, 14, 3);
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Under-counter steel support brackets
      ctx.fillStyle = '#475664';
      ctx.fillRect(winX + 24, winY + winH + 10, 6, 10);
      ctx.fillRect(winX + winW - 30, winY + winH + 10, 6, 10);

      // Striped crimson-and-cream open awning canopy with realistic fabric folds
      const awnX = winX - 8;
      const awnY = 26;
      const awnW = winW + 16;
      const awnH = 24;
      const stripes = 12;
      const sw = awnW / stripes;
      for (let s = 0; s < stripes; s++) {
        ctx.fillStyle = s % 2 === 0 ? '#d63a2e' : '#fff6df';
        ctx.beginPath();
        ctx.moveTo(awnX + s * sw, awnY);
        ctx.lineTo(awnX + (s + 1) * sw, awnY);
        ctx.lineTo(awnX + (s + 1) * sw, awnY + awnH - 5);
        ctx.arc(awnX + (s + 0.5) * sw, awnY + awnH - 5, sw / 2, 0, Math.PI);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(18, 22, 28, 0.24)';
      ctx.fillRect(awnX, awnY + awnH - 9, awnW, 4);
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 2;
      ctx.strokeRect(awnX, awnY, awnW, awnH - 5);

      // Marquee roof sign + glowing green OPEN neon badge
      ctx.fillStyle = '#f5be18';
      roundRect(ctx, winX + winW / 2 - 90, 6, 180, 20, 5);
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#182028';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★  METRO BITES  ★', winX + winW / 2, 20);

      ctx.fillStyle = '#123620';
      roundRect(ctx, winX + winW - 46, winY + 6, 40, 15, 3);
      ctx.fill();
      ctx.strokeStyle = '#47ff85';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#7dffaa';
      ctx.font = 'bold 8.5px system-ui, sans-serif';
      ctx.fillText('OPEN', winX + winW - 26, winY + 16.5);

      // Chrome bumpers, front grille slats, headlight & taillight
      ctx.fillStyle = '#b8c6d2';
      roundRect(ctx, 8, 166, 14, 12, 3);
      ctx.fill(); ctx.strokeStyle = '#182028'; ctx.lineWidth = 2; ctx.stroke();
      roundRect(ctx, w - 22, 166, 14, 12, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff1a6';
      ctx.fillRect(w - 20, 144, 7, 11);
      ctx.fillStyle = '#e03c2f';
      ctx.fillRect(13, 144, 6, 11);

      // Deep recessed wheel arches + heavy-duty rubber bus tires with lug-nut chrome hubcaps
      for (const wx of [96, w - 94]) {
        ctx.fillStyle = '#11161c';
        ctx.beginPath(); ctx.arc(wx, h - 28, 27, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1b222a';
        ctx.beginPath(); ctx.arc(wx, h - 28, 23, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#0c1015'; ctx.lineWidth = 2; ctx.stroke();
        // Tire sidewall ring
        ctx.strokeStyle = '#2d3742'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(wx, h - 28, 17, 0, Math.PI * 2); ctx.stroke();
        // Brushed chrome hubcap & lug nuts
        const hubGrad = ctx.createRadialGradient(wx - 3, h - 31, 2, wx, h - 28, 12);
        hubGrad.addColorStop(0, '#eef4f8');
        hubGrad.addColorStop(1, '#7c8c9b');
        ctx.fillStyle = hubGrad;
        ctx.beginPath(); ctx.arc(wx, h - 28, 11.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3b4856';
        for (let a = 0; a < 5; a++) {
          const ang = (a / 5) * Math.PI * 2;
          ctx.beginPath(); ctx.arc(wx + Math.cos(ang) * 6.5, h - 28 + Math.sin(ang) * 6.5, 1.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.beginPath(); ctx.arc(wx, h - 28, 3.6, 0, Math.PI * 2); ctx.fill();
      }

      tex.refresh();
    }
  }

  // Bake 2 friendly animated food-truck staff sprites (Head Chef in white toque + Line Cook in red cap)
  const staffDefs = [
    { key: 'food-truck-chef', hat: 'toque', shirt: '#ffffff', apron: '#2c3d52', skin: '#e6b187', hair: '#3b2416' },
    { key: 'food-truck-cook', hat: 'cap', shirt: '#f2e8d5', apron: '#c93e32', skin: '#b87a52', hair: '#1c1816' }
  ] as const;

  for (const st of staffDefs) {
    if (scene.textures.exists(st.key)) continue;
    const tex = scene.textures.createCanvas(st.key, 96, 116);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      const cx = 24;

      // Shoulders & uniform shirt
      ctx.fillStyle = st.shirt;
      roundRect(ctx, cx - 15, 31, 30, 26, 8);
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Bib apron & neck strap
      ctx.fillStyle = st.apron;
      roundRect(ctx, cx - 10, 36, 20, 21, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = st.apron;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 6, 36); ctx.lineTo(cx - 4, 30);
      ctx.moveTo(cx + 6, 36); ctx.lineTo(cx + 4, 30);
      ctx.stroke();

      // Neck & warm smiling face
      ctx.fillStyle = st.skin;
      ctx.fillRect(cx - 3.5, 26, 7, 6);
      ctx.beginPath();
      ctx.arc(cx, 20, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#182028';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Friendly eyes, rosy cheeks & big welcoming smile
      ctx.fillStyle = '#182028';
      ctx.beginPath();
      ctx.arc(cx - 3.2, 19.5, 1.3, 0, Math.PI * 2);
      ctx.arc(cx + 3.2, 19.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(235, 115, 100, 0.35)';
      ctx.beginPath();
      ctx.arc(cx - 5.8, 22, 2, 0, Math.PI * 2);
      ctx.arc(cx + 5.8, 22, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4a2518';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, 22.2, 3.6, 0.15, Math.PI - 0.15);
      ctx.stroke();

      // Hair peeking under hat
      ctx.fillStyle = st.hair;
      ctx.beginPath();
      ctx.arc(cx, 16, 9.6, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();

      if (st.hat === 'toque') {
        // Puffy white chef's toque hat
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#182028';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx - 5, 8, 5, 0, Math.PI * 2);
        ctx.arc(cx, 6, 5.5, 0, Math.PI * 2);
        ctx.arc(cx + 5, 8, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        roundRect(ctx, cx - 9, 9, 18, 6, 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Red food-truck visor cap
        ctx.fillStyle = '#d63a2e';
        ctx.strokeStyle = '#182028';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, 14, 9.5, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9e261c';
        ctx.beginPath();
        ctx.ellipse(cx + 3, 14, 10, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      tex.refresh();
    }
  }

  // Bake 3 delicious plated street-food dishes
  for (let v = 0; v < 3; v++) {
    const key = `food-truck-dish-${v}`;
    if (scene.textures.exists(key)) continue;
    const tex = scene.textures.createCanvas(key, 128, 84);
    if (tex) {
      const ctx = tex.getContext();
      ctx.scale(2, 2);
      drawDishArt(ctx, v, 32, 26);
      tex.refresh();
    }
  }
}

export function createFoodTruck(this: WorldScene, question: ChoiceQuestion, index: number) {
  ensureFoodTruckTextures(this);

  const offset = index * 960;
  const msg = this.questionHeader(question.question, index, t('hintFoodTruck'));
  const explanation = question.answers.find(a => a.correct)!.message;

  const truckX = offset + 520;
  const baseY = this.floorY - 34;
  const truckLeft = truckX - TRUCK_W / 2;
  const truckTop = baseY - TRUCK_H;
  const windowCenterX = truckX - 24;
  const shelfTopY = truckTop + 128; // Exact top edge of the stainless-steel window food platform!
  const counterY = shelfTopY + 4;

  // 1. Open NYC street food truck parked along the back of the walkway
  this.add.image(truckX, baseY, 'city-food-truck-open')
    .setOrigin(0.5, 1)
    .setDisplaySize(TRUCK_W, TRUCK_H)
    .setDepth(0.56);

  // 2. Friendly animated staff standing INSIDE the open kitchen window (behind the stainless food platform!)
  const chef = this.add.image(windowCenterX - 66, shelfTopY + 8, 'food-truck-chef')
    .setOrigin(0.5, 1)
    .setDisplaySize(46, 56)
    .setDepth(0.62);
  const cook = this.add.image(windowCenterX + 76, shelfTopY + 8, 'food-truck-cook')
    .setOrigin(0.5, 1)
    .setDisplaySize(44, 54)
    .setDepth(0.62);

  // 3. Foreground stainless-steel window food platform layered IN FRONT of the chef & cook (depth 0.68)
  //    and BEHIND the plated dishes (depth 0.78) so the staff are clearly inside the truck behind the counter!
  const shelfOverlay = this.add.graphics().setDepth(0.68);
  const shelfX = truckLeft + 22;
  const shelfW = TRUCK_W - 92;
  // Lower crimson body lip just below the shelf so staff aprons never peek under the counter
  shelfOverlay.fillStyle(0xb32f24).fillRect(shelfX + 8, shelfTopY + 12, shelfW - 16, 10);
  // Brushed stainless-steel food platform shelf
  shelfOverlay.fillStyle(0xc6d3dd).fillRoundedRect(shelfX, shelfTopY, shelfW, 14, 3);
  shelfOverlay.fillStyle(0xffffff, 0.55).fillRect(shelfX + 3, shelfTopY + 1, shelfW - 6, 4);
  shelfOverlay.fillStyle(0x5d6d7c, 0.75).fillRect(shelfX + 2, shelfTopY + 9, shelfW - 4, 4);
  shelfOverlay.lineStyle(2, 0x182028).strokeRoundedRect(shelfX, shelfTopY, shelfW, 14, 3);

  // Gentle lively cooking / prepping sway inside the open truck window
  this.tweens.add({
    targets: chef,
    y: chef.y - 3,
    angle: { from: -2.5, to: 2.5 },
    duration: 1150,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
  });
  this.tweens.add({
    targets: cook,
    y: cook.y - 2.5,
    angle: { from: 2, to: -2 },
    duration: 1380,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
  });

  // Ambient rising steam puffs from the kitchen roof vent
  const steamEvent = this.time.addEvent({
    delay: 640,
    loop: true,
    callback: () => {
      if (!this.scene.isActive()) return;
      const puff = this.add.circle(truckX - 160 + Phaser.Math.Between(-8, 8), baseY - TRUCK_H + 8, Phaser.Math.Between(4, 7), 0xffffff, 0.34)
        .setDepth(0.55);
      this.tweens.add({
        targets: puff,
        y: puff.y - 34,
        x: puff.x + Phaser.Math.Between(-6, 12),
        scale: 2.1,
        alpha: 0,
        duration: 1100,
        ease: 'Quad.easeOut',
        onComplete: () => puff.destroy()
      });
    }
  });

  // 3. Served street-food dishes already plated on the open window platform (one per answer!)
  const count = question.answers.length;
  const span = count === 2 ? 176 : 254;

  type ServedDish = {
    x: number;
    y: number;
    correct: boolean;
    message: string;
    color: number;
    taken: boolean;
    plateImg: Phaser.GameObjects.Image;
    cardBg: Phaser.GameObjects.Graphics;
    container: Phaser.GameObjects.Container;
    spot: Phaser.GameObjects.Container;
  };

  const dishes: ServedDish[] = [];
  const drawCard = (g: Phaser.GameObjects.Graphics, fill: number, border: number) => {
    g.clear();
    g.fillStyle(fill, 0.95).fillRoundedRect(-DISH_W / 2, 10, DISH_W, 30, 6);
    g.lineStyle(2.2, border).strokeRoundedRect(-DISH_W / 2, 10, DISH_W, 30, 6);
  };

  question.answers.forEach((answer, i) => {
    const dx = count === 1 ? windowCenterX : windowCenterX - span / 2 + (i * span) / (count - 1);
    const accent = DISH_ACCENTS[i % DISH_ACCENTS.length];
    const plateImg = this.add.image(0, -10, `food-truck-dish-${i % 3}`).setDisplaySize(64, 42);
    const cardBg = this.add.graphics();
    drawCard(cardBg, 0xfff6e0, 0x182028);
    const label = this.add.text(0, 25, answer.label, {
      ...style(12, '#182028'),
      wordWrap: { width: DISH_W - 14 },
      align: 'center'
    }).setOrigin(0.5);
    const hit = this.add.zone(0, 4, DISH_W + 6, DISH_H + 14).setInteractive({ useHandCursor: true });
    const container = this.add.container(dx, counterY - 4, [plateImg, cardBg, label, hit]).setDepth(0.78);
    const spot = createActionSpot(this, dx, this.floorY + 3, accent, 34, 10);

    const dishObj: ServedDish = {
      x: dx,
      y: counterY - 4,
      correct: answer.correct,
      message: answer.message,
      color: accent,
      taken: false,
      plateImg,
      cardBg,
      container,
      spot
    };

    hit.on('pointerup', () => {
      if (solved || takingAnim || dishObj.taken) return;
      if (Math.abs(this.p.x - dx) > 220) return;
      takeDish(dishObj);
    });

    dishes.push(dishObj);
  });

  // Realistic Nano Banana 4-frame turn-and-take sprite shown when facing the open food-truck window
  const hasFoodTake = this.textures.exists('character-food-take');
  const backTakeSprite = hasFoodTake
    ? this.add.sprite(this.p.x, this.p.y, 'character-food-take', 0)
        .setScale(this.p.scaleX, this.p.scaleY)
        .setDepth(2.04)
        .setVisible(false)
    : undefined;

  const promptBadge = this.add.text(windowCenterX, counterY - 46, 'PRESS A • TAKE DISH', {
    ...style(12, '#ffffff'), backgroundColor: '#b53226', padding: { x: 7, y: 2 }
  }).setOrigin(0.5).setDepth(1.25).setVisible(false);

  let solved = false;
  let takingAnim = false;
  let wasActionDown = false;
  let ownedBack = false;

  const setTurning = (active: boolean) => {
    if (active === ownedBack) return;
    ownedBack = active;
    this.cityBackFacing = active && !!backTakeSprite;
    if (backTakeSprite) {
      backTakeSprite.setVisible(active);
      if (active && this.anims.exists('character-food-turn')) {
        backTakeSprite.play('character-food-turn', true);
      } else {
        backTakeSprite.anims.stop();
      }
    }
  };

  const brightenCharacter = () => {
    // Warm golden glow halo + brightening tint pulse + rising sparkles + bonus coin!
    const glow = this.add.circle(this.p.x, this.p.y - 8, 52, 0xffe46b, 0.55)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(1.96);
    this.tweens.add({
      targets: glow,
      scale: 1.85,
      alpha: 0,
      duration: 680,
      ease: 'Quad.easeOut',
      onComplete: () => glow.destroy()
    });
    this.p.setTint(0xfff4b0);
    this.time.delayedCall(520, () => this.p.clearTint());

    // Joyful upward golden sparkle burst around Metro Kid
    for (let i = 0; i < 16; i++) {
      const ang = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(24, 72);
      const col = i % 2 === 0 ? 0xffe46b : 0x52ff9a;
      const star = this.add.circle(this.p.x, this.p.y - 12, Phaser.Math.Between(2, 5), col, 0.95).setDepth(2.35);
      this.tweens.add({
        targets: star,
        x: this.p.x + Math.cos(ang) * dist,
        y: this.p.y - 18 + Math.sin(ang) * dist - 14,
        alpha: 0,
        duration: Phaser.Math.Between(340, 580),
        ease: 'Quad.easeOut',
        onComplete: () => star.destroy()
      });
    }

    // Extra visible coin flying straight from the dish to the HUD coin counter!
    this.flyCoinToHud(this.p.x, this.p.y - 36);
  };

  const takeDish = (dish: ServedDish) => {
    if (solved || takingAnim || dish.taken) return;
    takingAnim = true;
    promptBadge.setVisible(false);

    // Turn Metro Kid to face the open food-truck window and reach up with both hands!
    backTakeSprite?.setPosition(this.p.x, this.p.y).setScale(this.p.scaleX, this.p.scaleY);
    setTurning(true);
    if (backTakeSprite && this.anims.exists('character-food-grab')) {
      backTakeSprite.play('character-food-grab', true);
    }

    // Brass service bell DING!
    this.tone(1046, 0);
    this.tone(1568, 0.04);

    if (dish.correct) {
      solved = true;
      dish.taken = true;
      for (const d of dishes) d.spot.setVisible(false);
      drawCard(dish.cardBg, 0xc9f7d6, 0x2a8f47);

      // Chef & cook jump happily in celebration!
      this.tweens.add({ targets: [chef, cook], y: '-=8', duration: 150, yoyo: true, repeat: 2, ease: 'Quad.easeOut' });

      // Lift the served dish off the window platform into Metro Kid's hands
      this.tweens.add({
        targets: dish.plateImg,
        y: 34,
        scaleX: 0.9,
        scaleY: 0.9,
        alpha: 0,
        duration: 380,
        ease: 'Quad.easeInOut',
        onComplete: () => {
          setTurning(false);
          takingAnim = false;
          // Brighten up the character + award points & coin!
          brightenCharacter();
          this.completeActivity(question.id);
          msg.setText(`${t('correctPrefix')} ${dish.message}`).setVisible(true);
          this.tone(587, 0); this.tone(880, 0.08); this.tone(1175, 0.16);
        }
      });
    } else {
      // Wrong dish: brief wobble + flash red, then turn back so player can pick the right dish
      drawCard(dish.cardBg, 0xffd0d0, 0xc93636);
      this.recordMistake(question.id, question.question, explanation);
      msg.setText(dish.message).setVisible(true);
      this.tone(180, 0);
      this.tweens.add({
        targets: dish.container,
        x: dish.x + 6,
        duration: 60,
        yoyo: true,
        repeat: 3,
        onComplete: () => {
          dish.container.x = dish.x;
          setTurning(false);
          takingAnim = false;
          this.time.delayedCall(500, () => {
            if (!solved) drawCard(dish.cardBg, 0xfff6e0, 0x182028);
          });
        }
      });
    }
  };

  const updateFoodTruck = () => {
    const actionDown = this.cityShootHeld || this.cityInteractPressed;
    const actionPressed = actionDown && !wasActionDown;
    wasActionDown = actionDown;

    if (takingAnim) {
      backTakeSprite?.setPosition(this.p.x, this.p.y).setScale(this.p.scaleX, this.p.scaleY);
      return;
    }
    if (solved) {
      promptBadge.setVisible(false);
      setTurning(false);
      return;
    }

    // Find the dish Metro Kid is standing in front of
    let nearest: ServedDish | null = null;
    let bestDist = DISH_W * 0.56;
    for (const d of dishes) {
      if (d.taken) continue;
      const dist = Math.abs(this.p.x - d.x);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = d;
      }
    }

    if (nearest) {
      this.citySuppressAttack = true;
      promptBadge.setPosition(nearest.x, counterY - 46).setVisible(true);
      const body = this.p.body as Phaser.Physics.Arcade.Body;
      const grounded = body.blocked.down || body.touching.down;
      // Turn to face the open food-truck window when standing right in front of a dish!
      if (grounded && Math.abs(body.velocity.x) < 22) {
        backTakeSprite?.setPosition(this.p.x, this.p.y).setScale(this.p.scaleX, this.p.scaleY);
        setTurning(true);
      } else {
        setTurning(false);
      }
      if (actionPressed) takeDish(nearest);
    } else {
      if (ownedBack) setTurning(false);
      if (Math.abs(this.p.x - truckX) > TRUCK_W * 0.65) {
        this.citySuppressAttack = false;
      }
      promptBadge.setVisible(false);
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateFoodTruck);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    steamEvent.remove(false);
    setTurning(false);
    this.citySuppressAttack = false;
    this.events.off(Phaser.Scenes.Events.UPDATE, updateFoodTruck);
  });
}
