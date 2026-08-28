export const WORKSPACE = {
  id: 'northstar-site',
  name: 'Northstar marketing site',
  kind: 'Marketing website',
  owner: 'Product marketing',
  lastSynced: 'Today, 09:42',
};

export const PAGE_SEED = {
  id: 'launch-overview',
  title: 'Launch overview',
  path: '/launch',
  type: 'Landing page',
  updated: 'Aug 27, 2026 at 09:42',
  fields: {
    headline: 'A clearer path from first visit to first win',
    heroCta: 'Learn more',
    metaDescription: 'Discover how teams plan, review, and ship better work.',
  },
};

export const ISSUE_SEEDS = [
  {
    id: 'hero-cta',
    severity: 'high',
    category: 'Conversion',
    title: 'Primary action is too vague',
    summary: '“Learn more” does not tell a first-time visitor what happens next.',
    detail:
      'The hero action has high visibility but low specificity. A concrete label can set an expectation before someone commits to the click.',
    location: 'Hero / primary action',
    field: 'heroCta',
    before: 'Learn more',
    after: 'See how it works',
    rationale:
      'Use an outcome-oriented label so the action is understandable without scanning the rest of the page.',
  },
  {
    id: 'meta-description',
    severity: 'medium',
    category: 'Discoverability',
    title: 'Search description could be more specific',
    summary: 'The description is accurate, but it does not name the review workflow.',
    detail:
      'Search previews are a compact first impression. Naming the human approval step makes the page more distinctive and better aligned with its promise.',
    location: 'Metadata / description',
    field: 'metaDescription',
    before: 'Discover how teams plan, review, and ship better work.',
    after: 'Plan, review, and safely ship web changes with a human in the loop.',
    rationale:
      'Add the core workflow to the description while keeping it concise and readable in a search result.',
  },
  {
    id: 'headline-clarity',
    severity: 'low',
    category: 'Clarity',
    title: 'Headline could name the audience',
    summary: 'The headline is memorable, but “teams” are only implied.',
    detail:
      'The message focuses on the outcome, yet a small audience cue would help visitors self-identify faster.',
    location: 'Hero / headline',
    field: 'headline',
    before: 'A clearer path from first visit to first win',
    after: 'A clearer path for teams from first visit to first win',
    rationale:
      'Add a concise audience cue without changing the existing promise or page structure.',
  },
];

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function activityEntry(tool, summary) {
  return {
    id: `${tool}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tool,
    summary,
    at: new Date().toISOString(),
  };
}

function advance(state, tool, summary, patch = {}) {
  return {
    ...state,
    ...patch,
    version: state.version + 1,
    lastError: null,
    notice: summary,
    activity: [...state.activity, activityEntry(tool, summary)],
  };
}

function fail(state, tool, code, message) {
  return {
    ...state,
    version: state.version + 1,
    lastError: { code, message },
    notice: message,
    activity: [...state.activity, activityEntry(tool, `Blocked: ${message}`)],
  };
}

function issueFor(state, issueId) {
  return state.issues.find((issue) => issue.id === issueId) || null;
}

export function createInitialState() {
  return {
    version: 0,
    workspace: clone(WORKSPACE),
    page: clone(PAGE_SEED),
    inspected: false,
    issuesVisible: false,
    issues: [],
    activeIssueId: null,
    explanation: null,
    stagedChange: null,
    approval: 'none',
    appliedChanges: [],
    report: null,
    activity: [],
    notice: null,
    lastError: null,
  };
}

export function transition(state, event) {
  const base = state || createInitialState();
  const type = event?.type;

  if (type === 'reset_demo') {
    return createInitialState();
  }

  if (type === 'list_workspaces') {
    return advance(base, type, `Listed 1 available workspace`, {
      workspace: clone(WORKSPACE),
    });
  }

  if (type === 'inspect_current_page') {
    return advance(base, type, `Inspected ${base.page.title}`, { inspected: true });
  }

  if (type === 'find_priority_issues') {
    if (!base.inspected) {
      return fail(base, type, 'not_inspected', 'Inspect the current page before finding priority issues.');
    }
    return advance(base, type, `Found ${ISSUE_SEEDS.length} priority issues`, {
      issuesVisible: true,
      issues: clone(ISSUE_SEEDS),
    });
  }

  if (type === 'explain_issue') {
    const issue = issueFor(base, event.issueId);
    if (!issue) {
      return fail(base, type, 'issue_not_found', 'Choose a priority issue before requesting an explanation.');
    }
    return advance(base, type, `Explained ${issue.title}`, {
      activeIssueId: issue.id,
      explanation: {
        issueId: issue.id,
        title: issue.title,
        detail: issue.detail,
        rationale: issue.rationale,
        location: issue.location,
      },
    });
  }

  if (type === 'prepare_changes') {
    const issue = issueFor(base, event.issueId || base.activeIssueId);
    if (!issue) {
      return fail(base, type, 'issue_required', 'Explain or select a priority issue before preparing a change.');
    }
    return advance(base, type, `Prepared a proposal for ${issue.title}`, {
      activeIssueId: issue.id,
      explanation: {
        issueId: issue.id,
        title: issue.title,
        detail: issue.detail,
        rationale: issue.rationale,
        location: issue.location,
      },
      stagedChange: {
        id: `change-${issue.id}`,
        issueId: issue.id,
        title: issue.title,
        field: issue.field,
        before: issue.before,
        after: issue.after,
        rationale: issue.rationale,
        status: 'prepared',
      },
      approval: 'none',
      report: null,
    });
  }

  if (type === 'preview_changes') {
    if (!base.stagedChange || !['prepared', 'previewed', 'rejected'].includes(base.stagedChange.status)) {
      return fail(base, type, 'proposal_required', 'Prepare a proposed change before opening its preview.');
    }
    return advance(base, type, 'Opened the before-and-after preview', {
      stagedChange: { ...base.stagedChange, status: 'previewed' },
      approval: 'none',
    });
  }

  if (type === 'stage_for_approval') {
    if (!base.stagedChange || base.stagedChange.status !== 'previewed') {
      return fail(base, type, 'preview_required', 'Review the before-and-after preview before staging for approval.');
    }
    return advance(base, type, 'Staged the proposal for human approval', {
      stagedChange: { ...base.stagedChange, status: 'staged' },
      approval: 'pending',
    });
  }

  if (type === 'approve_changes') {
    if (!base.stagedChange || base.stagedChange.status !== 'staged' || base.approval !== 'pending') {
      return fail(base, type, 'approval_not_pending', 'Only a proposal waiting for human approval can be approved.');
    }
    return advance(base, type, 'Human approval recorded; the change can now be applied', {
      stagedChange: { ...base.stagedChange, status: 'approved' },
      approval: 'approved',
    });
  }

  if (type === 'reject_changes') {
    if (!base.stagedChange || base.stagedChange.status !== 'staged' || base.approval !== 'pending') {
      return fail(base, type, 'approval_not_pending', 'Only a proposal waiting for human approval can be rejected.');
    }
    return advance(base, type, 'Human rejection recorded; nothing was applied', {
      stagedChange: { ...base.stagedChange, status: 'rejected' },
      approval: 'rejected',
    });
  }

  if (type === 'publish_changes') {
    if (!base.stagedChange || base.stagedChange.status !== 'approved' || base.approval !== 'approved') {
      return fail(base, type, 'approval_required', 'Apply is locked until a human approves the staged proposal.');
    }
    const issue = issueFor(base, base.stagedChange.issueId) || ISSUE_SEEDS.find((seed) => seed.id === base.stagedChange.issueId);
    const updatedPage = clone(base.page);
    updatedPage.fields[base.stagedChange.field] = base.stagedChange.after;
    updatedPage.updated = 'Just now';
    return advance(base, type, `Applied ${base.stagedChange.title}`, {
      page: updatedPage,
      stagedChange: { ...base.stagedChange, status: 'applied' },
      approval: 'applied',
      appliedChanges: [
        ...base.appliedChanges,
        {
          id: base.stagedChange.id,
          issueId: base.stagedChange.issueId,
          title: base.stagedChange.title,
          field: base.stagedChange.field,
          before: issue?.before || base.stagedChange.before,
          after: base.stagedChange.after,
          status: 'applied',
        },
      ],
    });
  }

  if (type === 'generate_change_report') {
    if (!base.inspected) {
      return fail(base, type, 'not_inspected', 'Inspect the page before generating a change report.');
    }
    const appliedIssueIds = new Set(base.appliedChanges.map((change) => change.issueId));
    return advance(base, type, 'Generated a concise change report', {
      report: {
        workspace: base.workspace.name,
        page: base.page.title,
        path: base.page.path,
        inspected: base.inspected,
        issuesFound: base.issues.length,
        appliedCount: base.appliedChanges.length,
        remainingCount: Math.max(base.issues.length - appliedIssueIds.size, 0),
        approvalState: base.approval,
        headline: base.page.fields.headline,
        generatedAt: new Date().toISOString(),
      },
    });
  }

  return fail(base, type || 'unknown', 'unknown_tool', `Unknown workspace action: ${type || 'missing type'}.`);
}

export function getIssue(state, issueId) {
  return issueFor(state, issueId);
}
