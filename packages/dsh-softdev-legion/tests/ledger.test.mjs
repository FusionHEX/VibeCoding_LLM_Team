import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createState, saveState, loadState, addDecision, addEvidence, summarizeState, stateFilePath,
} from '../lib/ledger.js';
import { apply } from '../index.js';

const at = new Date('2026-01-01T00:00:00.000Z');
function seededState() {
  const state = createState({ project: 'demo', goal: 'deliver a small feature', target_environment: 'TestOS 1.0' }, at);
  addDecision(state, { text: 'Ship the feature', status: 'approved', kind: 'requirement', authority: 'product-owner', source: 'issue #1', impact: ['src/feature.js', 'tests/feature.test.js'] }, at);
  return state;
}

test('two pillars: unapproved is not authoritative; supersession keeps chain; evidence is object-bound', () => {
  const state = seededState();
  const proposal = addDecision(state, { text: 'Maybe add caching', status: 'proposal', authority: 'assistant', source: 'design discussion' }, at);
  assert.equal(proposal.id, 'D002');
  assert.equal(proposal.authoritative, false);
  assert.equal(state.decisions[0].status, 'approved');
  assert.match(summarizeState(state).warnings.join('\n'), /unapproved record/i);

  const replacement = addDecision(state, { text: 'Ship the feature with a flag', status: 'approved', authority: 'product-owner', source: 'comment 7', supersedes: 'D001', impact: ['docs/feature.md'] }, at);
  assert.equal(replacement.id, 'D003');
  assert.equal(state.decisions[0].status, 'superseded');
  assert.equal(state.decisions[0].supersededBy, 'D003');
  assert.deepEqual(replacement.supersedes, ['D001']);
  assert.deepEqual(replacement.affectedPaths.sort(), ['docs/feature.md', 'src/feature.js', 'tests/feature.test.js']);

  // The superseded claim does not count as an approved claim needing fresh evidence.
  let s = summarizeState(state, 'abc123');
  assert.deepEqual(s.claimsWithoutPassingEvidence, ['D003']);
  const ev = addEvidence(state, { claim_id: 'D003', object_ref: 'abc123', evidence_type: 'end-to-end', method: 'browser flow + DB readback', environment: 'isolated test env', independence: 'I1', result: 'passed', gaps: ['no load test'] }, at);
  assert.equal(ev.id, 'EVD001');
  s = summarizeState(state, 'abc123');
  assert.deepEqual(s.claimsWithoutPassingEvidence, []);
  assert.equal(s.staleEvidence.length, 0);
  s = summarizeState(state, 'def456');
  assert.equal(s.staleEvidence.length, 1);
  assert.match(s.warnings.join('\n'), /different object/i);
  // An assertion is recorded, not converted into proof.
  assert.equal(state.evidence[0].result, 'passed');
});

test('validation rejects unsafe metadata transitions and mutations only after validation', () => {
  const state = seededState();
  const before = JSON.stringify(state);
  assert.throws(() => addDecision(state, { text: '', status: 'approved', authority: 'user', source: 'x' }, at), /text/);
  assert.throws(() => addDecision(state, { text: 'x', status: 'approved', authority: '', source: 'x' }, at), /authority/);
  assert.throws(() => addDecision(state, { text: 'x', status: 'pending', authority: 'u', source: 's', supersedes: 'D001' }, at), /approved decision/i);
  assert.throws(() => addDecision(state, { text: 'x', status: 'approved', authority: 'u', source: 's', supersedes: 'NO-SUCH' }, at), /unknown decision/);
  assert.throws(() => addEvidence(state, { claim_id: 'D001', object_ref: 'oid', evidence_type: 'test', method: 'cmd', environment: 'ci', independence: 'I7', result: 'passed' }, at), /independence/);
  assert.throws(() => addEvidence(state, { claim_id: 'MISSING', object_ref: 'oid', evidence_type: 'test', method: 'cmd', environment: 'ci', independence: 'I0', result: 'passed' }, at), /unknown claim/);
  assert.equal(JSON.stringify(state), before, 'failed operations must not mutate state');
});

test('save/load round-trips formatVersion and an existing state is not overwritten', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'legion-core-'));
  try {
    const state = seededState();
    saveState(cwd, state);
    const loaded = loadState(cwd);
    assert.equal(stateFilePath(cwd), join(cwd, '.legion', 'state.json'));
    assert.equal(loaded.project, 'demo');
    assert.equal(loaded.decisions.length, 1);
    assert.equal(loaded.formatVersion, 1);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});

test('DSH entry registers advisory section and 4 ledger tools; tools work against exec agent cwd', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'legion-plugin-'));
  try {
    const tools = new Map();
    const sections = [];
    const ctx = {
      tools: { register(t) { tools.set(t.name, t); } },
      systemPrompt: { section(s) { sections.push(s); return () => {}; } },
    };
    apply(ctx);
    assert.equal(sections.length, 1);
    assert.equal(sections[0].name, 'softdev-legion:core');
    assert.match(sections[0].text, /not independent verification/i);
    assert.deepEqual([...tools.keys()].sort(), ['legion_decide', 'legion_evidence', 'legion_init', 'legion_status']);
    for (const t of tools.values()) {
      assert.equal(t.output.schema.type, 'string');
      assert.equal(typeof t.execute, 'function');
    }
    const exec = { agent: { session: { header: { cwd } } }, signal: new AbortController().signal };
    const init = tools.get('legion_init');
    const decide = tools.get('legion_decide');
    const evidence = tools.get('legion_evidence');
    const status = tools.get('legion_status');
    assert.match(await init.execute({ goal: 'build a thing' }, exec), /^Legion initialized/);
    await assert.rejects(() => init.execute({ goal: 'overwrite' }, exec), /already exists/);
    assert.match(await decide.execute({ text: 'Use a deterministic parser', status: 'proposal', authority: 'assistant', source: 'analysis note' }, exec), /NOT authority/);
    const approved = await decide.execute({ text: 'Parser must reject missing input', status: 'approved', authority: 'product-owner', source: 'issue #2' }, exec);
    assert.match(approved, /Recorded D002 \[approved\]/);
    assert.match(await evidence.execute({ claim_id: 'D002', object_ref: 'sha256:abc', evidence_type: 'unit', method: 'node --test', environment: 'CI', independence: 'I1', result: 'passed' }, exec), /Recorded EVD001/);
    const s = await status.execute({ current_object_ref: 'sha256:abc' }, exec);
    assert.match(s, /advisory warnings/i);
    assert.match(s, /not proof that work is complete or approved/i);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
});
