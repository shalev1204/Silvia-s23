"""Harness for building the rooms of Tower I (Stations 29 to 31 and the Fourth Door) without touching web/index.html.
It is the Stage harness (scratch/verifications/stage_build/harness.py) pointed at this folder:
each room has scratch/verifications/tower_build/sNN/ with modal.html and manifest.json.

    import sys; sys.path.insert(0, "/Users/carlespujol/Documents/Silvia's23/scratch/verifications/tower_build")
    import harness as H
    H.serve(PORT, ["s29"])
    w = H.walk(p, OUT_DIR, H.peak_state(), PORT, 1440, 900); w.open(); w.js("window.PEAK_OPENERS[49]()")
"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
import importlib.util
_spec = importlib.util.spec_from_file_location("stage_harness", os.path.join(HERE, "..", "stage_build", "harness.py"))
_S = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_S)

_S.HERE = HERE            # patched_index() reads the rooms from this folder
W = _S.W
serve = _S.serve
walk = _S.stage_walk

FLAGS = {"s29": "order_cold_dome_completed", "s30": "order_burnt_chart_completed", "s31": "order_alignment_completed",
         "door": "order_fourth_door_completed"}


def peak_state(*done, extra=None):
    """Silvia with the Desert and the whole Stage Path won (nine fragments, the mirror whole, Field Wire at step 68),
    carrying everything the Stage gave her, plus the Tower I rooms named in `done` ('s29', 's30', 's31').
    Films and how-tos are not marked as seen."""
    st = _S.stage_state("s23", "s24", "s25", "s26", "s27", "s28")
    st.update({"order_field_wire_step": "68", "order_stage_mirror_seen": "9", "order_sheet_seal_45": "true",
               "order_sheet_seal_49": "true", "order_peaks_march_bypassed": "true"})   # the climb up the pass (Wire 69–70) done
    for d in done:
        st[FLAGS[d]] = "true"
    st.update(extra or {})
    return st
