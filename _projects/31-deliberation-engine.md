---
layout: project
rank: 4
title: "Deliberation Engine"
description: "A multi-agent deliberation system that turns a vague stakeholder feature request into an audited, scope-bounded decision document, with a Proposer and Critic arguing under deterministic stopping rules."
date: 2026-10-18
categories: ["AI/ML", "Multi-Agent", "Agents"]
technologies: ["Python", "LLM APIs", "Multi-Agent"]
github_url: "https://github.com/sanketmuchhala/deliberation-engine"
---

## Overview

Multi-agent LLM loops usually fail in one of two ways: **sycophantic collapse**, where agents agree on vague terms almost immediately, or **unbounded drift**, where they argue forever or the final summary contradicts what was decided.

The Deliberation Engine keeps a hard boundary between the two kinds of work. The models supply proposals, critiques, and prose. Python owns the issue ledger, the stopping rules, the dependency links, and the structure of the decision document. It is modeled on a government CRM used across roughly 100 member countries, where contact and engagement history is diplomatically sensitive.

## How It Works

- **Opposing incentives**: The Proposer optimizes for shippability and schema simplicity. The Critic reviews for confidentiality, least privilege, staff turnover, and alert fatigue.
- **Deterministic stopping**: Python moves each issue through challenged, defended, revised, or conceded states to accepted or escalated-to-human, and never stops in round one.
- **Dependency chain**: Success criteria link to scope items, scope items to assumptions, and assumptions to issues. When an issue escalates, everything that depends on it moves to a "Pending Human Decision" list.
- **Acceptance fingerprints**: If the Proposer later changes anything an acceptance depended on, the issue reopens.
- **Validated turns**: Every turn is checked for unique IDs and real references, with one corrective retry.

## Output

A `decision_doc.md` whose lists are built from the ledger in code (the summarizer only writes prose, so it cannot drop an escalated risk or invent agreed scope), plus a full `sample_trace.json` of the deliberation.
