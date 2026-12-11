# InkShadow art test (2026-12-10)

Generations used: 12 of 20 (Flint 2, rat 2, tileset 1, Flint anims 4, rat anims 3).

| Asset | Tool / settings | id |
|---|---|---|
| Flint | create_character v3, side view, 64 px, cartoon proportions, black outline. Prompt: anthropomorphic white stoat apprentice mage, too-big ink-blue robe with cream trim, satchel, belt lantern, black tail tip | fc107e78-5fd3-4390-a2a4-268f98b54e4a |
| Flint anims (east only, template) | breathing-idle (4f), running-6-frames (6f), fireball = cast (6f), taking-punch = hurt (6f) | groups ee791b65.., de87aca2.., 9e1e60ce.., 25a90f1c.. |
| Ink Rat Blot | create_character v3, side, 48 px. Prompt: rat made of living ink, indigo, wet sheen, drips, pale eyes, tiny sword | 350336e0-ecfe-4e14-960c-77ca94629528 |
| Rat anims (east) | walking-6-frames (6f), breathing-idle (4f), lead-jab = attack (3f) | groups c9212e40.., ae5c8c69.., d310376f.. |
| Cellars tileset | create_sidescroller_tileset standard, 16 px, transition 0.25 | e8139fad-3dee-42f7-9f50-700973e615da (base tile 6c286444-b9c3-4988-b763-92b635297a4e) |

Files: `flint/`, `rat/` (rotations + animations/<name>/east/frame_NNN.png), `tileset_wang.png` (80x64), `tileset_godot.png`, `tileset_meta.json`, `shadow_rat.png` (code-made shadow look), `sheet.py`/`sheet.png` (frames x3), `compose.py` -> `screen_640.png` and `screen.png` (1280x720). Font: Ark Pixel 12 converted from the InkHeroes woff2 (`ark-pixel-12.otf`).

Shadow look and pool are made in code (compose.py `shadowize`): opaque pixels -> #0b0b12, 1 px #3d7bd9 rim, two light eyes.

## Honest notes
- Flint reads well (stoat head, robe, satchel) but the satchel/lantern are small and the lantern is barely visible; no roll made. Template clips feel generic: the cast is a fireball clip with a stray outlined fireball in some frames; hurt has a pink blob on the face in every frame (needs a retry or edit_animation).
- The rat reads as ink only by colour; the drips are a few stray pixels and the sword shows only in 2 attack frames (hidden in idle/walk). It is a humanoid rat, not a quadruped.
- The tileset is a single wood-framed block with a cream cap, not a full Wang set (odd sheet layout). The screen was built by cropping pieces (cap, brick, beam) by hand; the world is browner/darker than the cream-paper goal. Platforms and wall are plain.
- The shadow's eyes are tiny; the shadow silhouette is readable beside Flint.
- Flint is ~48 px tall in the 64 px frame, the rat ~34 px: scale fits the 640x360 / 16 px plan.
