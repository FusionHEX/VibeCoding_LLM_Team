/**
 * Legion core: a small, dependency-free, deliberately boring ledger.
 *
 * Two equal pillars:
 *   1. decisions / requirements / constraints (source + status + supersession + impact)
 *   2. evidence for claims (object-bound + method + environment + independence + gaps)
 *
 * This module records assertions; it does not prove them and cannot enforce
 * semantic correctness of a codebase by itself.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

export const FORMAT_VERSION = 1;
export const DECISION_KINDS = ['requirement', 'rule', 'constraint', 'design_choice', 'assumption'];
export const ENTRY_STATUSES = ['proposal', 'pending', 'approved'];
export const EVIDENCE_RESULTS = ['passed', 'failed', 'observed', 'not_run'];
export const INDEPENDENCE = ['I0', 'I1', 'I2', 'I3'];

export function nowIso(now = new Date()) {
  return now instanceof Date ? now.toISOString() : String(now);
}

function nonEmpty(value, name) {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${name} must be a non-empty string`);
  return value.trim();
}

function uniqueStrings(value, name) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((x) => typeof x !== 'string')) throw new Error(`${name} must be an array of strings`);
  return [...new Set(value.map((x) => x.trim()).filter(Boolean))];
}

function nextId(items, prefix, width = 3) {
  let max = 0;
  for (const item of items) {
    const m = String(item.id || '').match(new RegExp(`^${prefix}(\\d+)$`));
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `${prefix}${String(max + 1).padStart(width, '0')}`;
}

export function stateFilePath(cwd) {
  return join(cwd, '.legion', 'state.json');
}

export function createState({ project, goal, target_environment }, at = new Date()) {
  goal = nonEmpty(goal, 'goal');
  const environment = typeof target_environment === 'string' && target_environment.trim()
    ? target_environment.trim()
    : 'UNVERIFIED';
  const ts = nowIso(at);
  return {
    formatVersion: FORMAT_VERSION,
    project: typeof project === 'string' && project.trim() ? project.trim() : 'unnamed-project',
    goal,
    targetEnvironment: environment,
    environmentVerified: false,
    createdAt: ts,
    updatedAt: ts,
    decisions: [],
    evidence: [],
  };
}

export function loadState(cwd) {
  const p = stateFilePath(cwd);
  if (!existsSync(p)) return null;
  const parsed = JSON.parse(readFileSync(p, 'utf8'));
  if (!parsed || parsed.formatVersion !== FORMAT_VERSION || !Array.isArray(parsed.decisions) || !Array.isArray(parsed.evidence)) {
    throw new Error(`Unsupported or corrupt Legion state at ${p} (expected formatVersion ${FORMAT_VERSION})`);
  }
  return parsed;
}

export function saveState(cwd, state) {
  const dir = join(cwd, '.legion');
  mkdirSync(dir, { recursive: true });
  const dest = stateFilePath(cwd);
  const tmp = `${dest}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  try {
    renameSync(tmp, dest);
  } catch (err) {
    try { rmSync(tmp, { force: true }); } catch {}
    throw err;
  }
}

/**
 * Add an immutable decision / requirement / constraint record.
 * Mutates `state` only after all validation has passed.
 */
export function addDecision(state, input, at = new Date()) {
  const text = nonEmpty(input?.text, 'text');
  const status = nonEmpty(input?.status, 'status');
  const authority = nonEmpty(input?.authority, 'authority');
  const source = nonEmpty(input?.source, 'source');
  const kind = input?.kind === undefined ? 'requirement' : nonEmpty(input.kind, 'kind');
  if (!ENTRY_STATUSES.includes(status)) throw new Error(`status must be one of: ${ENTRY_STATUSES.join(', ')}`);
  if (!DECISION_KINDS.includes(kind)) throw new Error(`kind must be one of: ${DECISION_KINDS.join(', ')}`);
  const impact = uniqueStrings(input?.impact, 'impact');
  const supersedes = input?.supersedes === undefined || input?.supersedes === null || input?.supersedes === ''
    ? null
    : nonEmpty(input.supersedes, 'supersedes');

  let old = null;
  if (supersedes) {
    if (status !== 'approved') throw new Error('only an approved decision can supersede another record');
    old = state.decisions.find((d) => d.id === supersedes);
    if (!old) throw new Error(`supersedes refers to unknown decision: ${supersedes}`);
    if (old.status === 'superseded') throw new Error(`decision ${supersedes} is already superseded`);
  }

  const ts = nowIso(at);
  const id = nextId(state.decisions, 'D');
  const affectedPaths = old ? [...new Set([...(old.impact || []), ...impact])] : [];
  const record = {
    id, text, kind, status, authority, source,
    statusAt: ts,
    createdAt: ts,
    supersedes: old ? [old.id] : [],
    supersededBy: null,
    impact,
    affectedPaths,
    // Non-approved records can never be treated as authoritative implementation/release input.
    authoritative: status === 'approved',
  };

  if (old) {
    old.status = 'superseded';
    old.supersededBy = id;
    old.statusAt = ts;
    old.updatedAt = ts;
  }
  state.decisions.push(record);
  state.updatedAt = ts;
  return record;
}

/** Add a claim-matched evidence record on the current object. Never overwrites earlier records. */
export function addEvidence(state, input, at = new Date()) {
  const claimId = nonEmpty(input?.claim_id, 'claim_id');
  const objectRef = nonEmpty(input?.object_ref, 'object_ref');
  const evidenceType = nonEmpty(input?.evidence_type, 'evidence_type');
  const method = nonEmpty(input?.method, 'method');
  const environment = nonEmpty(input?.environment, 'environment');
  const independence = nonEmpty(input?.independence, 'independence');
  const result = nonEmpty(input?.result, 'result');
  if (!state.decisions.some((d) => d.id === claimId)) throw new Error(`unknown claim/decision id: ${claimId}`);
  if (!EVIDENCE_RESULTS.includes(result)) throw new Error(`result must be one of: ${EVIDENCE_RESULTS.join(', ')}`);
  if (!INDEPENDENCE.includes(independence)) throw new Error(`independence must be one of: ${INDEPENDENCE.join(', ')}`);
  const gaps = uniqueStrings(input?.gaps, 'gaps');
  const ts = nowIso(at);
  const id = nextId(state.evidence, 'EVD');
  const record = { id, claimId, objectRef, evidenceType, method, environment, independence, result, gaps, observedAt: ts };
  state.evidence.push(record);
  state.updatedAt = ts;
  return record;
}

/**
 * Pure summary used by the model tool. Warnings are advisory; this function
 * never claims that evidence is true or that a gate has been enforced.
 */
export function summarizeState(state, currentObjectRef) {
  const decisions = state.decisions;
  const evidence = state.evidence;
  const unapproved = decisions.filter((d) => d.status === 'proposal' || d.status === 'pending');
  const approved = decisions.filter((d) => d.status === 'approved');
  const claimsWithoutPassingEvidence = approved
    .filter((d) => !evidence.some((e) => e.claimId === d.id && e.result === 'passed'))
    .map((d) => d.id);
  const current = typeof currentObjectRef === 'string' && currentObjectRef.trim() ? currentObjectRef.trim() : null;
  const staleEvidence = current ? evidence.filter((e) => e.objectRef !== current) : [];
  const environmentMissing = !state.targetEnvironment || /^unverified$/i.test(state.targetEnvironment.trim()) || state.environmentVerified !== true;
  const warnings = [];
  if (unapproved.length) warnings.push(`${unapproved.length} unapproved record(s) exist; proposals/pending are not authority for authoritative implementation or release.`);
  if (claimsWithoutPassingEvidence.length) warnings.push(`${claimsWithoutPassingEvidence.length} approved claim(s) have no passed evidence yet.`);
  if (current && staleEvidence.length) warnings.push(`${staleEvidence.length} evidence record(s) refer to a different object; old evidence is stale.`);
  if (environmentMissing) warnings.push('Target environment is not confirmed; deployment-related evidence should be marked PENDING_ENV_REVALIDATION.');
  return {
    project: state.project,
    goal: state.goal,
    targetEnvironment: state.targetEnvironment,
    environmentVerified: state.environmentVerified === true,
    counts: {
      decisions: decisions.length,
      approved: approved.length,
      unapproved: unapproved.length,
      evidence: evidence.length,
    },
    unapproved: unapproved.map((d) => ({ id: d.id, status: d.status, text: d.text })),
    claimsWithoutPassingEvidence,
    staleEvidence: staleEvidence.map((e) => ({ id: e.id, claimId: e.claimId, objectRef: e.objectRef })),
    warnings,
    updatedAt: state.updatedAt,
  };
}
