#!/bin/bash
# Сборка «Огонька»: episodes/03-ogonek/make.sh [--voice] -> out/03-ogonek.mp4 (--voice переозвучить после правки script.json)
set -e; cd "$(dirname "$0")/../.."; ep=episodes/03-ogonek; b=$ep/build
{ [ "$1" = --voice ] || [ ! -f $b/voice.wav ]; } && .venv/bin/python tools/tts.py $ep
rm -rf $b/frames; node tools/render2d.mjs $ep; .venv/bin/python $ep/sound.py; mkdir -p out
ffmpeg -v error -y -framerate 60 -i $b/frames/%05d.jpg -i $b/mix.wav -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 256k -shortest -movflags +faststart out/03-ogonek.mp4
echo "Видео: out/03-ogonek.mp4"
