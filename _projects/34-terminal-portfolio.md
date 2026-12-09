---
layout: project
rank: 9
title: "Terminal Portfolio"
description: "This portfolio reimagined as a macOS-style desktop: a working Terminal where projects are directories, plus Finder, Spotlight-style search, a Dock, and a guided tour."
date: 2026-09-10
categories: ["Web Development", "UI/UX", "SWE"]
technologies: ["TypeScript", "Vite", "Playwright", "CSS"]
demo_url: "https://terminal.sanketmuchhala.com"
---

## Overview

A second way to explore my work: a forest-themed macOS Sequoia-style desktop with native icon artwork, a menu bar, a glass Dock, and a Terminal window. Projects are directories you can `cd` into, `cat` the README of, and `inspect` for verified details, and `graph` connects them to the skills behind them.

## Try It

```text
ls
cd projects
cd LexOrchestrator
cat README.md
inspect LexOrchestrator
graph python
```

`tour` starts a short introduction, and `help` documents every command and the read-only virtual filesystem.

## Key Features

- **Real desktop interactions**: Draggable, maximizable windows with working traffic lights; closing or minimizing keeps your session.
- **Spotlight-style search**: Cmd+Space (or Ctrl+Space) searches commands, projects, and skills.
- **Finder and Notes**: Finder opens projects, Notes shows the introduction, and desktop files open with a double-click.
- **Verified content**: The portfolio snapshot is checked against this site's source, so the terminal never drifts from the real project data.

## Quality

Typecheck, lint, unit tests, and Playwright browser tests at desktop, laptop, tablet, and phone sizes, including screenshots and axe accessibility scans.

## Live

[https://terminal.sanketmuchhala.com](https://terminal.sanketmuchhala.com)
