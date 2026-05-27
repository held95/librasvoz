# Architecture

## System Overview

```
User Browser
    │
    ├── Records audio (MediaRecorder API)
    │
    ▼
Next.js Frontend (Vercel)
    │
    ├── POST /api/transcribe ──────────────► FastAPI Backend (Render.com)
    │                                            │
    │   ◄──── { text, confidence } ──────────── │── openai-whisper (PyTorch)
    │                                            │
    ├── POST /api/translate-libras ──────────► │
    │                                            │── sign-language-translator (PyTorch)
    │   ◄──── { glosses: [...] } ────────────── │── VLibras API (fallback)
    │                                            │
    ├── POST /api/cultural-context ─────────► │
    │   (SSE stream)                             │── Claude API (Anthropic)
    │   ◄──── data: {expression} ─────────────── │── Groq Llama 3 (fallback)
    │   ◄──── data: {summary}
    │   ◄──── data: {done}
    │
    ├── GET /animations/signs/OLA.json ──── Static files (no backend needed)
    │
    └── Three.js (WebGL) ──► Animate avatar bones with keyframe data
```

## Component Data Flow

```
RecordingButton
    │ blob + duration
    ▼
useMessageProcessor
    │
    ├─► transcribeAudio() ──► POST /api/transcribe
    │       │ text
    │       ▼
    ├─► translateToLibras() ──► POST /api/translate-libras
    │       │ glosses[]
    │       ▼
    ├─► avatarStore.setGlossQueue(glosses)
    │       │
    │       ▼ (subscribeWithSelector, no re-render)
    │   SignAnimator.useFrame()
    │       │ drives bone rotations @ 60fps
    │       ▼
    │   AvatarModel (Three.js skinned mesh)
    │
    └─► streamCulturalContext() ──► POST /api/cultural-context (SSE)
            │ SSE events
            ▼
        CulturalContextPanel (drawer)
            └─► ExpressionCard[]
```

## PyTorch Models

### Whisper (openai-whisper)
- Model: `base` (~145MB, balanced speed/accuracy)
- Language: Portuguese (pt)
- Runs on: CPU (Render free tier has no GPU)
- Cold start: ~2-3s; subsequent calls: ~1-3s per 5s audio

### Sign Language Translator
- Package: `sign-language-translator==0.3.3`
- Architecture: ConcatenativeSynthesis (text → gloss sequence)
- Language pair: Portuguese → Libras glosses
- Runs on: CPU
- Inference: ~50ms per sentence after warmup

## Animation System

```
Gloss list: ["BOA-TARDE", "COMO", "VOCE"]
    │
    ▼ glossMapper.ts
    │
    ├── BOA-TARDE → split → [BOA.json, TARDE.json]
    ├── COMO → exact → COMO.json
    └── VOCE → exact → VOCE.json
    │
    ▼ animationLoader.ts (parallel fetch + LRU cache)
    │
    ▼ SignAnimator.useFrame() @ 60fps
    │
    ├── PLAYING: lerp keyframe bones
    ├── TRANSITIONING: blend to neutral pose (150ms)
    └── IDLE: T-pose

Bone format (Mixamo rig):
    mixamorigRightShoulder: [x, y, z]  // Euler angles (radians)
    mixamorigRightArm:      [x, y, z]
    mixamorigRightForeArm:  [x, y, z]
    mixamorigRightHand:     [x, y, z]
    (+ left side for two-handed signs)
```
