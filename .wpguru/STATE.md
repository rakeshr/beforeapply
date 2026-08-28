# Project State

## Current
- Project: WebMCP Challenge
- Location: `G:\\My Drive\\Project\\rakesh.in\\webmcp-challenge`
- Status: MVP implemented, locally verified, and deployed to a live preview.
- Live preview: `https://webmcp-challenge.pages.dev/`
- Direction: a general-purpose human-agent web change-review workspace; not WordPress-specific.
- Challenge deadline: September 3, 2026 at 1:00 p.m. PT / September 4, 2026 at 1:30 a.m. IST.

## Verified requirements
- Working hosted URL accessible in ChatGPT Desktop browser or Chrome WebMCP.
- Public source repository with a visible open-source license.
- English project description.
- Public YouTube demo under three minutes with audio.
- Existing projects must document meaningful WebMCP work added after August 25; this project is intentionally new.

## Current milestone
Build a self-contained demo that visibly supports:
`inspect -> explain -> propose -> preview -> human approve/reject -> apply -> report`.

## Local MVP verification
- Static UI and in-memory state machine are implemented.
- WebMCP registration includes 12 strict tool schemas with explicit side-effect descriptions.
- Manual fallback uses the same handlers and approval gate.
- `node --check app.mjs`, `node --check state.mjs`, and `node smoke-test.mjs` pass.
- Local HTTP preview returned 200 for all primary assets.
- Headed browser smoke path completed through inspect, find, explain, prepare, preview, stage, approve, apply, report, and reset.
- Native WebMCP runtime verified in Chrome 151 with the WebMCP testing flag: 12 tools discovered and the complete native tool journey passed.
- Dedicated public repository verified: `https://github.com/rakeshr/beforeapply` (public, main branch, MIT license).
- Public YouTube demo verified: `https://youtu.be/54aHwd7bH7o` (2:10/2:11, audio present, transcript matches the recorded WebMCP workflow).
