# Decisions

## 2026-08-27

### General-purpose scope
The challenge app must not be WordPress-only. The core concept is applicable to website pages, campaign content, storefronts, documentation, and other structured web workspaces.

### Product direction
Build a human-agent change-review workspace. The agent inspects the current workspace, prepares changes, and updates a visible preview. The human reviews and approves important changes before they are applied.

### Fresh project
Do not reuse Site Doctor, Rudra Recall, Rudra Audit It, or another pre-existing product as the challenge submission. A fresh project avoids ambiguity around the August 25 meaningful-extension rule.

### Demo architecture
Use deterministic in-browser demo data and local state. No real client credentials, private site data, or required paid API should be necessary for judges to test the core flow.

### Hosting
Cloudflare Pages is the planned production host. The challenge source will be kept separate from Rakesh's private code-backup repositories because the official rules require a public repository.

### Safety
Separate prepare/stage from apply. No destructive or external action should happen without a visible human approval step. Do not expose secrets through tool schemas or tool results.
