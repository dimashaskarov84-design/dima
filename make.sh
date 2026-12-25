#!/bin/bash
# Полная сборка: ./make.sh <папка выпуска> [--voice] [--draft]
#   --voice  переозвучить сценарий (обязательно после правки script.json)
#   --draft  быстрый черновик в маленьком разрешении
set -e; cd "$(dirname "$0")"; ep=${1%/}; b=$ep/build; scale=1; name=$(basename "$ep"); frames=$b/frames; msaa=4
for a in "$@"; do [ "$a" = --voice ] && voice=1; [ "$a" = --draft ] && { scale=0.4; msaa=2; name=$name-draft; frames=$b/frames-draft; }; done
{ [ -n "$voice" ] || [ ! -f "$b/voice.wav" ]; } && { .venv/bin/python tools/tts.py "$ep"; rm -rf "$b"/frames*; }
node tools/render.mjs "$ep" --scale $scale --msaa $msaa --out "$frames" --resume
.venv/bin/python tools/audio.py "$ep"
mkdir -p out
ffmpeg -v error -y -framerate 30 -i "$frames/%05d.jpg" -i "$b/mix.wav" -c:v libx264 -preset fast -crf 22 -maxrate 7M -bufsize 14M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2:out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 192k -shortest -movflags +faststart "out/$name.mp4"
echo "Видео: out/$name.mp4"
