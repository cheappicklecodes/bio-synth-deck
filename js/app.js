// Main Controller for BIO-SYNTH MK.IV
(function () {
  const { BioChem, BioSynth, CRT3DRenderer, PDB_PRESETS } = window;

  const state = {
    activeTab: "pdb",
    currentProtein: null,
    currentMol: null,
    foldMode: "MIXED",
    waveData: new Uint8Array(256)
  };

  // DOM References
  const crtCanvas = document.getElementById("crt-canvas");
  const scopeCanvas = document.getElementById("scope-canvas");
  const scopeCtx = scopeCanvas.getContext("2d");

  const hdrSpecimen = document.getElementById("hdr-specimen");
  const hdrMode = document.getElementById("hdr-mode");
  const hdrFreq = document.getElementById("hdr-freq");
  const hudTitle = document.getElementById("hud-title");
  const hudPick = document.getElementById("hud-pick");
  const hudTelemetry = document.getElementById("hud-telemetry");
  const scopeReadout = document.getElementById("scope-readout");
  const seqStrip = document.getElementById("seq-strip");

  // Initialize 3D CRT Renderer
  const renderer = new CRT3DRenderer(crtCanvas, (idx) => {
    if (renderer.mode === "protein" && state.currentProtein) {
      const res = state.currentProtein.residues[idx];
      if (!res) return;
      const info = BioChem.AA_TABLE[res.aa] || BioChem.AA_TABLE.A;
      hudPick.textContent = `LOCKED ${res.chain}:${res.seq} ${res.res} (${info.name} | KD ${info.kd})`;
      BioSynth.sonifyResidue(res);
      hdrFreq.textContent = `${BioSynth.lastNoteInfo.freq} Hz`;
    } else if (renderer.mode === "chem" && state.currentMol) {
      const atom = state.currentMol.atoms[idx];
      if (!atom) return;
      updateChemTargetLabel();
      hudPick.textContent = `TARGET ATOM #${idx + 1} (${atom.el}) // CLICK GRAFT TO MUTATE`;
      BioSynth.sonifyAtom(atom, 1, false);
      hdrFreq.textContent = `${BioSynth.lastNoteInfo.freq} Hz`;
    }
  });

  // --- HELPER: Sequence for Sonifier ---
  function getSonifierSequence() {
    if (renderer.mode === "protein" && state.currentProtein) {
      return state.currentProtein.residues.map((r) => ({ kind: "residue", data: r }));
    }
    if (renderer.mode === "chem" && state.currentMol) {
      const bonds = state.currentMol.bonds;
      return state.currentMol.atoms.map((a, idx) => {
        let deg = 0, dbl = false;
        for (const [i, j, o] of bonds) {
          if (i === idx || j === idx) { deg++; if (o === 2) dbl = true; }
        }
        return { kind: "atom", data: a, degree: deg, hasDoubleBond: dbl };
      });
    }
    return [];
  }

  function rebuildSeqStrip() {
    const seq = getSonifierSequence();
    const count = Math.min(48, Math.max(1, seq.length));
    seqStrip.innerHTML = "";
    for (let i = 0; i < count; i++) {
      const pip = document.createElement("div");
      pip.className = "seq-pip";
      seqStrip.appendChild(pip);
    }
  }

  // --- LOAD PROTEIN ---
  function loadProtein(proteinData, isSynth = false) {
    state.currentProtein = proteinData;
    renderer.setProtein(proteinData);
    const stats = BioChem.computeProteinStats(proteinData.residues);

    hdrSpecimen.textContent = `${proteinData.id} // ${proteinData.name.split(" ")[0]}`;
    hdrMode.textContent = isSynth ? "DE NOVO PEPTIDE" : "PDB BACKBONE";
    hudTitle.textContent = `${proteinData.name.toUpperCase()} (${proteinData.id})`;
    hudTelemetry.textContent = `${stats.count} AA | ${stats.mwKda} kDa | GRAVY ${stats.gravy} | α:${stats.helixPct}% β:${stats.sheetPct}%`;
    hudPick.textContent = "CLICK NODE TO LOCK // DRAG TO ORBIT";

    BioSynth.resetStep();
    rebuildSeqStrip();
  }

  // --- LOAD MOLECULE ---
  function loadMolecule(mol) {
    state.currentMol = mol;
    renderer.setMolecule(mol);
    const stats = BioChem.computeChemStats(mol);

    hdrSpecimen.textContent = `${stats.formula}`;
    hdrMode.textContent = "CHEM 3D BUILDER";
    hudTitle.textContent = `${mol.name.toUpperCase()}`;
    hudTelemetry.textContent = `${stats.formula} | ${stats.mass} g/mol | ${stats.heavyAtoms} ATOMS | ${stats.bonds} BONDS`;
    updateChemTargetLabel();
    renderChemStats(stats);

    BioSynth.resetStep();
    rebuildSeqStrip();
  }

  function updateChemTargetLabel() {
    const lbl = document.getElementById("chem-target-lbl");
    if (!state.currentMol || !state.currentMol.atoms.length) {
      lbl.textContent = "NONE";
      return;
    }
    const idx = Math.max(0, Math.min(state.currentMol.atoms.length - 1, renderer.selectedIdx));
    renderer.selectedIdx = idx;
    const atom = state.currentMol.atoms[idx];
    lbl.textContent = `#${idx + 1} (${atom.el})`;
  }

  // --- TABS ---
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".tab-pane").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const tab = btn.dataset.tab;
      state.activeTab = tab;
      document.getElementById(`tab-${tab}`).classList.add("active");

      if (tab === "pdb" && state.currentProtein) {
        loadProtein(state.currentProtein, false);
      } else if (tab === "peptide") {
        synthesizePeptide();
      } else if (tab === "chem") {
        if (!state.currentMol) loadMolecule(BioChem.cloneMolecule("LUCIFERIN"));
        else loadMolecule(state.currentMol);
      }
    });
  });

  // --- CRT TOOLBAR ---
  document.querySelectorAll("#phosphor-btns .hw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#phosphor-btns .hw-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const ph = btn.dataset.phosphor;
      renderer.phosphor = ph;
      document.body.className = `phosphor-${ph}`;
    });
  });

  document.querySelectorAll("#colormode-btns .hw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#colormode-btns .hw-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderer.colorMode = btn.dataset.cm;
    });
  });

  const btnSpin = document.getElementById("btn-spin");
  btnSpin.addEventListener("click", () => {
    renderer.autoSpin = !renderer.autoSpin;
    btnSpin.classList.toggle("active", renderer.autoSpin);
  });

  document.getElementById("btn-reset-cam").addEventListener("click", () => {
    renderer.yaw = 0.55;
    renderer.pitch = 0.25;
    renderer.autoFitZoom();
  });

  // --- TAB 1: PDB ARCHIVE ---
  const pdbListEl = document.getElementById("pdb-list");
  const hotspotListEl = document.getElementById("hotspot-list");
  const pdbDescBox = document.getElementById("pdb-desc-box");

  function renderHotspots(preset) {
    hotspotListEl.innerHTML = "";
    if (!preset.hotspots || !preset.hotspots.length) {
      hotspotListEl.innerHTML = `<div class="micro-note">No predefined hotspot masks for this cartridge. Click residues directly on the CRT!</div>`;
      return;
    }
    preset.hotspots.forEach((hs) => {
      const btn = document.createElement("button");
      btn.className = "card-btn";
      btn.innerHTML = `<div class="title">${hs.label}</div><div class="meta">${hs.desc}</div>`;
      btn.addEventListener("click", () => {
        const already = btn.classList.contains("active");
        document.querySelectorAll("#hotspot-list .card-btn").forEach((b) => b.classList.remove("active"));
        renderer.hotspotSeqs.clear();
        if (!already) {
          btn.classList.add("active");
          hs.seqs.forEach((s) => renderer.hotspotSeqs.add(s));
          const firstIdx = preset.residues.findIndex((r) => r.seq === hs.seqs[0]);
          if (firstIdx >= 0) {
            renderer.selectedIdx = firstIdx;
            BioSynth.sonifyResidue(preset.residues[firstIdx]);
          }
        }
      });
      hotspotListEl.appendChild(btn);
    });
  }

  function selectPdbPreset(preset, activeBtn) {
    document.querySelectorAll("#pdb-list .card-btn").forEach((b) => b.classList.remove("active"));
    if (activeBtn) activeBtn.classList.add("active");
    loadProtein(preset, false);
    renderHotspots(preset);
    pdbDescBox.textContent = `${preset.title} — ${preset.method} (${preset.resolution} Å).`;
  }

  PDB_PRESETS.forEach((preset, idx) => {
    const btn = document.createElement("button");
    btn.className = "card-btn" + (idx === 0 ? " active" : "");
    btn.innerHTML = `
      <div class="title">${preset.id} // ${preset.name}</div>
      <div class="meta">${preset.residues.length} residues | ${preset.resolution} Å | ${preset.ligandAtoms.length} ligand atoms</div>
    `;
    btn.addEventListener("click", () => selectPdbPreset(preset, btn));
    pdbListEl.appendChild(btn);
  });

  // File upload + drag & drop
  function handleUploadedFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = BioChem.parseStructureFile(String(reader.result || ""), file.name);
      if (!parsed.residues.length) {
        hudPick.textContent = "PARSE ERROR: NO CA BACKBONE ATOMS FOUND";
        return;
      }
      document.querySelectorAll("#pdb-list .card-btn").forEach((b) => b.classList.remove("active"));
      loadProtein(parsed, false);
      renderHotspots(parsed);
      pdbDescBox.textContent = `Mounted local cartridge: ${file.name} (${parsed.residues.length} residues).`;
    };
    reader.readAsText(file);
  }

  document.getElementById("pdb-file-input").addEventListener("change", (e) => {
    handleUploadedFile(e.target.files[0]);
  });

  const dropzone = document.getElementById("crt-dropzone");
  dropzone.addEventListener("dragover", (e) => {
    e.preventDefault();
    dropzone.classList.add("drag-over");
  });
  dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag-over"));
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("drag-over");
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleUploadedFile(e.dataTransfer.files[0]);
    }
  });

  // --- TAB 2: PEPTIDE FORGE ---
  const peptideInput = document.getElementById("peptide-input");
  const peptideStatsEl = document.getElementById("peptide-stats");
  peptideInput.value = BioChem.PEPTIDE_PRESETS[0].seq;

  function renderPeptideStats(stats) {
    peptideStatsEl.innerHTML = `
      <div class="stat-box"><div class="k">LENGTH</div><div class="v">${stats.count} aa</div></div>
      <div class="stat-box"><div class="k">MASS</div><div class="v">${stats.mwKda} kDa</div></div>
      <div class="stat-box"><div class="k">GRAVY</div><div class="v">${stats.gravy}</div></div>
      <div class="stat-box"><div class="k">NET CHG</div><div class="v">${stats.netCharge > 0 ? "+" : ""}${stats.netCharge}</div></div>
      <div class="stat-box"><div class="k">α-HELIX</div><div class="v">${stats.helixPct}%</div></div>
      <div class="stat-box"><div class="k">β-SHEET</div><div class="v">${stats.sheetPct}%</div></div>
    `;
  }

  function synthesizePeptide() {
    const prot = BioChem.foldPeptide(peptideInput.value, state.foldMode);
    loadProtein(prot, true);
    renderPeptideStats(BioChem.computeProteinStats(prot.residues));
  }

  document.querySelectorAll("#fold-btns .hw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#fold-btns .hw-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.foldMode = btn.dataset.fold;
      synthesizePeptide();
    });
  });

  document.getElementById("btn-fold-peptide").addEventListener("click", synthesizePeptide);
  document.getElementById("btn-rand-peptide").addEventListener("click", () => {
    const aas = "ARNDCQEGHILKMFPSTWYV";
    let seq = "";
    for (let i = 0; i < 24; i++) seq += aas[Math.floor(Math.random() * aas.length)];
    peptideInput.value = seq;
    synthesizePeptide();
  });

  const pepPresetGrid = document.getElementById("peptide-preset-grid");
  BioChem.PEPTIDE_PRESETS.forEach((p) => {
    const btn = document.createElement("button");
    btn.className = "hw-btn";
    btn.textContent = p.name;
    btn.addEventListener("click", () => {
      peptideInput.value = p.seq;
      state.foldMode = p.foldMode;
      document.querySelectorAll("#fold-btns .hw-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.fold === p.foldMode);
      });
      synthesizePeptide();
    });
    pepPresetGrid.appendChild(btn);
  });

  const aaPad = document.getElementById("aa-pad");
  "ARNDCQEGHILKMFPSTWYV".split("").forEach((aa) => {
    const key = document.createElement("button");
    key.className = "aa-key";
    key.title = BioChem.AA_TABLE[aa].name;
    key.textContent = aa;
    key.addEventListener("click", () => {
      peptideInput.value = (peptideInput.value + aa).slice(0, 160);
      synthesizePeptide();
      const prot = state.currentProtein;
      if (prot && prot.residues.length) {
        BioSynth.sonifyResidue(prot.residues[prot.residues.length - 1]);
      }
    });
    aaPad.appendChild(key);
  });

  // --- TAB 3: CHEM BUILDER ---
  const chemPresetGrid = document.getElementById("chem-preset-grid");
  const chemStatsEl = document.getElementById("chem-stats");

  function renderChemStats(stats) {
    chemStatsEl.innerHTML = `
      <div class="stat-box"><div class="k">FORMULA</div><div class="v">${stats.formula}</div></div>
      <div class="stat-box"><div class="k">MOL MASS</div><div class="v">${stats.mass}</div></div>
      <div class="stat-box"><div class="k">HEAVY ATOMS</div><div class="v">${stats.heavyAtoms}</div></div>
      <div class="stat-box"><div class="k">BONDS</div><div class="v">${stats.bonds}</div></div>
      <div class="stat-box"><div class="k">H-DONORS</div><div class="v">${stats.hbd}</div></div>
      <div class="stat-box"><div class="k">H-ACCEPT</div><div class="v">${stats.hba}</div></div>
    `;
  }

  Object.keys(BioChem.CHEM_PRESETS).forEach((key) => {
    const p = BioChem.CHEM_PRESETS[key];
    const btn = document.createElement("button");
    btn.className = "hw-btn";
    btn.textContent = `${key} (${p.formulaHint})`;
    btn.addEventListener("click", () => {
      renderer.selectedIdx = 0;
      loadMolecule(BioChem.cloneMolecule(key));
    });
    chemPresetGrid.appendChild(btn);
  });

  document.getElementById("btn-prev-atom").addEventListener("click", () => {
    if (!state.currentMol) return;
    const n = state.currentMol.atoms.length;
    renderer.selectedIdx = (renderer.selectedIdx - 1 + n) % n;
    updateChemTargetLabel();
  });

  document.getElementById("btn-next-atom").addEventListener("click", () => {
    if (!state.currentMol) return;
    const n = state.currentMol.atoms.length;
    renderer.selectedIdx = (renderer.selectedIdx + 1) % n;
    updateChemTargetLabel();
  });

  document.getElementById("btn-del-atom").addEventListener("click", () => {
    if (!state.currentMol) return;
    BioChem.deleteAtom(state.currentMol, renderer.selectedIdx);
    loadMolecule(state.currentMol);
  });

  document.querySelectorAll("#graft-grid .hw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!state.currentMol) loadMolecule(BioChem.cloneMolecule("BENZENE"));
      const idx = Math.max(0, renderer.selectedIdx);
      BioChem.graftGroup(state.currentMol, idx, btn.dataset.graft);
      renderer.selectedIdx = state.currentMol.atoms.length - 1;
      loadMolecule(state.currentMol);
      const newest = state.currentMol.atoms[renderer.selectedIdx];
      BioSynth.sonifyAtom(newest, 1, btn.dataset.graft === "CO");
    });
  });

  // --- SYNTH TRANSPORT & CONTROLS ---
  const btnPlay = document.getElementById("btn-play");
  const btnStop = document.getElementById("btn-stop");

  function handleSynthStep(idx, item, noteInfo) {
    renderer.activePlayIdx = idx;
    hdrFreq.textContent = `${noteInfo.freq} Hz`;
    scopeReadout.textContent = `STEP ${idx + 1} // ${noteInfo.label} @ ${noteInfo.freq} Hz`;
    const pips = seqStrip.children;
    if (pips.length) {
      const pipIdx = Math.floor((idx / Math.max(1, getSonifierSequence().length)) * pips.length);
      for (let i = 0; i < pips.length; i++) {
        pips[i].classList.toggle("active", i === pipIdx);
      }
    }
  }

  function togglePlay(forcePlay) {
    const shouldPlay = typeof forcePlay === "boolean" ? forcePlay : !BioSynth.isPlaying;
    if (shouldPlay) {
      BioSynth.start(getSonifierSequence, handleSynthStep);
      btnPlay.classList.add("active");
    } else {
      BioSynth.stop();
      btnPlay.classList.remove("active");
      renderer.activePlayIdx = -1;
      scopeReadout.textContent = "PAUSED // PRESS SONIFY OR SPACE";
    }
  }

  btnPlay.addEventListener("click", () => togglePlay(true));
  btnStop.addEventListener("click", () => {
    togglePlay(false);
    BioSynth.resetStep();
  });
  document.getElementById("btn-step").addEventListener("click", () => {
    BioSynth.ensureContext();
    BioSynth.getSequenceFn = getSonifierSequence;
    BioSynth.onStep = handleSynthStep;
    const prev = BioSynth.isPlaying;
    BioSynth.isPlaying = true;
    BioSynth.tick();
    BioSynth.isPlaying = prev;
  });

  document.querySelectorAll("#osc-btns .hw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#osc-btns .hw-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      BioSynth.setParam("oscMode", btn.dataset.osc);
    });
  });

  document.querySelectorAll("#scale-btns .hw-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#scale-btns .hw-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      BioSynth.setParam("scale", btn.dataset.scale);
    });
  });

  // --- TACTILE ROTARY KNOBS ---
  const KNOB_DEFS = [
    { id: "cutoff",    label: "CUTOFF",  min: 180,  max: 8500, val: 2400, fmt: (v) => `${Math.round(v)}Hz`, onChange: (v) => BioSynth.setParam("cutoff", v) },
    { id: "resonance", label: "RESO Q",  min: 0.5,  max: 18,   val: 5.5,  fmt: (v) => v.toFixed(1),        onChange: (v) => BioSynth.setParam("resonance", v) },
    { id: "drive",     label: "DRIVE",   min: 0,    max: 1,    val: 0.28, fmt: (v) => `${Math.round(v*100)}%`, onChange: (v) => BioSynth.setParam("drive", v) },
    { id: "echo",      label: "ECHO",    min: 0,    max: 0.72, val: 0.32, fmt: (v) => `${Math.round(v*100)}%`, onChange: (v) => BioSynth.setParam("echo", v) },
    { id: "bpm",       label: "SCAN BPM",min: 45,   max: 220,  val: 128,  fmt: (v) => `${Math.round(v)}`,   onChange: (v) => BioSynth.setParam("bpm", Math.round(v)) },
    { id: "persist",   label: "PERSIST", min: 0.05, max: 0.9,  val: 0.55, fmt: (v) => `${Math.round(v*100)}%`, onChange: (v) => { renderer.persistence = v; } },
    { id: "bloom",     label: "BLOOM",   min: 0,    max: 1.5,  val: 0.7,  fmt: (v) => `${Math.round(v*100)}%`, onChange: (v) => { renderer.bloom = v; } }
  ];

  const knobsPanel = document.getElementById("knobs-panel");
  KNOB_DEFS.forEach((def) => {
    let cur = def.val;
    const unit = document.createElement("div");
    unit.className = "knob-unit";
    unit.innerHTML = `
      <div class="knob-dial" title="Drag vertically or scroll to adjust (double-click to reset)">
        <div class="knob-cap"></div>
        <div class="knob-pointer"></div>
      </div>
      <div class="knob-lbl">${def.label}</div>
      <div class="knob-val">${def.fmt(cur)}</div>
    `;
    const dial = unit.querySelector(".knob-dial");
    const ptr = unit.querySelector(".knob-pointer");
    const valEl = unit.querySelector(".knob-val");

    function updateVisual(v) {
      cur = Math.max(def.min, Math.min(def.max, v));
      const norm = (cur - def.min) / (def.max - def.min);
      const deg = -135 + norm * 270;
      ptr.style.transform = `rotate(${deg}deg)`;
      valEl.textContent = def.fmt(cur);
      def.onChange(cur);
    }
    updateVisual(cur);

    let dragging = false, startY = 0, startVal = cur;
    dial.addEventListener("mousedown", (e) => {
      dragging = true;
      startY = e.clientY;
      startVal = cur;
      e.preventDefault();
    });
    window.addEventListener("mousemove", (e) => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      const span = def.max - def.min;
      updateVisual(startVal + (dy / 140) * span);
    });
    window.addEventListener("mouseup", () => { dragging = false; });
    dial.addEventListener("wheel", (e) => {
      e.preventDefault();
      const step = (def.max - def.min) * 0.04;
      updateVisual(cur + (e.deltaY < 0 ? step : -step));
    }, { passive: false });
    dial.addEventListener("dblclick", () => updateVisual(def.val));

    knobsPanel.appendChild(unit);
  });

  // --- KEYBOARD SHORTCUTS ---
  window.addEventListener("keydown", (e) => {
    if (e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT") return;
    if (e.code === "Space") {
      e.preventDefault();
      togglePlay();
    } else if (e.key === "r" || e.key === "R") {
      renderer.yaw = 0.55;
      renderer.pitch = 0.25;
      renderer.autoFitZoom();
    } else if (e.key === "s" || e.key === "S") {
      btnSpin.click();
    }
  });

  // --- OSCILLOSCOPE + MAIN ANIMATION LOOP ---
  function drawScope() {
    const w = scopeCanvas.clientWidth || 300;
    const h = scopeCanvas.clientHeight || 76;
    if (scopeCanvas.width !== w || scopeCanvas.height !== h) {
      scopeCanvas.width = w;
      scopeCanvas.height = h;
    }
    scopeCtx.fillStyle = "rgba(3, 8, 5, 0.45)";
    scopeCtx.fillRect(0, 0, w, h);

    // Center zero line
    scopeCtx.strokeStyle = "rgba(57, 255, 20, 0.16)";
    scopeCtx.lineWidth = 1;
    scopeCtx.beginPath();
    scopeCtx.moveTo(0, h / 2);
    scopeCtx.lineTo(w, h / 2);
    scopeCtx.stroke();

    const hasAudio = BioSynth.getWaveformData(state.waveData);
    const col = getComputedStyle(document.body).getPropertyValue("--phosphor").trim() || "#39ff14";
    scopeCtx.strokeStyle = col;
    scopeCtx.lineWidth = 1.8;
    scopeCtx.shadowColor = col;
    scopeCtx.shadowBlur = 8;
    scopeCtx.beginPath();

    let energy = 0;
    const len = state.waveData.length;
    for (let i = 0; i < len; i++) {
      const v = hasAudio ? (state.waveData[i] - 128) / 128 : Math.sin(i * 0.08 + performance.now() * 0.002) * 0.06;
      energy += Math.abs(v);
      const x = (i / (len - 1)) * w;
      const y = h / 2 + v * (h * 0.42);
      if (i === 0) scopeCtx.moveTo(x, y);
      else scopeCtx.lineTo(x, y);
    }
    scopeCtx.stroke();
    scopeCtx.shadowBlur = 0;
    return hasAudio ? Math.min(1, (energy / len) * 4.5) : 0;
  }

  function loop() {
    const energy = drawScope();
    renderer.render(energy);
    requestAnimationFrame(loop);
  }

  // Boot with 1EMA (GFP), or apply optional URL query params (?phosphor=P3&tab=chem&chem=LUCIFERIN)
  const urlParams = new URLSearchParams(window.location.search);
  const reqPdb = urlParams.get("pdb");
  const pdbIdx = reqPdb ? Math.max(0, PDB_PRESETS.findIndex((p) => p.id === reqPdb.toUpperCase())) : 0;
  if (PDB_PRESETS && PDB_PRESETS.length) {
    selectPdbPreset(PDB_PRESETS[pdbIdx], pdbListEl.children[pdbIdx]);
  }
  const reqPhosphor = urlParams.get("phosphor");
  if (reqPhosphor) {
    const phBtn = document.querySelector(`#phosphor-btns .hw-btn[data-phosphor="${reqPhosphor.toUpperCase()}"]`);
    if (phBtn) phBtn.click();
  }
  const reqTab = urlParams.get("tab");
  if (reqTab) {
    const tabBtn = document.querySelector(`.tab-btn[data-tab="${reqTab.toLowerCase()}"]`);
    if (tabBtn) tabBtn.click();
  }
  const reqChem = urlParams.get("chem");
  if (reqChem && BioChem.CHEM_PRESETS[reqChem.toUpperCase()]) {
    loadMolecule(BioChem.cloneMolecule(reqChem.toUpperCase()));
  }
  loop();
})();
