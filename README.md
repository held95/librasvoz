# 🤟 LibrasVoz

> Grave um áudio como no WhatsApp e um avatar 3D traduz para Libras em tempo real, com explicação de expressões idiomáticas e contexto cultural.

[![Deploy Frontend](https://img.shields.io/badge/Vercel-Frontend-black?logo=vercel)](https://librasvoz.vercel.app)
[![Deploy Backend](https://img.shields.io/badge/Render-Backend-46E3B7?logo=render)](https://librasvoz-api.onrender.com)
[![CI](https://github.com/SEU_USUARIO/librasvoz/actions/workflows/ci.yml/badge.svg)](https://github.com/SEU_USUARIO/librasvoz/actions)

## ✨ Funcionalidades

- 🎙️ **Gravação de áudio** estilo WhatsApp (push-to-hold)
- 📝 **Transcrição automática** com Whisper (PyTorch local, sem custo de API)
- 🤟 **Tradução para Libras** com modelo PyTorch seq2seq + fallback VLibras Gov API
- 🧍 **Avatar 3D** animado com sinais de Libras (Three.js + GLTF skinned mesh)
- 📚 **Contexto cultural** — explica expressões idiomáticas e ditados (Claude API)
- 🔤 **Soletração manual** como fallback para palavras desconhecidas

## 🏗️ Arquitetura

```
┌─────────────────────┐        ┌──────────────────────────┐
│   Frontend (Vercel) │        │    Backend (Render.com)   │
│                     │        │                          │
│  Next.js 15 + R3F   │◄──────►│  FastAPI + PyTorch       │
│  Three.js Avatar    │  HTTP  │  ├── Whisper (base)       │
│  WhatsApp UI        │  SSE   │  ├── SLT PT→Libras        │
│  Cultural Panel     │        │  ├── VLibras API (fallback)│
└─────────────────────┘        │  └── Claude API           │
                               └──────────────────────────┘
```

## 🚀 Quick Start

### Pré-requisitos
- Node.js 20+
- Python 3.11+
- ffmpeg (para Whisper)

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download pt_core_news_sm
cp .env.example .env   # adicionar ANTHROPIC_API_KEY e GROQ_API_KEY
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local   # adicionar NEXT_PUBLIC_API_URL
npm run dev
```

Acesse: [http://localhost:3000](http://localhost:3000)

## 🧪 Testes

```bash
# Backend
cd backend
pytest tests/ --cov=app --cov-report=term-missing

# Frontend
cd frontend
npm run test        # vitest unit + integration
npm run test:e2e    # playwright
```

## 🌐 Deploy

Ver [docs/deployment.md](docs/deployment.md)

## 📖 Documentação

- [Arquitetura](docs/architecture.md)
- [API Reference](docs/api.md)
- [Glossário Libras](docs/libras-glosses.md)
- [Deploy](docs/deployment.md)

## 🤝 Contribuição

Este projeto usa Libras (Língua Brasileira de Sinais) e visa aumentar a acessibilidade para a comunidade surda brasileira.

## 📄 Licença

MIT
