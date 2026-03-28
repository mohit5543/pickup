# PickUp

PickUp is a context-resume app built for moments when people come back to something and cannot immediately remember where they left off.

Instead of only storing notes, PickUp keeps track of:

- what the user was doing
- important milestones
- the next best step
- an AI-generated response that helps them resume quickly

It is designed to work for more than coding. The same flow can support studying, cooking, planning, writing, home tasks, side projects, and everyday life.

## What It Does

- Create contexts for anything you want to return to later
- Save locally by default
- Enable sync to push contexts to a shared Notion workspace
- Ask AI to summarize where you left off
- Capture milestones and next steps
- Archive and restore contexts
- Export a context as text
- Search contexts by title, notes, or milestones

## How It Works

### Logged out

- Data is saved locally in the browser
- The app is fully usable without signing in

### Sync enabled

- The user enables sync with the built-in app login
- Context data is also pushed to Notion
- Existing local contexts can continue syncing after login

## Tech Stack

### Frontend

- React
- Vite
- Tailwind CSS
- Framer Motion
- React Router

### Backend

- Node.js
- Express
- OpenRouter for AI responses
- Notion API for cloud sync and contact storage

## Project Structure

```text
pickup/
  backend/
    server.js
    .env.example
  frontend/
    src/
      components/
      pages/
      services/
```

## Setup

### 1. Install dependencies

Frontend:

```bash
cd frontend
npm install
```

Backend:

```bash
cd backend
npm install
```

### 2. Configure backend environment

Create `backend/.env` using `backend/.env.example`:

```env
PORT=5000
OPENROUTER_API_KEY=your_openrouter_key
FRONTEND_ORIGIN=http://localhost:5173
ALLOWED_ORIGINS=
NOTION_TOKEN=your_internal_notion_token
NOTION_CONTEXTS_DB=your_contexts_database_id
NOTION_MESSAGES_DB=your_messages_database_id
```

Create `frontend/.env` using `frontend/.env.example` only if you want to point the frontend at a custom backend URL:

```env
VITE_API_BASE_URL=http://localhost:5000
```

### 3. Start the backend

```bash
cd backend
npm start
```

### 4. Start the frontend

```bash
cd frontend
npm run dev
```

Open the app at:

```text
http://localhost:5173
```

## Important Notes

- The current competition version uses a simple built-in sync toggle/login instead of third-party OAuth.
- Logged out users stay local only.
- Sync-enabled users save to a shared Notion database configured by the project owner.
- The app depends on a valid OpenRouter API key for AI replies.
- Secrets must stay only on the backend host. Do not put Notion or OpenRouter keys in frontend env vars.
- For deployment, set `FRONTEND_ORIGIN` on the backend to your frontend domain.

## Before Uploading To GitHub

Use this quick checklist before pushing the project:

1. Keep `backend/.env` local only and never upload it.
2. Only commit `.env.example` files, never real `.env` files.
3. Make sure your frontend env contains only `VITE_API_BASE_URL`.
4. Put all real secrets only in Render environment variables.
5. If any real key was ever shared publicly before, rotate it first.

Real secrets should exist only in:

- your local `backend/.env`
- your Render dashboard env vars

They should not exist in:

- GitHub
- Vercel env vars, except `VITE_API_BASE_URL`
- screenshots, videos, or submission text

## Deployment

### Recommended free setup

- Frontend: Vercel
- Backend: Render

This repo is already prepared for that setup:

- [frontend/vercel.json](/D:/Dev_community_challanges/pickup/frontend/vercel.json) adds the SPA rewrite needed for React Router
- [render.yaml](/D:/Dev_community_challanges/pickup/render.yaml) defines the backend service for Render

### Deploy frontend to Vercel

1. Import the repo into Vercel
2. Set the root directory to `frontend`
3. Framework preset: `Vite`
4. Build command:

```bash
npm run build
```

5. Output directory:

```text
dist
```

6. Add this environment variable in Vercel:

```env
VITE_API_BASE_URL=https://your-render-service.onrender.com
```

### Deploy backend to Render

1. Create a new Render web service from this repo, or use the included `render.yaml`
2. Set the root directory to `backend` if doing it manually
3. Build command:

```bash
npm install
```

4. Start command:

```bash
npm start
```

5. Add these environment variables in Render:

```env
NODE_ENV=production
FRONTEND_ORIGIN=https://your-vercel-project.vercel.app
ALLOWED_ORIGINS=
OPENROUTER_API_KEY=your_openrouter_key
NOTION_TOKEN=your_notion_token
NOTION_CONTEXTS_DB=your_contexts_database_id
NOTION_MESSAGES_DB=your_messages_database_id
```

If you use a custom frontend domain or Vercel preview URLs, you can add extra allowed origins in:

```env
ALLOWED_ORIGINS=https://your-preview-domain.vercel.app,https://your-custom-domain.com
```

### Deployment notes

- Render free services can take a short time to wake up on the first request after inactivity.
- Keep all secrets on Render only.
- Never put Notion or OpenRouter keys into `VITE_*` frontend env vars.

## Demo Flow

For a competition demo, this is the clearest flow:

1. Open the app and create a new context.
2. Add a few notes about what you are doing.
3. Show how milestones and next steps appear.
4. Ask: `What was I doing?`
5. Show the AI response summarizing the saved context.
6. Enable sync.
7. Show that the same context is now synced to Notion.
8. Archive or export a context to show the extra polish.

## Key Pages

- Home: product story and positioning
- App: dashboard of contexts
- Context: notes, AI help, milestones, export, archive
- About: design philosophy and product intent
- Contact: feedback form saved to Notion

## Current Status

Competition-ready version includes:

- local-first usage
- optional Notion sync
- AI resume flow
- milestone tracking
- next-step guidance
- search
- archive/restore
- export
- polished copy for broader multi-use positioning

## Verification

Frontend production build passes with:

```bash
cd frontend
npm run build
```

## Future Improvements

- per-user Notion workspace selection
- richer session summaries
- smarter milestone grouping
- mobile UX refinement
