# Ember Isle — a tiny survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![make.fun · best-survival-game-20261130-2200 rank](https://make.fun/badge/best-survival-game-20261130-2200-rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![make.fun · best-survival-game-20261130-2200 reward](https://make.fun/badge/best-survival-game-20261130-2200-reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A castaway washes up on **Ember Isle** with nothing but the clothes on their back.
Gather wood, stone, berries and fiber before dark. Build a campfire for light and
warmth, raise a shelter to sleep through the night, and keep the wolves at bay.
Survive five dawns to win.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

WASD / arrows — move · E (hold) — gather · B — build · Q — eat · Z — sleep in shelter · R — restart

- **Day/night:** a full day lasts two minutes. Nights are dark; wolves hunt after dusk.
- **Gather:** trees give wood, rocks give stone, bushes give berries (they regrow by
  morning), grass gives fiber.
- **Build:** a campfire (5 wood, 3 stone) at the stone ring — light, warmth, and it
  roasts berries; a shelter (8 wood, 4 fiber) on the flat clearing — rest to mend,
  sleep to skip the night.
- **Stay alive:** hunger drains; eat berries or roast them at the fire. Starving eats
  your health. Wolves are slower than you but bite hard — the firelight drives them off.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# writes out/dossier.json, the summary the judge reads
```

## Layout

- `main.ts` — the entrypoint: copies `game/` + `screenshots/` to the output and
  writes `dossier.json` with the vendored make.fun library.
- `game/` — the playable game as static files: `index.html` + `src/` (config, world,
  render, main). No libraries, no network requests.
- `screenshots/` — four real renders of the game's own code (start, gather, night, build).
- `shots.json` — which scene each screenshot stages.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.

Made for [make.fun](https://make.fun/bounty/best-survival-game-20261130-2200) — "Make the best survival game".
