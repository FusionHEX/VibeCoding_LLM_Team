# Changelog

All notable changes to this public preview are documented here. This project is pre-1.0 and does not claim verified effectiveness.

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
