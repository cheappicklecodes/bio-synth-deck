// Cyber-Analog Molecular Sonification Engine (Web Audio API)
(function () {
  const SCALES = {
    PENTATONIC: [0, 2, 4, 7, 9],
    DORIAN:     [0, 2, 3, 5, 7, 9, 10],
    LYDIAN:     [0, 2, 4, 6, 7, 9, 11],
    RAW_MASS:   null // continuous microtonal mapping
  };

  function makeSaturationCurve(amount) {
    const n = 1024;
    const curve = new Float32Array(n);
    const k = Math.max(0.1, amount * 45);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return curve;
  }

  class BioSynthEngine {
    constructor() {
      this.ctx = null;
      this.analyser = null;
      this.filter = null;
      this.driveNode = null;
      this.masterGain = null;
      this.delayNode = null;
      this.delayFeedback = null;
      this.delayWet = null;

      this.params = {
        cutoff: 2400,     // Hz
        resonance: 5.5,   // Q
        drive: 0.28,      // 0..1
        echo: 0.32,       // 0..0.75
        bpm: 128,         // 45..220
        volume: 0.65,     // 0..1
        oscMode: "SAW",   // SAW | PULSE | TRI | FM-BIO
        scale: "DORIAN"   // PENTATONIC | DORIAN | LYDIAN | RAW_MASS
      };

      this.isPlaying = false;
      this.stepIndex = 0;
      this.timerId = null;
      this.onStep = null;
      this.lastNoteInfo = { freq: 0, label: "---" };
    }

    ensureContext() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume();
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.driveNode = this.ctx.createWaveShaper();
      this.driveNode.curve = makeSaturationCurve(this.params.drive);
      this.driveNode.oversample = "2x";

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = this.params.cutoff;
      this.filter.Q.value = this.params.resonance;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.params.volume * 0.45;

      // Tape Echo loop
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.28;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.42;
      const tapeLPF = this.ctx.createBiquadFilter();
      tapeLPF.type = "lowpass";
      tapeLPF.frequency.value = 1800;
      this.delayWet = this.ctx.createGain();
      this.delayWet.gain.value = this.params.echo;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = 0.78;

      this.driveNode.connect(this.filter);
      this.filter.connect(this.masterGain);
      this.filter.connect(this.delayNode);
      this.delayNode.connect(tapeLPF);
      tapeLPF.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      tapeLPF.connect(this.delayWet);
      this.delayWet.connect(this.masterGain);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }

    setParam(key, val) {
      this.params[key] = val;
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      if (key === "cutoff" && this.filter) {
        this.filter.frequency.setTargetAtTime(val, now, 0.02);
      } else if (key === "resonance" && this.filter) {
        this.filter.Q.setTargetAtTime(val, now, 0.02);
      } else if (key === "drive" && this.driveNode) {
        this.driveNode.curve = makeSaturationCurve(val);
      } else if (key === "echo" && this.delayWet) {
        this.delayWet.gain.setTargetAtTime(val, now, 0.02);
        this.delayFeedback.gain.setTargetAtTime(Math.min(0.68, val * 0.95), now, 0.02);
      } else if (key === "volume" && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(val * 0.45, now, 0.02);
      } else if (key === "bpm" && this.isPlaying) {
        this.restartClock();
      }
    }

    quantizeFrequency(normVal, baseMidi = 48, spanSemitones = 28) {
      const clamped = Math.max(0, Math.min(1, normVal));
      if (this.params.scale === "RAW_MASS") {
        const midi = baseMidi + clamped * spanSemitones;
        return 440 * Math.pow(2, (midi - 69) / 12);
      }
      const intervals = SCALES[this.params.scale] || SCALES.DORIAN;
      const totalSteps = Math.floor((spanSemitones / 12) * intervals.length);
      const idx = Math.round(clamped * totalSteps);
      const oct = Math.floor(idx / intervals.length);
      const deg = intervals[idx % intervals.length];
      const midi = baseMidi + oct * 12 + deg;
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    triggerVoice({ freq, cutoffMod = 1, dur = 0.18, accent = 1, sub = false, fifth = false }) {
      this.ensureContext();
      const now = this.ctx.currentTime;
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(0.32 * accent, now + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      // Dynamic filter envelope sweep
      const targetCut = Math.max(120, Math.min(12000, this.params.cutoff * cutoffMod));
      this.filter.frequency.cancelScheduledValues(now);
      this.filter.frequency.setValueAtTime(Math.min(14000, targetCut * 1.85), now);
      this.filter.frequency.exponentialRampToValueAtTime(Math.max(120, targetCut * 0.65), now + dur);

      const mode = this.params.oscMode;
      const osc1 = this.ctx.createOscillator();
      osc1.frequency.setValueAtTime(freq, now);

      if (mode === "FM-BIO") {
        osc1.type = "sine";
        const modOsc = this.ctx.createOscillator();
        const modGain = this.ctx.createGain();
        modOsc.type = "triangle";
        modOsc.frequency.setValueAtTime(freq * 2.0, now);
        modGain.gain.setValueAtTime(freq * 1.4 * accent, now);
        modGain.gain.exponentialRampToValueAtTime(1, now + dur);
        modOsc.connect(modGain);
        modGain.connect(osc1.frequency);
        modOsc.start(now);
        modOsc.stop(now + dur + 0.03);
      } else {
        osc1.type = mode === "PULSE" ? "square" : mode === "TRI" ? "triangle" : "sawtooth";
        if (mode === "SAW") {
          const osc2 = this.ctx.createOscillator();
          osc2.type = "sawtooth";
          osc2.frequency.setValueAtTime(freq * 1.006, now);
          osc2.connect(env);
          osc2.start(now);
          osc2.stop(now + dur + 0.03);
        }
      }

      if (sub) {
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = "triangle";
        subOsc.frequency.setValueAtTime(freq * 0.5, now);
        subGain.gain.value = 0.45;
        subOsc.connect(subGain);
        subGain.connect(env);
        subOsc.start(now);
        subOsc.stop(now + dur + 0.03);
      }

      if (fifth) {
        const fOsc = this.ctx.createOscillator();
        const fGain = this.ctx.createGain();
        fOsc.type = "sine";
        fOsc.frequency.setValueAtTime(freq * 1.498, now);
        fGain.gain.value = 0.35;
        fOsc.connect(fGain);
        fGain.connect(env);
        fOsc.start(now);
        fOsc.stop(now + dur + 0.03);
      }

      osc1.connect(env);
      env.connect(this.driveNode);
      osc1.start(now);
      osc1.stop(now + dur + 0.03);
      this.lastNoteInfo = { freq: +freq.toFixed(1) };
    }

    sonifyResidue(res) {
      const info = window.BioChem.AA_TABLE[res.aa] || window.BioChem.AA_TABLE.A;
      // Map MW (75..277) -> pitch
      const normMw = (info.mw - 75) / 140;
      const freq = this.quantizeFrequency(normMw, 45, 30);
      // Map hydropathy (-4.5..4.5) -> filter openness (hydrophilic = brighter)
      const cutoffMod = 0.6 + ((4.5 - info.kd) / 9.0) * 1.3;
      const dur = res.ss === "H" ? 0.24 : res.ss === "E" ? 0.13 : 0.17;
      const accent = res.res === "CRO" ? 1.4 : res.ss === "E" ? 1.15 : 0.95;

      this.triggerVoice({
        freq,
        cutoffMod,
        dur,
        accent,
        sub: info.chg < 0,
        fifth: info.chg > 0 || res.res === "CRO"
      });
      this.lastNoteInfo = { freq: +freq.toFixed(1), label: `${res.res}${res.seq}` };
    }

    sonifyAtom(atom, degree = 1, hasDoubleBond = false) {
      const elInfo = window.BioChem.ELEMENTS[atom.el] || window.BioChem.ELEMENTS.C;
      const normMass = (elInfo.mass - 12) / 22;
      const posShift = Math.abs(atom.x + atom.y * 0.5) * 0.05;
      const freq = this.quantizeFrequency(Math.min(1, normMass * 0.65 + posShift), 52, 26);
      const isHetero = atom.el !== "C";
      this.triggerVoice({
        freq,
        cutoffMod: isHetero ? 1.75 : 0.9,
        dur: hasDoubleBond ? 0.26 : 0.16,
        accent: isHetero ? 1.25 : 0.9,
        sub: atom.el === "S" || atom.el === "P",
        fifth: hasDoubleBond || isHetero
      });
      this.lastNoteInfo = { freq: +freq.toFixed(1), label: `${atom.el}` };
    }

    start(getSequenceFn, onStepFn) {
      this.ensureContext();
      this.getSequenceFn = getSequenceFn;
      this.onStep = onStepFn;
      this.isPlaying = true;
      this.restartClock();
    }

    restartClock() {
      if (this.timerId) clearInterval(this.timerId);
      const stepMs = (60 / this.params.bpm / 2) * 1000; // 8th-note steps
      this.tick();
      this.timerId = setInterval(() => this.tick(), stepMs);
    }

    tick() {
      if (!this.isPlaying || !this.getSequenceFn) return;
      const seq = this.getSequenceFn();
      if (!seq || !seq.length) return;
      const idx = this.stepIndex % seq.length;
      const item = seq[idx];
      if (item.kind === "residue") {
        this.sonifyResidue(item.data);
      } else if (item.kind === "atom") {
        this.sonifyAtom(item.data, item.degree, item.hasDoubleBond);
      }
      if (this.onStep) this.onStep(idx, item, this.lastNoteInfo);
      this.stepIndex = (idx + 1) % seq.length;
    }

    stop() {
      this.isPlaying = false;
      if (this.timerId) {
        clearInterval(this.timerId);
        this.timerId = null;
      }
    }

    resetStep() {
      this.stepIndex = 0;
    }

    getWaveformData(outArr) {
      if (!this.analyser) return false;
      this.analyser.getByteTimeDomainData(outArr);
      return true;
    }
  }

  window.BioSynth = new BioSynthEngine();
})();
