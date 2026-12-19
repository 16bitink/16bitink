#!/bin/sh
# Builds voice.mp3 from takes/c01..c10: edge silence trimmed, x1.05 tempo, a pause before each block
# (1.5 s default, 1.0 s before c03, 1.2 s before c04 and c05, 2.0 s before c08, 2.2 s before c09). Writes takes/durations.txt (take, gap before, length).
set -e
cd "$(dirname "$0")"
PICKS="c01 c02 c03 c04 c05 c06 c07 c08 c09 c10"
TMP=$(mktemp -d)
LIST="$TMP/list.txt"
gap_for() { case $1 in
  c03) echo 1.0;;
  c04|c05) echo 1.2;;
  c08) echo 2.0;;
  c09) echo 2.2;;
  *) echo 1.5;;
esac; }
: > takes/durations.txt
first=1
for p in $PICKS; do
  ffmpeg -hide_banner -loglevel error -i "takes/$p.mp3" -ac 1 -ar 44100 \
    -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,atempo=1.05" \
    -c:a pcm_s16le "$TMP/$p.wav"
  g=0
  if [ $first = 0 ]; then
    g=$(gap_for $p)
    ffmpeg -hide_banner -loglevel error -f lavfi -i anullsrc=r=44100:cl=mono -t $g -c:a pcm_s16le "$TMP/gap_$p.wav"
    echo "file '$TMP/gap_$p.wav'" >> "$LIST"
  fi
  echo "file '$TMP/$p.wav'" >> "$LIST"
  printf "%s %s %s\n" "$p" "$g" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/$p.wav")" >> takes/durations.txt
  first=0
done
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "$LIST" -c:a libmp3lame -b:a 192k voice.mp3
rm -rf "$TMP"
