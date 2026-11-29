# InkRoad art: how it is made

Painted with the ElevenLabs image models (no PixelLab). Flow `pxhCJTx7cUrBkOKUGktJ`; the style node is `wwlsarYhIkQePfSgqTV7` (docs/inkroad/style-reference.png).

1. `creative_edit_image`, model `gpt-image-2.5-sunburst`, `generations_count: 1`, `connect_from: ["wwlsarYhIkQePfSgqTV7"]`. Start the prompt with "Using exactly the art style, palette, light and camera angle of this picture (orthographic, looking north, tilted about 60 degrees so flat roofs are seen almost square and the south front wall is seen as a shorter strip, no perspective, no rotation, side walls not visible), make a game sprite sheet on a plain transparent background with no shadow on the background." Then a grid of separate items with wide gaps, every item described. End with "Original fictional architecture. No text, no people, no flags, no religious buildings." Vehicles and ground pieces say "seen from directly above".
2. The result is usually RGBA with a real alpha (composite on sand before judging; never drop the alpha). If it comes back opaque magenta, key it out and despill.
3. Save the raw sheet in `raw/`, cut it by connected alpha regions with a script in this folder, trim, resize to the 2x size, save `src/art/img/<set>/<key>.webp` (quality 88, alpha).

Worked examples in `raw/`: vehicles.png, gulf-homes-1-2.png (4 villas, 4 apartments), gulf-textures.png (sand, asphalt, paving, deck / grass, shallow, deep, bus lane).
A plot's front wall bottom edge is the footprint's south edge. Never call a generation twice to retry a pending one; poll `creative_get_flow_run_status`.

**Exception (the owner, November 29, 2026): Saffron Bay's small mosque.** "Draw a small mosque": a plain, respectful neighbourhood mosque with a small minaret, as in any Gulf neighbourhood (`raw/gulf-mosque.png` -> `b-gulf-mosque1-0`). For this one picture the prompt drops "no religious buildings" and says instead "modest and calm, not grand ... no text, no writing or calligraphy". Every other InkRoad prompt keeps the rule.

Plots facing their street (November 29): one image edit per kind from a sheet of its level 1-4 pictures (`raw/gulf-faced-{home,shops,office}.png`, 3 rows = gate north, east, west), cut by `build_faced.py`.

The port (November 29): `raw/gulf-port-north.png` (the works and the open port, the quay and the sea along the NORTH edge, the land gate in the middle of the south fence) replaces the south-quay pictures; `build_faced.py` saves `b-gulf-portworks1-0` and `b-gulf-port1-0` 450 px wide so the quay line falls on the lot's north edge at the game's tilt. No painted water belongs to a lot: `no_sea` cuts the sea strip (the teal joined to the picture's top, and any seen through a crane above the quay line) to transparent, so the map's own sea shows and the cranes reach out over it. The camp `raw/gulf-camp-north.png` -> `b-gulf-camp1-0`: its gate in the north fence, facing the port's gate across the first street. Older scripts (`build_desert.py`, `build_buildings.py`, `build_rest.py`) still cut the old south-quay sheets: run `build_faced.py` after them.

Construction lorries (November 29, round D): `raw/gulf-site-lorries.png`, one edit with the style node and an uploaded sheet of the game's own `v-*` vehicles (node `AIkprF2BRg1e1tjj3WGw`) as references, so they match the traffic; `build_site_lorries.py` saves `v-truck-<look>` (the car atlas bakes them; `src/sim/worksLook.ts`).
