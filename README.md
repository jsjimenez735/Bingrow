# Bingrow — Dare Draw

A dramatic podcast dare-drawing game inspired by bingo ball cages and World Cup draws.

## Setup

```bash
cd ~/Desktop/Bingrow
npm install
npm run dev
```

Then open http://localhost:5173 in your browser.

## How to use

- Click **DRAW DARE** (or press **Spacebar**) to spin the cage and reveal a dare
- Dares are removed from the pool after being drawn — no repeats
- Click anywhere or press **Escape** to dismiss the reveal
- Click **RESET** to restore all dares and clear history
- Toggle **🔊** to turn sounds on/off
- Click **PRESENT** to hide editing controls for a cleaner on-screen look
- Click **▼ DARE EDITOR** to add, edit, or remove dares

## Features

- Spinning ball cage animation
- Dramatic ball-opens-paper-scroll reveal
- Confetti + sound effects on reveal
- localStorage persistence (dares, history, remaining pool)
- 25 default dares included
- Fullscreen-friendly dark cinema UI
