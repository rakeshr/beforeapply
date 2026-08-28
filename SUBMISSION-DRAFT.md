# Devpost Submission Draft

## Project

- Project name: `BeforeApply`
- Elevator pitch: `An agent inspects web work and prepares reversible changes for a human to review, approve, and apply—with a clear before-and-after trail.`
- App status: New project
- Submitter type: Individual
- Country: India
- Live URL: https://webmcp-challenge.pages.dev/
- Public repository: https://github.com/rakeshr/beforeapply
- Demo video: https://youtu.be/54aHwd7bH7o

## Testing instructions

No login or credentials are required.

Open the live URL in a WebMCP-capable browser. When WebMCP is available, the page registers 12 structured tools through `document.modelContext.registerTool()`.

To reproduce the workflow:

`Inspect current page → Find priority issues → Explain → Prepare → Open before / after → Stage for approval → Approve → Apply approved change → Generate report.`

The manual fallback is also visible on the page and uses the same state handlers and approval gate. Use Reset demo to restore the original seeded state.

## WebMCP agent/client testing answer

Chrome 151 with `chrome://flags/#enable-webmcp-testing` enabled was used to verify the native WebMCP surface. A controlled in-page client discovered the registered tools with `document.modelContext.getTools()` and executed the complete workflow with `document.modelContext.executeTool()`. The headed-browser manual fallback was also tested. Native ChatGPT Desktop agent testing remains a separate environment check.

## AI tools leveraged

Hermes Agent and OpenAI Codex-assisted coding workflows were used for planning, implementation, debugging, and verification. The final project behavior and submission claims are reviewed for accuracy.

## Learning level

Choose the highest positive option equivalent to `A lot` or `Significant learning`.

## Career value

Choose `Yes`.

## Final checklist before submission

- [x] Live URL works over HTTPS.
- [x] Public GitHub repository exists.
- [x] MIT license exists at repository root and is detected by GitHub.
- [x] App has a real WebMCP registration path.
- [x] Native Chrome WebMCP getTools/executeTool path verified.
- [x] Manual fallback and approval gate verified.
- [x] Public YouTube demo under three minutes with audio (2:10/2:11): https://youtu.be/54aHwd7bH7o
- [x] YouTube thumbnail verified on the live listing.
- [ ] Add YouTube URL to Devpost.
- [ ] Review the final Devpost page.
- [ ] Check the rules agreement.
- [ ] Submit before the deadline.
