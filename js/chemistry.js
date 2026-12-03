// Molecular & Protein Chemistry Engine for BIO-SYNTH MK.IV
(function () {
  const AA_TABLE = {
    A: { code3: "ALA", name: "Alanine",       mw: 89.09,  kd:  1.8, chg:  0, ss: "H" },
    R: { code3: "ARG", name: "Arginine",      mw: 174.20, kd: -4.5, chg:  1, ss: "H" },
    N: { code3: "ASN", name: "Asparagine",    mw: 132.12, kd: -3.5, chg:  0, ss: "C" },
    D: { code3: "ASP", name: "Aspartate",     mw: 133.10, kd: -3.5, chg: -1, ss: "C" },
    C: { code3: "CYS", name: "Cysteine",      mw: 121.16, kd:  2.5, chg:  0, ss: "E" },
    Q: { code3: "GLN", name: "Glutamine",     mw: 146.15, kd: -3.5, chg:  0, ss: "H" },
    E: { code3: "GLU", name: "Glutamate",     mw: 147.13, kd: -3.5, chg: -1, ss: "H" },
    G: { code3: "GLY", name: "Glycine",       mw: 75.07,  kd: -0.4, chg:  0, ss: "C" },
    H: { code3: "HIS", name: "Histidine",     mw: 155.16, kd: -3.2, chg:  0.1, ss: "H" },
    I: { code3: "ILE", name: "Isoleucine",    mw: 131.17, kd:  4.5, chg:  0, ss: "E" },
    L: { code3: "LEU", name: "Leucine",       mw: 131.17, kd:  3.8, chg:  0, ss: "H" },
    K: { code3: "LYS", name: "Lysine",        mw: 146.19, kd: -3.9, chg:  1, ss: "H" },
    M: { code3: "MET", name: "Methionine",    mw: 149.21, kd:  1.9, chg:  0, ss: "H" },
    F: { code3: "PHE", name: "Phenylalanine", mw: 165.19, kd:  2.8, chg:  0, ss: "E" },
    P: { code3: "PRO", name: "Proline",       mw: 115.13, kd: -1.6, chg:  0, ss: "C" },
    S: { code3: "SER", name: "Serine",        mw: 105.09, kd: -0.8, chg:  0, ss: "C" },
    T: { code3: "THR", name: "Threonine",     mw: 119.12, kd: -0.7, chg:  0, ss: "E" },
    W: { code3: "TRP", name: "Tryptophan",    mw: 204.23, kd: -0.9, chg:  0, ss: "E" },
    Y: { code3: "TYR", name: "Tyrosine",      mw: 181.19, kd: -1.3, chg:  0, ss: "E" },
    V: { code3: "VAL", name: "Valine",        mw: 117.15, kd:  4.2, chg:  0, ss: "E" },
    X: { code3: "CRO", name: "Chromophore",   mw: 277.28, kd:  0.4, chg:  0, ss: "C" }
  };

  const CODE3_TO_1 = {};
  Object.keys(AA_TABLE).forEach((k) => { CODE3_TO_1[AA_TABLE[k].code3] = k; });

  const ELEMENTS = {
    C: { mass: 12.011, valence: 4, color: "#98ffb3", radius: 0.77, hbd: 0, hba: 0 },
    N: { mass: 14.007, valence: 3, color: "#00f0ff", radius: 0.75, hbd: 1, hba: 1 },
    O: { mass: 15.999, valence: 2, color: "#ff5c5c", radius: 0.73, hbd: 1, hba: 1 },
    S: { mass: 32.06,  valence: 2, color: "#ffe14d", radius: 1.02, hbd: 0, hba: 1 },
    F: { mass: 18.998, valence: 1, color: "#7afff5", radius: 0.71, hbd: 0, hba: 1 },
    P: { mass: 30.974, valence: 3, color: "#ff9b3d", radius: 1.06, hbd: 0, hba: 1 }
  };

  const PEPTIDE_PRESETS = [
    {
      name: "CYBER-HELIX-24",
      foldMode: "HELIX",
      seq: "MKELAAKLEQALAKLEQELAKLEG"
    },
    {
      name: "BETA-CLAMP-22",
      foldMode: "SHEET",
      seq: "VTYIVNGKTVYITCPGTTVFIK"
    },
    {
      name: "FLUORO-MOTIF-27",
      foldMode: "MIXED",
      seq: "PVPWPTLVTTFSYGVQCFSRYPDHMKR"
    },
    {
      name: "AMPHIPATHIC-SYNTH-30",
      foldMode: "HELIX",
      seq: "KLLKLLKKLLKLLKKGSVIVITGKELEKLL"
    }
  ];

  // Authentic 3D heavy-atom starter molecules
  const CHEM_PRESETS = {
    CAFFEINE: {
      id: "CAFFEINE",
      name: "Caffeine (Purine Alkaloid)",
      formulaHint: "C8H10N4O2",
      atoms: [
        { el: "N", x: -1.18, y:  0.88, z:  0.02 }, // 0 N1
        { el: "C", x: -1.24, y: -0.50, z:  0.00 }, // 1 C2
        { el: "N", x: -0.05, y: -1.19, z: -0.02 }, // 2 N3
        { el: "C", x:  1.13, y: -0.50, z: -0.02 }, // 3 C4
        { el: "C", x:  1.15, y:  0.89, z:  0.00 }, // 4 C5
        { el: "C", x: -0.02, y:  1.62, z:  0.02 }, // 5 C6
        { el: "N", x:  2.39, y:  1.41, z:  0.00 }, // 6 N7
        { el: "C", x:  3.11, y:  0.30, z: -0.01 }, // 7 C8
        { el: "N", x:  2.37, y: -0.84, z: -0.03 }, // 8 N9
        { el: "O", x: -2.33, y: -1.08, z:  0.01 }, // 9 O2
        { el: "O", x: -0.05, y:  2.85, z:  0.04 }, // 10 O6
        { el: "C", x: -2.42, y:  1.65, z:  0.05 }, // 11 Me1
        { el: "C", x: -0.08, y: -2.65, z: -0.04 }, // 12 Me3
        { el: "C", x:  2.83, y:  2.80, z:  0.02 }  // 13 Me7
      ],
      bonds: [
        [0,1,1],[1,2,1],[2,3,1],[3,4,2],[4,5,1],[5,0,1],
        [4,6,1],[6,7,1],[7,8,2],[8,3,1],
        [1,9,2],[5,10,2],[0,11,1],[2,12,1],[6,13,1]
      ]
    },
    DOPAMINE: {
      id: "DOPAMINE",
      name: "Dopamine (Neurotransmitter)",
      formulaHint: "C8H11NO2",
      atoms: [
        { el: "C", x: -1.80, y:  0.70, z:  0.05 },
        { el: "C", x: -1.80, y: -0.70, z: -0.05 },
        { el: "C", x: -0.59, y: -1.40, z: -0.08 },
        { el: "C", x:  0.62, y: -0.70, z: -0.01 },
        { el: "C", x:  0.62, y:  0.70, z:  0.09 },
        { el: "C", x: -0.59, y:  1.40, z:  0.12 },
        { el: "O", x: -2.99, y:  1.38, z:  0.08 },
        { el: "O", x: -2.99, y: -1.38, z: -0.12 },
        { el: "C", x:  1.93, y: -1.46, z: -0.04 },
        { el: "C", x:  3.12, y: -0.62, z:  0.43 },
        { el: "N", x:  4.36, y: -1.38, z:  0.34 }
      ],
      bonds: [
        [0,1,2],[1,2,1],[2,3,2],[3,4,1],[4,5,2],[5,0,1],
        [0,6,1],[1,7,1],[3,8,1],[8,9,1],[9,10,1]
      ]
    },
    LUCIFERIN: {
      id: "LUCIFERIN",
      name: "D-Luciferin (Bioluminescent)",
      formulaHint: "C11H8N2O3S2",
      atoms: [
        { el: "C", x: -3.20, y:  0.70, z:  0.00 }, // 0 benzothiazole ring
        { el: "C", x: -3.20, y: -0.70, z:  0.00 },
        { el: "C", x: -1.99, y: -1.40, z:  0.00 },
        { el: "C", x: -0.78, y: -0.70, z:  0.00 },
        { el: "C", x: -0.78, y:  0.70, z:  0.00 },
        { el: "C", x: -1.99, y:  1.40, z:  0.00 },
        { el: "O", x: -4.38, y:  1.41, z:  0.02 }, // 6 OH
        { el: "N", x:  0.52, y:  1.15, z:  0.00 }, // 7 thiazole N
        { el: "C", x:  1.35, y:  0.05, z:  0.00 }, // 8 C2'
        { el: "S", x:  0.65, y: -1.42, z:  0.00 }, // 9 S
        { el: "C", x:  2.82, y:  0.12, z:  0.02 }, // 10 thiazoline C
        { el: "N", x:  3.48, y:  1.26, z:  0.22 }, // 11 N
        { el: "C", x:  4.90, y:  1.05, z:  0.18 }, // 12 CH2
        { el: "C", x:  5.05, y: -0.45, z: -0.18 }, // 13 CH
        { el: "S", x:  3.48, y: -1.25, z: -0.12 }, // 14 S
        { el: "C", x:  6.20, y: -1.15, z: -0.42 }, // 15 COOH C
        { el: "O", x:  6.25, y: -2.35, z: -0.68 }, // 16 =O
        { el: "O", x:  7.34, y: -0.42, z: -0.32 }  // 17 -OH
      ],
      bonds: [
        [0,1,2],[1,2,1],[2,3,2],[3,4,1],[4,5,2],[5,0,1],
        [0,6,1],[4,7,1],[7,8,2],[8,9,1],[9,3,1],
        [8,10,1],[10,11,2],[11,12,1],[12,13,1],[13,14,1],[14,10,1],
        [13,15,1],[15,16,2],[15,17,1]
      ]
    },
    BENZENE: {
      id: "BENZENE",
      name: "Benzene Scaffold (Aromatic)",
      formulaHint: "C6H6",
      atoms: [
        { el: "C", x:  1.39, y:  0.00, z:  0.00 },
        { el: "C", x:  0.70, y:  1.20, z:  0.00 },
        { el: "C", x: -0.70, y:  1.20, z:  0.00 },
        { el: "C", x: -1.39, y:  0.00, z:  0.00 },
        { el: "C", x: -0.70, y: -1.20, z:  0.00 },
        { el: "C", x:  0.70, y: -1.20, z:  0.00 }
      ],
      bonds: [
        [0,1,2],[1,2,1],[2,3,2],[3,4,1],[4,5,2],[5,0,1]
      ]
    }
  };

  function centerCoords(items) {
    if (!items.length) return;
    let sx = 0, sy = 0, sz = 0;
    for (const p of items) { sx += p.x; sy += p.y; sz += p.z; }
    const cx = sx / items.length, cy = sy / items.length, cz = sz / items.length;
    for (const p of items) {
      p.x = +(p.x - cx).toFixed(3);
      p.y = +(p.y - cy).toFixed(3);
      p.z = +(p.z - cz).toFixed(3);
    }
  }

  function foldPeptide(rawSeq, foldMode = "MIXED") {
    const clean = (rawSeq || "MKELAAKLEQALAK")
      .toUpperCase()
      .replace(/[^ARNDCQEGHILKMFPSTWYV]/g, "");
    const seqStr = clean.length ? clean : "MKELAAKLEQ";
    const residues = [];

    let x = 0, y = 0, z = 0;
    let dirX = 1, dirY = 0, dirZ = 0;
    let angle = 0;
    let strandDir = 1;

    for (let i = 0; i < seqStr.length; i++) {
      const aa = seqStr[i];
      const info = AA_TABLE[aa] || AA_TABLE.A;
      let ss = foldMode === "HELIX" ? "H" : foldMode === "SHEET" ? "E" : foldMode === "COIL" ? "C" : info.ss;

      if (foldMode === "MIXED" && i > 0 && i < seqStr.length - 1) {
        // Smooth short 1-residue islands
        const prevSS = (AA_TABLE[seqStr[i - 1]] || AA_TABLE.A).ss;
        const nextSS = (AA_TABLE[seqStr[i + 1]] || AA_TABLE.A).ss;
        if (prevSS === nextSS) ss = prevSS;
      }

      if (ss === "H") {
        angle += (100 * Math.PI) / 180;
        const rad = 2.3;
        x += 1.52 * dirX + Math.cos(angle) * 0.45;
        y = Math.cos(angle) * rad + dirY * 2.5;
        z = Math.sin(angle) * rad + dirZ * 2.5;
      } else if (ss === "E") {
        if (i > 0 && i % 9 === 0) {
          strandDir *= -1;
          y += 4.6;
        }
        x += 3.3 * strandDir;
        y += (i % 2 === 0 ? 0.65 : -0.65);
        z += Math.sin(i * 0.45) * 0.85;
      } else {
        const turn = (info.kd * 0.28) + (i * 0.85);
        dirX = Math.cos(turn * 0.45);
        dirY = Math.sin(turn * 0.35);
        dirZ = Math.cos(turn * 0.65);
        const norm = Math.hypot(dirX, dirY, dirZ) || 1;
        dirX /= norm; dirY /= norm; dirZ /= norm;
        x += dirX * 3.75;
        y += dirY * 3.75;
        z += dirZ * 3.75;
      }

      residues.push({
        seq: i + 1,
        chain: "A",
        res: info.code3,
        aa,
        ss,
        x: +x.toFixed(3),
        y: +y.toFixed(3),
        z: +z.toFixed(3),
        b: +(18 + Math.abs(info.kd) * 4 + (ss === "C" ? 16 : 0)).toFixed(2)
      });
    }

    centerCoords(residues);
    return {
      id: "SYNTH-" + residues.length,
      name: "De Novo Peptide (" + residues.length + " aa)",
      title: "SYNTHETIC DE NOVO POLYPEPTIDE // MODE: " + foldMode,
      method: "BIO-SYNTH PROCEDURAL FOLD",
      resolution: "VIRTUAL",
      residues,
      ligandAtoms: [],
      ligandBonds: [],
      hotspots: []
    };
  }

  function computeProteinStats(residues) {
    if (!residues || !residues.length) {
      return { count: 0, mwKda: 0, gravy: 0, netCharge: 0, helixPct: 0, sheetPct: 0, coilPct: 0 };
    }
    let mw = 0, kdSum = 0, chg = 0, h = 0, e = 0, c = 0;
    for (const r of residues) {
      const info = AA_TABLE[r.aa] || AA_TABLE.A;
      mw += info.mw;
      kdSum += info.kd;
      chg += info.chg;
      if (r.ss === "H") h++;
      else if (r.ss === "E") e++;
      else c++;
    }
    // Subtract peptide bond water loss
    mw = Math.max(0, mw - (residues.length - 1) * 18.015);
    const n = residues.length;
    return {
      count: n,
      mwKda: +(mw / 1000).toFixed(2),
      gravy: +(kdSum / n).toFixed(2),
      netCharge: +chg.toFixed(1),
      helixPct: Math.round((h / n) * 100),
      sheetPct: Math.round((e / n) * 100),
      coilPct: Math.round((c / n) * 100)
    };
  }

  function cloneMolecule(presetKey) {
    const src = CHEM_PRESETS[presetKey] || CHEM_PRESETS.CAFFEINE;
    const mol = {
      id: src.id,
      name: src.name,
      atoms: src.atoms.map((a) => ({ ...a })),
      bonds: src.bonds.map((b) => [...b])
    };
    centerCoords(mol.atoms);
    return mol;
  }

  function relaxMolecule3D(mol, iterations = 45) {
    const atoms = mol.atoms;
    const bonds = mol.bonds;
    const n = atoms.length;
    if (n < 2) return mol;

    for (let it = 0; it < iterations; it++) {
      const fx = new Float64Array(n);
      const fy = new Float64Array(n);
      const fz = new Float64Array(n);

      // Spring attraction along covalent bonds (target ~1.46 A)
      for (const [i, j, order] of bonds) {
        const a = atoms[i], b = atoms[j];
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
        const d = Math.hypot(dx, dy, dz) || 0.01;
        const target = order === 2 ? 1.32 : 1.48;
        const k = 0.24 * (d - target) / d;
        fx[i] += dx * k; fy[i] += dy * k; fz[i] += dz * k;
        fx[j] -= dx * k; fy[j] -= dy * k; fz[j] -= dz * k;
      }

      // Non-bonded steric repulsion
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = atoms[j].x - atoms[i].x;
          const dy = atoms[j].y - atoms[i].y;
          const dz = atoms[j].z - atoms[i].z;
          const d2 = dx * dx + dy * dy + dz * dz + 0.04;
          if (d2 < 9.0) {
            const rep = 0.35 / (d2 * Math.sqrt(d2));
            fx[i] -= dx * rep; fy[i] -= dy * rep; fz[i] -= dz * rep;
            fx[j] += dx * rep; fy[j] += dy * rep; fz[j] += dz * rep;
          }
        }
      }

      for (let i = 0; i < n; i++) {
        atoms[i].x += Math.max(-0.25, Math.min(0.25, fx[i]));
        atoms[i].y += Math.max(-0.25, Math.min(0.25, fy[i]));
        atoms[i].z += Math.max(-0.25, Math.min(0.25, fz[i]));
      }
    }
    centerCoords(atoms);
    return mol;
  }

  function graftGroup(mol, anchorIdx, groupType) {
    if (anchorIdx < 0 || anchorIdx >= mol.atoms.length) return mol;
    const anchor = mol.atoms[anchorIdx];
    // Find outward direction away from bonded neighbors
    let vx = 0, vy = 0, vz = 0;
    for (const [i, j] of mol.bonds) {
      if (i === anchorIdx) {
        vx += anchor.x - mol.atoms[j].x;
        vy += anchor.y - mol.atoms[j].y;
        vz += anchor.z - mol.atoms[j].z;
      } else if (j === anchorIdx) {
        vx += anchor.x - mol.atoms[i].x;
        vy += anchor.y - mol.atoms[i].y;
        vz += anchor.z - mol.atoms[i].z;
      }
    }
    let norm = Math.hypot(vx, vy, vz);
    if (norm < 0.05) {
      vx = 1; vy = 0.4; vz = 0.3;
      norm = Math.hypot(vx, vy, vz);
    }
    vx /= norm; vy /= norm; vz /= norm;
    // Small out-of-plane kick for rich 3D geometry
    const jitter = ((mol.atoms.length % 2 === 0) ? 1 : -1) * 0.35;
    const baseIdx = mol.atoms.length;

    if (groupType === "CH3" || groupType === "OH" || groupType === "NH2" || groupType === "SH" || groupType === "F" || groupType === "CO") {
      const el = groupType === "CH3" ? "C" : groupType === "OH" ? "O" : groupType === "NH2" ? "N" : groupType === "SH" ? "S" : groupType === "F" ? "F" : "O";
      const order = groupType === "CO" ? 2 : 1;
      mol.atoms.push({
        el,
        x: anchor.x + vx * 1.48,
        y: anchor.y + vy * 1.48,
        z: anchor.z + vz * 1.48 + jitter
      });
      mol.bonds.push([anchorIdx, baseIdx, order]);
    } else if (groupType === "PHENYL") {
      // Attach a 6-membered aromatic ring extending along (vx, vy, vz)
      const px = -vy, py = vx, pz = 0.25;
      const pNorm = Math.hypot(px, py, pz) || 1;
      const ux = px / pNorm, uy = py / pNorm, uz = pz / pNorm;
      const cx = anchor.x + vx * 2.85, cy = anchor.y + vy * 2.85, cz = anchor.z + vz * 2.85;
      const ringAngles = [Math.PI, 2 * Math.PI / 3, Math.PI / 3, 0, -Math.PI / 3, -2 * Math.PI / 3];
      for (let k = 0; k < 6; k++) {
        const ca = Math.cos(ringAngles[k]) * 1.39;
        const sa = Math.sin(ringAngles[k]) * 1.39;
        mol.atoms.push({
          el: "C",
          x: cx + vx * ca + ux * sa,
          y: cy + vy * ca + uy * sa,
          z: cz + vz * ca + uz * sa + jitter * 0.5
        });
      }
      mol.bonds.push([anchorIdx, baseIdx, 1]);
      for (let k = 0; k < 6; k++) {
        mol.bonds.push([baseIdx + k, baseIdx + ((k + 1) % 6), k % 2 === 0 ? 2 : 1]);
      }
    }

    mol.name = "Custom Analog (" + mol.atoms.length + " heavy atoms)";
    return relaxMolecule3D(mol, 55);
  }

  function deleteAtom(mol, idx) {
    if (mol.atoms.length <= 2 || idx < 0 || idx >= mol.atoms.length) return mol;
    mol.atoms.splice(idx, 1);
    mol.bonds = mol.bonds
      .filter(([i, j]) => i !== idx && j !== idx)
      .map(([i, j, o]) => [i > idx ? i - 1 : i, j > idx ? j - 1 : j, o]);
    centerCoords(mol.atoms);
    return mol;
  }

  function computeChemStats(mol) {
    const counts = {};
    const bondOrderSum = new Array(mol.atoms.length).fill(0);
    for (const [i, j, o] of mol.bonds) {
      bondOrderSum[i] += o;
      bondOrderSum[j] += o;
    }
    let hCount = 0, mass = 0, hbd = 0, hba = 0;
    mol.atoms.forEach((a, idx) => {
      counts[a.el] = (counts[a.el] || 0) + 1;
      const info = ELEMENTS[a.el] || ELEMENTS.C;
      const implicitH = Math.max(0, info.valence - bondOrderSum[idx]);
      hCount += implicitH;
      mass += info.mass + implicitH * 1.008;
      if ((a.el === "N" || a.el === "O") && implicitH > 0) hbd++;
      if (info.hba) hba++;
    });

    // Hill formula ordering: C first, H second, rest alphabetical
    let formula = "";
    if (counts.C) formula += "C" + (counts.C > 1 ? counts.C : "");
    if (hCount) formula += "H" + (hCount > 1 ? hCount : "");
    Object.keys(counts).sort().forEach((el) => {
      if (el !== "C") formula += el + (counts[el] > 1 ? counts[el] : "");
    });

    return {
      formula: formula || "—",
      mass: +mass.toFixed(2),
      heavyAtoms: mol.atoms.length,
      bonds: mol.bonds.length,
      hbd,
      hba
    };
  }

  function parseStructureFile(text, filename) {
    const isCif = filename.toLowerCase().endsWith(".cif") || filename.toLowerCase().endsWith(".mmcif") || text.includes("_atom_site.");
    const residues = [];
    const seen = new Set();

    if (!isCif) {
      // Standard PDB fixed-column parser
      for (const line of text.split(/\r?\n/)) {
        if (!line.startsWith("ATOM  ") && !line.startsWith("HETATM")) continue;
        const atomName = line.slice(12, 16).trim();
        if (atomName !== "CA") continue;
        const comp = line.slice(17, 20).trim();
        const chain = line.slice(21, 22).trim() || "A";
        const seq = parseInt(line.slice(22, 26).trim(), 10);
        const x = parseFloat(line.slice(30, 38));
        const y = parseFloat(line.slice(38, 46));
        const z = parseFloat(line.slice(46, 54));
        const b = parseFloat(line.slice(60, 66)) || 20;
        if (Number.isNaN(x) || Number.isNaN(y) || Number.isNaN(z) || seen.has(chain + ":" + seq)) continue;
        seen.add(chain + ":" + seq);
        const aa = CODE3_TO_1[comp] || "X";
        residues.push({ seq, chain, res: comp, aa, ss: (AA_TABLE[aa] || AA_TABLE.A).ss, x, y, z, b });
      }
    } else {
      // Quick mmCIF _atom_site parser
      const lines = text.split(/\r?\n/);
      const cols = [];
      let inAtom = false;
      for (const line of lines) {
        const s = line.trim();
        if (s.startsWith("_atom_site.")) {
          cols.push(s.split(".")[1]);
          inAtom = true;
        } else if (inAtom && (s.startsWith("ATOM") || s.startsWith("HETATM"))) {
          const parts = s.split(/\s+/);
          const row = {};
          for (let k = 0; k < cols.length && k < parts.length; k++) row[cols[k]] = parts[k];
          if (row.auth_atom_id !== "CA" && row.label_atom_id !== "CA") continue;
          const chain = row.auth_asym_id || row.label_asym_id || "A";
          const seq = parseInt(row.auth_seq_id || row.label_seq_id || "0", 10);
          const comp = row.auth_comp_id || row.label_comp_id || "ALA";
          const x = parseFloat(row.Cartn_x), y = parseFloat(row.Cartn_y), z = parseFloat(row.Cartn_z);
          const b = parseFloat(row.B_iso_or_equiv || "20") || 20;
          if (Number.isNaN(x) || seen.has(chain + ":" + seq)) continue;
          seen.add(chain + ":" + seq);
          const aa = CODE3_TO_1[comp] || "X";
          residues.push({ seq, chain, res: comp, aa, ss: (AA_TABLE[aa] || AA_TABLE.A).ss, x, y, z, b });
        } else if (inAtom && s.startsWith("#")) {
          break;
        }
      }
    }

    centerCoords(residues);
    return {
      id: filename.replace(/\.(pdb|cif|mmcif)$/i, "").toUpperCase().slice(0, 12),
      name: filename,
      title: "USER LOADED STRUCTURE // " + filename,
      method: "LOCAL UPLOAD",
      resolution: "FILE",
      residues,
      ligandAtoms: [],
      ligandBonds: [],
      hotspots: []
    };
  }

  window.BioChem = {
    AA_TABLE,
    ELEMENTS,
    PEPTIDE_PRESETS,
    CHEM_PRESETS,
    foldPeptide,
    computeProteinStats,
    cloneMolecule,
    relaxMolecule3D,
    graftGroup,
    deleteAtom,
    computeChemStats,
    parseStructureFile
  };
})();
