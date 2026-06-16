# Neon Dash 2

A colorful HTML canvas rhythm-runner prototype inspired by fast obstacle games. It is dependency-free, so it can live in a GitHub repo and deploy directly on Vercel.

## Run Locally

```bash
npm run dev
```

Open `http://localhost:5173`.

## Deploy To Vercel

1. Push this folder to GitHub.
2. Import the repo in Vercel.
3. Use the folder that contains `index.html` as the Vercel root directory.
4. Set Framework Preset to `Other`.
5. Leave Build Command empty.
6. Leave Output Directory empty or set it to `.`.

## Future Supabase Hooks

The current high score uses `localStorage` in `game.js` through the `scoreStore` object. Later, that object can be replaced with Supabase reads and writes for accounts, leaderboards, saved cosmetics, or level progress without changing the game loop.
