import { style } from '../ui/style';
import { t } from '../i18n';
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

  // Stream long looping music/ambience via HTML5 <audio> instead of decoding ~120 MB of Web Audio PCM into RAM.
  const worldAssets = this.selectedWorld.assets;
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

  const startTracks = () => {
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
