---
layout: project
rank: 10
title: "AirNet: US Airport Network"
description: "An interactive network-theory visualization of the US domestic flight network: shortest paths, hub rankings, airline filters, and a hub-disruption simulator showing how failures cascade."
date: 2025-10-13
categories: ["Data Visualization", "Graph Theory", "Data Science"]
technologies: ["React 18", "Leaflet", "Vite", "Python"]
github_url: "https://github.com/sanketmuchhala/Project-AirNet"
demo_url: "https://network-graph-delta.vercel.app"
---

## Overview

Inspired by Veritasium's video on network theory and the small-world problem, AirNet turns real US airport data into an interactive map that shows degrees of separation, clustering, preferential attachment, and network vulnerability.

It covers 120+ real US airports with verified IATA codes and accurate coordinates, including Alaska, Hawaii, Puerto Rico, and Guam.

## Key Features

- **Interactive map**: Leaflet map with zoom, pan, satellite view, and a true dark mode.
- **Airport details**: Click any airport to see its connectivity score, every connected airport, and the airlines serving each route.
- **Shortest path finder**: Find and highlight routes between any two airports, with city-name autocomplete.
- **Network statistics**: Average degrees of separation and the top 10 hubs by connectivity, computed live.
- **Airline filtering**: Filter by 10 major US airlines to see each one's hub structure.
- **Hub disruption simulator**: Knock out a major hub (weather, technical failure) and watch the effect cascade across the network.

## Live Demo

[https://network-graph-delta.vercel.app](https://network-graph-delta.vercel.app)
