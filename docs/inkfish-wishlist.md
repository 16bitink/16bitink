# InkFish: player wish list

A player sent this list on 2026-12-05. It is based on Feeding Frenzy, Fishy and other Flash fish games. We take their mechanics only, never their names or look.

## Status of every request

| # | Request | Status |
|---|---|---|
| 1 | Power-ups: speed boost, shield, flash strike bomb | Already in the game: energy drink (speed), tin can (shield), battery and firecracker (stun blasts) |
| 1 | Power-up: fury mode | **Open** (see below) |
| 1 | Power-up: magic mushroom | Skipped: drug association |
| 2 | A screen at the start of every level about the level | Already in the game: the intro card |
| 2 | A food bank of the fish you ate, after winning | Built in 1.1.0: "You ate" on the win card |
| 3 | Menu: start and exit | Already in the game: Play and "← 16bit.ink" |
| 3 | Menu: time attack | **Open** (see below) |
| 3 | Menu: credits | **Open** (see below) |
| 4 | Evolve into more fish, each with its own power | Already in the game: a new fish with its own ability every chapter |
| 5 | Background music | Built in 1.1.0: a theme and one track per pair of zones |
| 6 | A burp sound when you eat | Built in 1.1.0: a burp after a big meal |
| 7 | Named frenzy steps | Built in 1.1.0: Hungry, Frenzy, Ink Frenzy |
| 8 | Lower chomp pitch for bigger fish | Already in the game |
| 9 | Predators, with a warning sign showing where they come from | Already in the game: warning arrows for hunters |
| 9 | Sea mines | **Open** (see below) |
| 10 | Bonus levels with a timer | Partly in the game: rush levels have a clock. Separate bonus levels are **open** (see below) |

## Open requests

They are listed in the suggested build order.

### Sea mine (small)

- An old, rusty mine. It sinks from the surface like the other human-made items in `src/levels/items.ts`.
- A warning sign shows where it will land.
- If anything bumps it, it blasts every fish near it, the player included.
- It debuts at a set level and then rotates with the other harmful items.
- It fits the litter theme and adds a new danger to every level from its debut on.

### Fury mode (small)

- A rare helpful item. While it lasts, about 5 seconds, you can eat any fish, even the big ones.
- It must be a treat, never gross food: for example a hot chili pepper.
- Show it on the fish (a red tint or steam) and in the HUD.
- This is the request that feels most like Feeding Frenzy, and it makes good clips.

### Time attack (medium to large)

- A new mode for any level you have already beaten.
- Two possible rules: grow to the goal as fast as you can, or grow as big as you can in 90 seconds.
- Save the best time or best size for each level and show it on the map.
- This is the biggest replay value left. It gives players something to come back for, never a streak to keep.

### Credits (tiny)

- A short "Made by" page off the menu, or a panel in the Fish guide.
- It matters little to players, so do it with the next menu change.

### Bonus levels (skip, or fold into time attack)

- Rush levels already give levels with a clock.
- Separate bonus levels would add little beyond time attack.

## Not doing

- **Magic mushroom:** drug association.
- **An exit button that closes the game:** the game runs in a browser tab. "← 16bit.ink" already goes back to the site.
