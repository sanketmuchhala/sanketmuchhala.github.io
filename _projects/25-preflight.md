---
layout: project
rank: 7
title: "PreFlight"
description: "Test your go-to-market before takeoff. An open-source simulator for B2B founders that generates AI buyer personas, scores their reactions to cold-email angles, and returns the objections to prepare for and a 7-day outbound plan."
date: 2026-03-19
categories: ["AI/ML", "Simulation", "Full-Stack"]
technologies: ["Vue 3", "Flask", "Python", "LLM APIs", "Docker"]
github_url: "https://github.com/sanketmuchhala/PreFlight"
demo_url: "https://gtm-s-imulator.vercel.app/"
---

## Overview

Most GTM failures happen because founders never test their assumptions. PreFlight (previously GTM Simulator) simulates what happens when your message hits real buyer types, before you send a single real email. Describe your product and buyer, shape the audience, and get AI buyer personas, scored reactions to several cold-email angles, the objections to prepare for, and a 7-day outbound plan that respects local outreach law.

This project is a customized fork of the MiroFish swarm intelligence engine; please check out the original repo as well: [MiroFish](https://github.com/666ghj/MiroFish).

## How It Works

1. **Brief**: Your product, ICP, pricing, channel, pain point, and goal.
2. **Audience**: Buyer role mix (decision maker, champion, evaluator), regions, company sizes, industries, current tools, and five behavior traits.
3. **Market intelligence**: For each region, cold-outreach rules per country, buying culture, fiscal year-ends, public holidays, World Bank indicators, and this week's headlines.
4. **Personas**: 12 by default (up to 500), generated in parallel batches that follow the audience and live market context.
5. **Message testing**: 2 to 5 cold emails, each on a different angle.
6. **Reactions**: Every persona scores every email for interest, clarity, trust, and urgency, three times in shuffled order. The winner is reported with its win rate.
7. **Report**: Winning angle, top objections with rebuttals, best segment, risks, and a 7-day experiment.

## Built to Be Trusted

- **Repeated, not one-shot**: Reactions run three times; a winner that flips between runs is called a tie.
- **No silent fake data**: If the AI service is unavailable, sample data is clearly labelled with the reason. Partial results are never padded.
- **Sources on everything live**: Economic data shows its year; outreach rules are marked settled or contested.

## Idea Studio

Not sure what to simulate yet? Idea Studio lets you talk an early idea through with an AI co-founder. It asks one question at a time (Mom Test style), labels every field as stated, guessed, or evidence-backed, computes a clarity score in code, and searches Tavily, Exa, Hacker News, and GitHub to answer "why hasn't this been built yet?" At clarity 60, it hands the idea straight to the buyer-persona simulation.

## Technical Details

- Frontend: Vue 3 (Composition API)
- Backend: Flask, Python 3.11
- Simulation Engine: Powered by MiroFish / OASIS
- Architecture: No-DB, file-system persistence with deterministic, cached results per run

## Live Demo

[https://gtm-s-imulator.vercel.app/](https://gtm-s-imulator.vercel.app/)
