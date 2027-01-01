import Phaser from 'phaser';
import type { WorldScene } from '../../scenes/WorldScene';

type PedStyle = {
  key: string;
  coat: string;
  coatLight: string;
  coatDark: string;
  shirt: string;
  pants: string;
  pantsDark: string;
  shoe: string;
  hair: string;
  hairLight: string;
  skin: string;
  skinShade: string;
  bag: string;
  bagDark: string;
  accessory: 'messenger' | 'coffee' | 'scarf' | 'backpack' | 'cap' | 'tote';
  hairStyle: 'swept' | 'ponytail' | 'wavy' | 'curly' | 'short' | 'bob';
};

const PED_STYLES: PedStyle[] = [
  {
    key: 'city-ped-0',
    coat: '#c9975b', coatLight: '#dfb37c', coatDark: '#966b38',
    shirt: '#f4f0e8', pants: '#37424f', pantsDark: '#232b34',
    shoe: '#4a3222', hair: '#382315', hairLight: '#593b25',
    skin: '#f0c39a', skinShade: '#d49d72', bag: '#6b4226', bagDark: '#472a17',
    accessory: 'messenger', hairStyle: 'swept'
  },
  {
    key: 'city-ped-1',
    coat: '#4b6b53', coatLight: '#648a6d', coatDark: '#324a38',
    shirt: '#e8e2d5', pants: '#2f4966', pantsDark: '#1f334a',
    shoe: '#d9dfe6', hair: '#1d1918', hairLight: '#3d3533',
    skin: '#c4865c', skinShade: '#9e6540', bag: '#f2e9d8', bagDark: '#c9bea8',
    accessory: 'coffee', hairStyle: 'ponytail'
  },
  {
    key: 'city-ped-2',
    coat: '#a8423f', coatLight: '#c75c58', coatDark: '#752927',
    shirt: '#f2dfba', pants: '#2c3d52', pantsDark: '#1c2838',
    shoe: '#3a2b24', hair: '#6b381e', hairLight: '#945230',
    skin: '#f4ceb0', skinShade: '#d6a988', bag: '#e8d8b7', bagDark: '#bda984',
    accessory: 'scarf', hairStyle: 'wavy'
  },
  {
    key: 'city-ped-3',
    coat: '#d69e2e', coatLight: '#ebba4f', coatDark: '#9e6e18',
    shirt: '#3f4a56', pants: '#3b5c82', pantsDark: '#263e59',
    shoe: '#b8372e', hair: '#211b18', hairLight: '#40352f',
    skin: '#9e6945', skinShade: '#7a4d2f', bag: '#34495e', bagDark: '#202e3d',
    accessory: 'backpack', hairStyle: 'curly'
  },
  {
    key: 'city-ped-4',
    coat: '#4c6d91', coatLight: '#688cb3', coatDark: '#334d69',
    shirt: '#f5f5f5', pants: '#8f7d63', pantsDark: '#695a45',
    shoe: '#2e353d', hair: '#3b2c20', hairLight: '#5c4634',
    skin: '#e0a980', skinShade: '#bf8760', bag: '#2c333b', bagDark: '#1a1f24',
    accessory: 'cap', hairStyle: 'short'
  },
  {
    key: 'city-ped-5',
    coat: '#2b5e57', coatLight: '#3d7d74', coatDark: '#1b3d38',
    shirt: '#f0d8a8', pants: '#383d45', pantsDark: '#24282e',
    shoe: '#452b22', hair: '#1f1c1c', hairLight: '#3d3737',
    skin: '#ebbf9a', skinShade: '#cc9b74', bag: '#8c4e32', bagDark: '#5e321e',
    accessory: 'tote', hairStyle: 'bob'
  }
];

const FW = 76;
const FH = 114;
const FRAMES = 6;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLimb(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number,
  x2: number, y2: number,
  width: number,
  fill: string,
  outline = '#1a1e24'
) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 2.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawShoe(ctx: CanvasRenderingContext2D, x: number, y: number, tilt: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-4, -2.5);
  ctx.lineTo(4, -2.5);
  ctx.quadraticCurveTo(9, -2.2, 9.5, 1.5);
  ctx.lineTo(-4.5, 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1a1e24';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // Crisp rubber sole edge
  ctx.fillStyle = '#e6eaee';
  ctx.fillRect(-4.2, 1.2, 13.4, 1.7);
  ctx.strokeRect(-4.2, 1.2, 13.4, 1.7);
  ctx.restore();
}

function ensureStreetLifeTextures(scene: WorldScene) {
  // Bake 2x high-DPI 6-frame anatomically articulated walking spritesheets for realistic NYC pedestrians
  for (const ped of PED_STYLES) {
    if (scene.textures.exists(ped.key)) continue;
    const tex = scene.textures.createCanvas(ped.key, FW * FRAMES * 2, FH * 2);
    if (!tex) continue;
    const ctx = tex.getContext();
    ctx.scale(2, 2);

    for (let f = 0; f < FRAMES; f++) {
      const phase = (f / FRAMES) * Math.PI * 2;
      const ox = f * FW + FW / 2;
      const bob = -Math.abs(Math.sin(phase)) * 2.2;

      const hipY = 65 + bob;
      const shoulderY = 39 + bob;

      // Ground contact shadow beneath feet
      ctx.fillStyle = 'rgba(12, 16, 22, 0.28)';
      ctx.beginPath();
      ctx.ellipse(ox, FH - 4.5, 13, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Compute natural 2-joint leg kinematics (front leg = phase, back leg = phase + PI)
      const legPose = (ph: number) => {
        const swing = Math.sin(ph);
        const lift = Math.max(0, -Math.cos(ph));
        const hipX = ox;
        const kneeX = hipX + swing * 7.5 + lift * 2.5;
        const kneeY = hipY + 19 - lift * 2.2;
        const footX = hipX + swing * 12.5 - lift * 1.5;
        const footY = Math.min(FH - 6.5, hipY + 38.5 - lift * 5.2);
        const shoeTilt = swing < -0.25 ? 0.24 : swing > 0.35 ? -0.18 : 0;
        return { hipX, kneeX, kneeY, footX, footY, shoeTilt };
      };

      const backLeg = legPose(phase + Math.PI);
      const frontLeg = legPose(phase);

      // Compute natural 2-joint arm kinematics (opposite legs)
      const armPose = (ph: number) => {
        const swing = Math.sin(ph);
        const elbowX = ox + swing * 5.5 - 1;
        const elbowY = shoulderY + 13.5;
        const handX = elbowX + swing * 6.5 + 2.2;
        const handY = elbowY + 11.5 - Math.max(0, swing) * 2.2;
        return { elbowX, elbowY, handX, handY };
      };
      const backArm = armPose(phase);
      const frontArm = armPose(phase + Math.PI);

      // Optional backpack resting behind torso
      if (ped.accessory === 'backpack') {
        ctx.fillStyle = ped.bagDark;
        roundRect(ctx, ox - 15, shoulderY + 1, 10, 22, 4);
        ctx.fill();
        ctx.fillStyle = ped.bag;
        roundRect(ctx, ox - 14, shoulderY + 2, 8.5, 19, 3.5);
        ctx.fill();
        ctx.strokeStyle = '#1a1e24';
        ctx.lineWidth = 1.5;
        roundRect(ctx, ox - 15, shoulderY + 1, 10, 22, 4);
        ctx.stroke();
        // Backpack top zip seam
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ox - 13, shoulderY + 8);
        ctx.lineTo(ox - 7, shoulderY + 8);
        ctx.stroke();
      }

      // 1. Back arm (darker shade for depth)
      drawLimb(ctx, ox + 1, shoulderY + 2, backArm.elbowX, backArm.elbowY, 5.2, ped.coatDark);
      drawLimb(ctx, backArm.elbowX, backArm.elbowY, backArm.handX, backArm.handY, 4.4, ped.coatDark);
      ctx.fillStyle = ped.skinShade;
      ctx.beginPath();
      ctx.arc(backArm.handX, backArm.handY + 1, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a1e24';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 2. Back leg (darker denim/trouser tone)
      drawLimb(ctx, backLeg.hipX - 1, hipY, backLeg.kneeX, backLeg.kneeY, 7.2, ped.pantsDark);
      drawLimb(ctx, backLeg.kneeX, backLeg.kneeY, backLeg.footX, backLeg.footY, 6.0, ped.pantsDark);
      drawShoe(ctx, backLeg.footX, backLeg.footY + 1, backLeg.shoeTilt, ped.shoe);

      // 3. Front leg
      drawLimb(ctx, frontLeg.hipX + 1, hipY, frontLeg.kneeX, frontLeg.kneeY, 7.4, ped.pants);
      drawLimb(ctx, frontLeg.kneeX, frontLeg.kneeY, frontLeg.footX, frontLeg.footY, 6.2, ped.pants);
      drawShoe(ctx, frontLeg.footX, frontLeg.footY + 1, frontLeg.shoeTilt, ped.shoe);

      // 4. Sculpted torso / jacket / trench coat with subtle daylight gradient & lapel
      const torsoGrad = ctx.createLinearGradient(ox - 9, shoulderY, ox + 10, hipY + 8);
      torsoGrad.addColorStop(0, ped.coatLight);
      torsoGrad.addColorStop(0.55, ped.coat);
      torsoGrad.addColorStop(1, ped.coatDark);
      ctx.fillStyle = torsoGrad;
      const coatLen = ped.accessory === 'messenger' || ped.accessory === 'tote' ? 35 : 29;
      ctx.beginPath();
      ctx.moveTo(ox - 8.5, shoulderY - 1);
      ctx.quadraticCurveTo(ox, shoulderY - 3, ox + 8.5, shoulderY);
      ctx.lineTo(ox + 9.5, shoulderY + coatLen);
      ctx.quadraticCurveTo(ox, shoulderY + coatLen + 2, ox - 9.5, shoulderY + coatLen - 1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1a1e24';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner shirt V-collar peek on front-right of torso
      ctx.fillStyle = ped.shirt;
      ctx.beginPath();
      ctx.moveTo(ox + 1.5, shoulderY - 1);
      ctx.lineTo(ox + 7.2, shoulderY);
      ctx.lineTo(ox + 5.2, shoulderY + 9);
      ctx.closePath();
      ctx.fill();

      // Coat lapel & subtle button line
      ctx.strokeStyle = 'rgba(20, 26, 34, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ox + 4.8, shoulderY + 9);
      ctx.lineTo(ox + 5.2, shoulderY + coatLen - 2);
      ctx.stroke();

      // Optional woven scarf around neck
      if (ped.accessory === 'scarf') {
        ctx.fillStyle = '#e8c47c';
        roundRect(ctx, ox - 6.5, shoulderY - 3.5, 14, 5.5, 2.5);
        ctx.fill();
        ctx.strokeStyle = '#1a1e24';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        // Hanging scarf tail
        ctx.fillStyle = '#d9b164';
        roundRect(ctx, ox + 2.5, shoulderY + 1, 4.5, 11, 1.5);
        ctx.fill();
        ctx.stroke();
      }

      // Optional crossbody strap for messenger bag
      if (ped.accessory === 'messenger') {
        ctx.strokeStyle = ped.bagDark;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ox + 5, shoulderY);
        ctx.lineTo(ox - 6, hipY + 3);
        ctx.stroke();
      }

      // 5. Neck & sculpted realistic profile head (facing right)
      const headY = 23.5 + bob;
      // Neck
      ctx.fillStyle = ped.skinShade;
      ctx.fillRect(ox - 2.5, headY + 7.5, 5.8, 7.5);
      // Head oval with chin & subtle nose silhouette
      const skinGrad = ctx.createLinearGradient(ox - 6, headY - 8, ox + 8, headY + 8);
      skinGrad.addColorStop(0, ped.skin);
      skinGrad.addColorStop(1, ped.skinShade);
      ctx.fillStyle = skinGrad;
      ctx.beginPath();
      ctx.ellipse(ox + 0.5, headY, 8.2, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a1e24';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Subtle nose bridge, eye, eyebrow & calm expression
      ctx.fillStyle = '#1a1e24';
      ctx.beginPath();
      ctx.ellipse(ox + 5.2, headY - 0.5, 1.15, 1.35, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = ped.hair;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(ox + 3.6, headY - 3.2);
      ctx.lineTo(ox + 6.8, headY - 3.0);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(70, 40, 28, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ox + 4.8, headY + 3.4, 2.2, 0.1, 1.1);
      ctx.stroke();

      // Sculpted layered hair styles
      ctx.fillStyle = ped.hair;
      ctx.strokeStyle = '#1a1e24';
      ctx.lineWidth = 1.4;
      if (ped.hairStyle === 'ponytail') {
        // Back ponytail swaying softly with walk
        ctx.beginPath();
        ctx.ellipse(ox - 10.5, headY + 1 + Math.sin(phase) * 1.2, 4.5, 7.5, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (ped.hairStyle === 'wavy' || ped.hairStyle === 'bob') {
        ctx.beginPath();
        ctx.moveTo(ox - 8, headY - 2);
        ctx.quadraticCurveTo(ox - 10.5, headY + 8, ped.hairStyle === 'wavy' ? ox - 7 : ox - 6, headY + (ped.hairStyle === 'wavy' ? 14 : 10));
        ctx.lineTo(ox - 2, headY + 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Crown hair cap
      ctx.beginPath();
      ctx.arc(ox - 0.3, headY - 1.5, 8.8, Math.PI * 0.85, Math.PI * 2.02);
      ctx.quadraticCurveTo(ox + 4, headY - 5, ox - 3.5, headY - 2);
      ctx.quadraticCurveTo(ox - 7, headY + 2, ox - 8.2, headY + 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Subtle hair sheen highlight
      ctx.strokeStyle = ped.hairLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(ox, headY - 3, 6.2, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();

      // Ear
      ctx.fillStyle = ped.skin;
      ctx.beginPath();
      ctx.ellipse(ox - 1.8, headY + 1, 2, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1a1e24';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Optional baseball cap
      if (ped.accessory === 'cap') {
        ctx.fillStyle = '#2c3d52';
        ctx.beginPath();
        ctx.arc(ox, headY - 3.5, 8.8, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1a1e24';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        // Cap visor bill pointing right
        ctx.fillStyle = '#1e2b3b';
        ctx.beginPath();
        ctx.ellipse(ox + 7, headY - 3.5, 6.5, 2.1, 0.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 6. Front arm + realistic held accessory (coffee cup, messenger bag, tote)
      if (ped.accessory === 'coffee') {
        // Bent forearm holding a warm NYC paper coffee cup upright
        const elbowX = ox - 1.5;
        const elbowY = shoulderY + 13;
        const handX = ox + 8.5;
        const handY = shoulderY + 12.5 + bob * 0.4;
        drawLimb(ctx, ox - 1, shoulderY + 2, elbowX, elbowY, 5.4, ped.coat);
        drawLimb(ctx, elbowX, elbowY, handX, handY, 4.6, ped.coatLight);
        // Paper coffee cup with kraft cardboard sleeve & white lid
        ctx.fillStyle = '#f7f3eb';
        ctx.beginPath();
        ctx.moveTo(handX - 2, handY - 6);
        ctx.lineTo(handX + 4.5, handY - 6);
        ctx.lineTo(handX + 3.5, handY + 4);
        ctx.lineTo(handX - 1, handY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#1a1e24';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.fillStyle = '#b88856';
        ctx.fillRect(handX - 1.3, handY - 2.5, 5.2, 4);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(handX - 2.5, handY - 7.5, 7.6, 2);
        ctx.strokeRect(handX - 2.5, handY - 7.5, 7.6, 2);
        // Hand gripping cup
        ctx.fillStyle = ped.skin;
        ctx.beginPath();
        ctx.arc(handX + 0.8, handY, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        drawLimb(ctx, ox - 1, shoulderY + 2, frontArm.elbowX, frontArm.elbowY, 5.4, ped.coat);
        drawLimb(ctx, frontArm.elbowX, frontArm.elbowY, frontArm.handX, frontArm.handY, 4.6, ped.coatLight);
        ctx.fillStyle = ped.skin;
        ctx.beginPath();
        ctx.arc(frontArm.handX, frontArm.handY + 1, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1a1e24';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (ped.accessory === 'messenger' || ped.accessory === 'tote') {
          const bx = ped.accessory === 'messenger' ? ox - 6 : frontArm.handX - 1;
          const by = ped.accessory === 'messenger' ? hipY + 2 : frontArm.handY + 4;
          const bw = ped.accessory === 'messenger' ? 14 : 12;
          const bh = ped.accessory === 'messenger' ? 12 : 13;
          ctx.fillStyle = ped.bag;
          roundRect(ctx, bx - bw / 2, by, bw, bh, 2.5);
          ctx.fill();
          ctx.strokeStyle = '#1a1e24';
          ctx.lineWidth = 1.3;
          ctx.stroke();
          // Flap / trim detail
          ctx.fillStyle = ped.bagDark;
          ctx.fillRect(bx - bw / 2 + 1, by + 1, bw - 2, 4);
        }
      }
    }

    tex.refresh();
    for (let f = 0; f < FRAMES; f++) {
      tex.add(f, 0, f * FW * 2, 0, FW * 2, FH * 2);
    }
    if (!scene.anims.exists(`${ped.key}-walk`)) {
      scene.anims.create({
        key: `${ped.key}-walk`,
        frames: Array.from({ length: FRAMES }, (_, frame) => ({ key: ped.key, frame })),
        frameRate: 8,
        repeat: -1
      });
    }
  }
}

export function createCityStreetLife(this: WorldScene) {
  ensureStreetLifeTextures(this);

  const worldWidth = (this.endSection + 1) * 960;
  const walkers: { sprite: Phaser.GameObjects.Sprite; speed: number; dir: number; minX: number; maxX: number }[] = [];

  // 1. Far brownstone storefront sidewalk pedestrians (behind the midground asphalt road & parked cars)
  const farSidewalkY = 370;
  const farCount = Math.max(5, Math.min(9, this.endSection + 2));
  for (let i = 0; i < farCount; i++) {
    const style = PED_STYLES[i % PED_STYLES.length];
    const startX = Phaser.Math.Between(120, Math.max(300, worldWidth - 160));
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = Phaser.Math.FloatBetween(22, 36);
    const sprite = this.add.sprite(startX, farSidewalkY + (i % 2) * 2, style.key, 0)
      .setOrigin(0.5, 1)
      .setScale(0.22) // 2x high-DPI canvas (228px tall -> ~50px tall on far sidewalk)
      .setFlipX(dir < 0)
      .setDepth(0.44);
    sprite.play(`${style.key}-walk`);
    walkers.push({ sprite, speed, dir, minX: 50, maxX: worldWidth - 50 });
  }

  // 2. Beginning (back/curb) edge of our foreground interlocking-tile walkway (cleanly behind the player & activities!)
  const nearEdgeY = 436;
  const nearScale = this.isMobile ? 0.39 : 0.32; // ~73px desktop / ~89px mobile, scaled naturally behind Metro Kid
  const nearCount = Math.max(4, Math.min(8, this.endSection + 1));
  for (let i = 0; i < nearCount; i++) {
    const style = PED_STYLES[(i + 2) % PED_STYLES.length];
    const startX = Phaser.Math.Between(160, Math.max(340, worldWidth - 180));
    const dir = i % 2 === 0 ? -1 : 1;
    const speed = Phaser.Math.FloatBetween(34, 52);
    const sprite = this.add.sprite(startX, nearEdgeY + (i % 2) * 3, style.key, 0)
      .setOrigin(0.5, 1)
      .setScale(nearScale)
      .setFlipX(dir < 0)
      .setDepth(0.50);
    sprite.play(`${style.key}-walk`);
    walkers.push({ sprite, speed, dir, minX: 50, maxX: worldWidth - 50 });
  }

  const updateWalkers = (_time: number, dt: number) => {
    const sec = dt * 0.001;
    for (const w of walkers) {
      w.sprite.x += w.dir * w.speed * sec;
      if (w.sprite.x >= w.maxX) { w.dir = -1; w.sprite.setFlipX(true); }
      if (w.sprite.x <= w.minX) { w.dir = 1; w.sprite.setFlipX(false); }
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateWalkers);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    this.events.off(Phaser.Scenes.Events.UPDATE, updateWalkers);
  });
}
