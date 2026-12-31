#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests unitaires locaux d'alignement, monotonicité et filtrage strict (AROME/ARPEGE/ICON-EU, <= 120h)."""
import datetime
import json
import os
import sys
import tempfile
import unittest
from unittest import mock

import numpy as np

PIPELINE_DIR = os.path.dirname(os.path.abspath(__file__))
if PIPELINE_DIR not in sys.path:
    sys.path.insert(0, PIPELINE_DIR)

import consensus_engine
from render import write_hkv


def _write_constant_hkv(root_dir, model_key, layer, lead, value, w=220, h=164):
    path = os.path.join(root_dir, "output", model_key, "maps", "values", layer, f"{lead:03d}.hkv.gz")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    arr = np.full((h, w), float(value), dtype=np.float32)
    write_hkv(arr, path, probe_w=w, probe_h=h)
    return path


def _write_index(root_dir, model_key, run_time_iso):
    idx_path = os.path.join(root_dir, "output", model_key, "maps", "index.json")
    os.makedirs(os.path.dirname(idx_path), exist_ok=True)
    with open(idx_path, "w", encoding="utf-8") as f:
        json.dump({"run_time": run_time_iso}, f)


class TestConsensusAlignment(unittest.TestCase):
    def test_strict_3models_120h_alignment_monotonic_and_baseline(self):
        with tempfile.TemporaryDirectory() as tmp:
            # icon_eu_france frais : 2026-12-31T06:00:00Z
            # Forte rafale 150 km/h à H+00 (pour tester monotonicité après H+00),
            # pic 115 km/h à H+24, calme 35 km/h à H+48, 40 km/h à H+120.
            _write_index(tmp, "icon_eu_france", "2026-12-31T06:00:00+00:00")
            _write_constant_hkv(tmp, "icon_eu_france", "rafales", 0, 150.0)
            _write_constant_hkv(tmp, "icon_eu_france", "rafales", 24, 115.0)
            _write_constant_hkv(tmp, "icon_eu_france", "rafales", 48, 35.0)
            _write_constant_hkv(tmp, "icon_eu_france", "rafales", 120, 40.0)
            _write_constant_hkv(tmp, "icon_eu_france", "pluie_cumul", 0, 0.0)
            _write_constant_hkv(tmp, "icon_eu_france", "pluie_cumul", 24, 15.0)
            _write_constant_hkv(tmp, "icon_eu_france", "pluie_cumul", 48, 20.0)

            # arpege_france en retard de 24 h : 2026-12-30T06:00:00Z (shift_h = -24)
            # Pic 120 km/h à raw_lead=48 (-> aligned 24), calme 30 km/h à raw_lead=72 (-> aligned 48)
            _write_index(tmp, "arpege_france", "2026-12-30T06:00:00+00:00")
            _write_constant_hkv(tmp, "arpege_france", "rafales", 24, 25.0)   # aligned 0
            _write_constant_hkv(tmp, "arpege_france", "rafales", 48, 120.0)  # aligned 24
            _write_constant_hkv(tmp, "arpege_france", "rafales", 72, 30.0)   # aligned 48
            _write_constant_hkv(tmp, "arpege_france", "pluie_cumul", 24, 10.0)
            _write_constant_hkv(tmp, "arpege_france", "pluie_cumul", 48, 25.0)

            # ifs_france et gfs_france VOLONTAIREMENT présents avec run plus récent (01/01)
            # et rafale extrême 190 km/h (et H+144) — DOIVENT être totalement ignorés.
            _write_index(tmp, "ifs_france", "2027-01-01T00:00:00+00:00")
            _write_constant_hkv(tmp, "ifs_france", "rafales", 0, 190.0)
            _write_constant_hkv(tmp, "ifs_france", "rafales", 24, 190.0)
            _write_constant_hkv(tmp, "ifs_france", "rafales", 144, 190.0)
            _write_index(tmp, "gfs_france", "2027-01-01T00:00:00+00:00")
            _write_constant_hkv(tmp, "gfs_france", "rafales", 0, 190.0)
            _write_constant_hkv(tmp, "gfs_france", "rafales", 24, 190.0)
            _write_constant_hkv(tmp, "gfs_france", "rafales", 144, 190.0)

            # Ancienne dalle MCP > 120h (doit être purgée automatiquement)
            stale_144 = _write_constant_hkv(tmp, "meteo_climat_pro_france", "rafales", 144, 88.0)
            self.assertTrue(os.path.exists(stale_144))

            with (
                mock.patch.object(consensus_engine, "BASE_DIR", tmp),
                mock.patch.object(consensus_engine, "fetch_arome_france_hkv", return_value={}),
                mock.patch.object(consensus_engine, "save_webp", lambda *args, **kwargs: None),
            ):
                res = consensus_engine.main()

            # ref_run_dt doit être celui d'ICON-EU (31/12 06Z), PAS IFS/GFS (01/01 00Z)
            expected_ref = datetime.datetime(2026, 12, 31, 6, 0, tzinfo=datetime.timezone.utc)
            self.assertEqual(res.get("meteo_climat_pro_france"), expected_ref)

            # L'ancienne dalle > 120h doit avoir été purgée
            self.assertFalse(os.path.exists(stale_144), "Stale > 120h MCP tile must be purged")

            mcp_vals = os.path.join(tmp, "output", "meteo_climat_pro_france", "maps", "values")
            self.assertFalse(os.path.exists(os.path.join(mcp_vals, "rafales", "144.hkv.gz")))
            self.assertTrue(os.path.exists(os.path.join(mcp_vals, "rafales", "120.hkv.gz")))

            raf_24 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales", "024.hkv.gz"))))
            raf_48 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales", "048.hkv.gz"))))
            self.assertGreater(raf_24, 110.0, f"Pic aligné à H+24 attendu > 110 km/h, obtenu {raf_24:.2f}")
            self.assertLess(raf_24, 130.0, f"IFS/GFS 190 km/h ne doivent pas contaminer H+24, obtenu {raf_24:.2f}")
            self.assertLess(raf_48, 50.0, f"Calme à H+48 attendu < 50 km/h (pas de tempête fantôme), obtenu {raf_48:.2f}")

            rc_00 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales_cumul", "000.hkv.gz"))))
            rc_24 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales_cumul", "024.hkv.gz"))))
            rc_48 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales_cumul", "048.hkv.gz"))))
            rc_120 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales_cumul", "120.hkv.gz"))))
            self.assertGreaterEqual(rc_24, rc_00 - 1e-2)
            self.assertGreaterEqual(rc_48, rc_24 - 1e-2)
            self.assertGreaterEqual(rc_120, rc_48 - 1e-2)

            # Vérifier la soustraction de baseline pluie_cumul (ARPEGE 25 - 10 = 15 mm, ICON = 15 mm -> moyenne 15 mm)
            pc_24 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "pluie_cumul", "024.hkv.gz"))))
            self.assertAlmostEqual(pc_24, 15.0, delta=0.2, msg=f"pluie_cumul H+24 attendu ~15.0 mm, obtenu {pc_24:.2f}")


if __name__ == "__main__":
    unittest.main()
