#!/bin/sh
# Builds voice.mp3 from takes/b01..b16 (long-form #13): edge silence trimmed at -45 dB, x1.05 tempo, a pause before each block.
# Pauses: 1.5 s default (level starts b02 b04 b06 b07 b10 b13 and b09, b16); 1.0 s between quick blocks inside a level (b03 b05 b11 b12 b14);
# 2.0 s before the Tahlequah block (b08) and before the payoff (b15). Writes takes/durations.txt (take, gap before, length).
set -e
cd "$(dirname "$0")"
PICKS="b01 b02 b03 b04 b05 b06 b07 b08 b09 b10 b11 b12 b13 b14 b15 b16"
TMP=$(mktemp -d)
LIST="$TMP/list.txt"
gap_for() { case $1 in
  b03|b05|b11|b12|b14) echo 1.0;;
  b08|b15) echo 2.0;;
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
