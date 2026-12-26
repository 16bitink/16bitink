#!/bin/sh
# Builds voice.mp3 and words.ts from takes/c01..c10: edge silence trimmed at -45 dB, pauses over 0.45 s
# inside a take shortened to 0.35 s (silence only), x1.06 tempo, a gap before each block
# (1.2 s default, 0.9 s before c06 and c07, 1.8 s before c09) and a 5.5 s tail for the end screen.
# Writes takes/durations.txt (take, gap before, length) and takes/cuts.json (kept spans of each take).
set -e
cd "$(dirname "$0")"
PICKS="c01 c02 c03 c04 c05 c06 c07 c08 c09 c10"
TEMPO=1.06
TAIL=5.5
TMP=$(mktemp -d)
LIST="$TMP/list.txt"
gap_for() { case $1 in
  c06|c07) echo 0.9;;
  c09) echo 1.8;;
  *) echo 1.2;;
esac; }
silence() { ffmpeg -hide_banner -loglevel error -f lavfi -i anullsrc=r=44100:cl=mono -t "$1" -c:a pcm_s16le "$2"; }
: > takes/durations.txt
first=1
for p in $PICKS; do
  filter=$(python3 cuts.py "$p" "$TEMPO")
  ffmpeg -hide_banner -loglevel error -i "takes/$p.mp3" -filter_complex "$filter" -map "[out]" -ac 1 -ar 44100 \
    -c:a pcm_s16le "$TMP/$p.wav"
  g=0
  if [ $first = 0 ]; then
    g=$(gap_for $p)
    silence "$g" "$TMP/gap_$p.wav"
    echo "file '$TMP/gap_$p.wav'" >> "$LIST"
  fi
  echo "file '$TMP/$p.wav'" >> "$LIST"
  printf "%s %s %s\n" "$p" "$g" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$TMP/$p.wav")" >> takes/durations.txt
  first=0
done
silence "$TAIL" "$TMP/tail.wav"
echo "file '$TMP/tail.wav'" >> "$LIST"
ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "$LIST" -c:a libmp3lame -b:a 192k voice.mp3
rm -rf "$TMP"
python3 makeWords.py "$TEMPO" "$TAIL"
