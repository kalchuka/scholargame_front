import Phaser from 'phaser';
import type { WorldScene } from '../../scenes/WorldScene';

const BIRD_PALETTES = [
  { key: 'jungle-bird-0', body: '#3ab7e8', wing: '#1e7fb0', belly: '#e8f8ff' }, // Turquoise bluebird
  { key: 'jungle-bird-1', body: '#f5be18', wing: '#d48d0a', belly: '#fff6c4' }, // Sunlit golden canary
  { key: 'jungle-bird-2', body: '#e85343', wing: '#b0281c', belly: '#ffd9cf' }  // Scarlet tanager
] as const;

const BUTTERFLY_PALETTES = [
  { key: 'jungle-bfly-0', wing: '#f7a623', edge: '#3b200a', dot: '#fff4c4' }, // Monarch amber
  { key: 'jungle-bfly-1', wing: '#42c8f5', edge: '#153a54', dot: '#e0f8ff' }, // Blue morpho
  { key: 'jungle-bfly-2', wing: '#ffe34d', edge: '#524008', dot: '#ffffff' }  // Sunlit brimstone
] as const;

function ensureWildlifeTextures(scene: WorldScene) {
  // 2-frame flapping forest birds (36x26 per frame, facing right)
  const bw = 36;
  const bh = 26;
  for (const bird of BIRD_PALETTES) {
    if (scene.textures.exists(bird.key)) continue;
    const tex = scene.textures.createCanvas(bird.key, bw * 2, bh);
    if (!tex) continue;
    const ctx = tex.getContext();

    for (let f = 0; f < 2; f++) {
      const ox = f * bw + 18;
      const oy = 14;
      // Tail feathers
      ctx.fillStyle = bird.wing;
      ctx.beginPath();
      ctx.moveTo(ox - 7, oy);
      ctx.lineTo(ox - 16, oy - 3);
      ctx.lineTo(ox - 14, oy + 3);
      ctx.closePath();
      ctx.fill();
      // Streamlined bird body
      ctx.fillStyle = bird.body;
      ctx.beginPath();
      ctx.ellipse(ox, oy, 9, 5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Soft belly highlight
      ctx.fillStyle = bird.belly;
      ctx.beginPath();
      ctx.ellipse(ox + 1, oy + 2, 6, 2.4, -0.1, 0, Math.PI * 2);
      ctx.fill();
      // Head, eye & tiny golden beak
      ctx.fillStyle = bird.body;
      ctx.beginPath();
      ctx.arc(ox + 8, oy - 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f5a623';
      ctx.beginPath();
      ctx.moveTo(ox + 11.5, oy - 2.8);
      ctx.lineTo(ox + 16, oy - 1.5);
      ctx.lineTo(ox + 11.5, oy - 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#182028';
      ctx.beginPath();
      ctx.arc(ox + 9.2, oy - 2.6, 0.95, 0, Math.PI * 2);
      ctx.fill();
      // Flapping wing (frame 0 = raised up, frame 1 = swept down)
      ctx.fillStyle = bird.wing;
      ctx.beginPath();
      if (f === 0) {
        ctx.moveTo(ox - 2, oy - 1);
        ctx.quadraticCurveTo(ox - 6, oy - 13, ox + 4, oy - 11);
        ctx.quadraticCurveTo(ox + 3, oy - 4, ox + 2, oy - 1);
      } else {
        ctx.moveTo(ox - 2, oy + 1);
        ctx.quadraticCurveTo(ox - 7, oy + 11, ox + 3, oy + 9);
        ctx.quadraticCurveTo(ox + 3, oy + 4, ox + 2, oy + 1);
      }
      ctx.closePath();
      ctx.fill();
    }

    tex.refresh();
    tex.add(0, 0, 0, 0, bw, bh);
    tex.add(1, 0, bw, 0, bw, bh);
    if (!scene.anims.exists(`${bird.key}-fly`)) {
      scene.anims.create({
        key: `${bird.key}-fly`,
        frames: [{ key: bird.key, frame: 0 }, { key: bird.key, frame: 1 }],
        frameRate: 8,
        repeat: -1
      });
    }
  }

  // 2-frame fluttering butterflies (24x22 per frame)
  const fw = 24;
  const fh = 22;
  for (const bf of BUTTERFLY_PALETTES) {
    if (scene.textures.exists(bf.key)) continue;
    const tex = scene.textures.createCanvas(bf.key, fw * 2, fh);
    if (!tex) continue;
    const ctx = tex.getContext();

    for (let f = 0; f < 2; f++) {
      const ox = f * fw + 12;
      const oy = 11;
      const spread = f === 0 ? 1 : 0.42;
      // Left & right upper and lower wings
      for (const side of [-1, 1]) {
        ctx.fillStyle = bf.wing;
        ctx.strokeStyle = bf.edge;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(ox + side * 5.2 * spread, oy - 2.5, 5.6 * spread, 4.4, side * -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(ox + side * 4 * spread, oy + 3, 4.2 * spread, 3.2, side * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Tiny luminous wing dot
        if (f === 0) {
          ctx.fillStyle = bf.dot;
          ctx.beginPath();
          ctx.arc(ox + side * 5.5, oy - 2.5, 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Slender dark body
      ctx.fillStyle = bf.edge;
      ctx.beginPath();
      ctx.ellipse(ox, oy + 0.5, 1.3, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    tex.refresh();
    tex.add(0, 0, 0, 0, fw, fh);
    tex.add(1, 0, fw, 0, fw, fh);
    if (!scene.anims.exists(`${bf.key}-flutter`)) {
      scene.anims.create({
        key: `${bf.key}-flutter`,
        frames: [{ key: bf.key, frame: 0 }, { key: bf.key, frame: 1 }],
        frameRate: 12,
        repeat: -1
      });
    }
  }
}

function playForestAnimalCall(scene: WorldScene) {
  const sound = scene.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  const now = ctx.currentTime;
  const call = Phaser.Math.Between(0, 3);

  if (call === 0) {
    // Cheerful forest songbird 3-note chirp trill
    const notes = [
      { delay: 0, f0: 2150, f1: 2950, dur: 0.085 },
      { delay: 0.11, f0: 2400, f1: 3250, dur: 0.08 },
      { delay: 0.22, f0: 2700, f1: 2250, dur: 0.12 }
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f0, now + n.delay);
      osc.frequency.exponentialRampToValueAtTime(n.f1, now + n.delay + n.dur);
      g.gain.setValueAtTime(0.001, now + n.delay);
      g.gain.linearRampToValueAtTime(0.055, now + n.delay + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + n.delay + n.dur);
      osc.connect(g).connect(sound.destination);
      osc.start(now + n.delay);
      osc.stop(now + n.delay + n.dur + 0.02);
    }
  } else if (call === 1) {
    // Gentle woodland cuckoo / dove two-note call
    const coo = (delay: number, freq: number, dur: number) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, now + delay + dur);
      g.gain.setValueAtTime(0.001, now + delay);
      g.gain.linearRampToValueAtTime(0.06, now + delay + 0.035);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(g).connect(sound.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };
    coo(0, 880, 0.18);
    coo(0.24, 698.46, 0.28);
  } else if (call === 2) {
    // Playful wooden tree-frog ribbit (two short resonant croaks)
    for (const delay of [0, 0.18]) {
      const osc = ctx.createOscillator();
      const bp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now + delay);
      osc.frequency.exponentialRampToValueAtTime(340, now + delay + 0.09);
      bp.type = 'bandpass';
      bp.frequency.value = 620;
      bp.Q.value = 3.2;
      g.gain.setValueAtTime(0.001, now + delay);
      g.gain.linearRampToValueAtTime(0.065, now + delay + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.11);
      osc.connect(bp).connect(g).connect(sound.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.12);
    }
  } else {
    // Distant cheerful jungle parakeet / monkey whoop
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.26);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.052, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g).connect(sound.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}

export function createJungleWildlife(this: WorldScene) {
  ensureWildlifeTextures(this);

  const worldWidth = (this.endSection + 1) * 960;

  // Colorful tropical birds soaring across the sunlit upper forest sky
  const birdCount = Math.max(5, Math.min(12, this.endSection + 2));
  const birds: {
    sprite: Phaser.GameObjects.Sprite;
    speed: number;
    dir: number;
    baseY: number;
    amp: number;
    phase: number;
  }[] = [];

  for (let i = 0; i < birdCount; i++) {
    const pal = BIRD_PALETTES[i % BIRD_PALETTES.length];
    const dir = i % 2 === 0 ? 1 : -1;
    const baseY = Phaser.Math.Between(64, 178);
    const sprite = this.add.sprite(Phaser.Math.Between(80, worldWidth - 80), baseY, pal.key, 0)
      .setScale(Phaser.Math.FloatBetween(0.75, 1.05))
      .setFlipX(dir < 0)
      .setDepth(-2);
    sprite.play(`${pal.key}-fly`);
    birds.push({
      sprite,
      speed: Phaser.Math.FloatBetween(58, 102),
      dir,
      baseY,
      amp: Phaser.Math.FloatBetween(8, 18),
      phase: Phaser.Math.FloatBetween(0, Math.PI * 2)
    });
  }

  // Luminous butterflies fluttering gently above the wildflowers and sunlit trail
  const bflyCount = Math.max(7, Math.min(16, this.endSection * 2));
  const butterflies: {
    sprite: Phaser.GameObjects.Sprite;
    anchorX: number;
    anchorY: number;
    rangeX: number;
    rangeY: number;
    speed: number;
    phase: number;
  }[] = [];

  for (let i = 0; i < bflyCount; i++) {
    const pal = BUTTERFLY_PALETTES[i % BUTTERFLY_PALETTES.length];
    const anchorX = Phaser.Math.Between(100, worldWidth - 100);
    const anchorY = Phaser.Math.Between(285, 428);
    const sprite = this.add.sprite(anchorX, anchorY, pal.key, 0)
      .setScale(Phaser.Math.FloatBetween(0.7, 0.98))
      .setDepth(0.35);
    sprite.play(`${pal.key}-flutter`);
    butterflies.push({
      sprite,
      anchorX,
      anchorY,
      rangeX: Phaser.Math.Between(36, 95),
      rangeY: Phaser.Math.Between(14, 34),
      speed: Phaser.Math.FloatBetween(0.7, 1.35),
      phase: Phaser.Math.FloatBetween(0, Math.PI * 2)
    });
  }

  // Schedule natural randomized forest animal calls every 4.5–9 seconds
  let callTimer: Phaser.Time.TimerEvent | undefined;
  const scheduleNextCall = () => {
    callTimer = this.time.delayedCall(Phaser.Math.Between(4200, 8800), () => {
      playForestAnimalCall(this);
      scheduleNextCall();
    });
  };
  scheduleNextCall();

  const updateWildlife = (time: number, dt: number) => {
    const sec = dt * 0.001;
    const tSec = time * 0.001;

    for (const b of birds) {
      b.sprite.x += b.dir * b.speed * sec;
      b.sprite.y = b.baseY + Math.sin(tSec * 2.1 + b.phase) * b.amp;
      if (b.dir > 0 && b.sprite.x > worldWidth + 60) b.sprite.x = -60;
      if (b.dir < 0 && b.sprite.x < -60) b.sprite.x = worldWidth + 60;
    }

    for (const bf of butterflies) {
      const prevX = bf.sprite.x;
      bf.sprite.x = bf.anchorX + Math.sin(tSec * bf.speed + bf.phase) * bf.rangeX;
      bf.sprite.y = bf.anchorY + Math.sin(tSec * bf.speed * 1.9 + bf.phase * 1.7) * bf.rangeY;
      bf.sprite.setFlipX(bf.sprite.x < prevX);
    }
  };

  this.events.on(Phaser.Scenes.Events.UPDATE, updateWildlife);
  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    callTimer?.remove(false);
    this.events.off(Phaser.Scenes.Events.UPDATE, updateWildlife);
  });
}
