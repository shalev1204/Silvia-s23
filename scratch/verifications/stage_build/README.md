# stage_build · building the Stage Path (22 Nov 2026)

- `STAGE_HANDOFF.md` — the plan, the approved design per room (S23–S28) and the decisions of 22 Nov.
- `BRIEF.md` — the common contract for the six room agents (files they may create, standard, what each room gives, INTEGRATION.md).
- `SCENERY_BRIEF.md` — the scenery-only pass for Stations 21 and 22.
- `harness.py` — serves the Hub with rooms injected from `sNN/modal.html` + `sNN/manifest.json` (index.html untouched), plus `stage_walk` / `stage_state`.
- `sNN/` — per room: modal.html, manifest.json, probe.py, smoke_section.py, INTEGRATION.md. `sNN_scenery/` — probes of the scenery pass.
