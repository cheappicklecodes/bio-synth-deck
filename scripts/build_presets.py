"""Generate compact JS coordinate presets from downloaded RCSB mmCIF files."""
import json
import math
import os
import shlex

ART_DIR = r"C:\Users\luci\.gemini\antigravity\brain\9f16bb62-034e-49f7-be62-a472a278550b\structures"
OUT_PATH = r"C:\Users\luci\.gemini\antigravity\scratch\bio-synth-deck\data\presets.js"

AA3TO1 = {
    "ALA": "A", "ARG": "R", "ASN": "N", "ASP": "D", "CYS": "C",
    "GLN": "Q", "GLU": "E", "GLY": "G", "HIS": "H", "ILE": "I",
    "LEU": "L", "LYS": "K", "MET": "M", "PHE": "F", "PRO": "P",
    "SER": "S", "THR": "T", "TRP": "W", "TYR": "Y", "VAL": "V",
    "CRO": "Y",
}


def parse_cif_loops(text):
    """Parse mmCIF single values and loop tables simply and reliably."""
    lines = text.splitlines()
    n = len(lines)
    i = 0
    loops = []
    scalars = {}

    def tokenize_block(start_idx):
        tokens = []
        idx = start_idx
        while idx < n:
            line = lines[idx]
            stripped = line.strip()
            if not stripped or stripped.startswith("#"):
                idx += 1
                if stripped.startswith("#"):
                    break
                continue
            if stripped.startswith("_") or stripped.startswith("loop_") or stripped.startswith("data_"):
                break
            if line.startswith(";"):
                buf = [line[1:]]
                idx += 1
                while idx < n and not lines[idx].startswith(";"):
                    buf.append(lines[idx])
                    idx += 1
                idx += 1
                tokens.append("\n".join(buf).strip())
                continue
            try:
                tokens.extend(shlex.split(stripped, posix=True))
            except ValueError:
                tokens.extend(stripped.split())
            idx += 1
        return tokens, idx

    while i < n:
        s = lines[i].strip()
        if not s or s.startswith("#"):
            i += 1
            continue
        if s == "loop_":
            i += 1
            cols = []
            while i < n and lines[i].strip().startswith("_"):
                cols.append(lines[i].strip())
                i += 1
            tokens, i = tokenize_block(i)
            if cols:
                ncols = len(cols)
                rows = []
                for k in range(0, len(tokens) - ncols + 1, ncols):
                    rows.append(dict(zip(cols, tokens[k:k + ncols])))
                loops.append((cols, rows))
            continue
        if s.startswith("_"):
            parts = s.split(None, 1)
            key = parts[0]
            if len(parts) == 2:
                val = parts[1].strip()
                if (val.startswith("'") and val.endswith("'")) or (val.startswith('"') and val.endswith('"')):
                    val = val[1:-1]
                scalars[key] = val
                i += 1
            else:
                i += 1
                if i < n and lines[i].startswith(";"):
                    buf = [lines[i][1:]]
                    i += 1
                    while i < n and not lines[i].startswith(";"):
                        buf.append(lines[i])
                        i += 1
                    i += 1
                    scalars[key] = "\n".join(buf).strip()
                elif i < n:
                    val = lines[i].strip()
                    if (val.startswith("'") and val.endswith("'")) or (val.startswith('"') and val.endswith('"')):
                        val = val[1:-1]
                    scalars[key] = val
                    i += 1
            continue
        i += 1
    return scalars, loops


def get_table(loops, prefix):
    for cols, rows in loops:
        if cols and cols[0].startswith(prefix):
            return rows
    return []


def extract_pdb_preset(filename, pdb_id, short_name, target_ligands, hotspots):
    path = os.path.join(ART_DIR, filename)
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        text = f.read()
    scalars, loops = parse_cif_loops(text)

    helix_ranges = []
    for row in get_table(loops, "_struct_conf."):
        conf_type = row.get("_struct_conf.conf_type_id", "")
        if "HELX" in conf_type:
            try:
                helix_ranges.append((
                    row.get("_struct_conf.beg_auth_asym_id", "A"),
                    int(row["_struct_conf.beg_auth_seq_id"]),
                    int(row["_struct_conf.end_auth_seq_id"]),
                ))
            except (KeyError, ValueError):
                pass

    sheet_ranges = []
    for row in get_table(loops, "_struct_sheet_range."):
        try:
            sheet_ranges.append((
                row.get("_struct_sheet_range.beg_auth_asym_id", "A"),
                int(row["_struct_sheet_range.beg_auth_seq_id"]),
                int(row["_struct_sheet_range.end_auth_seq_id"]),
            ))
        except (KeyError, ValueError):
            pass

    def get_ss(chain, seq_num):
        for c, a, b in helix_ranges:
            if c == chain and a <= seq_num <= b:
                return "H"
        for c, a, b in sheet_ranges:
            if c == chain and a <= seq_num <= b:
                return "E"
        return "C"

    atoms = get_table(loops, "_atom_site.")
    backbone = []
    seen_res = set()
    ligand_atoms = []

    for row in atoms:
        if row.get("_atom_site.pdbx_PDB_model_num", "1") != "1":
            continue
        alt = row.get("_atom_site.label_alt_id", ".")
        if alt not in (".", "?", "A"):
            continue
        chain = row.get("_atom_site.auth_asym_id", "A")
        if chain != "A":
            continue
        comp = row.get("_atom_site.auth_comp_id", "")
        atom_id = row.get("_atom_site.auth_atom_id", "")
        group = row.get("_atom_site.group_PDB", "ATOM")
        try:
            seq = int(row["_atom_site.auth_seq_id"])
            x = float(row["_atom_site.Cartn_x"])
            y = float(row["_atom_site.Cartn_y"])
            z = float(row["_atom_site.Cartn_z"])
            bf = float(row.get("_atom_site.B_iso_or_equiv", "20"))
        except (KeyError, ValueError):
            continue

        elem = row.get("_atom_site.type_symbol", atom_id[0] if atom_id else "C")

        if comp in target_ligands and elem != "H":
            ligand_atoms.append({
                "x": round(x, 3), "y": round(y, 3), "z": round(z, 3),
                "el": elem, "name": atom_id, "comp": comp, "seq": seq,
            })

        # Backbone trace: CA for standard residues, or CA2/CA for CRO chromophore
        is_ca = (atom_id == "CA") or (comp == "CRO" and atom_id == "CA2")
        if is_ca and (group == "ATOM" or comp == "CRO"):
            if (chain, seq) not in seen_res:
                seen_res.add((chain, seq))
                backbone.append({
                    "seq": seq,
                    "chain": chain,
                    "res": comp,
                    "aa": AA3TO1.get(comp, "X"),
                    "ss": get_ss(chain, seq),
                    "x": round(x, 3),
                    "y": round(y, 3),
                    "z": round(z, 3),
                    "b": round(bf, 2),
                })

    # Center coordinates on backbone centroid
    if backbone:
        cx = sum(r["x"] for r in backbone) / len(backbone)
        cy = sum(r["y"] for r in backbone) / len(backbone)
        cz = sum(r["z"] for r in backbone) / len(backbone)
        for r in backbone:
            r["x"] = round(r["x"] - cx, 3)
            r["y"] = round(r["y"] - cy, 3)
            r["z"] = round(r["z"] - cz, 3)
        for a in ligand_atoms:
            a["x"] = round(a["x"] - cx, 3)
            a["y"] = round(a["y"] - cy, 3)
            a["z"] = round(a["z"] - cz, 3)

    # Infer covalent bonds within ligand_atoms by distance (< 1.95 A)
    ligand_bonds = []
    for i in range(len(ligand_atoms)):
        for j in range(i + 1, len(ligand_atoms)):
            ai, aj = ligand_atoms[i], ligand_atoms[j]
            if ai["seq"] != aj["seq"]:
                continue
            d = math.dist((ai["x"], ai["y"], ai["z"]), (aj["x"], aj["y"], aj["z"]))
            if 0.4 < d < 1.95:
                ligand_bonds.append([i, j])

    title = scalars.get("_struct.title", short_name).strip()
    method = scalars.get("_exptl.method", "X-RAY DIFFRACTION").strip()
    res_high = scalars.get("_refine.ls_d_res_high", "N/A").strip()

    return {
        "id": pdb_id,
        "name": short_name,
        "title": title,
        "method": method,
        "resolution": res_high,
        "residues": backbone,
        "ligandAtoms": ligand_atoms,
        "ligandBonds": ligand_bonds,
        "hotspots": hotspots,
    }


def main():
    pdb_presets = [
        extract_pdb_preset(
            "pdb_00001ema.cif", "1EMA", "GFP (Aequorea victoria)",
            {"CRO"},
            [
                {"label": "CRO66 Chromophore", "seqs": [66], "desc": "Autocatalytic Ser65-Tyr66-Gly67 imidazolinone fluorophore (509 nm green emission)."},
                {"label": "ESPT Proton Wire", "seqs": [96, 148, 203, 205, 222], "desc": "Arg96, His148, Thr203, Ser205, Glu222 excited-state proton transfer & spectral tuning shell."},
            ],
        ),
        extract_pdb_preset(
            "pdb_00001c3w.cif", "1C3W", "Bacteriorhodopsin",
            {"RET"},
            [
                {"label": "RET301 Retinal", "seqs": [216], "desc": "All-trans retinal Schiff-base linked to Lys216; photo-isomerizes to pump H+ across membranes."},
                {"label": "Proton Channel", "seqs": [85, 96, 212], "desc": "Asp85, Asp96, and Asp212 form the transmembrane proton translocation relay."},
            ],
        ),
        extract_pdb_preset(
            "pdb_00001crn.cif", "1CRN", "Crambin",
            {"CYS"},
            [
                {"label": "Disulfide Core", "seqs": [3, 4, 16, 26, 32, 40], "desc": "Three stabilizing disulfide bridges (Cys3-40, Cys4-32, Cys16-26) locking the alpha/beta fold."},
            ],
        ),
    ]

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        f.write("// Auto-generated from RCSB PDB mmCIF files\n")
        f.write("window.PDB_PRESETS = ")
        json.dump(pdb_presets, f, separators=(",", ":"))
        f.write(";\n")
    print("Wrote", OUT_PATH, "size:", os.path.getsize(OUT_PATH))


if __name__ == "__main__":
    main()
