# WebMCP Challenge Build Brief

## Product thesis
Web agents should be able to understand and prepare useful web changes without blindly clicking through a human UI or bypassing the visible workspace. This project gives an agent structured page tools while keeping the human review step visible and authoritative.

## Required experience
A judge should be able to open the app and see a sample workspace. The app must support a coherent, stateful workflow:

1. Inspect a selected workspace/page.
2. Find and explain priority issues.
3. Prepare a proposed change.
4. Preview the before/after result.
5. Approve or reject the staged change.
6. Apply the approved change.
7. Generate a concise report.

## WebMCP contract
Use `document.modelContext.registerTool` when available. Tool names should be descriptive and schemas strict. At minimum implement tools equivalent to:

- `list_workspaces`
- `inspect_current_page`
- `find_priority_issues`
- `explain_issue`
- `prepare_changes`
- `preview_changes`
- `approve_changes`
- `reject_changes`
- `publish_changes`
- `generate_change_report`
- `reset_demo`

Tool results should be structured and truthful. Tool descriptions must explain side effects. Apply/publish must require an approval state.

## UX requirements
- Strong first-screen explanation of the human-agent value.
- Show current workspace, findings, staged change, and approval state.
- Make agent activity and tool availability understandable without pretending to be a fake chat transcript.
- Include manual fallback controls for browsers without WebMCP.
- Include reset-demo.
- Responsive implementation is still required for normal product quality, but this task is not a breakpoint inspection exercise.

## Constraints
- No WordPress dependency.
- No login required for the primary demo.
- No third-party API required for the primary demo.
- No secrets in the repository.
- All submission claims must match real behavior.
- Include a local `preview.bat` launcher for HTTP preview because file:// is not sufficient for browser testing.
