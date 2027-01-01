import Phaser from 'phaser';
import type { WorldScene } from '../../scenes/WorldScene';

function hexToRgb(hex: number) {
  return { r: (hex >> 16) & 255, g: (hex >> 8) & 255, b: hex & 255 };
}

function ensureGlowTextures(scene: WorldScene, color: number) {
  const hexKey = color.toString(16).padStart(6, '0');
  const { r, g, b } = hexToRgb(color);

  const ringKey = `cue-ring-${hexKey}`;
  if (!scene.textures.exists(ringKey)) {
    const w = 180;
    const h = 64;
    const tex = scene.textures.createCanvas(ringKey, w, h);
    if (tex) {
      const ctx = tex.getContext();
      const cx = w / 2;
      const cy = h / 2;

      // Soft feathered ambient light pool projected onto the asphalt
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, h / w);
      const pool = ctx.createRadialGradient(0, 0, 8, 0, 0, w * 0.48);
      pool.addColorStop(0, `rgba(${r},${g},${b},0.42)`);
      pool.addColorStop(0.52, `rgba(${r},${g},${b},0.22)`);
      pool.addColorStop(0.74, `rgba(255,255,255,0.65)`);
      pool.addColorStop(0.82, `rgba(${r},${g},${b},0.85)`);
      pool.addColorStop(0.92, `rgba(${r},${g},${b},0.18)`);
      pool.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(0, 0, w * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      tex.refresh();
    }
  }

  const beamKey = `cue-beam-${hexKey}`;
  if (!scene.textures.exists(beamKey)) {
    const w = 140;
    const h = 72;
    const tex = scene.textures.createCanvas(beamKey, w, h);
    if (tex) {
      const ctx = tex.getContext();
      // Soft upward-fading volumetric light cylinder rising from the ground ring
      const vGrad = ctx.createLinearGradient(0, h, 0, 0);
      vGrad.addColorStop(0, `rgba(${r},${g},${b},0.34)`);
      vGrad.addColorStop(0.35, `rgba(${r},${g},${b},0.14)`);
      vGrad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = vGrad;
      ctx.beginPath();
      ctx.moveTo(16, h);
      ctx.lineTo(w - 16, h);
      ctx.lineTo(w - 4, 0);
      ctx.lineTo(4, 0);
      ctx.closePath();
      ctx.fill();

      // Feather left and right beam edges smoothly
      ctx.globalCompositeOperation = 'destination-in';
      const hGrad = ctx.createLinearGradient(0, 0, w, 0);
      hGrad.addColorStop(0, 'rgba(0,0,0,0)');
      hGrad.addColorStop(0.22, 'rgba(0,0,0,0.85)');
      hGrad.addColorStop(0.5, 'rgba(0,0,0,1)');
      hGrad.addColorStop(0.78, 'rgba(0,0,0,0.85)');
      hGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hGrad;
      ctx.fillRect(0, 0, w, h);

      tex.refresh();
    }
  }

  const bloomKey = `cue-bloom-${hexKey}`;
  if (!scene.textures.exists(bloomKey)) {
    const sz = 96;
    const tex = scene.textures.createCanvas(bloomKey, sz, sz);
    if (tex) {
      const ctx = tex.getContext();
      const grad = ctx.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
      grad.addColorStop(0, 'rgba(255,255,255,0.85)');
      grad.addColorStop(0.28, `rgba(${r},${g},${b},0.55)`);
      grad.addColorStop(0.65, `rgba(${r},${g},${b},0.16)`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, sz, sz);
      tex.refresh();
    }
  }

  return { ringKey, beamKey, bloomKey };
}

// Realistic luminous volumetric ground action ring with soft asphalt light projection & expanding ripple.
export function createActionSpot(
  scene: WorldScene,
  x: number,
  y: number,
  color = 0x38d9f5,
  radiusX = 38,
  radiusY = 11
) {
  const { ringKey, beamKey, bloomKey } = ensureGlowTextures(scene, color);
  const container = scene.add.container(x, y).setDepth(0.52);

  // Subtle dark contact rim underneath so the bright light pops even on sunlit gray asphalt
  const contrastRim = scene.add.ellipse(0, 1, radiusX * 2.15, radiusY * 2.15, 0x0a1018, 0.22);

  // Volumetric upward light shimmer
  const beam = scene.add.image(0, 2, beamKey)
    .setOrigin(0.5, 1)
    .setDisplaySize(radiusX * 2.35, 44)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.75);

  // Main feathered luminous ground ring
  const ring = scene.add.image(0, 0, ringKey)
    .setDisplaySize(radiusX * 2.45, radiusY * 2.75)
    .setBlendMode(Phaser.BlendModes.ADD);

  // Secondary expanding pulse ripple ring
  const ripple = scene.add.image(0, 0, ringKey)
    .setDisplaySize(radiusX * 2.2, radiusY * 2.45)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.7);

  container.add([contrastRim, beam, ring, ripple]);

  // Breathing shimmer on main beam & ring
  scene.tweens.add({
    targets: [beam, ring],
    alpha: { from: 0.72, to: 1 },
    scaleX: 1.05,
    duration: 1100,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
  });

  // Smooth expanding light ripple wave
  scene.tweens.add({
    targets: ripple,
    scaleX: ripple.scaleX * 1.38,
    scaleY: ripple.scaleY * 1.42,
    alpha: 0,
    duration: 1450,
    repeat: -1,
    ease: 'Quad.easeOut'
  });

  // 3 tiny luminous light motes drifting gently upward out of the glowing ring
  for (let i = 0; i < 3; i++) {
    const mx = (i - 1) * (radiusX * 0.45);
    const mote = scene.add.image(mx, -2, bloomKey)
      .setDisplaySize(10, 10)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0);
    container.add(mote);
    scene.tweens.add({
      targets: mote,
      y: { from: -2, to: -36 - i * 4 },
      alpha: { from: 0.85, to: 0 },
      delay: i * 480,
      duration: 1400,
      repeat: -1,
      ease: 'Sine.easeOut'
    });
  }

  return container;
}

// Realistic luminous bouncing downward arrow with soft additive light bloom pointing onto pickable items.
export function createPickupArrow(
  scene: WorldScene,
  x: number,
  y: number,
  color = 0xffe14d
) {
  const { bloomKey } = ensureGlowTextures(scene, color);
  const container = scene.add.container(x, y).setDepth(2.35);

  // Soft additive radial light bloom (no hard circle edge)
  const halo = scene.add.image(0, 0, bloomKey)
    .setDisplaySize(64, 64)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(0.75);

  const g = scene.add.graphics();
  const darker = Phaser.Display.Color.IntegerToColor(color).darken(22).color;
  // Subtle drop shadow
  g.fillStyle(0x0c1118, 0.32);
  g.beginPath();
  g.moveTo(-5, -11); g.lineTo(7, -11); g.lineTo(7, 1); g.lineTo(14, 1);
  g.lineTo(1, 15); g.lineTo(-12, 1); g.lineTo(-5, 1);
  g.closePath(); g.fillPath();

  // Shaded beveled arrow body
  g.fillStyle(color, 1);
  g.beginPath();
  g.moveTo(-6, -13); g.lineTo(6, -13); g.lineTo(6, -1); g.lineTo(13, -1);
  g.lineTo(0, 13); g.lineTo(-13, -1); g.lineTo(-6, -1);
  g.closePath(); g.fillPath();

  // Lower-right bevel shade for 3D depth
  g.fillStyle(darker, 0.55);
  g.beginPath();
  g.moveTo(0, -13); g.lineTo(6, -13); g.lineTo(6, -1); g.lineTo(13, -1);
  g.lineTo(0, 13);
  g.closePath(); g.fillPath();

  // Bright luminous core highlight
  g.fillStyle(0xffffff, 0.8).fillRoundedRect(-2.8, -10.5, 4.5, 10, 2);
  g.lineStyle(2, 0x1b232c);
  g.beginPath();
  g.moveTo(-6, -13); g.lineTo(6, -13); g.lineTo(6, -1); g.lineTo(13, -1);
  g.lineTo(0, 13); g.lineTo(-13, -1); g.lineTo(-6, -1);
  g.closePath(); g.strokePath();

  container.add([halo, g]);

  const baseOffset = { dy: 0 };
  let anchorY = y;
  const tween = scene.tweens.add({
    targets: baseOffset,
    dy: 9,
    duration: 540,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
    onUpdate: () => {
      container.y = anchorY + baseOffset.dy;
    }
  });
  scene.tweens.add({
    targets: halo,
    scale: 1.24,
    alpha: 0.42,
    duration: 680,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut'
  });

  return {
    container,
    setAnchor(nx: number, ny: number) {
      anchorY = ny;
      container.x = nx;
      container.y = anchorY + baseOffset.dy;
    },
    setVisible(v: boolean) {
      container.setVisible(v);
    },
    destroy() {
      tween.stop();
      container.destroy();
    }
  };
}
