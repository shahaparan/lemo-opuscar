#!/bin/sh
# Stitch a long film's chapters into one delivery: stitch.sh <film folder> <out.mp4> [fps] [grain]
#
# A film over about three minutes is built as chapters, each its own project folder with its own
# index.html and mix (DIRECTOR.md §14). Each chapter leaves a silent out/video.mp4 and an
# out/mix.wav; this joins them and runs core/render/mux.sh ONCE over the whole film, so the
# loudness pass and the grain are applied to the finished thing and the joins carry no gaps.
#
# Chapter order: the lines of <film folder>/chapters.txt (one folder name per line, blank lines
# and lines starting with # ignored) when that file exists; otherwise every immediate subfolder
# holding out/video.mp4, sorted by name. Name them ch01, ch02 … and the sort is the cut order.
#
# Every chapter must agree on width, height, frame rate, sample rate and channel count: a
# mismatch cannot be joined losslessly, so this stops and names the chapter instead of
# re-encoding behind your back. Re-render the odd one with the same --fps and --size.
set -e

die() { echo "stitch: $1" >&2; exit 1; }

HERE=$(cd "$(dirname "$0")/.." && pwd)
FILM=$1; OUT=$2; FPS=${3:-24}; GRAIN=${4:-2}

[ -n "$FILM" ] && [ -n "$OUT" ] || die "usage: sh tools/stitch.sh <film folder> <out.mp4> [fps=24] [grain=2]"
[ -d "$FILM" ] || die "no such folder: $FILM"
command -v ffmpeg  >/dev/null 2>&1 || die "ffmpeg not found"
command -v ffprobe >/dev/null 2>&1 || die "ffprobe not found"
[ -f "$HERE/core/render/mux.sh" ] || die "run this from the library (core/render/mux.sh not found)"
case $FPS in ''|*[!0-9.]*) die "fps must be a number, got '$FPS'";; esac
case $GRAIN in ''|*[!0-9.]*) die "grain must be a number (0 = none), got '$GRAIN'";; esac

FILM=$(cd "$FILM" && pwd)
WORK=$FILM/out
mkdir -p "$WORK"

# —— the chapter list ——
if [ -f "$FILM/chapters.txt" ]; then
  CHAPTERS=$(sed 's/#.*//' "$FILM/chapters.txt" | sed 's/[[:space:]]*$//' | grep -v '^$' || true)
else
  CHAPTERS=$(cd "$FILM" && for d in */; do [ -f "${d}out/video.mp4" ] && printf '%s\n' "${d%/}"; done | sort)
fi
[ -n "$CHAPTERS" ] || die "no chapters found in $FILM (expected <chapter>/out/video.mp4, or a chapters.txt)"

# —— one chapter's shape, as ffprobe reads it ——
shape_video() {
  ffprobe -v error -select_streams v:0 \
    -show_entries stream=width,height,r_frame_rate -of csv=p=0:s=x "$1"
}
shape_audio() {
  ffprobe -v error -select_streams a:0 \
    -show_entries stream=sample_rate,channels -of csv=p=0:s=x "$1"
}

VID_LIST=$WORK/.stitch_video.txt
AUD_LIST=$WORK/.stitch_audio.txt
: > "$VID_LIST"
: > "$AUD_LIST"
VSHAPE=''; ASHAPE=''; COUNT=0

for c in $CHAPTERS; do
  v=$FILM/$c/out/video.mp4
  a=$FILM/$c/out/mix.wav
  [ -f "$v" ] || die "$c: missing out/video.mp4"
  [ -f "$a" ] || die "$c: missing out/mix.wav"
  case $v in *\'*) die "$c: a quote in the path breaks ffmpeg's concat list; rename the folder";; esac

  vs=$(shape_video "$v"); as=$(shape_audio "$a")
  [ -n "$vs" ] || die "$c: out/video.mp4 has no video stream"
  [ -n "$as" ] || die "$c: out/mix.wav has no audio stream"
  if [ -z "$VSHAPE" ]; then VSHAPE=$vs; ASHAPE=$as; FIRST=$c; fi
  [ "$vs" = "$VSHAPE" ] || die "$c: picture is $vs, but $FIRST is $VSHAPE. Re-render it with the same --fps and --size"
  [ "$as" = "$ASHAPE" ] || die "$c: audio is $as, but $FIRST is $ASHAPE. Re-render its mix at the same rate and channel count"

  printf "file '%s'\n" "$v" >> "$VID_LIST"
  printf "file '%s'\n" "$a" >> "$AUD_LIST"
  COUNT=$((COUNT + 1))
  echo "stitch: $c  $vs  $as"
done

echo "stitch: $COUNT chapters, $VSHAPE, $ASHAPE"

# —— join, losslessly, then one mux over the whole film ——
ffmpeg -y -loglevel error -f concat -safe 0 -i "$VID_LIST" -c copy "$WORK/video.mp4"
ffmpeg -y -loglevel error -f concat -safe 0 -i "$AUD_LIST" -c copy "$WORK/mix.wav"
rm -f "$VID_LIST" "$AUD_LIST"

sh "$HERE/core/render/mux.sh" "$WORK/video.mp4" "$WORK/mix.wav" "$OUT" "$FPS" "$GRAIN"
