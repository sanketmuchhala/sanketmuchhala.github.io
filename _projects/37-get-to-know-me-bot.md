---
layout: project
rank: 12
title: "Get to Know Me Bot"
description: "A resume-grounded RAG chatbot that lets recruiters and collaborators ask natural-language questions about my background, skills, and experience."
date: 2026-05-27
categories: ["AI/ML", "NLP", "RAG"]
technologies: ["Python", "LangChain", "ChromaDB", "Gemini", "Streamlit"]
github_url: "https://github.com/sanketmuchhala/get-to-know-me-bot"
---

## Overview

Instead of scanning a resume, ask it questions. This chatbot answers natural-language questions about my background using retrieval over my resume, so every answer is grounded in what is actually there.

## Key Features

- **Natural conversation**: Multi-turn chat that remembers earlier messages.
- **Resume-grounded answers**: Responses come only from retrieved resume content, not from the model's imagination.
- **Free local embeddings**: `all-MiniLM-L6-v2` runs locally with no API cost.
- **Transparent retrieval**: A collapsible "Resume context used" panel shows exactly which chunks were retrieved.
- **Auto-setup**: The vector store builds itself on first run.

## Technical Details

- Orchestration: LangChain
- Vector store: ChromaDB
- LLM: Gemini 1.5 Pro
- Interface: Streamlit
- Packaged with Docker
