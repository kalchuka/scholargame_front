import type { WorldScene } from '../../scenes/WorldScene';

// Upbeat, sunny NYC Lo-Fi Jazz-Funk city groove synthesized cleanly via Web Audio
// (Rhodes electric piano chords, bouncy bassline, swung boom-bap drums & playful lead hook).
// Uses zero audio file weight and respects mute & scene shutdown cleanly.
export function createCityMusic(scene: WorldScene): {
  start: () => void;
  setMuted: (muted: boolean) => void;
  stop: () => void;
} {
  const sound = scene.sound;
  if (!('context' in sound)) {
    return { start: () => {}, setMuted: () => {}, stop: () => {} };
  }
  const ctx = sound.context;
  const master = ctx.createGain();
  master.gain.value = scene.sound.mute ? 0 : 0.24;
  master.connect(sound.destination);

  // Reusable noise buffer for crisp lo-fi hi-hats & snare snap
  const noiseLen = Math.ceil(ctx.sampleRate * 0.25);
  const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

  // 4-bar sunny city jazz-funk progression: Cmaj9 -> Am9 -> Dm9 -> G13 (98 BPM, 16th-note grid)
  const BPM = 98;
  const STEP_SEC = 60 / BPM / 4; // 16th note (~0.153s)
  const CHORDS = [
    [261.63, 329.63, 392.00, 493.88, 587.33], // Cmaj9
    [220.00, 261.63, 329.63, 392.00, 493.88], // Am9
    [293.66, 349.23, 440.00, 523.25, 659.25], // Dm9
    [196.00, 246.94, 349.23, 440.00, 659.25]  // G13
  ];
  // Funky walking bassline (16 steps per bar, 4 bars = 64 steps)
  const BASS: (number | null)[] = [
    // Bar 1 (C)
    130.81, null, null, 130.81, null, null, 146.83, null, 164.81, null, null, 196.00, null, 164.81, 146.83, null,
    // Bar 2 (Am)
    110.00, null, null, 110.00, null, null, 130.81, null, 146.83, null, null, 164.81, null, 146.83, 130.81, null,
    // Bar 3 (Dm)
    146.83, null, null, 146.83, null, null, 164.81, null, 174.61, null, null, 220.00, null, 196.00, 174.61, null,
    // Bar 4 (G)
    98.00,  null, null, 98.00,  null, null, 123.47, null, 146.83, null, 164.81, null, 196.00, null, 146.83, null
  ];
  // Catchy sunny electric-piano / synth melody hook across 4 bars (64 steps)
  const MELODY: (number | null)[] = [
    // Bar 1
    null, null, 659.25, null, 783.99, null, 659.25, 587.33, 523.25, null, null, null, 587.33, null, 659.25, null,
    // Bar 2
    null, null, 523.25, null, 659.25, null, 587.33, 523.25, 493.88, null, null, null, null, 440.00, 493.88, null,
    // Bar 3
    523.25, null, 587.33, null, 659.25, null, 783.99, null, 659.25, null, 587.33, null, 523.25, null, null, null,
    // Bar 4
    587.33, null, 659.25, null, 783.99, null, 880.00, null, 783.99, null, 659.25, 587.33, 523.25, null, null, null
  ];

  const playKick = (at: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(128, at);
    osc.frequency.exponentialRampToValueAtTime(42, at + 0.11);
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(0.42, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.18);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + 0.2);
  };

  const playSnare = (at: number) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(0.18, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
    src.connect(bp).connect(g).connect(master);
    src.start(at);
    src.stop(at + 0.14);

    // Warm rim-click body
    const body = ctx.createOscillator();
    const bg = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, at);
    body.frequency.exponentialRampToValueAtTime(120, at + 0.05);
    bg.gain.setValueAtTime(0.14, at);
    bg.gain.exponentialRampToValueAtTime(0.001, at + 0.06);
    body.connect(bg).connect(master);
    body.start(at);
    body.stop(at + 0.07);
  };

  const playHat = (at: number, open = false) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const g = ctx.createGain();
    const dur = open ? 0.12 : 0.04;
    g.gain.setValueAtTime(open ? 0.075 : 0.05, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(hp).connect(g).connect(master);
    src.start(at);
    src.stop(at + dur + 0.01);
  };

  const playChord = (notes: number[], at: number, dur: number, vol = 0.065) => {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1650;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    lp.connect(g).connect(master);
    for (const freq of notes) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, at);
      osc.connect(lp);
      osc.start(at);
      osc.stop(at + dur + 0.04);
    }
  };

  const playBass = (freq: number, at: number, dur = 0.24) => {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 460;
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(0.22, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    osc.connect(lp).connect(g).connect(master);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  };

  const playLead = (freq: number, at: number, dur = 0.28) => {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    overtone.type = 'triangle';
    osc.frequency.setValueAtTime(freq, at);
    overtone.frequency.setValueAtTime(freq * 2, at);
    const og = ctx.createGain();
    og.gain.value = 0.14;
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(0.11, at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    osc.connect(g);
    overtone.connect(og).connect(g);
    g.connect(master);
    osc.start(at); overtone.start(at);
    osc.stop(at + dur + 0.03); overtone.stop(at + dur + 0.03);
  };

  let step = 0;
  let nextTime = 0;
  let timerId: number | null = null;
  let running = false;

  const scheduleStep = (s: number, at: number) => {
    const bar = Math.floor(s / 16) % 4;
    const sub = s % 16;
    // Slight hip-hop swing on odd 16th notes
    const swingAt = sub % 2 === 1 ? at + STEP_SEC * 0.16 : at;

    // Boom-bap city drums
    if (sub === 0 || sub === 7 || sub === 10) playKick(swingAt);
    if (sub === 4 || sub === 12) playSnare(swingAt);
    if (sub % 2 === 0) playHat(swingAt, sub === 14);

    // Warm Rhodes chords on beat 1 and syncopated "and" of beat 3
    if (sub === 0) playChord(CHORDS[bar], swingAt, STEP_SEC * 7.5, 0.068);
    if (sub === 10) playChord(CHORDS[bar], swingAt, STEP_SEC * 5.2, 0.052);

    // Funky walking bass
    const bassFreq = BASS[s % 64];
    if (bassFreq) playBass(bassFreq, swingAt, STEP_SEC * 1.9);

    // Playful sunny lead melody
    const leadFreq = MELODY[s % 64];
    if (leadFreq) playLead(leadFreq, swingAt, STEP_SEC * 2.1);
  };

  const tick = () => {
    if (!running || ctx.state !== 'running') return;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.04;
    while (nextTime < ctx.currentTime + 0.18) {
      scheduleStep(step, nextTime);
      nextTime += STEP_SEC;
      step = (step + 1) % 64;
    }
  };

  const start = () => {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    if (running) return;
    running = true;
    nextTime = ctx.currentTime + 0.05;
    timerId = window.setInterval(tick, 60);
    tick();
  };

  const setMuted = (muted: boolean) => {
    master.gain.setTargetAtTime(muted ? 0 : 0.24, ctx.currentTime, 0.04);
  };

  const stop = () => {
    running = false;
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
    try { master.disconnect(); } catch { /* ignore */ }
  };

  return { start, setMuted, stop };
}
