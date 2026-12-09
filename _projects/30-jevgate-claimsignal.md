---
layout: project
rank: 3
title: "JevGate & ClaimSignal"
description: "Two systems built on TypeSafe AI's Jev decision model: JevGate routes institutional documents with calibrated, fail-closed policy logic, and ClaimSignal triages insurance claims with confidence routing and reproducible benchmarks."
date: 2026-10-23
categories: ["AI/ML", "Decision Systems", "Insurance", "Research"]
technologies: ["Python", "FastAPI", "TypeScript", "Vercel AI SDK", "Cloudflare Workers AI"]
github_url: "https://github.com/sanketmuchhala/jevgate"
---

## Overview

Jev is a non-autoregressive "System One" model: instead of generating text, it answers typed questions with calibrated probability distributions. These two projects explore how to build trustworthy decision pipelines on top of that, where the models supply probabilities and plain code owns the policy.

- **JevGate**: [github.com/sanketmuchhala/jevgate](https://github.com/sanketmuchhala/jevgate)
- **ClaimSignal**: [github.com/sanketmuchhala/ClaimSignal](https://github.com/sanketmuchhala/ClaimSignal)

## JevGate: Calibrated Policy Triage

JevGate reads an unstructured institutional document (a mission brief, a draft press release, a forwarded email) and decides whether it can proceed, which office must see it, whether it must be stopped, or whether a person has to look at it, with a confidence and reason for each verdict.

- **Hybrid System-1 / System-2**: Jev scores the document; a reasoning LLM sees only the specific propositions Jev was unsure about.
- **Thresholds scale with stakes**: High-stakes rules need stronger evidence to be cleared than standard ones.
- **Three-valued logic**: Only uncertainty that can actually change the outcome escalates to review.
- **Asymmetric trust**: The LLM can confirm risk but can never clear a high-stakes rule. A "yes" only counts with a verbatim quote from the document.
- **Fail closed**: If a model errors or times out, the document goes to human review and is never auto-cleared.

## ClaimSignal: Real-Time Claims Triage

A TypeScript claims triage service on Cloudflare Workers AI. Jev classifies claim type, scores suspicious inconsistencies, and answers four yes/no review questions in a single call.

- **Confidence routing**: High-confidence, low-risk claims auto-resolve triage; uncertain claims get an LLM second opinion and stay in human review.
- **Paired benchmarking**: Compares the Jev-first pipeline with an LLM-only baseline on latency, inference cost, accuracy, and fraud ranking.
- **Review workflow**: Authenticated endpoints, an optional durable D1 review queue, and idempotent submissions.

## Technical Details

- JevGate: Python FastAPI service for policy and routing; TypeScript reviewer service on the Vercel AI SDK
- ClaimSignal: TypeScript on Cloudflare Workers AI with D1
- Both pin the model version so tuned thresholds don't drift silently
