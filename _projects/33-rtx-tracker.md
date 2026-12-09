---
layout: project
rank: 8
title: "RTX 5090 Tracker"
description: "A live restock tracker for the RTX 5090 Founders Edition at MSRP, with verified restock history, retailer checks every 15 minutes, and a TimesFM forecast of the next drop."
date: 2026-12-07
categories: ["Data Science", "Forecasting", "Web Development"]
technologies: ["Python", "TimesFM", "GitHub Actions", "Railway", "JavaScript"]
github_url: "https://github.com/sanketmuchhala/rtx-tracker"
demo_url: "https://sanketmuchhala.com/rtx-tracker/"
---

## Overview

Finding an RTX 5090 Founders Edition at its $1,999 MSRP is mostly luck and refresh buttons. This tracker watches the original US product pages for cards sold directly by the retailer, keeps a verified history of every restock, and forecasts when the next one is likely.

## Retailers Monitored

- Best Buy (SKU 6614151, sold by Best Buy)
- NVIDIA Marketplace (fulfilled by NVIDIA)
- Newegg (sold by Newegg)
- Walmart (sold by Walmart)

## Key Features

- **Live status**: A stock checker runs every 15 minutes through GitHub Actions, with live retailer checks served from Railway.
- **Verified restock dataset**: FE-at-MSRP availability events, daily availability from January 2025 onward, and a separate file of everything deliberately excluded, with reasons.
- **Forecast**: A 30-day TimesFM 2.5 forecast, compared against a baseline, with its limitations documented.
- **Agent API**: A read-only API guide so AI agents can query the tracker directly.

## Live Tracker

[https://sanketmuchhala.com/rtx-tracker/](https://sanketmuchhala.com/rtx-tracker/)
