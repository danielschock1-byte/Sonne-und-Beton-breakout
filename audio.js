/* ==========================================================
   SOUND-ENGINE – alle Klänge werden live im Browser erzeugt
   (Web Audio API, keine Audiodateien, keine Lizenzprobleme)
   ========================================================== */
const SFX = (() => {
  let ctx = null, master, dry, wet, verb, comp, ambBus, musicBus;
  let ambientOn = false, ambTimers = [], beatTimer = null, enabled = true;
  let droneNodes = [];

  function noiseBuffer(sec = 2) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function impulse(sec = 3.8, decay = 2.6) {
    const len = ctx.sampleRate * sec;
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 6;
    master = ctx.createGain(); master.gain.value = 0.85;
    dry = ctx.createGain(); wet = ctx.createGain(); wet.gain.value = 0.9;
    verb = ctx.createConvolver(); verb.buffer = impulse();
    ambBus = ctx.createGain(); ambBus.gain.value = 0.55;
    musicBus = ctx.createGain(); musicBus.gain.value = 0.5;
    ambBus.connect(dry); musicBus.connect(dry);
    dry.connect(master); verb.connect(wet); wet.connect(master);
    master.connect(comp); comp.connect(ctx.destination);
    window.__noise = noiseBuffer(3);
    // iOS: Stummschalter umgehen – stummes <audio> im Loop
    try {
      const a = document.getElementById('unlockAudio');
      if (a) { a.volume = 0.01; a.play().catch(() => {}); }
    } catch (e) {}
  }

  const t = () => ctx.currentTime;
  function out(node, rev = 0.3, bus) {
    const g = ctx.createGain(); g.gain.value = rev;
    node.connect(bus || dry); node.connect(g); g.connect(verb);
  }
  function env(g, a, peak, d, start) {
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + a);
    g.gain.exponentialRampToValueAtTime(0.0001, start + a + d);
  }
  function noise(dur, start) {
    const s = ctx.createBufferSource(); s.buffer = window.__noise;
    s.loop = true; s.start(start, Math.random() * 2); s.stop(start + dur + 0.1); return s;
  }

  /* ---------- Knarzende Tür (Stick-Slip-Synthese) ---------- */
  function creak(len = 1.8, pitch = 1) {
    if (!ctx || !enabled) return;
    const st = t() + 0.02;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(70 * pitch, st);
    o.frequency.linearRampToValueAtTime(110 * pitch, st + len * 0.4);
    o.frequency.linearRampToValueAtTime(55 * pitch, st + len);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6;
    bp.frequency.setValueAtTime(700, st);
    bp.frequency.linearRampToValueAtTime(1500, st + len * 0.5);
    bp.frequency.linearRampToValueAtTime(500, st + len);
    const g = ctx.createGain(); g.gain.value = 0;
    // Grains = Holz rutscht und haftet
    let x = st, rate = 18;
    while (x < st + len) {
      const amp = 0.25 + Math.random() * 0.35;
      g.gain.setValueAtTime(amp, x);
      g.gain.setTargetAtTime(0, x + 0.004, 0.012);
      rate = 14 + 40 * Math.abs(Math.sin((x - st) * 2.3)) + Math.random() * 10;
      x += 1 / rate;
    }
    o.connect(bp); bp.connect(g); out(g, 0.7);
    o.start(st); o.stop(st + len + 0.2);
  }

  /* ---------- Tür fällt ins Schloss ---------- */
  function slam(vol = 0.9) {
    if (!ctx || !enabled) return;
    const st = t();
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, st); o.frequency.exponentialRampToValueAtTime(38, st + 0.35);
    const g = ctx.createGain(); env(g, 0.005, vol, 0.6, st);
    o.connect(g); out(g, 1.0); o.start(st); o.stop(st + 0.8);
    const n = noise(0.3, st); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const g2 = ctx.createGain(); env(g2, 0.003, vol * 0.6, 0.25, st);
    n.connect(lp); lp.connect(g2); out(g2, 1.0);
    // Riegel-Klick
    setTimeout(() => click(0.4), 180);
  }

  function click(vol = 0.5) {
    if (!ctx || !enabled) return;
    const st = t(); const n = noise(0.05, st);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2000;
    const g = ctx.createGain(); env(g, 0.001, vol, 0.04, st);
    n.connect(hp); hp.connect(g); out(g, 0.25);
  }

  /* ---------- Schritte im hallenden Treppenhaus ---------- */
  function steps(n = 8, gap = 0.42, vol = 0.5) {
    if (!ctx || !enabled) return;
    for (let i = 0; i < n; i++) {
      const st = t() + i * gap + Math.random() * 0.04;
      const s = noise(0.12, st);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500 + Math.random() * 300;
      const g = ctx.createGain(); env(g, 0.004, vol * (0.7 + Math.random() * 0.3), 0.11, st);
      s.connect(lp); lp.connect(g); out(g, 1.6);
      const o = ctx.createOscillator(); o.frequency.value = 70;
      const g2 = ctx.createGain(); env(g2, 0.003, vol * 0.5, 0.08, st);
      o.connect(g2); out(g2, 1.4); o.start(st); o.stop(st + 0.15);
    }
  }

  /* ---------- Lichtschalter + Neonröhre ---------- */
  function lightSwitch() {
    if (!ctx || !enabled) return;
    click(0.8);
    const st = t() + 0.1;
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = 100;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 3;
    const g = ctx.createGain(); g.gain.value = 0;
    [0, 0.08, 0.13, 0.3, 0.36, 0.6].forEach((d, i) => {
      g.gain.setValueAtTime(i % 2 ? 0 : 0.06, st + d);
    });
    g.gain.setValueAtTime(0.025, st + 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, st + 3.5);
    o.connect(bp); bp.connect(g); out(g, 0.2); o.start(st); o.stop(st + 3.6);
  }

  /* ---------- UI-Klänge ---------- */
  function beep(f = 880, d = 0.06, vol = 0.18, type = 'square') {
    if (!ctx || !enabled) return;
    const st = t(); const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
    const g = ctx.createGain(); env(g, 0.002, vol, d, st);
    o.connect(g); out(g, 0.1); o.start(st); o.stop(st + d + 0.05);
  }
  function tick() { beep(1800 + Math.random() * 300, 0.02, 0.08, 'triangle'); }
  function error() {
    if (!ctx || !enabled) return;
    const st = t();
    [0, 0.18].forEach(d => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 92;
      const o2 = ctx.createOscillator(); o2.type = 'sawtooth'; o2.frequency.value = 97;
      const g = ctx.createGain(); env(g, 0.01, 0.25, 0.16, st + d);
      o.connect(g); o2.connect(g); out(g, 0.4); o.start(st + d); o2.start(st + d); o.stop(st + d + 0.3); o2.stop(st + d + 0.3);
    });
  }
  function notify() { // Handy-Nachricht
    if (!ctx || !enabled) return;
    beep(1318, 0.08, 0.12, 'sine'); setTimeout(() => beep(1760, 0.12, 0.1, 'sine'), 90);
  }

  /* ---------- Spieluhr ---------- */
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  function tine(m, st, vol = 0.12, detune = 0) {
    const f = midi(m) * (1 + detune);
    [1, 2.01, 5.4].forEach((h, i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * h;
      const g = ctx.createGain(); env(g, 0.003, vol / (i * 2 + 1), 1.4 / (i + 1), st);
      o.connect(g); out(g, 0.9, musicBus); o.start(st); o.stop(st + 1.6);
    });
  }
  function success() {
    if (!ctx || !enabled) return;
    const st = t();
    [72, 76, 79, 84, 88].forEach((m, i) => tine(m, st + i * 0.11, 0.16));
  }
  // „Stille Nacht“ (1818, gemeinfrei) – verstimmt und langsamer werdend
  const STILLE = [[67,3],[69,1],[67,2],[64,6],[67,3],[69,1],[67,2],[64,6],[74,4],[74,2],[71,6],[72,4],[72,2],[67,6],
    [69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],[69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],
    [74,4],[74,2],[77,3],[74,1],[71,2],[72,6],[76,6],[72,3],[67,1],[64,2],[67,3],[65,1],[62,2],[60,12]];
  function musicBox(bars = 999, creepy = true) {
    if (!ctx || !enabled) return;
    let st = t() + 0.1, beat = 0.27;
    STILLE.slice(0, bars).forEach(([m, d], i) => {
      tine(m + 12, st, 0.11, creepy ? (Math.random() - 0.5) * 0.025 : 0);
      st += d * beat;
      if (creepy && i > STILLE.length * 0.6) beat *= 1.035; // Spieluhr läuft aus
    });
  }

  /* ---------- Geisterflüstern ---------- */
  function whisper(dur = 2.2, vol = 0.35) {
    if (!ctx || !enabled) return;
    const st = t();
    const n = noise(dur, st);
    const g = ctx.createGain(); g.gain.value = 0;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    [ [600, 1100], [1700, 2400], [2900, 3300] ].forEach(([a, b]) => {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
      f.frequency.setValueAtTime(a, st);
      for (let x = 0; x < dur; x += 0.12) f.frequency.linearRampToValueAtTime(a + Math.random() * (b - a), st + x);
      n.connect(f); f.connect(g);
    });
    for (let x = 0; x < dur; x += 0.09) g.gain.linearRampToValueAtTime(Math.random() < 0.7 ? vol * Math.random() : 0, st + x);
    g.gain.linearRampToValueAtTime(0, st + dur);
    if (pan) { pan.pan.setValueAtTime(-0.9, st); pan.pan.linearRampToValueAtTime(0.9, st + dur); g.connect(pan); out(pan, 1.3); }
    else out(g, 1.3);
  }
  // gesprochene Geisterstimme (Sprachausgabe des Handys, falls vorhanden)
  let voiceOn = true;
  function ghostVoice(text) {
    if (!enabled || !voiceOn || !('speechSynthesis' in window)) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE'; u.pitch = 0.05; u.rate = 0.72; u.volume = 0.55;
      const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('de'));
      if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
    whisper(1.6, 0.18);
  }

  /* ---------- Jump-Scare-Stinger ---------- */
  function stinger(vol = 0.75) {
    if (!ctx || !enabled) return;
    const st = t();
    [55, 58.3, 82.4, 116.5, 155.6, 233].forEach(f => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.5, st);
      o.frequency.exponentialRampToValueAtTime(f, st + 0.5);
      const g = ctx.createGain(); env(g, 0.008, vol / 5, 1.4, st);
      o.connect(g); out(g, 0.8); o.start(st); o.stop(st + 1.6);
    });
    const n = noise(1.0, st); const g = ctx.createGain(); env(g, 0.005, vol * 0.7, 0.9, st);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1500;
    n.connect(hp); hp.connect(g); out(g, 1);
    slam(vol * 0.8);
  }
  function heartbeat(n = 6, gap = 0.85) {
    if (!ctx || !enabled) return;
    for (let i = 0; i < n; i++) [0, 0.22].forEach((o, k) => {
      const st = t() + i * gap + o; const os = ctx.createOscillator(); os.frequency.setValueAtTime(60, st);
      os.frequency.exponentialRampToValueAtTime(35, st + 0.15);
      const g = ctx.createGain(); env(g, 0.01, k ? 0.35 : 0.5, 0.18, st);
      os.connect(g); out(g, 0.15); os.start(st); os.stop(st + 0.3);
    });
  }

  /* ---------- Kirchenglocken (Mitternacht) ---------- */
  function bell(times = 3) {
    if (!ctx || !enabled) return;
    for (let k = 0; k < times; k++) {
      const st = t() + k * 2.4;
      [[1, 0.5], [2.4, 0.25], [2.98, 0.2], [4.2, 0.12], [5.4, 0.08], [0.5, 0.3]].forEach(([h, a]) => {
        const o = ctx.createOscillator(); o.frequency.value = 196 * h;
        const g = ctx.createGain(); env(g, 0.01, a * 0.5, 5, st);
        o.connect(g); out(g, 1.2); o.start(st); o.stop(st + 5.2);
      });
    }
  }
  function elevatorDing() {
    if (!ctx || !enabled) return;
    const st = t();
    [[659, 0], [523 * 0.97, 0.45]].forEach(([f, d]) => {
      const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain();
      env(g, 0.005, 0.2, 2.2, st + d); o.connect(g); out(g, 1.4); o.start(st + d); o.stop(st + d + 2.4);
    });
  }

  /* ---------- HipHop-Beat aus der Nachbarwohnung (gedämpft) ---------- */
  function startBeat(vol = 0.35, muffled = 600) {
    if (!ctx || !enabled || beatTimer) return;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = muffled;
    const g = ctx.createGain(); g.gain.value = vol; lp.connect(g); out(g, 0.5, musicBus);
    const bpm = 84, s16 = 60 / bpm / 4;
    const kick = [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0];
    const snr  = [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,1];
    const chords = [[57,60,64],[53,57,60],[50,53,57],[52,56,59]]; // Am F Dm E
    let step = 0, next = t() + 0.1;
    beatTimer = setInterval(() => {
      if (ctx.state !== 'running') return;
      if (next < t()) next = t() + 0.05;      // zurückgefallen? nicht aufholen, neu ansetzen
      let guard = 0;
      while (next < t() + 0.3 && guard++ < 8) {
        const i = step % 16, bar = Math.floor(step / 16) % 4;
        if (kick[i]) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(130, next); o.frequency.exponentialRampToValueAtTime(42, next + 0.18);
          const kg = ctx.createGain(); env(kg, 0.003, 0.9, 0.3, next); o.connect(kg); kg.connect(lp); o.start(next); o.stop(next + 0.4); }
        if (snr[i]) { const n = noise(0.2, next); const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800;
          const sg = ctx.createGain(); env(sg, 0.002, 0.6, 0.17, next); n.connect(bp); bp.connect(sg); sg.connect(lp); }
        if (i % 2 === 0) { const n = noise(0.05, next + (i % 4 === 2 ? s16 * 0.15 : 0)); const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
          const hg = ctx.createGain(); env(hg, 0.001, 0.12, 0.04, next); n.connect(hp); hp.connect(hg); hg.connect(lp); }
        if (i === 0) chords[bar].forEach(m => { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(m);
          const cg = ctx.createGain(); env(cg, 0.02, 0.09, s16 * 15, next); o.connect(cg); cg.connect(lp); o.start(next); o.stop(next + s16 * 16); });
        next += s16; step++;
      }
    }, 80);
  }
  function stopBeat() { if (beatTimer) { clearInterval(beatTimer); beatTimer = null; } }

  /* ---------- Atmosphäre: Brummen, Wind, zufällige Geräusche ---------- */
  function startAmbient(level = 1) {
    if (!ctx || !enabled || ambientOn) return;
    ambientOn = true;
    const st = t();
    // Plattenbau-Brummen
    [55, 55.6, 110.3].forEach((f, i) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140;
      const g = ctx.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(i === 2 ? 0.02 : 0.05, st + 4);
      o.connect(lp); lp.connect(g); g.connect(ambBus); o.start(); droneNodes.push(o, g);
    });
    // Wind durch kaputte Fenster
    const n = ctx.createBufferSource(); n.buffer = window.__noise; n.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 4; bp.frequency.value = 500;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 300;
    lfo.connect(lg); lg.connect(bp.frequency); lfo.start();
    const wg = ctx.createGain(); wg.gain.value = 0; wg.gain.linearRampToValueAtTime(0.12, st + 6);
    n.connect(bp); bp.connect(wg); wg.connect(ambBus); const wv = ctx.createGain(); wv.gain.value = 0.3; wg.connect(wv); wv.connect(verb);
    n.start(); droneNodes.push(n, lfo, wg);
    scheduleRandom();
  }
  const EVENTS = [
    () => steps(4 + (Math.random() * 5 | 0), 0.5, 0.18),
    () => drip(), () => drip(), () => radiator(), () => uBahn(), () => whisper(2, 0.12),
    () => creak(1.2 + Math.random(), 0.7 + Math.random() * 0.6), () => dog(),
  ];
  function scheduleRandom() {
    if (!ambientOn) return;
    const id = setTimeout(() => {
      if (!document.hidden) EVENTS[(Math.random() * EVENTS.length) | 0]();
      scheduleRandom();
    }, 7000 + Math.random() * 11000);
    ambTimers.push(id);
  }
  function stopAmbient() {
    ambientOn = false; ambTimers.forEach(clearTimeout); ambTimers = [];
    droneNodes.forEach(n => { try { n.stop ? n.stop() : (n.gain && (n.gain.value = 0)); } catch (e) {} });
    droneNodes = [];
  }
  function drip() {
    if (!ctx) return; const st = t(); const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(1400 + Math.random() * 600, st); o.frequency.exponentialRampToValueAtTime(500, st + 0.08);
    const g = ctx.createGain(); env(g, 0.002, 0.12, 0.1, st); o.connect(g); out(g, 2); o.start(st); o.stop(st + 0.2);
  }
  function radiator() {
    if (!ctx) return; for (let i = 0; i < 3 + (Math.random() * 4 | 0); i++) {
      const st = t() + i * (0.18 + Math.random() * 0.25); const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.value = 260 + Math.random() * 40; const g = ctx.createGain(); env(g, 0.001, 0.18, 0.12, st);
      o.connect(g); out(g, 1.5); o.start(st); o.stop(st + 0.2);
    }
  }
  function uBahn() { // U7 rumpelt unter der Gropiusstadt
    if (!ctx) return; const st = t(), d = 7; const n = noise(d, st);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, st); g.gain.exponentialRampToValueAtTime(0.5, st + 3);
    g.gain.exponentialRampToValueAtTime(0.0001, st + d); n.connect(lp); lp.connect(g); g.connect(ambBus);
  }
  function dog() {
    if (!ctx) return; for (let i = 0; i < 2; i++) { const st = t() + i * 0.35; const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(420, st); o.frequency.exponentialRampToValueAtTime(260, st + 0.12);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      const g = ctx.createGain(); env(g, 0.01, 0.06, 0.12, st); o.connect(lp); lp.connect(g); out(g, 3); o.start(st); o.stop(st + 0.2); }
  }
  function intensify() { if (ambBus) ambBus.gain.linearRampToValueAtTime(0.9, t() + 5); }

  return {
    init, creak, slam, click, steps, lightSwitch, beep, tick, error, notify, success, musicBox,
    whisper, ghostVoice, stinger, heartbeat, bell, elevatorDing, startBeat, stopBeat,
    startAmbient, stopAmbient, intensify, drip, radiator, uBahn,
    setEnabled(v) { enabled = v; if (!v) { stopAmbient(); stopBeat(); try { speechSynthesis.cancel(); } catch (e) {} } else startAmbient(); },
    setVoice(v) { voiceOn = v; }, get enabled() { return enabled; }
  };
})();
