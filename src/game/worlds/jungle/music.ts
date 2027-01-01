import type { WorldScene } from '../../scenes/WorldScene';

// Upbeat tropical jungle adventure groove: warm wooden marimba, resonant djembe/conga/bongo hand drums,
// crisp bamboo shaker, and hollow woodblock syncopation (112 BPM, 16th-note grid).
export function createJungleMusic(scene: WorldScene): {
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
  master.gain.value = scene.sound.mute ? 0 : 0.25;
  master.connect(sound.destination);

  // Reusable noise buffer for bamboo shaker & hand-drum palm slaps
  const noiseLen = Math.ceil(ctx.sampleRate * 0.14);
  const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

  const BPM = 112;
  const STEP_SEC = 60 / BPM / 4; // 16th note (~0.134s)

  // Warm woody marimba melody across 4 bars (64 16th-note steps, C major / G mixolydian adventure groove)
  const MARIMBA_LEAD: (number | null)[] = [
    // Bar 1 (C)
    523.25, null, 659.25, null, 783.99, null, 659.25, 587.33, 523.25, null, 440.00, null, 523.25, null, null, null,
    // Bar 2 (F -> G)
    587.33, null, 698.46, null, 880.00, null, 783.99, 698.46, 659.25, null, 587.33, null, 523.25, null, 587.33, null,
    // Bar 3 (Am -> F)
    659.25, null, 783.99, null, 880.00, null, 1046.50, null, 880.00, null, 783.99, 659.25, 587.33, null, null, null,
    // Bar 4 (G -> C turnaround)
    587.33, null, 659.25, null, 783.99, null, 659.25, null, 587.33, null, 493.88, null, 523.25, null, null, null
  ];

  // Lower harmonic marimba accompaniment (warm wooden thirds/fifths)
  const MARIMBA_CHORD: (number | null)[] = [
    // Bar 1
    329.63, null, null, 392.00, null, null, 329.63, null, 392.00, null, null, 329.63, null, null, 392.00, null,
    // Bar 2
    349.23, null, null, 440.00, null, null, 349.23, null, 392.00, null, null, 493.88, null, null, 392.00, null,
    // Bar 3
    329.63, null, null, 440.00, null, null, 329.63, null, 349.23, null, null, 440.00, null, null, 349.23, null,
    // Bar 4
    392.00, null, null, 493.88, null, null, 392.00, null, 329.63, null, null, 392.00, null, null, 329.63, null
  ];

  // Deep resonant marimba/kalimba bassline (64 steps)
  const BASS: (number | null)[] = [
    130.81, null, null, null, null, null, 196.00, null, 130.81, null, null, 164.81, null, null, 196.00, null,
    174.61, null, null, null, null, null, 130.81, null, 196.00, null, null, 146.83, null, null, 196.00, null,
    220.00, null, null, null, null, null, 164.81, null, 174.61, null, null, 130.81, null, null, 174.61, null,
    196.00, null, null, null, null, null, 146.83, null, 130.81, null, null, 196.00, null, null, 130.81, null
  ];

  // Organic wooden marimba hit: warm sine fundamental + brief woody 4th-harmonic mallet knock
  const playMarimba = (freq: number, at: number, vol = 0.14) => {
    const osc = ctx.createOscillator();
    const wood = ctx.createOscillator();
    const woodGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);

    // Classic marimba bar 4th harmonic (2 octaves up) decays very fast for authentic wooden mallet knock
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(freq * 4, at);
    woodGain.gain.setValueAtTime(vol * 0.28, at);
    woodGain.gain.exponentialRampToValueAtTime(0.0005, at + 0.032);

    gain.gain.setValueAtTime(0.001, at);
    gain.gain.linearRampToValueAtTime(vol, at + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.26);

    osc.connect(gain);
    wood.connect(woodGain).connect(gain);
    gain.connect(master);

    osc.start(at); wood.start(at);
    osc.stop(at + 0.29); wood.stop(at + 0.05);
  };

  // Deep djembe bass drum thump
  const playDjembeBass = (at: number, vol = 0.34) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, at);
    osc.frequency.exponentialRampToValueAtTime(60, at + 0.11);
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.19);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + 0.21);
  };

  // Tuned conga / bongo hand drum hit (open tone or high slap)
  const playBongo = (at: number, high: boolean, vol = 0.17) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const startF = high ? 355 : 210;
    const endF = high ? 255 : 150;
    osc.frequency.setValueAtTime(startF, at);
    osc.frequency.exponentialRampToValueAtTime(endF, at + 0.075);
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.12);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + 0.14);

    // Quick palm-slap skin transient
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = high ? 2200 : 1200;
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * 0.35, at);
    ng.gain.exponentialRampToValueAtTime(0.001, at + 0.025);
    src.connect(bp).connect(ng).connect(master);
    src.start(at);
    src.stop(at + 0.03);
  };

  // Crisp hollow bamboo woodblock accent
  const playWoodblock = (at: number) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(840, at);
    osc.frequency.exponentialRampToValueAtTime(780, at + 0.045);
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(0.085, at + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.055);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + 0.065);
  };

  // Light bamboo shaker on 16ths
  const playShaker = (at: number, accent: boolean) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.042 : 0.02, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.035);
    src.connect(hp).connect(g).connect(master);
    src.start(at);
    src.stop(at + 0.042);
  };

  let step = 0;
  let nextTime = 0;
  let timerId: number | null = null;
  let running = false;

  const scheduleStep = (s: number, at: number) => {
    const sub = s % 16;

    // Lively tribal jungle hand-drum pattern
    if (sub === 0 || sub === 6 || sub === 10) playDjembeBass(at, sub === 0 ? 0.34 : 0.24);
    if (sub === 3 || sub === 8 || sub === 14) playBongo(at, false, 0.16);
    if (sub === 4 || sub === 11 || sub === 12) playBongo(at, true, sub === 12 ? 0.19 : 0.14);
    if (sub === 7 || sub === 15) playWoodblock(at);
    if (sub % 2 === 0) playShaker(at, sub % 4 === 2);

    // Warm wooden marimba lead, chord & bass
    const bass = BASS[s % 64];
    if (bass) playMarimba(bass, at, 0.22);

    const chord = MARIMBA_CHORD[s % 64];
    if (chord) playMarimba(chord, at, 0.085);

    const lead = MARIMBA_LEAD[s % 64];
    if (lead) playMarimba(lead, at, 0.135);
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
    master.gain.setTargetAtTime(muted ? 0 : 0.25, ctx.currentTime, 0.04);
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
