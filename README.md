# Krakatau Rush

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/korepsii1/krakatau-rush/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/korepsii1/krakatau-rush/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

Krakatau Rush is an original top-down 2D racing game in plain HTML5 and
JavaScript — no libraries, no network requests. Three laps around a volcano
against three AI rivals, on three original tracks: Krakatau Ring, Komodo
Twist, and Garuda Sweep. Four cars with different silhouettes and handling
(Garuda GT, Komodo K1, Banteng Buggy, Merapi M2), a 3-2-1-GO countdown,
drift smoke, skid marks, wall sparks, speed lines, engine sound, and a full
HUD with position, lap counter, standings, times, and speed. The AI field
uses rubber-banding, so the race stays close to the finish line.

## Play it

Open `game/index.html` in desktop Chrome — it plays straight from its own
files, no server or network needed. Or serve the `game/` folder with any
static server.

Controls: Arrow keys or WASD to drive, Space for the handbrake, P to pause,
M to mute, Enter to confirm. The mouse clicks the menu cards to pick a track
and a car.

## Files

- `game/` — the playable game (static files: `index.html` plus `src/`)
- `screenshots/` — four real renders of the game
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` (via `vendor/makefun-game.ts`)
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from
  the competition kit

## Screenshots

![Race](screenshots/1-race.jpg)
![Start](screenshots/2-start.jpg)
![Overtake](screenshots/3-overtake.jpg)
![Finish](screenshots/4-finish.jpg)

---

<sub>Entered on [make.fun](https://make.fun/?ref=yqqyfpv2&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>
