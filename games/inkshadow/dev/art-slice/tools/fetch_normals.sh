#!/bin/sh
# Download finished PixelLab normal maps (create_normal_map job ids) into raw/normals/.
cd "$(dirname "$0")/../raw/normals" || exit 1
get() { [ -s "$2.png" ] || curl -sfL -o "$2.png" "https://api.pixellab.ai/mcp/images/$1/download" || echo "not ready: $2"; }
get 9480a317-4366-47d0-b562-d7d21a1df931 flint_idle
get d490c642-dc65-4a55-85ce-624942697cde flint_run
get a8aee12a-c192-4b72-8823-c81be5f3c893 flint_cast
get 3d19ee41-73d7-4310-a9c0-47d86b88802a flint_roll
get c49d4d63-29c6-4562-9992-6f26f144232b flint_hurt
get b3510202-0085-4f00-a932-569d19a230d9 flint_jump
get ff56341b-b520-4d40-b0c7-af40a0789ad6 tileset
get 2130f4ef-05e7-4ec2-8fe4-3b9a2bb3520a arcade
get 4da2a67c-e2f6-46bc-b6bb-487847ed0529 cellgate
get 268e3132-c875-46af-b2bb-15a3ff1e8fc6 props
get 8a5714c9-9bda-4b56-8aeb-df9a92b2edd5 rat_idle
get 29e07c0e-db5d-4b9f-ac85-0ca428ee67df rat_walk
get eb32212f-205c-4c81-a81a-da45a989c2e4 rat_attack
[ -n "$RAT_HURT" ] && get "$RAT_HURT" rat_hurt
[ -n "$PILLAR" ] && get "$PILLAR" pillar
[ -n "$SHELF" ] && get "$SHELF" bookshelf
[ -n "$CAGE" ] && get "$CAGE" cage
file *.png
