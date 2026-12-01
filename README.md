# 🌻 Embergarden

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/janiyabautista613/best-gardening-game/rank.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/janiyabautista613/best-gardening-game/reward.svg)](https://make.fun/competitions/best-gardening-game-20261201-2200)

A little garden game for the [make.fun](https://make.fun/competitions/best-gardening-game-20261201-2200) bounty **"Make the best gardening game"** — 12 soil beds, four original crops, one watering can, and a 28-day season to make it pay.

## How to play

Serve the game (any static server) and open `game/index.html` in a desktop browser — it plays fully offline, keyboard + mouse, no network.

- **Plant** — click a seed in the seed pouch (keys `1`–`4`), then click an empty bed.
- **Water** — press `W` for the watering can, then click a bed. A damp bed grows overnight; a dry one stalls. The can holds 100 water; refill it free at the well.
- **Harvest** — click a ripe crop to sell it into your harvest basket for coins.
- **Buy seeds** — coins buy more seeds from the pouch. Quick Dew Lettuce pays fast; slow Golden Pumpkins pay big.
- **End the day** — `Enter` or the End Day button. Crops grow overnight, moisture fades, weeds sprout and aphids visit.
- **The season** — 28 days, four seasons of 7 days. Each season has a **star crop that pays double**: Dew Lettuce in Spring, Ember Pepper in Summer, Moon Melon in Autumn, Golden Pumpkin in Winter. Earn **1500 coins** by Day 28 to win the season.

Weeds steal empty beds (click to pull) and aphids stall growing plants (click to shoo). The season-end screen grades your harvest from D to S.

## The crops

| Crop | Days to ripe | Seed | Sells for | Star season |
| --- | --- | --- | --- | --- |
| Dew Lettuce | 2 | 5 | 7 | Spring |
| Ember Pepper | 3 | 9 | 14 | Summer |
| Moon Melon | 4 | 15 | 25 | Autumn |
| Golden Pumpkin | 6 | 28 | 50 | Winter |

## Files

- `game/index.html` + `game/src/` — the whole game, plain canvas JavaScript, no libraries, no network:
  - `config.js` — crops, seasons, layout, prices
  - `state.js` — the garden state and every rule (plant, water, grow, harvest, buy, weeds, pests)
  - `render.js` — everything drawn on the canvas
  - `input.js` — mouse and keyboard
  - `audio.js` — tiny synthesized sounds (Web Audio, no files)
  - `shots.js` — the `?shot=cover|harvest|end` scenes, which play the real rules forward for screenshots
  - `main.js` — boot, frame loop, and the `window.__game` test hook
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` (Node 22, stdlib only)
- `screenshots/` — real renders of the game's own code in Chromium
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Screenshots

The cover shows a mid-season garden: beds at every stage of growth, the watering can in the gardener's hand, the seed pouch and harvest basket, and the season calendar across the top.

## License

MIT — see [LICENSE](LICENSE). All art, names, and sounds are original, drawn and synthesized for this game.
