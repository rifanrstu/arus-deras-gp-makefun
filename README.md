# Arus Deras GP — Balap Pesisir Senja

[![make.fun bounty](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rifanrstu/arus-deras-gp-makefun/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/rifanrstu/arus-deras-gp-makefun/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

An original pseudo-3D racing game for the make.fun
[best racing game bounty](https://make.fun/c/best-racing-game-20261202-2000):
a sunset grand prix on an Indonesian coastal road — sea on your left,
cliffs and palm trees on your right, five rival cars to hunt down over
three laps.

## Play

```sh
node serve.ts --port 8091
# open http://localhost:8091
```

- **Drive:** Arrow keys or WASD (mouse steers at the screen edges)
- **Handbrake / drift:** Space
- **Start / restart:** Enter or click · **Pause:** P · **Mute:** M

Countdown start, three laps, sector checkpoints, a chequered finish line
that ends the race, live position against five AI rivals with
rubber-banding, off-road and contact slowdowns, drift sparks, a track
minimap, and WebAudio engine/checkpoint/finish sounds made in code.
No network requests; everything runs from the static files in `game/`.

## Layout

- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/track.js` — the coastal circuit as road segments
- `game/src/render.js` — pseudo-3D road, coast scenery and vector cars
- `game/src/race.js` — physics, rivals, laps, checkpoints, finish
- `game/src/hud.js` — speed/lap/position panels, minimap, banners, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio sounds
- `screenshots/` — real renders of the game (grid start, coast curve
  drift, sunset chase, finish line)

## License

MIT — see `LICENSE`.
