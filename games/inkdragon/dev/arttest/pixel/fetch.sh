#!/bin/sh
# Downloads every candidate of a finished PixelLab job: fetch.sh <name> <job_id> <count>
cd "$(dirname "$0")/raw"
i=0
while [ $i -lt "$3" ]; do
  curl -sS -f -o "$1-$i.png" "https://api.pixellab.ai/mcp/images/$2/download?index=$i" || echo "fail $1 $i"
  i=$((i + 1))
done
