---
layout: project
rank: 5
title: "Voice 4.0 Core"
description: "A low-latency Hinglish voice agent prototype for noisy 8 kHz contact-center calls, with server-side transcription and an agent that only asks to clarify when the uncertainty actually matters."
date: 2026-11-22
categories: ["AI/ML", "NLP", "Speech", "Agents"]
technologies: ["Python", "faster-whisper", "Streamlit", "Speech Recognition"]
github_url: "https://github.com/sanketmuchhala/voice4-core"
---

## Overview

Contact-center calls are hard for speech systems: low-bandwidth 8 kHz audio, background noise, code-switched Hinglish, and details like names, booking codes, and street addresses that have to be exactly right. Voice 4.0 Core is an MVP for that environment.

It records speech in the browser and transcribes it on the Python server with a local `faster-whisper` model, so it does not depend on a browser vendor's speech-recognition service.

## What It Demonstrates

- Live microphone recording in the browser
- Server-side transcription across varied accents
- Word-level timestamps and decoding confidence
- Retained audio, alternate decoding hypotheses, and task context
- A unified agent decision to **clarify only consequential uncertainty** instead of asking the caller to repeat everything
- Context modes for customer names, booking codes, street addresses, and general English

## Technical Details

- Python with Streamlit for the MVP interface
- Local `faster-whisper` models (`base.en` recommended as the speed and accuracy balance)
- An earlier browser-only prototype is kept as a static build for comparison
