import type { WorldScene } from '../../scenes/WorldScene';

// Authentic West African 12/8 polyrhythmic jungle groove:
// - Classic Agogo double iron bell timeline [0, 2, 4, 5, 7, 9, 11]
// - Expressive pitch-bending Talking Drum (Gangan/Tama) call-and-response
// - Deep Dundun & Djembe hand-drum cross-rhythms + Shekere gourd shaker
// - Resonant West African Balafon (wooden gourd xylophone) & shimmering Kora harp ostinato
// 48 steps = 4 bars of 12/8 compound triplet feel (D Major Pentatonic / Highlife joy!)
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
  master.gain.value = scene.sound.mute ? 0 : 0.27;
  master.connect(sound.destination);

  // Reusable noise buffer for shekere gourd beads & djembe palm slaps
  const noiseLen = Math.ceil(ctx.sampleRate * 0.16);
  const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) nd[i] = Math.random() * 2 - 1;

  // 12/8 compound feel: 116 dotted-quarter BPM -> each 8th-note pulse = 60 / (116 * 3) ≈ 0.172s
  const STEP_SEC = 60 / (116 * 3);

  // D Major Pentatonic / Highlife pitches
  const D3 = 146.83, E3 = 164.81, G3 = 196.00, A3 = 220.00, B3 = 246.94;
  const D4 = 293.66, E4 = 329.63, Fs4 = 369.99, G4 = 392.00, A4 = 440.00, B4 = 493.88;
  const D5 = 587.33, E5 = 659.25, Fs5 = 739.99, A5 = 880.00;

  // Joyful West African Balafon melody (48 steps = 4 bars of 12/8, call-and-response phrasing)
  const BALAFON_LEAD: (number | null)[] = [
    // Bar 1 (D - Call)
    Fs5, null, E5, D5, null, B4, A4, null, B4, D5, null, null,
    // Bar 2 (G -> A - Response)
    E5, null, Fs5, A5, null, Fs5, E5, null, D5, B4, null, A4,
    // Bar 3 (Bm -> G - Soaring lift)
    D5, null, E5, Fs5, null, E5, D5, null, B4, A4, null, null,
    // Bar 4 (A -> D - Joyful turnaround)
    B4, null, D5, E5, null, Fs5, E5, null, D5, D5, null, null
  ];

  // Shimmering interlocking Kora harp ostinato (48 steps)
  const KORA_OSTINATO: (number | null)[] = [
    // Bar 1 (D)
    D4, A4, Fs4, D5, A4, Fs4, D4, A4, B4, A4, Fs4, E4,
    // Bar 2 (G -> A)
    G4, B4, D5, G4, B4, D5, A4, E5, A4, Fs4, E4, A4,
    // Bar 3 (Bm -> G)
    B4, D5, Fs5, B4, D5, A4, G4, B4, D5, G4, B4, A4,
    // Bar 4 (A -> D)
    A4, E5, D5, A4, Fs4, E4, D4, A4, Fs4, D5, A4, Fs4
  ];

  // Deep Afrobeat / Dundun bassline (48 steps)
  const BASS: (number | null)[] = [
    D3, null, null, null, null, A3, D3, null, null, A3, null, null,
    G3, null, null, null, null, D3, A3, null, null, E3, null, null,
    B3, null, null, null, null, Fs4 * 0.5, G3, null, null, D3, null, null,
    A3, null, null, null, null, E3, D3, null, null, A3, null, null
  ];

  // Authentic Agogo double iron bell (high & low metallic bells with classic inharmonic overtone!)
  const playAgogo = (at: number, high: boolean, vol = 0.095) => {
    const base = high ? 1046 : 740;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const g = ctx.createGain();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(base, at);
    osc2.frequency.setValueAtTime(base * 2.41, at); // Authentic metallic bell partial

    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, at + 0.14);

    const g2 = ctx.createGain();
    g2.gain.value = 0.32;

    osc1.connect(g);
    osc2.connect(g2).connect(g);
    g.connect(master);

    osc1.start(at); osc2.start(at);
    osc1.stop(at + 0.16); osc2.stop(at + 0.16);
  };

  // Expressive West African Talking Drum (Gangan/Tama) with signature squeezed pitch glide!
  const playTalkingDrum = (at: number, fromHz: number, toHz: number, dur = 0.19, vol = 0.24) => {
    const osc = ctx.createOscillator();
    const body = ctx.createOscillator();
    const g = ctx.createGain();
    const bg = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(fromHz, at);
    osc.frequency.exponentialRampToValueAtTime(toHz, at + dur * 0.65);

    body.type = 'triangle';
    body.frequency.setValueAtTime(fromHz * 1.5, at);
    body.frequency.exponentialRampToValueAtTime(toHz * 1.5, at + dur * 0.65);
    bg.gain.setValueAtTime(vol * 0.28, at);
    bg.gain.exponentialRampToValueAtTime(0.001, at + 0.06);

    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);

    osc.connect(g);
    body.connect(bg).connect(g);
    g.connect(master);

    osc.start(at); body.start(at);
    osc.stop(at + dur + 0.02); body.stop(at + 0.08);
  };

  // Deep resonant Dundun / Djembe bass thump
  const playDundun = (at: number, vol = 0.36) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(126, at);
    osc.frequency.exponentialRampToValueAtTime(56, at + 0.13);
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.22);
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + 0.24);
  };

  // Crisp Djembe open tone or sharp slap
  const playDjembe = (at: number, slap: boolean, vol = 0.19) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(slap ? 390 : 225, at);
    osc.frequency.exponentialRampToValueAtTime(slap ? 245 : 155, at + 0.075);
    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, at + (slap ? 0.095 : 0.14));
    osc.connect(g).connect(master);
    osc.start(at);
    osc.stop(at + 0.15);

    // Goatskin palm transient
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = slap ? 2600 : 1150;
    bp.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * (slap ? 0.52 : 0.28), at);
    ng.gain.exponentialRampToValueAtTime(0.001, at + 0.028);
    src.connect(bp).connect(ng).connect(master);
    src.start(at);
    src.stop(at + 0.034);
  };

  // Warm West African Balafon (wooden mallet bar + subtle calabash gourd resonance)
  const playBalafon = (freq: number, at: number, vol = 0.15) => {
    const osc = ctx.createOscillator();
    const buzz = ctx.createOscillator();
    const buzzGain = ctx.createGain();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);

    // Signature balafon mirliton buzz & woody mallet knock
    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(freq * 2, at);
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.frequency.value = freq * 3;
    lp.Q.value = 2.2;
    buzzGain.gain.setValueAtTime(vol * 0.18, at);
    buzzGain.gain.exponentialRampToValueAtTime(0.0006, at + 0.055);

    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.28);

    osc.connect(g);
    buzz.connect(lp).connect(buzzGain).connect(g);
    g.connect(master);

    osc.start(at); buzz.start(at);
    osc.stop(at + 0.30); buzz.stop(at + 0.07);
  };

  // Shimmering 21-string West African Kora harp pluck
  const playKora = (freq: number, at: number, vol = 0.078) => {
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, at);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 5, at);
    lp.frequency.exponentialRampToValueAtTime(freq * 1.4, at + 0.24);

    g.gain.setValueAtTime(0.001, at);
    g.gain.linearRampToValueAtTime(vol, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0008, at + 0.29);

    osc.connect(lp).connect(g).connect(master);
    osc.start(at);
    osc.stop(at + 0.31);
  };

  // Warm Shekere beaded gourd shaker in 12/8 sway
  const playShekere = (at: number, accent: boolean) => {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = accent ? 4800 : 3600;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(accent ? 0.055 : 0.025, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + (accent ? 0.055 : 0.032));
    src.connect(bp).connect(g).connect(master);
    src.start(at);
    src.stop(at + 0.062);
  };

  let step = 0;
  let nextTime = 0;
  let timerId: number | null = null;
  let running = false;

  const scheduleStep = (s: number, at: number) => {
    const sub = s % 12; // 12/8 bar pulse
    const bar = Math.floor(s / 12);

    // 1. Classic West African 12/8 Agogo Bell Timeline: [0, 2, 4, 5, 7, 9, 11]
    if (sub === 0 || sub === 5 || sub === 9) playAgogo(at, false, 0.085);
    if (sub === 2 || sub === 4 || sub === 7 || sub === 11) playAgogo(at, true, 0.075);

    // 2. Deep Dundun & Djembe polyrhythm
    if (sub === 0 || sub === 6) playDundun(at, sub === 0 ? 0.36 : 0.28);
    if (sub === 3 || sub === 9) playDjembe(at, true, 0.17);
    if (sub === 2 || sub === 8 || sub === 10) playDjembe(at, false, 0.15);

    // 3. Talking Drum (Gangan) expressive pitch-bent call-and-response phrases!
    if (bar % 2 === 0) {
      if (sub === 4) playTalkingDrum(at, 165, 255, 0.20, 0.22);
      if (sub === 10) playTalkingDrum(at, 250, 155, 0.22, 0.23);
    } else {
      if (sub === 1) playTalkingDrum(at, 180, 275, 0.18, 0.20);
      if (sub === 7) playTalkingDrum(at, 265, 195, 0.18, 0.21);
      if (sub === 11) playTalkingDrum(at, 170, 285, 0.16, 0.22);
    }

    // 4. Shekere gourd shaker swing
    if (sub % 3 === 0) playShekere(at, true);
    else if (sub % 3 === 2) playShekere(at, false);

    // 5. Bass, shimmering Kora harp ostinato & joyful Balafon lead
    const bass = BASS[s];
    if (bass) playBalafon(bass, at, 0.22);

    const kora = KORA_OSTINATO[s];
    if (kora) playKora(kora, at, 0.072);

    const lead = BALAFON_LEAD[s];
    if (lead) playBalafon(lead, at, 0.155);
  };

  const tick = () => {
    if (!running || ctx.state !== 'running') return;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.04;
    while (nextTime < ctx.currentTime + 0.20) {
      scheduleStep(step, nextTime);
      nextTime += STEP_SEC;
      step = (step + 1) % 48;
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
    master.gain.setTargetAtTime(muted ? 0 : 0.27, ctx.currentTime, 0.04);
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
