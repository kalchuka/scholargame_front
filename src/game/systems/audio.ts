import { style } from '../ui/style';
import { t } from '../i18n';
import { createCityMusic } from '../worlds/city/music';
import type { WorldScene } from '../scenes/WorldScene';

export function createAudioControls(this: WorldScene) {
  this.soundButton = this.add.text(this.scale.width - 16, 76, '', {
    ...style(14, '#3b2412'), backgroundColor: '#fff4d6', padding: { x: 8, y: 4 }
  }).setOrigin(1, 0.5).setScrollFactor(0).setDepth(5);
  const sound = this.sound;
  if (!('context' in sound)) {
    this.soundButton.setText('Som indisponível');
    return;
  }
  this.soundButton.setInteractive({ useHandCursor: true }).on('pointerup', () => this.toggleSound());
  this.updateSoundButton();

  const carrySound = this.cache.audio.exists('bag-lift')
    ? sound.add('bag-lift', { volume: 0.3 })
    : undefined;
  this.carrySound = carrySound;

  // Stream jungle music/ambience for Emerald Jungle, or synthesize the upbeat city groove for Metro City!
  const worldAssets = this.selectedWorld.assets;
  const isCity = this.selectedWorld.id === 'city';
  const cityMusic = isCity ? createCityMusic(this) : undefined;
  this.cityMusic = cityMusic;

  if (!isCity) {
    const makeTrack = (url: string, volume: number) => {
      const el = new Audio(url);
      el.loop = true;
      el.volume = volume;
      el.muted = this.sound.mute;
      el.preload = 'auto';
      return el;
    };
    const music = makeTrack(worldAssets.forestMusic, 0.12);
    const ambience = makeTrack(worldAssets.forestAmbience, 0.06);
    this.streamedTracks = [music, ambience];
  } else {
    this.streamedTracks = [];
  }

  const startTracks = () => {
    cityMusic?.start();
    for (const track of this.streamedTracks) {
      if (track.paused) void track.play().catch(() => {});
    }
  };
  startTracks();
  const unlock = () => startTracks();
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
    cityMusic?.stop();
    this.cityMusic = undefined;
    for (const track of this.streamedTracks) {
      track.pause();
      track.src = '';
    }
    this.streamedTracks = [];
    carrySound?.destroy();
    this.carrySound = undefined;
  });
}

export function updateSoundButton(this: WorldScene, muted = this.sound.mute) {
  const shortcut = this.sys.game.device.input.touch ? '' : ' (M)';
  this.soundButton.setText(`${muted ? t('soundOff') : t('soundOn')}${shortcut}`);
}

export function toggleSound(this: WorldScene) {
  if (!('context' in this.sound)) return;
  const muted = !this.sound.mute;
  this.sound.setMute(muted);
  this.cityMusic?.setMuted(muted);
  for (const track of this.streamedTracks) track.muted = muted;
  this.updateSoundButton(muted);
}

export function tone(this: WorldScene, freq: number, at: number) {
  const sound = this.sound;
  if (!('context' in sound) || sound.mute) return;
  const ctx = sound.context;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.frequency.value = freq; g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  o.connect(g).connect(sound.destination); o.start(t); o.stop(t + 0.2);
}

export function playFootstep(this: WorldScene) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  if (this.footstepBuffers.length === 0) {
    for (let step = 0; step < 4; step++) {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.13), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      let low = 0, mid = 0;
      for (let i = 0; i < samples.length; i++) {
        const time = i / ctx.sampleRate, noise = Math.random() * 2 - 1;
        low += 0.05 * (noise - low);
        mid += 0.18 * (noise - mid);
        const envelope = Math.min(time / 0.022, 1) * Math.exp(-time * 32);
        samples[i] = envelope * (low * 0.95 + (mid - low) * 0.05);
      }
      this.footstepBuffers.push(buffer);
    }
  }
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = this.footstepBuffers[this.footstepIndex];
  this.footstepIndex = (this.footstepIndex + 1) % this.footstepBuffers.length;
  source.playbackRate.value = 0.94 + Math.random() * 0.06;
  gain.gain.value = 0.135 + Math.random() * 0.045;
  source.connect(gain).connect(sound.destination);
  source.start();
}

export function playSwordSwish(this: WorldScene) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  if (!this.swordBuffer) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.18), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.swordBuffer = buffer;
  }
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  const time = ctx.currentTime;
  source.buffer = this.swordBuffer;
  filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(700, time);
  filter.frequency.exponentialRampToValueAtTime(2500, time + 0.07);
  filter.frequency.exponentialRampToValueAtTime(1000, time + 0.18);
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(0.11, time + 0.045);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
  source.connect(filter).connect(gain).connect(sound.destination);
  source.start(time);
}

export function playWoodBreak(this: WorldScene) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  if (!this.woodBreakBuffer) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.3), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    const cracks = [0, 0.045, 0.11, 0.17, 0.22];
    let filtered = 0;
    for (let i = 0; i < samples.length; i++) {
      const time = i / ctx.sampleRate;
      const noise = Math.random() * 2 - 1;
      filtered += 0.28 * (noise - filtered);
      const envelope = cracks.reduce((sum, start, index) =>
        sum + (time >= start ? Math.exp(-(time - start) * 70) * (1 - index * 0.13) : 0), 0);
      samples[i] = (filtered * 0.8 + noise * 0.2) * envelope +
        Math.sin(time * Math.PI * 2 * 170) * Math.exp(-time * 28) * 0.35;
    }
    this.woodBreakBuffer = buffer;
  }
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = this.woodBreakBuffer;
  gain.gain.value = 0.2;
  source.connect(gain).connect(sound.destination);
  source.start();
}

export function playGateCreak(this: WorldScene) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  const time = ctx.currentTime;
  const osc = ctx.createOscillator(), lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(145, time);
  osc.frequency.exponentialRampToValueAtTime(220, time + 0.35);
  osc.frequency.exponentialRampToValueAtTime(175, time + 0.65);
  lfo.frequency.value = 26;
  lfoGain.gain.value = 18;
  lfo.connect(lfoGain).connect(osc.frequency);
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(520, time);
  filter.Q.value = 3.2;
  gain.gain.setValueAtTime(0.001, time);
  gain.gain.linearRampToValueAtTime(0.09, time + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.68);
  osc.connect(filter).connect(gain).connect(sound.destination);
  osc.start(time); lfo.start(time);
  osc.stop(time + 0.7); lfo.stop(time + 0.7);
}

export function playSkid(this: WorldScene, shush = false) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  if (!this.skidBuffer) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.22), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    this.skidBuffer = buffer;
  }
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  const time = ctx.currentTime;
  source.buffer = this.skidBuffer;
  filter.type = 'bandpass'; filter.Q.value = shush ? 0.6 : 0.9;
  filter.frequency.setValueAtTime(shush ? 3200 : 1500, time);
  if (!shush) filter.frequency.exponentialRampToValueAtTime(800, time + 0.22);
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(shush ? 0.055 : 0.07, time + 0.025);
  if (shush) gain.gain.setValueAtTime(0.055, time + 0.1);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.22);
  source.connect(filter).connect(gain).connect(sound.destination);
  source.start(time);
}

export function playJackpot(this: WorldScene) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  const now = ctx.currentTime;

  const bell = (freq: number, start: number, dur: number, vol = 0.14) => {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    overtone.frequency.setValueAtTime(freq * 2.01, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    overtone.connect(gain);
    gain.connect(sound.destination);
    osc.start(start); overtone.start(start);
    osc.stop(start + dur + 0.02); overtone.stop(start + dur + 0.02);
  };

  // Rapid arcade jackpot arpeggio + shimmering high coin clinks
  const run = [1046.5, 1318.5, 1568.0, 2093.0, 1568.0, 2093.0, 2637.0];
  run.forEach((freq, i) => {
    bell(freq, now + i * 0.055, i === run.length - 1 ? 0.55 : 0.14, i === run.length - 1 ? 0.16 : 0.12);
  });

  // Celebratory metallic coin-cascade clinks trailing underneath
  const clinks = [2793, 3136, 3520, 2960, 3951, 3520, 4186];
  clinks.forEach((freq, i) => {
    bell(freq, now + 0.12 + i * 0.065, 0.11, 0.06);
  });

  // Final rich major-chord jackpot ring-out (C6 + E6 + G6 + C7)
  for (const freq of [1046.5, 1318.5, 1568.0, 2093.0]) {
    bell(freq, now + 0.42, 0.62, 0.075);
  }
}

export function playBallBounce(this: WorldScene, intensity = 1) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  const now = ctx.currentTime;
  const vol = Math.max(0.05, Math.min(0.24, 0.17 * intensity));

  // Hollow rubber basketball thump (quick downward pitch sweep 190 Hz -> 68 Hz)
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(195, now);
  osc.frequency.exponentialRampToValueAtTime(68, now + 0.085);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain).connect(sound.destination);
  osc.start(now);
  osc.stop(now + 0.12);

  // Subtle rubber slap overtone on the asphalt
  const slap = ctx.createOscillator();
  const slapGain = ctx.createGain();
  slap.type = 'triangle';
  slap.frequency.setValueAtTime(420, now);
  slap.frequency.exponentialRampToValueAtTime(150, now + 0.025);
  slapGain.gain.setValueAtTime(vol * 0.45, now);
  slapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
  slap.connect(slapGain).connect(sound.destination);
  slap.start(now);
  slap.stop(now + 0.04);
}

// Continuous urethane-wheels-on-asphalt skateboard rolling rumble + concrete seam ka-thunk taps.
export function updateSkateRoll(this: WorldScene, speed: number, active: boolean, dt: number) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute || !active || speed < 14) {
    if (this.skateRollNode) {
      const ctx = ('context' in sound) ? sound.context : undefined;
      if (ctx) this.skateRollNode.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04);
    }
    return;
  }

  const ctx = sound.context;
  const now = ctx.currentTime;

  if (!this.skateRollNode) {
    const length = Math.ceil(ctx.sampleRate * 1.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Gritty asphalt rumble: warm low-pass + fine grit texture
      last = last * 0.72 + white * 0.28;
      data[i] = last * 0.75 + white * 0.25;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.85;
    filter.frequency.value = 320;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    source.connect(filter).connect(gain).connect(sound.destination);
    source.start(now);
    this.skateRollNode = { source, filter, gain };
  }

  const norm = Math.min(1, speed / 340);
  this.skateRollNode.filter.frequency.setTargetAtTime(250 + norm * 310, now, 0.05);
  this.skateRollNode.gain.gain.setTargetAtTime(0.02 + norm * 0.085, now, 0.04);

  // Subtle double-truck concrete seam click ("ka-thunk") every ~118px rolled
  this.skateRollDist += speed * dt * 0.001;
  if (this.skateRollDist >= 118) {
    this.skateRollDist -= 118;
    const tap = (delay: number, freq: number, vol: number) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + delay + 0.022);
      g.gain.setValueAtTime(0.001, now + delay);
      g.gain.linearRampToValueAtTime(vol, now + delay + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.028);
      osc.connect(g).connect(sound.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.032);
    };
    const tapVol = 0.025 + norm * 0.045;
    tap(0, 175, tapVol);
    tap(0.055, 195, tapVol * 0.8);
  }
}

export function stopSkateRoll(this: WorldScene) {
  if (!this.skateRollNode) return;
  try {
    this.skateRollNode.source.stop();
    this.skateRollNode.source.disconnect();
    this.skateRollNode.filter.disconnect();
    this.skateRollNode.gain.disconnect();
  } catch { /* already stopped */ }
  this.skateRollNode = undefined;
  this.skateRollDist = 0;
}

// Metallic aerosol spray-can ball-bearing rattle ("shk-shk") when picking up the spray can.
export function playCanRattle(this: WorldScene) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute) return;
  const ctx = sound.context;
  const now = ctx.currentTime;
  const clink = (delay: number, freq: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + delay);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, now + delay + 0.035);
    g.gain.setValueAtTime(0.001, now + delay);
    g.gain.linearRampToValueAtTime(0.08, now + delay + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.04);
    osc.connect(g).connect(sound.destination);
    osc.start(now + delay);
    osc.stop(now + delay + 0.045);
  };
  clink(0, 1850);
  clink(0.055, 2240);
  clink(0.11, 1960);
}

// Continuous high-frequency aerosol spray-paint hiss while holding A to paint a mural stencil.
export function updateSprayHiss(this: WorldScene, active: boolean) {
  const sound = this.sound;
  if (!('context' in sound) || sound.context.state !== 'running' || sound.mute || !active) {
    if (this.sprayHissNode) {
      const ctx = ('context' in sound) ? sound.context : undefined;
      if (ctx) this.sprayHissNode.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.035);
    }
    return;
  }

  const ctx = sound.context;
  const now = ctx.currentTime;
  if (!this.sprayHissNode) {
    const length = Math.ceil(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 5400;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    source.connect(filter).connect(gain).connect(sound.destination);
    source.start(now);
    this.sprayHissNode = { source, filter, gain };
  }

  this.sprayHissNode.gain.gain.setTargetAtTime(0.085, now, 0.03);
}

export function stopSprayHiss(this: WorldScene) {
  if (!this.sprayHissNode) return;
  try {
    this.sprayHissNode.source.stop();
    this.sprayHissNode.source.disconnect();
    this.sprayHissNode.filter.disconnect();
    this.sprayHissNode.gain.disconnect();
  } catch { /* already stopped */ }
  this.sprayHissNode = undefined;
}
