import { createInitialState, getIssue, transition, ISSUE_SEEDS } from './state.mjs';

const TOOL_DEFINITIONS = {
  list_workspaces: {
    description: 'Read-only. List the seeded workspaces available in this local demo and identify the selected workspace.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  inspect_current_page: {
    description: 'Read-only inspection. Mark the selected page as inspected so later analysis is grounded in its current snapshot.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  find_priority_issues: {
    description: 'Read-only analysis. Find the seeded priority issues for the inspected page; does not change page content.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  explain_issue: {
    description: 'Read-only analysis. Explain one known priority issue by id; does not create or apply a change.',
    inputSchema: {
      type: 'object',
      properties: { issueId: { type: 'string', enum: ISSUE_SEEDS.map((issue) => issue.id) } },
      required: ['issueId'],
      additionalProperties: false,
    },
  },
  prepare_changes: {
    description: 'Create an in-memory proposed change for one known issue. This prepares a review artifact but does not apply it.',
    inputSchema: {
      type: 'object',
      properties: { issueId: { type: 'string', enum: ISSUE_SEEDS.map((issue) => issue.id) } },
      required: ['issueId'],
      additionalProperties: false,
    },
  },
  preview_changes: {
    description: 'Open the current proposal as a before-and-after preview. This is read-only with respect to the page content.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  stage_for_approval: {
    description: 'Move the reviewed preview into a pending human approval state. Nothing is applied.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  approve_changes: {
    description: 'Record an explicit human approval for the current staged proposal. This enables publish_changes but does not apply it.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  reject_changes: {
    description: 'Record an explicit human rejection for the current staged proposal. The page remains unchanged.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  publish_changes: {
    description: 'Apply the approved proposal to this local in-memory demo snapshot. Requires approval state approved; never bypasses that gate.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  generate_change_report: {
    description: 'Read-only. Generate a concise report from the current inspection, findings, approval state, and applied changes.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
  reset_demo: {
    description: 'Clear the local demo session and restore its original seeded workspace, page, findings, proposal, and report.',
    inputSchema: { type: 'object', properties: {}, required: [], additionalProperties: false },
  },
};

const TOOL_TO_EVENT = {
  list_workspaces: 'list_workspaces',
  inspect_current_page: 'inspect_current_page',
  find_priority_issues: 'find_priority_issues',
  explain_issue: 'explain_issue',
  prepare_changes: 'prepare_changes',
  preview_changes: 'preview_changes',
  stage_for_approval: 'stage_for_approval',
  approve_changes: 'approve_changes',
  reject_changes: 'reject_changes',
  publish_changes: 'publish_changes',
  generate_change_report: 'generate_change_report',
  reset_demo: 'reset_demo',
};

let state = createInitialState();
let registeredToolCount = 0;
let lastRenderedVersion = -1;
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatTime(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
}

function statusLabel(status) {
  return {
    prepared: 'Prepared',
    previewed: 'Preview open',
    staged: 'Pending approval',
    approved: 'Approved',
    rejected: 'Rejected',
    applied: 'Applied',
  }[status] || 'No proposal';
}

function stateSummary() {
  return {
    workspace: clone(state.workspace),
    page: {
      id: state.page.id,
      title: state.page.title,
      path: state.page.path,
      fields: clone(state.page.fields),
      updated: state.page.updated,
    },
    inspected: state.inspected,
    priorityIssueCount: state.issues.length,
    activeIssueId: state.activeIssueId,
    proposal: state.stagedChange ? clone(state.stagedChange) : null,
    approval: state.approval,
    appliedChangeCount: state.appliedChanges.length,
    reportGenerated: Boolean(state.report),
  };
}

function inputError(toolName, message) {
  return {
    ok: false,
    tool: toolName,
    stateVersion: state.version,
    error: { code: 'invalid_input', message },
    data: stateSummary(),
  };
}

function validateInput(toolName, input) {
  const schema = TOOL_DEFINITIONS[toolName]?.inputSchema;
  if (!schema) return { ok: false, message: `Unknown tool: ${toolName}.` };
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, message: 'Tool input must be a JSON object.' };
  }
  const allowedKeys = Object.keys(schema.properties || {});
  const unexpected = Object.keys(input).filter((key) => !allowedKeys.includes(key));
  if (unexpected.length) {
    return { ok: false, message: `Unexpected input field: ${unexpected[0]}.` };
  }
  for (const requiredKey of schema.required || []) {
    if (typeof input[requiredKey] !== 'string' || !input[requiredKey]) {
      return { ok: false, message: `Required input field missing: ${requiredKey}.` };
    }
  }
  if (input.issueId && !ISSUE_SEEDS.some((issue) => issue.id === input.issueId)) {
    return { ok: false, message: `Unknown issue id: ${input.issueId}.` };
  }
  return { ok: true };
}

function renderToast(message, isError = false) {
  document.querySelector('.toast')?.remove();
  if (!message) return;
  const toast = document.createElement('div');
  toast.className = `toast${isError ? ' is-error' : ''}`;
  toast.setAttribute('role', isError ? 'alert' : 'status');
  toast.textContent = message;
  document.body.append(toast);
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.remove(), 3600);
}

function issueIsApplied(issueId) {
  return state.appliedChanges.some((change) => change.issueId === issueId);
}

function currentFlowStep() {
  if (!state.inspected) return ['inspect', 'Ready to inspect'];
  if (!state.issuesVisible) return ['explain', 'Ready to find issues'];
  if (!state.explanation && !state.stagedChange) return ['explain', 'Choose an issue to explain'];
  if (!state.stagedChange || ['prepared', 'previewed', 'rejected'].includes(state.stagedChange.status)) {
    return ['propose', state.stagedChange?.status === 'rejected' ? 'Proposal was rejected' : 'Review the proposal'];
  }
  if (state.stagedChange.status === 'staged') return ['approve', 'Waiting for human approval'];
  if (state.stagedChange.status === 'approved') return ['apply', 'Approved — ready to apply'];
  if (state.stagedChange.status === 'applied') return ['apply', 'Applied — report is ready'];
  return ['propose', 'Review the proposal'];
}

function renderFlow() {
  const [current, label] = currentFlowStep();
  $('#flowStateLabel').textContent = label;
  const order = ['inspect', 'explain', 'propose', 'approve', 'apply'];
  const currentIndex = order.indexOf(current);
  $$('.flow-item').forEach((item) => {
    const step = item.dataset.flowStep;
    const stepIndex = order.indexOf(step);
    item.classList.toggle('is-current', step === current);
    item.classList.toggle('is-complete', stepIndex < currentIndex || (step === 'apply' && state.stagedChange?.status === 'applied'));
  });
}

function renderOverview() {
  $('#pageInspectionState').textContent = state.inspected ? 'Inspected' : 'Not inspected';
  $('#pageInspectionState').classList.toggle('is-inspected', state.inspected);
  $('#inspectionHelper').textContent = state.inspected
    ? 'The page snapshot is now the context for issue discovery and review.'
    : 'The agent can only reason about a page after it is inspected.';
  $('#inspectButton').textContent = state.inspected ? 'Re-inspect current page' : 'Inspect current page';
  $('#snapshotTitle').textContent = state.page.title;
  $('#snapshotUrl').textContent = `northstar.example${state.page.path}`;
  $('#snapshotHeadline').textContent = state.page.fields.headline;
  $('#snapshotCta').textContent = state.page.fields.heroCta;
  $('#snapshotUpdated').textContent = state.page.updated;
  $('#snapshotAppliedNote').textContent = state.appliedChanges.length ? `${state.appliedChanges.length} applied change` : 'Original snapshot';
}

function renderIssues() {
  const container = $('#issueList');
  if (!state.issuesVisible) {
    container.className = 'issue-list';
    container.innerHTML = `
      <div class="empty-state" id="issuesEmptyState">
        <div class="empty-state-mark" aria-hidden="true">01</div>
        <div><strong>${state.inspected ? 'Find the issues that matter most.' : 'Inspect the page to unlock findings.'}</strong>
        <p>${state.inspected ? 'Run priority analysis to make the seeded findings available for review.' : 'The workspace keeps issue discovery grounded in the selected page.'}</p></div>
      </div>`;
    return;
  }
  container.className = 'issue-list has-issues';
  container.innerHTML = state.issues
    .map((issue, index) => {
      const active = state.activeIssueId === issue.id;
      const applied = issueIsApplied(issue.id);
      return `
        <div class="issue-row${active ? ' is-active' : ''}" data-issue-row="${escapeHtml(issue.id)}">
          <div class="issue-severity ${escapeHtml(issue.severity)}">${escapeHtml(issue.severity)}</div>
          <div class="issue-copy">
            <strong>${escapeHtml(issue.title)}</strong>
            <span>${escapeHtml(issue.category)} · ${escapeHtml(issue.location)}${applied ? ' · Applied' : ''}</span>
            <p>${escapeHtml(issue.summary)}</p>
          </div>
          <div class="issue-actions">
            <button class="button button-quiet button-small" data-action="explain_issue" data-issue-id="${escapeHtml(issue.id)}" type="button">Explain</button>
            <button class="button button-secondary button-small" data-action="prepare_changes" data-issue-id="${escapeHtml(issue.id)}" type="button">Prepare</button>
          </div>
        </div>`;
    })
    .join('');
}

function renderExplanation() {
  const container = $('#explanationBody');
  if (!state.explanation) {
    container.innerHTML = `
      <div class="empty-state compact-empty">
        <div class="empty-state-mark" aria-hidden="true">—</div>
        <div><strong>Choose an issue to see the reasoning.</strong>
        <p>Explanations stay tied to the selected finding and its page location.</p></div>
      </div>`;
    return;
  }
  container.innerHTML = `
    <div class="explanation-card">
      <span class="label">${escapeHtml(state.explanation.location)}</span>
      <h3>${escapeHtml(state.explanation.title)}</h3>
      <p>${escapeHtml(state.explanation.detail)}</p>
      <div class="explanation-meta">
        <div><span class="label">Recommended direction</span><strong>${escapeHtml(state.explanation.rationale)}</strong></div>
        <div><span class="label">Review posture</span><strong>Specific, reversible, human-reviewed</strong></div>
      </div>
    </div>`;
}

function renderProposal() {
  const proposal = state.stagedChange;
  const empty = $('#proposalEmpty');
  const content = $('#proposalContent');
  const status = $('#proposalStatus');
  empty.classList.toggle('is-hidden', Boolean(proposal));
  content.classList.toggle('is-hidden', !proposal);
  status.textContent = proposal ? statusLabel(proposal.status) : 'No proposal';
  status.className = `status-badge ${proposal ? `status-${proposal.status}` : 'status-neutral'}`;
  if (!proposal) {
    $('#changePreview').classList.add('is-hidden');
    return;
  }

  const issue = getIssue(state, proposal.issueId) || ISSUE_SEEDS.find((seed) => seed.id === proposal.issueId);
  $('#proposalIssueTitle').textContent = proposal.title;
  $('#proposalIssueLocation').textContent = issue?.location || proposal.field;
  $('#proposalField').textContent = proposal.field;
  $('#proposalRationale').textContent = proposal.rationale;
  const previewVisible = ['previewed', 'staged', 'approved', 'applied'].includes(proposal.status);
  $('#changePreview').classList.toggle('is-hidden', !previewVisible);
  $('#previewBefore').textContent = proposal.before;
  $('#previewAfter').textContent = proposal.after;
  $('#previewButton').disabled = !['prepared', 'previewed', 'rejected'].includes(proposal.status);
  $('#stageButton').disabled = proposal.status !== 'previewed';
  $('#approvalState').textContent = {
    none: 'Not staged',
    pending: 'Waiting for a human decision',
    approved: 'Approved',
    rejected: 'Rejected',
    applied: 'Applied after approval',
  }[state.approval] || 'Not staged';
  $('#approvalHelper').textContent = state.approval === 'pending'
    ? 'This proposal is waiting for the human approval decision.'
    : state.approval === 'approved'
      ? 'Approval is recorded. Applying is now available.'
      : state.approval === 'applied'
        ? 'This proposal was applied after approval. Nothing else is pending.'
        : state.approval === 'rejected'
          ? 'Nothing was applied. Re-open the preview to stage a revised decision.'
          : 'Preview the proposal, then stage it for a human decision.';
  $('#approvalActions').classList.toggle('is-hidden', state.approval !== 'pending');
  $('#approveButton').disabled = state.approval !== 'pending';
  $('#rejectButton').disabled = state.approval !== 'pending';
  $('#applyButton').disabled = state.approval !== 'approved' || proposal.status !== 'approved';
  $('#applyButton').textContent = state.approval === 'applied' || proposal.status === 'applied'
    ? 'Change applied'
    : 'Apply approved change';
  $('#applyLock').textContent = state.approval === 'approved'
    ? 'This exact proposal was approved and is ready to apply.'
    : state.approval === 'applied'
      ? 'Applied after human approval. Reset the demo to review another change.'
      : state.approval === 'rejected'
        ? 'Rejected by the human reviewer. Nothing was applied.'
        : 'Locked until a human approves this exact proposal.';
}

function renderActivity() {
  const container = $('#activityList');
  const entries = state.activity.slice(-7).reverse();
  if (!entries.length) {
    container.innerHTML = '<div class="empty-activity"><span class="empty-pulse" aria-hidden="true"></span><p>No actions yet. Start by inspecting the page.</p></div>';
    return;
  }
  container.innerHTML = entries
    .map((entry) => `
      <div class="activity-item">
        <span class="activity-marker" aria-hidden="true"></span>
        <div class="activity-copy"><strong>${escapeHtml(entry.tool)}</strong><span>${escapeHtml(entry.summary)}</span></div>
        <span class="activity-time">${escapeHtml(formatTime(entry.at))}</span>
      </div>`)
    .join('');
}

function renderReport() {
  const content = $('#reportContent');
  const empty = $('#reportEmpty');
  content.classList.toggle('is-hidden', !state.report);
  empty.classList.toggle('is-hidden', Boolean(state.report));
  if (!state.report) return;
  const report = state.report;
  content.innerHTML = `
    <p class="report-summary">${escapeHtml(report.workspace)} / ${escapeHtml(report.path)} was inspected with ${report.issuesFound} priority issues. ${report.appliedCount} approved change${report.appliedCount === 1 ? '' : 's'} applied; ${report.remainingCount} remain for future review.</p>
    <div class="report-metrics">
      <div class="report-metric"><strong>${report.issuesFound}</strong><span>issues found</span></div>
      <div class="report-metric"><strong>${report.appliedCount}</strong><span>applied</span></div>
      <div class="report-metric"><strong>${report.remainingCount}</strong><span>remaining</span></div>
    </div>`;
}

function renderManualFallback() {
  const select = $('#manualIssueSelect');
  if (state.activeIssueId && [...select.options].some((option) => option.value === state.activeIssueId)) {
    select.value = state.activeIssueId;
  }
}

function render() {
  renderOverview();
  renderFlow();
  renderIssues();
  renderExplanation();
  renderProposal();
  renderActivity();
  renderReport();
  renderManualFallback();
  if (state.version !== lastRenderedVersion && state.version > 0) {
    renderToast(state.notice, Boolean(state.lastError));
  }
  lastRenderedVersion = state.version;
}

function toolResult(toolName, nextState) {
  const failed = Boolean(nextState.lastError);
  return {
    ok: !failed,
    tool: toolName,
    stateVersion: nextState.version,
    message: nextState.notice,
    data: stateSummary(),
    ...(failed ? { error: nextState.lastError } : {}),
  };
}

export function executeTool(toolName, input = {}) {
  const validation = validateInput(toolName, input);
  if (!validation.ok) return inputError(toolName, validation.message);
  const eventType = TOOL_TO_EVENT[toolName];
  const event = { type: eventType };
  if (input.issueId) event.issueId = input.issueId;
  state = transition(state, event);
  render();
  return toolResult(toolName, state);
}

function updateWebMcpIndicator() {
  const indicator = $('#webmcpIndicator');
  if (!document.modelContext || typeof document.modelContext.registerTool !== 'function') {
    indicator.dataset.state = 'fallback';
    $('#webmcpLabel').textContent = 'WebMCP not available';
    $('#webmcpHelp').textContent = 'Manual fallback active; the same stateful handlers are available below.';
    return;
  }
  indicator.dataset.state = registeredToolCount === Object.keys(TOOL_DEFINITIONS).length ? 'supported' : 'fallback';
  $('#webmcpLabel').textContent = registeredToolCount === Object.keys(TOOL_DEFINITIONS).length
    ? 'WebMCP detected · 12 tools registered'
    : `WebMCP detected · ${registeredToolCount}/12 tools registered`;
  $('#webmcpHelp').textContent = registeredToolCount === Object.keys(TOOL_DEFINITIONS).length
    ? 'Agent tools are live. Manual fallback stays available for transparent testing.'
    : 'Some tools could not register; use the manual fallback to continue the same workflow.';
}

function registerWebMcpTools() {
  if (!document.modelContext || typeof document.modelContext.registerTool !== 'function') {
    updateWebMcpIndicator();
    return;
  }
  for (const [name, definition] of Object.entries(TOOL_DEFINITIONS)) {
    try {
      document.modelContext.registerTool({
        name,
        description: definition.description,
        inputSchema: definition.inputSchema,
        execute: async (input = {}) => executeTool(name, input),
      });
      registeredToolCount += 1;
    } catch (error) {
      console.warn(`WebMCP registration failed for ${name}`, error);
    }
  }
  updateWebMcpIndicator();
}

function manualInput() {
  return { issueId: $('#manualIssueSelect').value };
}

function bindEvents() {
  $('#resetButton').addEventListener('click', () => executeTool('reset_demo'));
  $('#inspectButton').addEventListener('click', () => executeTool('inspect_current_page'));
  $('#findIssuesButton').addEventListener('click', () => executeTool('find_priority_issues'));
  $('#previewButton').addEventListener('click', () => executeTool('preview_changes'));
  $('#stageButton').addEventListener('click', () => executeTool('stage_for_approval'));
  $('#approveButton').addEventListener('click', () => executeTool('approve_changes'));
  $('#rejectButton').addEventListener('click', () => executeTool('reject_changes'));
  $('#applyButton').addEventListener('click', () => executeTool('publish_changes'));
  $('#reportButton').addEventListener('click', () => executeTool('generate_change_report'));

  document.addEventListener('click', (event) => {
    const actionButton = event.target.closest('[data-action]');
    if (actionButton) {
      const action = actionButton.dataset.action;
      const input = action === 'explain_issue' || action === 'prepare_changes'
        ? { issueId: actionButton.dataset.issueId }
        : {};
      executeTool(action, input);
      return;
    }
    const manualButton = event.target.closest('[data-manual-action]');
    if (manualButton) {
      const action = manualButton.dataset.manualAction;
      const input = action === 'explain_issue' || action === 'prepare_changes' ? manualInput() : {};
      executeTool(action, input);
    }
  });
}

window.reviewWorkspace = {
  executeTool,
  getState: () => clone(state),
  getToolDefinitions: () => clone(TOOL_DEFINITIONS),
};

bindEvents();
render();
registerWebMcpTools();
