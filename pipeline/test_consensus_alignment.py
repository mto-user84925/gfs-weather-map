#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tests unitaires locaux d'alignement temporel et de monotonicité de consensus_engine.py."""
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
    def test_aligns_stale_model_monotonic_gust_and_pluie_cumul_baseline(self):
        with tempfile.TemporaryDirectory() as tmp:
            # icon_eu_france frais : 2026-12-31T06:00:00Z
            # Pic 115 km/h à lead=24, calme 35 km/h à lead=48.
            _write_index(tmp, "icon_eu_france", "2026-12-31T06:00:00+00:00")
            _write_constant_hkv(tmp, "icon_eu_france", "rafales", 0, 30.0)
            _write_constant_hkv(tmp, "icon_eu_france", "rafales", 24, 115.0)
            _write_constant_hkv(tmp, "icon_eu_france", "rafales", 48, 35.0)
            # pluie_cumul icon : 0 à H+00, 15 mm à H+24, 20 mm à H+48
            _write_constant_hkv(tmp, "icon_eu_france", "pluie_cumul", 0, 0.0)
            _write_constant_hkv(tmp, "icon_eu_france", "pluie_cumul", 24, 15.0)
            _write_constant_hkv(tmp, "icon_eu_france", "pluie_cumul", 48, 20.0)

            # arpege_france en retard de 24 h : 2026-12-30T06:00:00Z (shift_h = -24)
            # Pic 120 km/h à raw_lead=48 (-> aligned 24), calme 30 km/h à raw_lead=72 (-> aligned 48)
            # Et s'arrête après aligned 24 pour tester la monotonicité rafales_cumul si un modèle fort disparaît.
            _write_index(tmp, "arpege_france", "2026-12-30T06:00:00+00:00")
            _write_constant_hkv(tmp, "arpege_france", "rafales", 24, 25.0)   # aligned 0
            _write_constant_hkv(tmp, "arpege_france", "rafales", 48, 120.0)  # aligned 24
            _write_constant_hkv(tmp, "arpege_france", "rafales", 72, 30.0)   # aligned 48
            # pluie_cumul arpege : 10 mm à raw_lead=24 (baseline aligned 0), 25 mm à raw_lead=48 (aligned 24 -> 15 mm)
            _write_constant_hkv(tmp, "arpege_france", "pluie_cumul", 24, 10.0)
            _write_constant_hkv(tmp, "arpege_france", "pluie_cumul", 48, 25.0)

            # Un troisième modèle (gfs_france) frais avec forte rafale 150 km/h à H+00 seulement,
            # puis s'arrête -> rafales_cumul doit rester >= 150 (strictement monotone) à H+24 et H+48.
            _write_index(tmp, "gfs_france", "2026-12-31T06:00:00+00:00")
            _write_constant_hkv(tmp, "gfs_france", "rafales", 0, 150.0)

            with (
                mock.patch.object(consensus_engine, "BASE_DIR", tmp),
                mock.patch.object(consensus_engine, "fetch_arome_france_hkv", return_value={}),
                mock.patch.object(consensus_engine, "save_webp", lambda *args, **kwargs: None),
            ):
                res = consensus_engine.main()

            expected_ref = datetime.datetime(2026, 12, 31, 6, 0, tzinfo=datetime.timezone.utc)
            self.assertEqual(res.get("meteo_climat_pro_france"), expected_ref)

            mcp_vals = os.path.join(tmp, "output", "meteo_climat_pro_france", "maps", "values")
            raf_24 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales", "024.hkv.gz"))))
            raf_48 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales", "048.hkv.gz"))))
            self.assertGreater(raf_24, 110.0, f"Pic aligné à H+24 attendu > 110 km/h, obtenu {raf_24:.2f}")
            self.assertLess(raf_48, 50.0, f"Calme à H+48 attendu < 50 km/h (pas de tempête fantôme), obtenu {raf_48:.2f}")

            rc_00 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales_cumul", "000.hkv.gz"))))
            rc_24 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales_cumul", "024.hkv.gz"))))
            rc_48 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "rafales_cumul", "048.hkv.gz"))))
            self.assertGreaterEqual(rc_24, rc_00 - 1e-2, f"rafales_cumul non monotone H+00->H+24: {rc_00:.2f} -> {rc_24:.2f}")
            self.assertGreaterEqual(rc_48, rc_24 - 1e-2, f"rafales_cumul non monotone H+24->H+48: {rc_24:.2f} -> {rc_48:.2f}")

            # Vérifier la soustraction de baseline pluie_cumul (ARPEGE 25 - 10 = 15 mm, ICON = 15 mm -> moyenne 15 mm)
            pc_24 = float(np.nanmean(consensus_engine.read_hkv(os.path.join(mcp_vals, "pluie_cumul", "024.hkv.gz"))))
            self.assertAlmostEqual(pc_24, 15.0, delta=0.2, msg=f"pluie_cumul H+24 attendu ~15.0 mm, obtenu {pc_24:.2f}")


if __name__ == "__main__":
    unittest.main()
