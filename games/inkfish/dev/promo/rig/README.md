# rig: a 2D skeleton with skinned meshes

Shared by the promo shorts' animated characters (first user: `bearanim/`, the bear of #174).

- `skeleton.ts` (pure math): bones (`BoneDef`: parent, rest position and angle, length, joint limits on the
  rotation from rest, optional out-of-picture pitch with its own limits), `solve()` (FK into world frames, limits
  clamped), `twoBoneIK()` (fixed bend sign = the pole, so a knee or elbow never flips; soft reach clamp near full
  extension), `bendTowards()` (pick the bend sign from a pole point once). Bone lengths never change; a pitch only
  foreshortens what the picture shows of a bone (front-view characters: a neck nodding, an arm coming at the viewer).
- `skin.ts` (pure math): `gridMesh()` (texture to a triangle grid, empty cells dropped, column order so later parts
  draw on top when a limb folds), `autoWeights()` (two bones a vertex, by distance to the bone segments, with a smooth
  step across each parent-child joint), `skinMatrices()` + `skinPositions()` (linear blend skinning). A mesh keeps its
  own bind frames, so its texture may lie in any rest pose (an arm can be painted straight).
- `render.ts`: `drawSkinned(ctx, mesh, texture, solved)` through the 2D context's transform and alpha. WebGL2 into one
  shared offscreen canvas, copied back by the mesh's box (the recorder's headless Chrome has WebGL2: ANGLE/Metal);
  without WebGL, affine-textured clipped triangles, each grown ~0.7 px so no seams show. Deterministic.
- `debug.ts`: overlay of mesh triangles, bones and joint limits (green arc: range, red: now), for kit views.

Use: define bones, build meshes from your painted parts (weights via `autoWeights`, bind frames from the rest
`solve()` or your own), turn your character's channels into a `SkeletonPose`, `solve()`, `drawSkinned()`.
Tests: `test/promoRig.test.ts`.
