# Brief: "The bear and the golden fish" (joke short, InkFish credit)

You build one looping YouTube Short (1080×1920, 30 fps, about 18 s, a multiple of 1.5 s). It's an animated joke with animals as the heroes.
- No narrator. Only the two characters speak, and each wish is a "poof" sound. The picture tells the rest.
- Every spoken line also shows as a speech bubble, because most people watch with the sound off.
- Repo: /Users/omegascorp/Projects/16bitink.
- Folder: `games/inkfish/dev/promo/bearfish/`, short name `bearfish`. Keep the stub's export name `createBearFish`. It's already registered in `main.ts` and `record.mjs`; don't edit those, other shorts' folders or shared kit files.
- Add `test/promoBearFish.test.ts` (loop seam, beats in order, text in the safe area). Run it and the game's `tsc`.
- Don't record, don't commit, don't touch git. Budget: about 150 tool calls.

## The joke (owner-approved, 2026-12-01)

| # | Who | Line (voiced) | On screen |
|---|---|---|---|
| 0 | Fish | "Wait, wait! Don't eat me! I'll grant you THREE wishes!" | **Frame 1:** the bear, knee-deep in a river, holds a glowing golden fish up in his paws, mouth open to eat it. The fish shouts, panicking. |
| 1 | Bear | "Uhhh… make me smart!" | He thinks, paw at his chin, eyes rolled up. |
| – | *poof* | | Sparkly smoke. He comes out sitting up straight in little round glasses, chin raised, a clever look. |
| 2 | Bear | "Holy SALMON… I'm SMART!" | Amazed, paws up. The golden fish, still in one paw or hovering, looks worried. |
| – | *poof* | | A big ordinary salmon drops out of the air and slaps into his paws, or flops onto his head. |
| 3 | Bear | "A salmon?! I must be losing my MIND!" | Shocked, paws on his head, the salmon flopping. |
| – | *poof* | | A little thought cloud floats out of his ear and pops. The glasses vanish, his eyes go dopey and happy, and the salmon flops away into the river. |
| 4 | Bear | "Fishies, fishies, fishies…" | Happy again, he swipes at the river, and his paw comes up with the same golden fish. The fish looks horrified. Back to frame 1. |

The loop itself is the punchline: it starts over at the fish begging.

The golden fish is the folk-tale wish-granting fish: a shining gold fish with flowing fins and a sparkle. Keep it clearly a fish, not a goldfish-bowl pet. It's InkFish's theme, a fish that's too smart to be eaten, and it keeps the joke clean.

## Voices (already generated; don't generate more)
- `takes/bear-1.mp3` and `takes/bear-2.mp3`: the bear (ElevenLabs "Pip Bumblebottom", deep and dopey). Both takes hold all five bear lines in order, split by pauses of about 0.6–1.1 s.
  - bear-2's lines: fishies 0–2.49 s, "make me smart" 3.60–6.86, "Holy salmon" 7.68–10.34, "losing my mind" 11.05–13.90, fishies 14.54–end.
  - Pick the better take by ear-proxy (clarity, energy) or use bear-2.
- `takes/fish-1.mp3` and `takes/fish-2.mp3`: the golden fish (ElevenLabs "Álfwyn", small and squeaky), about 4.2 s.
- Cut the lines with ffmpeg into `voice/`, and lay them out in `audio.ts` with the poofs.
  - Use the first "fishies" (bear line 0) under the end of the loop, so the loop goes: fishies… → grabs the fish → fish begs.
  - The fish's line opens the loop at about 0.2 s.
  - Transcribe with ElevenLabs Scribe (`creative_transcribe_audio`) for word timings, for lip sync and the bubbles. If Scribe is refused, use silencedetect plus the known lines.
- Mix to peak around −4 dB. Add poof SFX, a river ambience and a fish flop/splash. Use the game's sound recipes (`src/audio/recipes`) or the dev-story kit; check `devstory/` for how voices and SFX are mixed.

## Art: generated painted characters, like Dewy

Use the pipeline the Dewy dev-story shorts use (`devstory/`, `devstory/art/cut.py`, `mouths.py`, `lipsync.ts`, `envelope.py`; docs: `docs/duo-characters.md` "Art", "Lip sync and blinks"; `docs/dev-stories.md`).
- Generate with ElevenLabs `creative_generate_image` / `creative_edit_image`, model `gpt-image-2.5-sunburst`. Use one flow and reuse its id.
- Ask for 4×2 pose sheets on plain cream paper so `cut.py` can cut them out.
- Style: the channel's painterly pen-and-ink. Match Dewy (`devstory/art/dewy/`) and the duo characters: warm, expressive, cartoon-animal faces with realistic fur painting. No 3D render, no anime.

What to make:
1. **Bear:** a big friendly brown bear, the same character in every pose. Poses: holding the fish up to his open mouth (frame 1); thinking; smart (with round glasses, chest out); amazed (paws up); shocked (paws on head); dopey-happy (swiping at the water). Make a mouth set for the talking poses (`mouths.py`), and blinks.
2. **Golden fish:** front 3/4, shining gold with flowing fins. Poses: panicking (mouth open, begging); worried; horrified. A small mouth set or an open/shut swap.
3. **A plain salmon:** a real silver-pink Atlantic salmon, painted.
4. **Background:** a forest river at golden hour, with a shallow riffle and rocks. Make it separate, or paint it in code behind the cut-outs.
5. **Poof:** sparkly smoke. Draw it in code (particles), not generated.

Credits: keep image generation under about 4,000 credits (about 20 images at ~190 each). Never re-run a generation just to retry: check its status and pick from the variations. Show a kit view of every character before animating, and fix anything off-model.

## Rules
- **Frame 1:** the bear holding the golden fish at his open mouth, both big, readable at a glance with the sound off. The fish's own mouth is open here only because it's talking (it's the hero, not a meal).
- **Text:** the bubbles and the credit ("InkFish · 16bit.ink", small, never over a face) stay between y 270 and 1250.
- **No gore:** nobody gets eaten. Nothing gross: the bear never eats anything on screen.
- **Seamless loop:** the last frame flows into frame 1.
- Snap frames with `node dev/promo/snap.mjs <outDir> "short=bearfish" <times…>`, with output to a log file and the times as separate words (zsh). Look at every frame, and do two self-review rounds on frame 1 and the acting.

## Report (short)
- The files you made.
- The PNG paths of frame 1, every beat and the last 0.5 s, re-snapped after your last edit.
- The credits spent on images.
- Whether the test and tsc pass.
- Anything you're unsure about.
