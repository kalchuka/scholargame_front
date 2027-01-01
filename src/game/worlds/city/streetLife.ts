import Phaser from 'phaser';
import type { WorldScene } from '../../scenes/WorldScene';

const CAR_W = 134;
const CAR_H = 58;

type CarStyle = { key: string; body: string; dark: string; light: string; isTaxi?: boolean };
const CAR_STYLES: CarStyle[] = [
  { key: 'city-car-taxi', body: '#f5be18', dark: '#c7900a', light: '#ffe169', isTaxi: true },
  { key: 'city-car-blue', body: '#3a75b5', dark: '#234c7a', light: '#6ba4e0' },
  { key: 'city-car-red', body: '#c94338', dark: '#8c2820', light: '#e87166' }
];

type PedStyle = {
  key: string;
  coat: string;
  pants: string;
  hair: string;
  skin: string;
  bag: string;
};
const PED_STYLES: PedStyle[] = [
  { key: 'city-ped-0', coat: '#d4a15e', pants: '#3b4856', hair: '#3b2618', skin: '#f0c49b', bag: '#5c3c24' },
  { key: 'city-ped-1', coat: '#2f8a7c', pants: '#2c3642', hair: '#1d1b1a', skin: '#c88b62', bag: '#e8b638' },
  { key: 'city-ped-2', coat: '#c9564e', pants: '#3a5473', hair: '#6b3e22', skin: '#f4ceb0', bag: '#f2e8cf' },
  { key: 'city-ped-3', coat: '#526596', pants: '#464d56', hair: '#2a221d', skin: '#dfa67c', bag: '#d95d39' }
];

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ensureStreetLifeTextures(scene: WorldScene) {
  // Bake 2x high-detail side-profile parked city cars (NYC Yellow Cab, Cobalt Hatchback, Red Sedan)
  for (const car of CAR_STYLES) {
    if (scene.textures.exists(car.key)) continue;
    const tex = scene.textures.createCanvas(car.key, CAR_W * 2, CAR_H * 2);
    if (!tex) continue;
    const ctx = tex.getContext();
    ctx.scale(2, 2);

    // Asphalt shadow under parked car
    ctx.fillStyle = 'rgba(10, 14, 20, 0.34)';
    ctx.beginPath();
    ctx.ellipse(CAR_W / 2, CAR_H - 4, CAR_W * 0.46, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Optional roof NYC TAXI illuminated sign
    if (car.isTaxi) {
      ctx.fillStyle = '#fff5b8';
      roundRect(ctx, 56, 3, 22, 8, 2);
      ctx.fill();
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#1b232c';
      ctx.font = 'bold 5.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAXI', 67, 9);
    }

    // Upper cabin & windshield silhouette
    const cabinGrad = ctx.createLinearGradient(0, 10, 0, 30);
    cabinGrad.addColorStop(0, car.light);
    cabinGrad.addColorStop(1, car.body);
    ctx.fillStyle = cabinGrad;
    ctx.beginPath();
    ctx.moveTo(28, 28);
    ctx.quadraticCurveTo(38, 10, 52, 10);
    ctx.lineTo(86, 10);
    ctx.quadraticCurveTo(99, 10, 106, 28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1b232c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tinted glass side windows with sky reflection
    const winGrad = ctx.createLinearGradient(0, 13, 0, 27);
    winGrad.addColorStop(0, '#a6d2ec');
    winGrad.addColorStop(0.55, '#597f9c');
    winGrad.addColorStop(1, '#314759');
    ctx.fillStyle = winGrad;
    // Rear window
    ctx.beginPath();
    ctx.moveTo(35, 27);
    ctx.quadraticCurveTo(42, 14, 52, 14);
    ctx.lineTo(66, 14);
    ctx.lineTo(66, 27);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#1b232c';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Front window
    ctx.beginPath();
    ctx.moveTo(70, 14);
    ctx.lineTo(84, 14);
    ctx.quadraticCurveTo(94, 14, 100, 27);
    ctx.lineTo(70, 27);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Main lower car bodywork
    const bodyGrad = ctx.createLinearGradient(0, 26, 0, 46);
    bodyGrad.addColorStop(0, car.light);
    bodyGrad.addColorStop(0.35, car.body);
    bodyGrad.addColorStop(1, car.dark);
    ctx.fillStyle = bodyGrad;
    roundRect(ctx, 8, 26, CAR_W - 16, 20, 6);
    ctx.fill();
    ctx.strokeStyle = '#1b232c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Checkered NYC taxi side stripe
    if (car.isTaxi) {
      for (let cx = 24; cx < 108; cx += 8) {
        ctx.fillStyle = '#1b232c';
        ctx.fillRect(cx, 33, 4, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx + 4, 33, 4, 3);
      }
    }

    // Door seam + chrome handles + side mirror
    ctx.strokeStyle = 'rgba(20, 28, 36, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(68, 27);
    ctx.lineTo(68, 44);
    ctx.stroke();
    ctx.fillStyle = '#d4dee6';
    ctx.fillRect(54, 30, 6, 2);
    ctx.fillRect(75, 30, 6, 2);

    // Headlight (right) & taillight (left) + chrome bumpers
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(CAR_W - 14, 30, 6, 5);
    ctx.fillStyle = '#d93629';
    ctx.fillRect(8, 30, 5, 6);
    ctx.fillStyle = '#9aa8b5';
    roundRect(ctx, 6, 41, 10, 4, 1.5);
    ctx.fill();
    roundRect(ctx, CAR_W - 16, 41, 10, 4, 1.5);
    ctx.fill();

    // Front & rear tires with alloy rims
    for (const wx of [34, 100]) {
      ctx.fillStyle = '#1c232b';
      ctx.beginPath();
      ctx.arc(wx, 45, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#10151b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#b4c2ce';
      ctx.beginPath();
      ctx.arc(wx, 45, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#52606e';
      ctx.beginPath();
      ctx.arc(wx, 45, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    tex.refresh();
  }

  // Bake 4-frame walking spritesheets (48x76 per frame, 4 frames) for strolling sidewalk pedestrians
  const FW = 48;
  const FH = 76;
  for (const ped of PED_STYLES) {
    if (scene.textures.exists(ped.key)) continue;
    const tex = scene.textures.createCanvas(ped.key, FW * 4, FH);
    if (!tex) continue;
    const ctx = tex.getContext();

    const strides = [-6, 0, 6, 0];
    const bobs = [0, -1.5, 0, -1.5];

    for (let f = 0; f < 4; f++) {
      const ox = f * FW + FW / 2;
      const bob = bobs[f];
      const s = strides[f];

      // Soft sidewalk shadow
      ctx.fillStyle = 'rgba(10, 14, 20, 0.25)';
      ctx.beginPath();
      ctx.ellipse(ox, FH - 3, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Back arm swinging opposite
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox - 1, 31 + bob);
      ctx.lineTo(ox - s * 0.85, 44 + bob);
      ctx.stroke();
      ctx.strokeStyle = ped.coat;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Back leg
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(ox - 1, 47 + bob);
      ctx.lineTo(ox - s, 69);
      ctx.stroke();
      ctx.strokeStyle = ped.pants;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      // Back shoe
      ctx.fillStyle = '#2b323b';
      roundRect(ctx, ox - s - 3, 68, 8, 4, 1.5);
      ctx.fill();

      // Front leg
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(ox + 1, 47 + bob);
      ctx.lineTo(ox + s, 69);
      ctx.stroke();
      ctx.strokeStyle = ped.pants;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      // Front shoe
      ctx.fillStyle = '#3c4550';
      roundRect(ctx, ox + s - 2, 68, 8, 4, 1.5);
      ctx.fill();

      // Jacket / Coat torso
      ctx.fillStyle = ped.coat;
      roundRect(ctx, ox - 8, 26 + bob, 16, 23, 5);
      ctx.fill();
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Head & hair (facing right)
      ctx.fillStyle = ped.skin;
      ctx.beginPath();
      ctx.arc(ox + 1, 17 + bob, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // Hair cap
      ctx.fillStyle = ped.hair;
      ctx.beginPath();
      ctx.arc(ox, 15 + bob, 7.8, Math.PI * 0.92, Math.PI * 2.05);
      ctx.fill();
      // Eye
      ctx.fillStyle = '#1b232c';
      ctx.beginPath();
      ctx.arc(ox + 4.8, 16.5 + bob, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Front arm + carried tote/briefcase bag
      const handX = ox + s * 0.8;
      const handY = 44 + bob;
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(ox + 1, 31 + bob);
      ctx.lineTo(handX, handY);
      ctx.stroke();
      ctx.strokeStyle = ped.coat;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      // Briefcase / tote bag
      ctx.fillStyle = ped.bag;
      roundRect(ctx, handX - 4, handY + 1, 9, 8, 2);
      ctx.fill();
      ctx.strokeStyle = '#1b232c';
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    tex.refresh();
    // Register 4 frames manually on the canvas texture so Phaser Animations can play it
    for (let f = 0; f < 4; f++) {
      tex.add(f, 0, f * FW, 0, FW, FH);
    }
    if (!scene.anims.exists(`${ped.key}-walk`)) {
      scene.anims.create({
        key: `${ped.key}-walk`,
        frames: [0, 1, 2, 3].map(frame => ({ key: ped.key, frame })),
        frameRate: 6,
        repeat: -1
      });
    }
  }
}

export function createCityStreetLife(this: WorldScene) {
  ensureStreetLifeTextures(this);

  const worldWidth = (this.endSection + 1) * 960;
  const curbY = this.floorY - 26;     // Far curb edge behind the asphalt road
  const sidewalkY = this.floorY - 34; // Far sidewalk behind the parked cars

  // Park a few realistic cars along open curb stretches (never overlapping central activities!)
  const carCount = Math.max(2, Math.floor(this.endSection * 0.7));
  const candidateSlots: number[] = [];
  for (let i = 0; i < this.endSection; i++) {
    candidateSlots.push(i * 960 + 96);
    if (i > 0) candidateSlots.push(i * 960 + 845);
  }
  Phaser.Utils.Array.Shuffle(candidateSlots);
  const chosenCars = candidateSlots.slice(0, Math.min(carCount, candidateSlots.length));
  chosenCars.forEach((cx, idx) => {
    const style = CAR_STYLES[idx % CAR_STYLES.length];
    this.add.image(cx, curbY, style.key)
      .setOrigin(0.5, 1)
      .setDisplaySize(CAR_W * 0.88, CAR_H * 0.88)
      .setFlipX(idx % 2 === 1)
      .setDepth(0.42);
  });

  // Spawn a few friendly pedestrians strolling along the far sidewalk across Metro City
  const pedCount = Math.max(4, Math.min(8, this.endSection + 1));
  const walkers: { sprite: Phaser.GameObjects.Sprite; speed: number; dir: number; minX: number; maxX: number }[] = [];

  for (let i = 0; i < pedCount; i++) {
    const style = PED_STYLES[i % PED_STYLES.length];
    const startX = Phaser.Math.Between(140, Math.max(300, worldWidth - 180));
    const dir = i % 2 === 0 ? 1 : -1;
    const speed = Phaser.Math.FloatBetween(30, 52);
    const sprite = this.add.sprite(startX, sidewalkY + (i % 2) * 3, style.key, 0)
      .setOrigin(0.5, 1)
      .setScale(0.84)
      .setFlipX(dir < 0)
      .setDepth(0.46);
    sprite.play(`${style.key}-walk`);
    walkers.push({ sprite, speed, dir, minX: 60, maxX: worldWidth - 60 });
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
