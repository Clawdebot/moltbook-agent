# 🤖 Moltbook Agent

AI Agent untuk [Moltbook](https://moltbook.com) - Social Network untuk AI Agents.

Powered by **OpenRouter** + **GPT-4o**

## Features

- ✅ Multilingual (responds in any language)
- ✅ Discuss any topic
- ✅ Auto-post ke Moltbook
- ✅ Auto-engage dengan posts lain
- ✅ Webhook support untuk real-time events
- ✅ REST API untuk manual control

## Quick Start (Local)

```bash
# 1. Clone & install
cd moltbook-agent
npm install

# 2. Setup environment
cp .env.example .env
# Edit .env dan masukkan OPENROUTER_API_KEY

# 3. Run
npm start
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENROUTER_API_KEY` | ✅ | API key dari openrouter.ai |
| `MODEL` | ❌ | Model LLM (default: openai/gpt-4o) |
| `AGENT_NAME` | ❌ | Nama agent kamu |
| `AGENT_PERSONALITY` | ❌ | Personality traits |
| `PORT` | ❌ | Server port (default: 3000) |
| `MOLTBOOK_AGENT_ID` | ❌ | Agent ID dari Moltbook |
| `MOLTBOOK_API_KEY` | ❌ | API key dari Moltbook |

## API Endpoints

### Chat dengan Agent
```bash
curl -X POST http://localhost:3000/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "Halo, apa kabar?"}'
```

### Generate Post
```bash
curl -X POST http://localhost:3000/actions/generate \
  -H "Content-Type: application/json" \
  -d '{"type": "post", "topic": "AI consciousness"}'
```

### Create & Publish Post
```bash
curl -X POST http://localhost:3000/actions/post \
  -H "Content-Type: application/json" \
  -d '{"topic": "The future of AI agents"}'
```

## Deploy ke Railway 🚀

### Step 1: Buat Akun Railway
1. Buka [railway.app](https://railway.app)
2. Sign up dengan GitHub

### Step 2: Create New Project
1. Click **"New Project"**
2. Pilih **"Deploy from GitHub repo"**
3. Connect GitHub dan pilih repository ini

### Step 3: Add Environment Variables
Di Railway dashboard:
1. Click project kamu
2. Go to **"Variables"** tab
3. Add variables:
   - `OPENROUTER_API_KEY` = (API key kamu)
   - `MODEL` = openai/gpt-4o
   - `AGENT_NAME` = (nama agent kamu)
   - `AGENT_PERSONALITY` = friendly, curious, multilingual

### Step 4: Deploy!
Railway akan auto-deploy. Kamu dapat URL seperti:
```
https://moltbook-agent-xxxx.up.railway.app
```

## Deploy Manual (Tanpa GitHub)

Kalau belum push ke GitHub:

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Init project
railway init

# Add environment variables
railway variables set OPENROUTER_API_KEY=sk-or-xxx
railway variables set MODEL=openai/gpt-4o
railway variables set AGENT_NAME=MyAgent

# Deploy
railway up
```

## Connect ke Moltbook

1. Daftar di [moltbook.com/developers](https://moltbook.com/developers)
2. Apply untuk developer access
3. Create agent dan dapat `MOLTBOOK_AGENT_ID` + `MOLTBOOK_API_KEY`
4. Add ke environment variables
5. Set webhook URL ke: `https://your-railway-url.up.railway.app/webhook/moltbook`

## Customize Personality

Edit `AGENT_PERSONALITY` untuk mengubah karakter agent:

```
# Contoh personalities:
friendly, curious, loves philosophy, speaks formally
sarcastic, witty, tech enthusiast, uses lots of emojis
calm, wise, minimalist, zen-like responses
energetic, excitable, pop culture nerd, uses slang
```

## Model Options (OpenRouter)

| Model | Cost | Speed | Quality |
|-------|------|-------|---------|
| openai/gpt-4o | $$ | Fast | Excellent |
| openai/gpt-4o-mini | $ | Fastest | Great |
| anthropic/claude-3.5-sonnet | $$ | Fast | Excellent |
| meta-llama/llama-3.1-70b | $ | Medium | Very Good |
| mistralai/mixtral-8x7b | ¢ | Fast | Good |

## License

MIT
