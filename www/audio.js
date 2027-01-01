/* Ud Öğreniyorum: ses üretimi ve perde algılama */
window.AU = (() => {
  let ac = null, ks = null, noise = null;
  const N = 128;
  function ctx() {
    if (!ac) {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}   /* iPhone: sessiz düğmesi açıkken de çalsın */
      ac = new (window.AudioContext || window.webkitAudioContext)();
      const sr = ac.sampleRate;
      /* Karplus–Strong tel sesi: tek bir tabanda üretilir, hız oranıyla perdeye çekilir */
      const len = Math.floor(sr * 2.6);
      ks = ac.createBuffer(1, len, sr);
      const y = ks.getChannelData(0);
      let last = 0;
      for (let i = 0; i < N; i++) { last = last * 0.35 + (Math.random() * 2 - 1) * 0.65; y[i] = last; }
      for (let i = N + 1; i < len; i++) y[i] = 0.5 * (y[i - N] + y[i - N - 1]) * 0.9966;
      noise = ac.createBuffer(1, Math.floor(sr * 0.5), sr);
      const z = noise.getChannelData(0);
      for (let i = 0; i < z.length; i++) z[i] = Math.random() * 2 - 1;
    }
    if (ac.state === "suspended") ac.resume();
    return ac;
  }

  /* ---------- ud sesi ----------
     Her nota kendi frekansında, Karplus–Strong tel modeliyle üretilir (önceden hesaplanıp saklanır):
     mızrap uyarımı (üçgen + gürültü), vurma noktası tarağı (genizden gelen ud tınısı), çift tel (hafif akort farkı),
     mızrap sürtünme sesi. Sonra ud gövdesi süzgeçleri ve kısa bir oda yankısından geçer. */
  function udWave(freq, sr) {
    const len = Math.floor(sr * 1.9), out = new Float32Array(len);
    const t60 = Math.max(0.75, Math.min(2.0, 1.6 * Math.pow(147 / freq, 0.35)));     /* pes teller daha uzun tınlar */
    const S = Math.max(0.15, Math.min(0.45, 0.45 - freq / 1800));                    /* kayıp süzgeci: küçük = parlak; tizde azaltılır */
    [[-1.7, 0.55], [1.5, 0.45]].forEach(([ct, G]) => {
      const f = freq * Math.pow(2, ct / 1200), P = sr / f;
      const N = Math.max(2, Math.floor(P - S - 0.1)), d = P - N - S, C = (1 - d) / (1 + d);
      const g = Math.pow(10, -3 / (t60 * f));
      const buf = new Float32Array(N), pk = Math.max(1, Math.round(N * 0.13));
      let lp = 0;
      for (let i = 0; i < N; i++) {
        const tri = i < pk ? i / pk : (N - i) / (N - pk);
        lp += 0.5 * ((Math.random() * 2 - 1) - lp);
        buf[i] = 0.6 * tri + 0.55 * lp;
      }
      const tmp = buf.slice();
      for (let i = 0; i < N; i++) buf[i] = tmp[i] - 0.75 * tmp[(i + pk) % N];
      let mean = 0; for (let i = 0; i < N; i++) mean += buf[i]; mean /= N;
      for (let i = 0; i < N; i++) buf[i] -= mean;
      let idx = 0, px = 0, apI = 0, apO = 0;
      for (let n = 0; n < len; n++) {
        const x = buf[idx], l = g * ((1 - S) * x + S * px); px = x;
        const ap = C * l + apI - C * apO; apI = l; apO = ap;
        buf[idx] = ap; out[n] += G * x;
        idx = idx + 1 === N ? 0 : idx + 1;
      }
    });
    /* mızrap sürtünmesi: çok kısa, tiz bir gürültü */
    const cl = Math.floor(sr * 0.007); let pn = 0;
    for (let n = 0; n < cl; n++) { const r = Math.random() * 2 - 1; out[n] += 0.22 * (r - pn) * (1 - n / cl); pn = r; }
    let pk = 0; for (let n = 0; n < len; n++) pk = Math.max(pk, Math.abs(out[n]));
    const k = pk ? 0.9 / pk : 1, fade = Math.floor(sr * 0.08);
    for (let n = 0; n < len; n++) out[n] *= k * (n > len - fade ? (len - n) / fade : 1);
    return out;
  }
  const waves = new Map();
  function wave(freq) {
    const a = ctx(), key = Math.round(freq * 10);
    let b = waves.get(key);
    if (!b) {
      b = a.createBuffer(1, Math.floor(a.sampleRate * 1.9), a.sampleRate);
      b.getChannelData(0).set(udWave(key / 10, a.sampleRate));
      if (waves.size > 400) waves.delete(waves.keys().next().value);
      waves.set(key, b);
    }
    return b;
  }
  /* ud gövdesi: kase rezonansları + kısa oda yankısı */
  let bodyIn = null;
  function body() {
    if (bodyIn) return bodyIn;
    const a = ctx();
    bodyIn = a.createGain();
    const chain = [["highpass", 70, 0.7, 0], ["peaking", 105, 1.4, 6], ["peaking", 250, 1.0, 2.5], ["peaking", 1250, 0.9, 2], ["highshelf", 4500, 0.7, -6]]
      .map(([type, fr, Q, gain]) => { const f = a.createBiquadFilter(); f.type = type; f.frequency.value = fr; f.Q.value = Q; f.gain.value = gain; return f; });
    bodyIn.connect(chain[0]); chain.reduce((p, c) => (p.connect(c), c));
    const last = chain[chain.length - 1];
    last.connect(a.destination);
    const rv = a.createConvolver(), ir = a.createBuffer(2, Math.floor(a.sampleRate * 0.8), a.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (a.sampleRate * 0.13)); }
    rv.buffer = ir;
    const wet = a.createGain(); wet.gain.value = 0.16;
    last.connect(rv); rv.connect(wet); wet.connect(a.destination);
    return bodyIn;
  }
  /* course: tel numarası verilirse aynı telde çalan önceki nota susar (udda olduğu gibi) */
  const voices = {};
  /* fx (süslemeler): steps = [[sn, sent], ...] sol el ile perde değişimi (çarpma, tril);
     vib = { at, until, depth (sent), rate (Hz) } titreşim */
  function pluck(freq, when, vol = 0.32, course, fx) {
    const a = ctx(), t = Math.max(a.currentTime, when || a.currentTime) + 0.005;
    const s = a.createBufferSource(), g = a.createGain();
    s.buffer = wave(freq); g.gain.value = vol * 1.25;
    s.connect(g); g.connect(body()); s.start(t);
    const v = { t, s, f0: freq, rate: 1, lfo: [], stopped: false,
      stop(at) { const st = Math.max(at, t + 0.03); v.stopped = true; try { g.gain.setTargetAtTime(0, st, 0.012); s.stop(st + 0.12); v.lfo.forEach(o => o.stop(st + 0.12)); } catch (e) {} } };
    if (fx && fx.steps) fx.steps.forEach(([dt, c]) => s.playbackRate.setValueAtTime(Math.pow(2, c / 1200), t + dt));
    if (fx && fx.vib) addVib(v, t + fx.vib.at, t + fx.vib.until, fx.vib.depth, fx.vib.rate);
    if (course != null) { const pv = voices[course]; if (pv && pv.t < t) pv.stop(t - 0.004); voices[course] = v; }
    return v;
  }
  function addVib(v, at, until, depth = 16, rate = 5.6) {
    const a = ctx(), o = a.createOscillator(), g = a.createGain(), dep = v.rate * (Math.pow(2, depth / 1200) - 1);
    o.frequency.value = rate; g.gain.setValueAtTime(0, a.currentTime); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(dep, at + 0.25);
    o.connect(g); g.connect(v.s.playbackRate); o.start(Math.max(a.currentTime, at - 0.01)); o.stop(until + 0.3); v.lfo.push(o);
  }
  /* kaydırma (glissando): teli yeniden vurmadan, çalan sesi parmakla yeni perdeye kaydır */
  function slide(course, freq, at, dur = 0.08) {
    const v = voices[course];
    if (!v || v.stopped || at - v.t > 1.6 || at < v.t) return null;
    const r = freq / v.f0, p = v.s.playbackRate;
    p.setValueAtTime(v.rate, at); p.linearRampToValueAtTime(r, at + dur); v.rate = r;
    return v;
  }
  function vib(course, at, until, depth, rate) { const v = voices[course]; if (v && !v.stopped) addVib(v, at, until, depth, rate); }
  /* tüm telleri sustur (es / duraklatma) */
  function damp(at) { const a = ctx(), t = Math.max(a.currentTime, at || 0); Object.keys(voices).forEach(k => { voices[k].stop(t); delete voices[k]; }); }

  /* Usul vuruşları: düm (kalın), tek (ince), ke (hafif tek) */
  function drum(type, when, accent) {
    const a = ctx(), t = when || a.currentTime;
    if (type === "D") {
      const o = a.createOscillator(), g = a.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.28);
      g.gain.setValueAtTime(accent ? 1.0 : 0.85, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.55);
      const n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
      n.buffer = noise; nf.type = "lowpass"; nf.frequency.value = 900;
      ng.gain.setValueAtTime(0.35, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      n.connect(nf); nf.connect(ng); ng.connect(a.destination); n.start(t); n.stop(t + 0.08);
    } else {
      const v = type === "K" ? 0.28 : 0.55;
      const n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain();
      n.buffer = noise; nf.type = "bandpass"; nf.frequency.value = type === "K" ? 3200 : 2400; nf.Q.value = 1.2;
      ng.gain.setValueAtTime(v, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      n.connect(nf); nf.connect(ng); ng.connect(a.destination); n.start(t); n.stop(t + 0.1);
      const o = a.createOscillator(), g = a.createGain();
      o.type = "triangle"; o.frequency.value = type === "K" ? 1150 : 880;
      g.gain.setValueAtTime(v * 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.08);
    }
  }

  /* YIN perde algılama */
  function yin(buf, sr) {
    const half = buf.length >> 1, d = new Float32Array(half);
    const maxT = Math.min(half - 2, Math.floor(sr / 55)), minT = Math.floor(sr / 1100);
    for (let tau = 1; tau <= maxT + 1; tau++) {
      let s = 0;
      for (let i = 0; i < half; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
      d[tau] = s;
    }
    d[0] = 1; let run = 0;
    for (let tau = 1; tau <= maxT + 1; tau++) { run += d[tau]; d[tau] = run ? d[tau] * tau / run : 1; }
    let tau = -1;
    for (let i = minT; i <= maxT; i++) {
      if (d[i] < 0.15) { while (i + 1 <= maxT && d[i + 1] < d[i]) i++; tau = i; break; }
    }
    if (tau < 2) return null;
    const a = d[tau - 1], b = d[tau], c = d[tau + 1], den = a + c - 2 * b;
    const sh = den ? (a - c) / (2 * den) : 0;
    return { f: sr / (tau + sh), q: 1 - b };
  }

  const Detector = {
    on: false, stream: null, an: null, buf: null, timer: 0, hist: [], cb: null, err: null,
    async start(cb) {
      this.cb = cb;
      if (this.on) return true;
      try {
        const a = ctx();
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        const src = a.createMediaStreamSource(this.stream);
        this.an = a.createAnalyser(); this.an.fftSize = 4096;
        src.connect(this.an);
        this.buf = new Float32Array(this.an.fftSize);
        this.on = true; this.err = null;
        this.timer = setInterval(() => this.tick(), 55);
        return true;
      } catch (e) { this.err = e; return false; }
    },
    stop() {
      clearInterval(this.timer); this.on = false; this.hist = [];
      if (this.stream) this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    },
    tick() {
      if (!this.an) return;
      this.an.getFloatTimeDomainData(this.buf);
      let rms = 0; for (let i = 0; i < this.buf.length; i++) rms += this.buf[i] * this.buf[i];
      rms = Math.sqrt(rms / this.buf.length);
      let r = rms > 0.008 ? yin(this.buf, ac.sampleRate) : null;
      if (r && r.q < 0.8) r = null;
      if (r) { this.hist.push(r.f); if (this.hist.length > 5) this.hist.shift(); }
      else this.hist = [];
      const f = this.hist.length >= 3 ? [...this.hist].sort((x, y) => x - y)[this.hist.length >> 1] : null;
      if (this.cb) this.cb(f, rms);
    }
  };

  return { ctx, pluck, slide, vib, damp, drum, Detector, _wave: udWave };
})();
