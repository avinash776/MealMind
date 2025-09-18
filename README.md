# Smart Recipe & Meal Planner

A bright, student-friendly full-stack app to discover recipes, plan meals, generate grocery lists, and track nutrition.

## Tech
- Frontend: React + Vite + MUI + Zustand + dnd-kit + Recharts
- Backend: Node + Express + LowDB

## Run locally
1. Backend
   - Path: `backend`
   - Scripts: `npm run dev` (nodemon) or `npm start`
2. Frontend
   - Path: `frontend`
   - Scripts: `npm run dev` (Vite at http://localhost:5173)

Login from Profile with any username to enable saving plans and favorites.

## Features
- Discover: Search & filters, nutrition tooltips, favorites
- Recipe detail: step timers, substitution suggestions, ratings/comments
- Planner: drag from recipe palette onto weekly slots, save to backend
- Grocery: auto-aggregated list + local adds, printable
- Profile: simple login + favorites list

## Notes
- Backend seeds sample recipes on first run from `backend/data/recipes.seed.json`.
- API base: `http://localhost:4000` (see `frontend/src/lib/api.ts`).
