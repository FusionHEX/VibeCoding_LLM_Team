/**
 * dsh-softdev-legion 0.1.0-alpha.2 — a host-only, dependency-free DSH bundle.
 *
 * What this alpha DOES:
 *   - injects a short advisory workflow section;
 *   - registers tools that persist a local decision ledger and claim-matched
 *     evidence ledger in <cwd>/.legion/state.json;
 *   - surfaces advisory warnings (unapproved records, missing evidence, stale
 *     object refs, unconfirmed environment).
 *
 * What this alpha DOES NOT DO:
 *   - no runtime hook hard-blocking of file writes/commits/releases;
 *   - no code semantic enforcement of a decision;
 *   - no network/LLM calls;
 *   - does not prove any recorded claim. It records assertions for review.
 */
import { basename } from 'node:path';
import {
  loadState, saveState, createState, addDecision, addEvidence, summarizeState, stateFilePath,
} from './lib/ledger.js';

export const name = 'softdev-legion';
export const inject = ['tools', 'systemPrompt'];

const ADVISORY_TEXT = [
  '## Softdev Legion (advisory alpha)',
  'For non-trivial software work in this workspace, use the Softdev Legion tools to keep two ledgers in .legion/state.json.',
  'Start with legion_status or legion_init. Do not treat proposal/pending records as authority for implementation or release.',
  'Record completed claims with legion_evidence: include the object reference (commit/build/hash), method, environment, independence (I0–I3) and gaps.',
  'Evidence on a different object is stale. I0 self-check and I1 same-model recheck are not independent verification.',
  'Before starting: re-check the issue is still open and has no linked PR, and verify the real release branch (e.g. Actions head_branch) instead of assuming the default branch.',
  'Longwalk/parallel: isolate directory, branch, temp, venv and caches per task; treat shared resources (drive letters, shared caches, API quota) as leases.',
  'Evidence levels: static → compile → tests → fail-on-old-code → real device. State what was not run; action_required CI is neither pass nor fail.',
  'Record Problems/blockers in NOTES (phenomenon → workaround → config/scheduler fix); the lead promotes shared environment fixes globally.',
  'These tools record your assertions and advisory warnings; they do not prove a claim and do not hard-enforce gates.',
].join('\n');

function cwdOf(exec) {
  const fromAgent = exec?.agent?.session?.header?.cwd;
  return typeof fromAgent === 'string' && fromAgent.trim() ? fromAgent : process.cwd();
}

function requireState(cwd) {
  const state = loadState(cwd);
  if (!state) throw new Error('No Legion state in this workspace. Call legion_init first.');
  return state;
}

function textOutput() {
  return { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: value }] };
}

function statusText(s) {
  const lines = [
    `Legion state: ${s.project}`,
    `Goal: ${s.goal}`,
    `Target environment: ${s.targetEnvironment} (${s.environmentVerified ? 'confirmed' : 'NOT confirmed'})`,
    `Records: decisions=${s.counts.decisions}, approved=${s.counts.approved}, unapproved=${s.counts.unapproved}, evidence=${s.counts.evidence}`,
  ];
  if (s.warnings.length) {
    lines.push('Advisory warnings:');
    for (const w of s.warnings) lines.push(`- ${w}`);
  } else {
    lines.push('No advisory warnings from the currently recorded fields.');
  }
  lines.push('Note: these are checks over the ledger only, not proof that work is complete or approved.');
  return lines.join('\n');
}

export function apply(ctx) {
  // A short, constant system-prompt section. The detailed protocol is in repo docs.
  ctx.systemPrompt.section({
    name: 'softdev-legion:core',
    order: 720,
    interpolate: false,
    text: ADVISORY_TEXT,
    retirement: 'Softdev Legion alpha is no longer active in this scope.',
  });

  ctx.tools.register({
    name: 'legion_init',
    description: 'Initialize .legion/state.json in the current workspace with a project goal and optional target environment. Refuses to overwrite existing state. This is a ledger record, not proof of agreement or approval.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['goal'],
      properties: {
        goal: { type: 'string', description: 'The project goal / delivered outcome.' },
        project: { type: 'string', description: 'Optional short project name.' },
        target_environment: { type: 'string', description: 'Optional target environment description (OS/version/permissions/network). Omitted means UNVERIFIED.' },
      },
    },
    output: textOutput(),
    async execute(args, exec) {
      const cwd = cwdOf(exec);
      if (loadState(cwd)) throw new Error(`Legion state already exists at ${stateFilePath(cwd)}; use legion_status instead.`);
      const state = createState({ goal: args.goal, project: args.project || basename(cwd), target_environment: args.target_environment });
      saveState(cwd, state);
      return `Legion initialized at ${stateFilePath(cwd)}.\nGoal: ${state.goal}\nTarget environment: ${state.targetEnvironment} (NOT confirmed; verify before deployment-related evidence is trusted).\nNext: use legion_decide for requirements/decisions, then legion_evidence for claim-matched evidence.`;
    },
  });

  ctx.tools.register({
    name: 'legion_decide',
    description: 'Add a requirement, rule, constraint, design choice, or assumption to the decision ledger. proposal/pending are NOT authority for authoritative implementation or release; only approved records may be implemented as authority. Use supersedes only with an approved replacement decision. Immutable records; no source edits in this alpha.',
    parameters: {
      type: 'object', additionalProperties: false,
      required: ['text', 'status', 'authority', 'source'],
      properties: {
        text: { type: 'string', description: 'One clear, checkable decision/requirement statement.' },
        status: { type: 'string', enum: ['proposal', 'pending', 'approved'], description: 'Only approved may be treated as authority.' },
        kind: { type: 'string', enum: ['requirement', 'rule', 'constraint', 'design_choice', 'assumption'], description: 'Default: requirement.' },
        authority: { type: 'string', description: 'Who has authority for this record, e.g. user, product-owner, lead (within delegated scope).' },
        source: { type: 'string', description: 'Source locator: original words + who/when/where they were said (issue/link/file:line).' },
        supersedes: { type: 'string', description: 'Optional old decision ID; only an approved new decision may supersede another record.' },
        impact: { type: 'array', items: { type: 'string' }, description: 'Optional affected paths/areas (code, tests, docs, runbooks).' },
      },
    },
    output: textOutput(),
    async execute(args, exec) {
      const cwd = cwdOf(exec);
      const state = requireState(cwd);
      const rec = addDecision(state, args);
      saveState(cwd, state);
      const parts = [`Recorded ${rec.id} [${rec.status}] (${rec.kind}): ${rec.text}`];
      if (rec.supersedes.length) parts.push(`Supersedes: ${rec.supersedes.join(', ')}. Affected paths to sync: ${rec.affectedPaths.length ? rec.affectedPaths.join(', ') : 'none recorded'}.`);
      if (rec.status !== 'approved') parts.push('NOT authority for authoritative implementation/release. This is an advisory ledger; no runtime block was applied.');
      return parts.join('\n');
    },
  });

  ctx.tools.register({
    name: 'legion_evidence',
    description: 'Record claim-matched evidence for an existing decision/requirement. Every record is immutable and must name the object (commit/build/hash), method, environment, independence (I0–I3), result and gaps. This records an assertion; it does not prove it.',
    parameters: {
      type: 'object', additionalProperties: false,
      required: ['claim_id', 'object_ref', 'evidence_type', 'method', 'environment', 'independence', 'result'],
      properties: {
        claim_id: { type: 'string', description: 'Decision ID that this evidence addresses (e.g. D001).' },
        object_ref: { type: 'string', description: 'The exact object the evidence pertains to: commit/build/hash/environment ID.' },
        evidence_type: { type: 'string', description: 'What kind of evidence, e.g. end-to-end, integration-test, read-only-query, recovery-drill.' },
        method: { type: 'string', description: 'Command/locator/procedure used to obtain the result.' },
        environment: { type: 'string', description: 'Where it was obtained (clean VM, isolated test DB, CI, etc.).' },
        independence: { type: 'string', enum: ['I0', 'I1', 'I2', 'I3'], description: 'I0 self; I1 same-model fresh-context recheck; I2 other-model/blind replay; I3 external.' },
        result: { type: 'string', enum: ['passed', 'failed', 'observed', 'not_run'], description: 'Observed outcome. not_run and failed are honest, useful evidence states.' },
        gaps: { type: 'array', items: { type: 'string' }, description: 'Optional uncovered scope or caveats.' },
      },
    },
    output: textOutput(),
    async execute(args, exec) {
      const cwd = cwdOf(exec);
      const state = requireState(cwd);
      const rec = addEvidence(state, args);
      saveState(cwd, state);
      return `Recorded ${rec.id} for ${rec.claimId}: ${rec.result} on ${rec.objectRef} [${rec.independence}] (${rec.evidenceType}). Gaps: ${rec.gaps.length ? rec.gaps.join('; ') : 'none recorded'}. This is a recorded assertion, not proof.`;
    },
  });

  ctx.tools.register({
    name: 'legion_status',
    description: 'Read .legion/state.json and return counts plus advisory warnings: unapproved records, approved claims without passed evidence, stale evidence relative to a supplied current object reference, and unconfirmed target environment. Read-only; warnings are not hard enforcement.',
    parameters: {
      type: 'object', additionalProperties: false,
      properties: {
        current_object_ref: { type: 'string', description: 'Optional current commit/build/hash to compare evidence object refs against.' },
      },
    },
    output: textOutput(),
    async execute(args, exec) {
      const cwd = cwdOf(exec);
      const state = loadState(cwd);
      if (!state) return `No Legion state in ${cwd}. Call legion_init to create .legion/state.json.`;
      return statusText(summarizeState(state, args.current_object_ref));
    },
  });
}
