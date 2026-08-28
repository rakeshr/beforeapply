# BeforeApply Demo Video Script

Target duration: 2 minutes 30 seconds maximum. Record in English with clear audio. Show the live app working within the first 15 seconds.

## 0:00–0:12 — Problem

Show the live app immediately.

Narration:

> Web agents can click through web interfaces, but they often have to guess what a control means and whether a change is safe. BeforeApply gives an agent structured tools while keeping the human approval decision visible.

## 0:12–0:28 — WebMCP surface

Show the runtime signal and the selected workspace.

Narration:

> This is a general-purpose web change-review workspace. When WebMCP is available, this page registers 12 tools directly through `document.modelContext.registerTool()`. No login or external API is required for the demo.

## 0:28–0:48 — Inspect and find issues

Use the agent or the verified manual fallback to run:

```text
Inspect current page
Find priority issues
```

Narration:

> The workflow starts by grounding the agent in the selected page. It then exposes three priority issues with severity, location, and a clear explanation of the problem.

## 0:48–1:05 — Explain and prepare

Select the high-priority hero CTA issue.

```text
Explain the issue
Prepare a change
```

Narration:

> The agent can explain why the current action is too vague and prepare a specific, reversible proposal. Preparing a change does not mutate the page.

## 1:05–1:25 — Preview

Open the before/after preview.

Narration:

> Before anything is applied, the workspace shows the exact before and after values. The proposal is a review artifact, not a hidden mutation.

## 1:25–1:48 — Human approval boundary

Stage the proposal, briefly show Apply disabled, then approve.

Narration:

> The proposal is staged for a human decision. An apply attempt before approval is blocked. Only after the human approves this exact proposal does the apply action become available.

## 1:48–2:05 — Apply and report

Apply the approved change and generate the report.

Narration:

> The approved change updates the visible page snapshot from “Learn more” to “See how it works.” The workspace then records the activity and generates a concise report showing what was found and what was applied.

## 2:05–2:25 — Why WebMCP matters

Show the activity history, runtime signal, and manual fallback briefly.

Narration:

> WebMCP makes this workflow agent-friendly without removing the human interface. The agent gets reliable structured operations, while the person keeps visibility, approval, and an audit trail. The same handlers remain available as a transparent fallback in browsers without WebMCP.

## 2:25–2:30 — Close

Narration:

> BeforeApply: useful agent actions, visible human control.

## Recording rules

- Keep the final video under three minutes.
- Use audio; no copyrighted music.
- Start on the working app, not on signup or setup screens.
- Do not show private credentials or browser profile data.
- Use the final live URL and submitted repository version.
