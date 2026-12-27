# Changelog

All notable changes to this public preview are documented here. This project is pre-1.0 and does not claim verified effectiveness.

## 0.1.0-alpha.2 — 2026-12-27

- Add `docs/LONGWALK_RULES.md` (candidate v0.1): methodology + engineering rules extracted from the 2026-12-27
  cross-project parallel "Longwalk" (4 PRs: FGA #2368, ZZZ OneDragon #3248, BetterGI #4124, March7thAssistant #1734;
  ok-ww #1937 was fixed upstream before dispatch → verification only, no PR).
  - LW-M1..M13: issue-state recheck, release-branch truth (not the default branch), fallback queue,
    isolation, shared-resource leases, evidence ladder, preflight, timebox, mandatory problem log,
    lead re-read, serial prefetch, evidence-backed pushback, no exaggeration.
  - LW-E1..E10: Windows integrity levels (icacls), zip-Python `venvlauncher.exe` fix, Chinese-path
    pitfalls (tar/OpenCC), network verification, Git Data API + curl writes, PowerShell 5.1 quirks,
    installer facts, negative-control tests, generated artifacts, CI reality.
  - Preflight checklist, dispatch template, lease table, retro template.
- Add evaluation seeds E15–E18 and benign control N06 (not yet executed).
- Plugin advisory section: 4 added one-line rules (state recheck / release branch; isolation+leases;
  evidence levels; problem log).
- `docs/OPERATING_MODEL.md`: new §11 pointer to the Longwalk rules.

## 0.1.0-alpha.1 — 2026-12-26

- First sanitized public design baseline (README, operating model, two-ledger schema, architecture notes, provenance, roadmap).
- First host-only DeepSeek Harness bundle at `packages/dsh-softdev-legion`:
  - 4 advisory tools: `legion_init`, `legion_decide`, `legion_evidence`, `legion_status`;
  - `.legion/state.json` local ledger, decision supersession chain, object-bound claim evidence, advisory warnings;
  - short system section, locale resources, original icon, bundle manifest/patch;
  - offline Node tests (4 passing);
  - installed and activated on a developer machine with DSH 0.3.0-rc.5 (tool schemas and prompt section observed; `legion_status` executed).
- Explicit non-goals for this alpha: runtime hard gates, hooks, truthful verification of claims, rule-coverage enforcement, experience flywheel, multi-agent orchestration, completed evaluation runs.

## Unreleased

- See [docs/ROADMAP.md](docs/ROADMAP.md) for the next milestones.
