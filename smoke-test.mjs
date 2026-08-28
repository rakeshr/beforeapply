import assert from 'node:assert/strict';
import { createInitialState, transition } from './state.mjs';

const initial = createInitialState();
assert.equal(initial.inspected, false);
assert.equal(initial.approval, 'none');

const inspected = transition(initial, { type: 'inspect_current_page' });
assert.equal(inspected.inspected, true);
assert.equal(inspected.activity.at(-1).tool, 'inspect_current_page');

const found = transition(inspected, { type: 'find_priority_issues' });
assert.equal(found.issues.length, 3);

const explained = transition(found, { type: 'explain_issue', issueId: 'hero-cta' });
assert.equal(explained.activeIssueId, 'hero-cta');

const prepared = transition(explained, { type: 'prepare_changes', issueId: 'hero-cta' });
assert.equal(prepared.stagedChange.status, 'prepared');

const previewed = transition(prepared, { type: 'preview_changes' });
assert.equal(previewed.stagedChange.status, 'previewed');

const staged = transition(previewed, { type: 'stage_for_approval' });
assert.equal(staged.stagedChange.status, 'staged');
assert.equal(staged.approval, 'pending');

const blocked = transition(staged, { type: 'publish_changes' });
assert.equal(blocked.lastError.code, 'approval_required');
assert.equal(blocked.appliedChanges.length, 0);

const approved = transition(staged, { type: 'approve_changes' });
assert.equal(approved.approval, 'approved');
assert.equal(approved.stagedChange.status, 'approved');

const published = transition(approved, { type: 'publish_changes' });
assert.equal(published.stagedChange.status, 'applied');
assert.equal(published.appliedChanges.length, 1);
assert.equal(published.report, null);

const rejected = transition(staged, { type: 'reject_changes' });
assert.equal(rejected.approval, 'rejected');
assert.equal(rejected.stagedChange.status, 'rejected');
assert.equal(rejected.appliedChanges.length, 0);

const reported = transition(published, { type: 'generate_change_report' });
assert.equal(reported.report.appliedCount, 1);

const reset = transition(reported, { type: 'reset_demo' });
assert.deepEqual(reset, createInitialState());

console.log('smoke-test: state workflow passed');
