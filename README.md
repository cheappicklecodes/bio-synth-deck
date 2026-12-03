# BIO-SYNTH MK.IV — Cyber-Analog Molecular Explorer & Sonification Deck

A retro-futuristic, cyber-analog 3D molecular exploration and Web Audio sonification workstation.

## Features

- **Phosphor CRT 3D Viewport** (`js/crt3d.js`): Custom 3D projection engine with `P31` green, `P3` amber, and `CYBER` cyan phosphor modes, persistence trails, bloom, structure/hydropathy/thermal shading, click-to-lock node picking, and drag-and-drop `.pdb` / `.cif` file support.
- **PDB Archive** (`data/presets.js`): Preloaded real RCSB PDB structures (`1EMA` GFP, `1C3W` Bacteriorhodopsin, `1CRN` Crambin) with annotated functional hotspots.
- **Peptide Forge** (`js/chemistry.js`): De novo 1-letter sequence compiler with procedural `AUTO`, `α-HELIX`, `β-SHEET`, and `COIL` 3D folding and live biophysical telemetry (mass, GRAVY, net charge, secondary-structure composition).
- **Chem Builder** (`js/chemistry.js`): Interactive 3D small-molecule builder (`CAFFEINE`, `DOPAMINE`, `LUCIFERIN`, `BENZENE`) with functional group grafting (`-CH3`, `-OH`, `-NH2`, `=O`, `-SH`, `-F`, phenyl rings) and real-time 3D VSEPR spring relaxation.
- **Molecular Sonifier** (`js/synth.js`): Web Audio API analog synth (`SAW`, `PULSE`, `TRI`, `FM-BIO`) with resonant low-pass filter, analog drive, tape echo, scale quantizers (`PENTATONIC`, `DORIAN`, `LYDIAN`, `RAW_MASS`), draggable rotary knobs, and a live CRT oscilloscope.

## Run Locally

```bash
python -m http.server 8765
```

Then open `http://localhost:8765`.
