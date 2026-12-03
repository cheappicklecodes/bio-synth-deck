// Phosphor CRT 3D Molecular Vector Renderer
(function () {
  const PHOSPHORS = {
    P31:   { primary: "#39ff14", dim: "#125c09", accent: "#a8ff96", bg: "#030b04" },
    P3:    { primary: "#ffb000", dim: "#5e3c00", accent: "#ffe08a", bg: "#0b0702" },
    CYBER: { primary: "#00f0ff", dim: "#084e5e", accent: "#a3fbff", bg: "#02090d" }
  };

  class CRT3DRenderer {
    constructor(canvas, onPick) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.onPick = onPick;

      this.mode = "protein"; // 'protein' | 'chem'
      this.protein = null;
      this.molecule = null;

      this.phosphor = "P31";
      this.colorMode = "STRUCTURE"; // PHOSPHOR | STRUCTURE | HYDROPATHY | THERMAL
      this.persistence = 0.55;
      this.bloom = 0.7;
      this.autoSpin = true;

      this.yaw = 0.55;
      this.pitch = 0.25;
      this.zoom = 1.0;
      this.selectedIdx = -1;
      this.activePlayIdx = -1;
      this.hotspotSeqs = new Set();

      this.projectedNodes = [];
      this.isDragging = false;
      this.dragMoved = false;
      this.lastX = 0;
      this.lastY = 0;
      this.audioEnergy = 0;

      this.bindEvents();
      this.resize();
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = Math.max(300, Math.floor(rect.width));
      this.height = Math.max(260, Math.floor(rect.height));
      this.canvas.width = this.width * dpr;
      this.canvas.height = this.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    bindEvents() {
      window.addEventListener("resize", () => this.resize());

      this.canvas.addEventListener("mousedown", (e) => {
        this.isDragging = true;
        this.dragMoved = false;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      });

      window.addEventListener("mousemove", (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragMoved = true;
        this.yaw += dx * 0.008;
        this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + dy * 0.008));
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      });

      window.addEventListener("mouseup", (e) => {
        if (this.isDragging && !this.dragMoved) {
          this.handleClick(e);
        }
        this.isDragging = false;
      });

      this.canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.92 : 1.08;
        this.zoom = Math.max(0.35, Math.min(3.5, this.zoom * factor));
      }, { passive: false });
    }

    handleClick(e) {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = -1;
      let bestDist = 18;
      for (const node of this.projectedNodes) {
        const d = Math.hypot(node.sx - mx, node.sy - my);
        if (d < bestDist) {
          bestDist = d;
          best = node.idx;
        }
      }
      if (best !== -1) {
        this.selectedIdx = best;
        if (this.onPick) this.onPick(best);
      }
    }

    setProtein(proteinData) {
      this.mode = "protein";
      this.protein = proteinData;
      this.selectedIdx = -1;
      this.activePlayIdx = -1;
      this.hotspotSeqs.clear();
      this.autoFitZoom();
    }

    setMolecule(molData) {
      this.mode = "chem";
      this.molecule = molData;
      if (this.selectedIdx >= molData.atoms.length) this.selectedIdx = 0;
      if (this.selectedIdx < 0 && molData.atoms.length) this.selectedIdx = 0;
      this.activePlayIdx = -1;
      this.autoFitZoom();
    }

    autoFitZoom() {
      const pts = this.mode === "protein"
        ? (this.protein ? this.protein.residues : [])
        : (this.molecule ? this.molecule.atoms : []);
      if (!pts.length) { this.zoom = 1.0; return; }
      let maxR = 1;
      for (const p of pts) {
        const r = Math.hypot(p.x, p.y, p.z);
        if (r > maxR) maxR = r;
      }
      const minDim = Math.min(this.width || 600, this.height || 440);
      this.zoom = (minDim * 0.36) / (maxR * 12);
      this.zoom = Math.max(0.4, Math.min(2.6, this.zoom));
    }

    project(x, y, z) {
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);

      const x1 = x * cy - z * sy;
      const z1 = x * sy + z * cy;
      const y2 = y * cp - z1 * sp;
      const z2 = y * sp + z1 * cp;

      const camDist = 95;
      const persp = camDist / Math.max(12, camDist - z2);
      const scale = 12 * this.zoom * persp;
      return {
        sx: this.width * 0.5 + x1 * scale,
        sy: this.height * 0.5 - y2 * scale,
        z: z2,
        scale: persp
      };
    }

    getResidueColor(r, pal) {
      if (this.hotspotSeqs.has(r.seq) || r.res === "CRO") return "#ffffff";
      if (this.colorMode === "PHOSPHOR") return pal.primary;
      if (this.colorMode === "STRUCTURE") {
        if (r.ss === "H") return "#00f0ff";
        if (r.ss === "E") return "#ffb000";
        return pal.primary;
      }
      if (this.colorMode === "HYDROPATHY") {
        const kd = (window.BioChem.AA_TABLE[r.aa] || window.BioChem.AA_TABLE.A).kd;
        return kd >= 1.5 ? "#ff6b3d" : kd <= -1.5 ? "#00f0ff" : pal.primary;
      }
      if (this.colorMode === "THERMAL") {
        return r.b > 35 ? "#ff5c5c" : r.b < 16 ? "#00f0ff" : pal.primary;
      }
      return pal.primary;
    }

    drawGrid(ctx, pal) {
      ctx.save();
      ctx.strokeStyle = pal.dim;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1;
      const step = 36;
      for (let x = (this.width % step) / 2; x < this.width; x += step) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.height); ctx.stroke();
      }
      for (let y = (this.height % step) / 2; y < this.height; y += step) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.width, y); ctx.stroke();
      }
      // Crosshair axes
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.moveTo(this.width * 0.5 - 14, this.height * 0.5);
      ctx.lineTo(this.width * 0.5 + 14, this.height * 0.5);
      ctx.moveTo(this.width * 0.5, this.height * 0.5 - 14);
      ctx.lineTo(this.width * 0.5, this.height * 0.5 + 14);
      ctx.stroke();
      ctx.restore();
    }

    drawReticle(ctx, x, y, color, label) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = color;
      ctx.shadowBlur = 12 * this.bloom;
      const r = 13;
      // Corner brackets
      ctx.beginPath();
      ctx.moveTo(x - r, y - r + 5); ctx.lineTo(x - r, y - r); ctx.lineTo(x - r + 5, y - r);
      ctx.moveTo(x + r - 5, y - r); ctx.lineTo(x + r, y - r); ctx.lineTo(x + r, y - r + 5);
      ctx.moveTo(x - r, y + r - 5); ctx.lineTo(x - r, y + r); ctx.lineTo(x - r + 5, y + r);
      ctx.moveTo(x + r - 5, y + r); ctx.lineTo(x + r, y + r); ctx.lineTo(x + r, y + r - 5);
      ctx.stroke();
      if (label) {
        ctx.font = "bold 11px 'JetBrains Mono', monospace";
        ctx.fillText(label, x + 16, y - 8);
      }
      ctx.restore();
    }

    render(waveEnergy = 0) {
      this.audioEnergy = waveEnergy;
      if (this.autoSpin && !this.isDragging) {
        this.yaw += 0.0055 + waveEnergy * 0.004;
      }

      const pal = PHOSPHORS[this.phosphor] || PHOSPHORS.P31;
      const ctx = this.ctx;

      // Phosphor persistence trail fade
      const fadeAlpha = 1 - Math.min(0.92, this.persistence * 0.85);
      ctx.fillStyle = pal.bg;
      ctx.globalAlpha = fadeAlpha;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.globalAlpha = 1;

      this.drawGrid(ctx, pal);
      this.projectedNodes = [];

      if (this.mode === "protein" && this.protein) {
        this.renderProtein(ctx, pal);
      } else if (this.mode === "chem" && this.molecule) {
        this.renderMolecule(ctx, pal);
      }
    }

    renderProtein(ctx, pal) {
      const residues = this.protein.residues || [];
      if (!residues.length) return;

      const proj = residues.map((r, idx) => ({
        ...this.project(r.x, r.y, r.z),
        r,
        idx
      }));
      this.projectedNodes = proj;

      // Draw backbone segments sorted or in chain order with depth alpha
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < proj.length - 1; i++) {
        const a = proj[i];
        const b = proj[i + 1];
        if (Math.abs(b.r.seq - a.r.seq) > 4) continue;
        const col = this.getResidueColor(a.r, pal);
        const depthAlpha = Math.max(0.22, Math.min(1, 0.58 + (a.z + b.z) * 0.012));
        ctx.strokeStyle = col;
        ctx.globalAlpha = depthAlpha;
        ctx.lineWidth = a.r.ss === "H" ? 3.2 : a.r.ss === "E" ? 2.8 : 1.7;
        ctx.shadowColor = col;
        ctx.shadowBlur = (a.r.ss === "H" || this.hotspotSeqs.has(a.r.seq) ? 10 : 4) * this.bloom;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
      ctx.restore();

      // Draw residue nodes (highlight hotspots & active nodes)
      for (const p of proj) {
        const isHot = this.hotspotSeqs.has(p.r.seq) || p.r.res === "CRO";
        const isPlay = p.idx === this.activePlayIdx;
        const isSel = p.idx === this.selectedIdx;
        if (isHot || isPlay || isSel || proj.length <= 70) {
          const col = isPlay ? "#ffffff" : this.getResidueColor(p.r, pal);
          ctx.save();
          ctx.fillStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = (isPlay ? 18 : 8) * this.bloom;
          const rad = isPlay ? 5.5 + this.audioEnergy * 3 : isHot ? 4.2 : 2.3;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw bound chromophore / ligand / disulfide heavy atoms
      const ligAtoms = this.protein.ligandAtoms || [];
      const ligBonds = this.protein.ligandBonds || [];
      if (ligAtoms.length) {
        const lProj = ligAtoms.map((a) => ({ ...this.project(a.x, a.y, a.z), a }));
        ctx.save();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.2;
        ctx.shadowColor = pal.accent;
        ctx.shadowBlur = 12 * this.bloom;
        for (const [i, j] of ligBonds) {
          const pa = lProj[i], pb = lProj[j];
          if (!pa || !pb) continue;
          ctx.beginPath();
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
          ctx.stroke();
        }
        for (const p of lProj) {
          const elInfo = window.BioChem.ELEMENTS[p.a.el] || window.BioChem.ELEMENTS.C;
          ctx.fillStyle = this.colorMode === "PHOSPHOR" ? pal.accent : elInfo.color;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      if (this.activePlayIdx >= 0 && proj[this.activePlayIdx]) {
        const p = proj[this.activePlayIdx];
        this.drawReticle(ctx, p.sx, p.sy, "#ffffff", `SCAN ${p.r.res}${p.r.seq}`);
      }
      if (this.selectedIdx >= 0 && proj[this.selectedIdx]) {
        const p = proj[this.selectedIdx];
        this.drawReticle(ctx, p.sx, p.sy, pal.accent, `LOCK ${p.r.chain}:${p.r.seq} ${p.r.res}`);
      }
    }

    renderMolecule(ctx, pal) {
      const atoms = this.molecule.atoms || [];
      const bonds = this.molecule.bonds || [];
      if (!atoms.length) return;

      const proj = atoms.map((a, idx) => ({ ...this.project(a.x, a.y, a.z), a, idx }));
      this.projectedNodes = proj;

      // Draw covalent bonds (single and double)
      ctx.save();
      for (const [i, j, order] of bonds) {
        const pa = proj[i], pb = proj[j];
        if (!pa || !pb) continue;
        const depthAlpha = Math.max(0.35, Math.min(1, 0.72 + (pa.z + pb.z) * 0.04));
        ctx.strokeStyle = pal.primary;
        ctx.globalAlpha = depthAlpha;
        ctx.shadowColor = pal.primary;
        ctx.shadowBlur = 8 * this.bloom;

        if (order === 2) {
          const dx = pb.sx - pa.sx, dy = pb.sy - pa.sy;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 2.6, ny = (dx / len) * 2.6;
          ctx.lineWidth = 1.7;
          ctx.beginPath();
          ctx.moveTo(pa.sx + nx, pa.sy + ny); ctx.lineTo(pb.sx + nx, pb.sy + ny);
          ctx.moveTo(pa.sx - nx, pa.sy - ny); ctx.lineTo(pb.sx - nx, pb.sy - ny);
          ctx.stroke();
        } else {
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Depth-sorted atoms
      const sorted = [...proj].sort((a, b) => a.z - b.z);
      for (const p of sorted) {
        const elInfo = window.BioChem.ELEMENTS[p.a.el] || window.BioChem.ELEMENTS.C;
        const isSel = p.idx === this.selectedIdx;
        const isPlay = p.idx === this.activePlayIdx;
        const col = this.colorMode === "PHOSPHOR" ? pal.primary : elInfo.color;
        const r = (elInfo.radius * 9.5 * p.scale) + (isPlay ? this.audioEnergy * 4 : 0);

        ctx.save();
        ctx.fillStyle = isPlay ? "#ffffff" : col;
        ctx.shadowColor = col;
        ctx.shadowBlur = (isSel || isPlay ? 18 : 10) * this.bloom;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(5, r), 0, Math.PI * 2);
        ctx.fill();

        // Crisp element symbol inside atom node
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#040805";
        ctx.font = "bold 10px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(p.a.el, p.sx, p.sy + 0.5);
        ctx.restore();
      }

      if (this.activePlayIdx >= 0 && proj[this.activePlayIdx]) {
        const p = proj[this.activePlayIdx];
        this.drawReticle(ctx, p.sx, p.sy, "#ffffff", `SCAN #${p.idx + 1} ${p.a.el}`);
      }
      if (this.selectedIdx >= 0 && proj[this.selectedIdx]) {
        const p = proj[this.selectedIdx];
        this.drawReticle(ctx, p.sx, p.sy, pal.accent, `TARGET #${p.idx + 1} (${p.a.el})`);
      }
    }
  }

  window.CRT3DRenderer = CRT3DRenderer;
})();
