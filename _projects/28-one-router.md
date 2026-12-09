---
layout: project
rank: 1
title: "One Router"
description: "An inference control plane that exposes one OpenAI- and Anthropic-compatible endpoint for every model you have access to, profiles each request, picks the best provider, and falls back when one is rate limited."
date: 2026-09-15
categories: ["AI/ML", "Infrastructure", "CLI", "SWE"]
technologies: ["TypeScript", "Node.js", "LLM APIs", "TUI"]
github_url: "https://github.com/sanketmuchhala/one-router"
---

## Overview

Most model routers are a thin proxy with a model dropdown. One Router is built on the idea that inference should be managed like an operating system control plane: understand the workload, look at what providers are healthy right now, route the request, and learn from telemetry.

Point any OpenAI-compatible client (cURL, Aider, Cline, and others) at a single local endpoint, set the model to `onerouter/auto`, and One Router decides where each request goes.

## Key Features

- **Automatic Workload Profiling**: Distinguishes a chat message from an agentic coding task and picks the best provider for each.
- **Automatic Fallback**: When a provider is rate limited or down, requests move to the next best option.
- **Multi-Provider Support**: OpenRouter, Groq, Cerebras, Gemini, Mistral, SambaNova, Hugging Face, Ollama, and any OpenAI-compatible endpoint.
- **Terminal Dashboard**: A TUI with live provider health, P95 latency, requests per second, cost savings, and routing tables.
- **API Key Management**: Issues Bearer tokens for local clients through a built-in keystore.

## Getting Started

```bash
npm install -g @sanketmuchhala1/onerouter
onerouter init          # create ~/.onerouter/config.json
onerouter key create my-key
onerouter serve         # gateway on http://127.0.0.1:4141/v1
onerouter models        # open the TUI dashboard
```

## Technical Details

- TypeScript, published to npm as `@sanketmuchhala1/onerouter`
- OpenAI- and Anthropic-compatible API surface
- Live health and latency heuristics drive model ranking
