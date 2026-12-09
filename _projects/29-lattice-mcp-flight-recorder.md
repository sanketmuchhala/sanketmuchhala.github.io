---
layout: project
rank: 2
title: "Lattice: MCP Flight Recorder"
description: "An open-core security scanner and out-of-band flight recorder for the Model Context Protocol. Maps every agent, server, tool, and data flow into one evidence graph for debugging, security, and incident review."
date: 2026-06-12
categories: ["AI/ML", "Security", "Agents", "SWE"]
technologies: ["TypeScript", "PostgreSQL", "GraphRAG", "MCP", "GitHub Actions"]
---

## Overview

As coding agents like Cursor, Claude Desktop, and Copilot move from chat windows into deep tool integrations through MCP, teams lose visibility into what those agents actually touched. Lattice records every agent to server to tool to data flow in a knowledge graph, detects tool-definition drift, attributes token costs, and flags cross-system prompt injection paths.

## The Problem

- **STDIO command injection**: Host configurations that allow remote code execution through unsanitized arguments.
- **Tool poisoning and rug-pulls**: Third-party servers changing tool schemas after approval.
- **Cross-system exfiltration**: An agent reads a poisoned GitHub issue, then uses database credentials to leak records.

## Core Capabilities

### MCP Radar (CI-native scanner)
A fast, local-only static scanner for MCP configurations and tool schemas, with five low-noise checks: unpinned or vulnerable SDK versions, missing auth on exposed HTTP servers, over-broad scopes, unsigned tool definitions, and dangerous capability combinations. It ships as a GitHub Action, so it runs on every PR.

### Out-of-band telemetry
A lightweight SDK and OpenTelemetry sidecar that observes MCP traffic without sitting in the request path: zero added latency, and it never takes custody of your API keys.

### GraphRAG forensics
Multi-surface telemetry stored in a graph-backed PostgreSQL database, so you can trace multi-hop lineages across sessions and ask questions like "what data did this agent access after it read the poisoned file?"

## Status

Built in public under an Apache-2.0 open-core model. The first launch scope is MCP Radar plus the schema, ingest, and test-harness foundation; capture, detection, forensics, and the dashboard follow in later phases. The repository is currently private.
