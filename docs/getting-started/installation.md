---
type: Guide
title: Installation
description: Install Swift Developer across Claude Code, OpenAI Codex, and Google Antigravity.
status: stable
tags: [installation, quickstart, swift-developer]
generated:
  by: plugin-forge/0.4.0
  at: "2026-12-14T18:36:34Z"
stale_after: "2027-06-12T00:00:00Z"
---

# Installation

## Claude Code

```bash
/plugin install swift-developer --marketplace Helms-AI/marketplace
```

Or via CLI:

```bash
claude plugin marketplace add Helms-AI/marketplace
claude plugin install swift-developer@helms-ai
```

## OpenAI Codex

```bash
codex plugin marketplace add https://github.com/Helms-AI/marketplace
codex plugin add swift-developer@helms-ai
```

## Google Antigravity

Copy the vendored `plugins/swift-developer` directory into `~/.gemini/config/plugins/swift-developer`.

Return to [Swift Developer Overview](overview.md).
