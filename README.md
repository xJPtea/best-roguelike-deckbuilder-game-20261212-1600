# Every Card You Discard, the Boss Draws

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xJPtea/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/xJPtea/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder for the [Best Roguelike Deckbuilder Game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) bounty on make.fun. You are the Scribe, climbing ten floors of the Archive. The twist, in one sentence: **every card you discard is stolen by the boss, who plays it back at you.**

## The twist

Discarding is never free. Right-click a card (or press D) and it leaves your hand — and a copy goes into the **Boss's Stolen Hand** panel, where you can watch the pile grow, card by card, with its damage printed next to it. On floor 10, **THE ARCHIVIST** plays the whole stolen hand back at you in one turn. Cards with Exhaust can never be stolen, so Exhaust becomes a defence, not just deck-thinning.

The Archivist also remembers. It quotes back the card you discarded most: *"You discarded Strike 4 times. I kept every one."*

## What's in the game

- **Deckbuilder combat** — 15 original cards (attacks, blocks, draw, energy, heal, weaken), 3 energy a turn, draw 5, enemy intents shown before every hit.
- **10 floors, branching map** — fights, elites, a shop, rest sites, and the final boss. The map shows the whole road ahead; every floor ends the run one step closer to the Archivist.
- **Progression systems** — pick 1 of 3 cards after every win; gold to spend in the shop; 3 relics (Brass Quill draws +1, Wax Seal opens combat with 6 Block, Torn Page turns your first discard each turn into +1 Energy).
- **Attract mode** — the game plays itself from the moment the page opens. Press any key or click to take over mid-run.
- **Boss fight** — the Archivist's stolen-hand intent, which deals the summed damage of everything you ever discarded.

## Controls

- **Click** a card to play it · **Right-click** (or **D**) to discard it — the boss keeps a copy
- **1–5** play a hand card · **E** end turn · **R** restart after a run ends
- **Click** a glowing room on the map to enter it

## Play it

Static files, no build step, no network requests:

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshots

1. Floor 4 mid-combat: full HUD, stolen hand, Archivist's memory
2. The 10-floor branching map
3. Victory card reward — choose 1 of 3
4. Floor 10: the Archivist plays 9 stolen cards back

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library. Two runs write byte-identical output.
