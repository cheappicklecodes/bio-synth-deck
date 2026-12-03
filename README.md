<div align="center">
  <img src="assets/banner.svg" alt="BIO-SYNTH MK.IV — Cyber-Analog 3D Molecular Explorer & Sonification Deck" width="100%" />

  <br/><br/>

  <a href="https://cheappicklecodes.github.io/bio-synth-deck/">
    <img src="https://img.shields.io/badge/LAUNCH%20LIVE%20DECK-39ff14?style=for-the-badge&logo=googlechrome&logoColor=000000" alt="Launch Live Deck" />
  </a>
  <a href="https://cheappicklecodes.github.io/bio-synth-deck/?phosphor=P3&tab=chem&chem=LUCIFERIN">
    <img src="https://img.shields.io/badge/P3%20AMBER%20CHEM%20LAB-ffb000?style=for-the-badge" alt="Amber Chem Lab" />
  </a>
  <a href="https://cheappicklecodes.github.io/bio-synth-deck/?phosphor=CYBER&tab=peptide">
    <img src="https://img.shields.io/badge/CYBER%20PEPTIDE%20FORGE-00f0ff?style=for-the-badge" alt="Cyber Peptide Forge" />
  </a>

  <br/>

  <img src="https://img.shields.io/badge/Audio-Web%20Audio%20API-1f2937?style=flat-square" alt="Web Audio API" />
  <img src="https://img.shields.io/badge/Renderer-HTML5%20CRT%203D-1f2937?style=flat-square" alt="HTML5 CRT 3D" />
  <img src="https://img.shields.io/badge/Dependencies-Zero%20Build%20Step-1f2937?style=flat-square" alt="Zero Dependencies" />
  <img src="https://img.shields.io/badge/Structures-RCSB%20PDB%20mmCIF-1f2937?style=flat-square" alt="RCSB PDB mmCIF" />
</div>

---

**BIO-SYNTH MK.IV** is a 1984-inspired cyber-analog molecular exploration workstation and Web Audio synthesizer. Load real protein crystal structures, fold *de novo* peptides, graft 3D small molecules with live VSEPR relaxation, and sonify every residue and covalent bond through a resonant analog synth and phosphor CRT oscilloscope.

<div align="center">
  <img src="assets/preview-pdb.png" alt="BIO-SYNTH MK.IV — GFP 1EMA on P31 Green Phosphor CRT" width="100%" />
  <sub><b>PDB Archive Mode (`P31 GRN`)</b> — Green Fluorescent Protein (<code>1EMA</code>) with its glowing <code>CRO66</code> chromophore inside the 11-stranded β-barrel.</sub>
</div>

<br/>

<table>
  <tr>
    <td width="50%" align="center">
      <img src="assets/preview-chem.png" alt="Chem Builder — D-Luciferin on P3 Amber CRT" />
      <br/>
      <sub><b>Chem Builder (<code>P3 AMB</code>)</b> — Firefly D-Luciferin with interactive atom targeting, functional group grafting, and 3D spring relaxation.</sub>
    </td>
    <td width="50%" align="center">
      <img src="assets/preview-peptide.png" alt="Peptide Forge — De Novo Alpha-Helix on Cyber Cyan CRT" />
      <br/>
      <sub><b>Peptide Forge (<code>CYBER CYN</code>)</b> — Real-time amino acid compiler, topology folding, and biophysical telemetry.</sub>
    </td>
  </tr>
</table>

---

## Lab Modules

### 1. `PDB ARCHIVE` — Real Experimental Crystal Structures
- Preloaded with real RCSB PDB coordinates and experimentally derived secondary structure (`_struct_conf` & `_struct_sheet_range`):
  - **`1EMA` — Green Fluorescent Protein** (*Aequorea victoria*, 1.9 Å) with `CRO66` chromophore & ESPT proton-wire hotspots (`Arg96`, `His148`, `Thr203`, `Ser205`, `Glu222`).
  - **`1C3W` — Bacteriorhodopsin** (1.55 Å) with covalently bound all-*trans* retinal (`RET`) & proton-channel residues.
  - **`1CRN` — Crambin** (1.5 Å) with its three stabilizing disulfide bridges.
- **Drag & Drop Cartridge Loader**: Drop any local `.pdb`, `.cif`, or `.mmcif` file directly onto the CRT glass to visualize and sonify it.

### 2. `PEPTIDE FORGE` — *De Novo* 3D Sequence Compiler
- Type any 1-letter amino acid sequence or inject residues using the 20-key amino acid keypad.
- Switch between **`AUTO`**, **`α-HELIX`**, **`β-SHEET`**, and **`COIL`** folding topologies.
- Computes live molecular weight (kDa), Kyte-Doolittle **GRAVY** hydropathy, net charge at pH 7, and secondary-structure breakdown.

### 3. `CHEM BUILDER` — Interactive 3D Molecule Grafting
- Start from **`CAFFEINE`**, **`DOPAMINE`**, **`LUCIFERIN`**, or **`BENZENE`**.
- Click any atom on the 3D CRT to lock onto it, then graft **`-CH₃`**, **`-OH`**, **`-NH₂`**, **`=O`**, **`-SH`**, **`-F`**, or full **aromatic phenyl rings** (`-C₆H₅`) with real-time 3D VSEPR spring/repulsion relaxation and live Hill-formula telemetry.

---

## Molecular → Analog Synth Signal Routing

Every residue or atom scanned by the sequencer drives a pure **Web Audio API** signal chain (`Oscillator Bank → Analog Waveshaper Drive → Resonant Low-Pass Filter → Stereo Tape Echo → CRT Oscilloscope`):

| Biological / Chemical Property | Analog Synth Parameter |
| :--- | :--- |
| **Molecular Weight / Atomic Mass** | Note pitch quantized to `PENTATONIC`, `DORIAN`, `LYDIAN`, or `RAW MASS` |
| **Kyte-Doolittle Hydropathy** | Dynamic resonant low-pass filter cutoff envelope (hydrophobic = warm/dark, hydrophilic = bright) |
| **Secondary Structure (`H` / `E` / `C`)** | Gate duration & articulation (legato helices vs. staccato sheets) |
| **Formal Charge (`+` / `-`) & Heteroatoms** | Sub-octave bass (`-`, `S`/`P`) and fifth harmonics (`+`, `N`/`O`/double bonds) |
| **Audio `AnalyserNode` Energy** | Drives live CRT oscilloscope trace & subtle 3D phosphor beam pulse |

---

## Hardware Controls & Shortcuts

- **CRT Orbit & Inspect**: Drag on the CRT to orbit in 3D, scroll to zoom, click any residue or atom to lock the targeting reticle and audition its tone.
- **Tactile Rotary Knobs**: Drag vertically or scroll over **`CUTOFF`**, **`RESO Q`**, **`DRIVE`**, **`ECHO`**, **`SCAN BPM`**, **`PERSIST`**, and **`BLOOM`** (double-click any knob to reset).
- **Keyboard Shortcuts**:
  - `Space` — Start / Pause molecular sonifier
  - `S` — Toggle turntable auto-spin
  - `R` — Reset 3D camera home view

---

## Run Locally

Zero build tools or npm installs required — just serve the static directory:

```bash
git clone https://github.com/cheappicklecodes/bio-synth-deck.git
cd bio-synth-deck
python -m http.server 8765
```

Open `http://localhost:8765` in any modern browser.

---

## Data Attribution

Crystal structure presets (`1EMA`, `1C3W`, `1CRN`) are extracted from [RCSB PDB](https://www.rcsb.org/) mmCIF files ([Usage Policy](https://www.rcsb.org/pages/usage-policy)).
