---
layout: project
rank: 11
title: "Agentic System Patterns"
description: "A reference implementation for production-grade AI agents, focused on separating reasoning from tool execution and state, persistent graph memory, and documented architecture decisions."
date: 2026-05-22
categories: ["AI/ML", "Agents", "System Design"]
technologies: ["Python", "GraphRAG", "Mermaid"]
github_url: "https://github.com/sanketmuchhala/agentic-system-patterns"
---

## Overview

A reference implementation and practice sandbox for building production-ready autonomous agents. The focus is on the architecture around the model: where state lives, how tools are executed, and how decisions are recorded.

## Core Principles

1. **Separation of concerns**: LLM orchestration is strictly isolated from tool execution and memory storage.
2. **Persistent graph memory**: A graph store holds agent state and relationships, cutting redundant token usage.
3. **Docs as code**: Architecture and agent flows are documented with Mermaid diagrams.

## Architecture

The core pattern is an iterative reflection loop: a router agent queries graph memory for past context (GraphRAG), executes a specialized tool from the registry, writes new findings back to memory, and repeats until the mission is complete.

Architecture decisions are tracked as formal ADRs, starting with ADR-001: decoupling LLM reasoning from tool execution and state management.
