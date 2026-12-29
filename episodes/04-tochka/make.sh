#!/bin/bash
# Сборка «Точки»: episodes/04-tochka/make.sh [--voice] -> out/04-tochka.mp4 и out/04-tochka-bez-muzyki.mp4
# Музыку положите в episodes/04-tochka/build/music.wav (44,1 кГц, стерео): в проекте её нет, у неё свои права.
set -e; cd "$(dirname "$0")/../.."; ep=episodes/04-tochka; b=$ep/build
{ [ "$1" = --voice ] || [ ! -f $b/voice.wav ]; } && .venv/bin/python tools/tts.py $ep
rm -rf $b/frames; node tools/render2d.mjs $ep; .venv/bin/python $ep/sound.py; mkdir -p out
ffmpeg -v error -y -framerate 60 -i $b/frames/%05d.jpg -i $b/mix.wav -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -vf "scale=out_color_matrix=bt709:out_range=tv" -c:a aac -b:a 256k -shortest -movflags +faststart out/04-tochka.mp4
ffmpeg -v error -y -i out/04-tochka.mp4 -i $b/mix-voice.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart out/04-tochka-bez-muzyki.mp4
echo "Видео: out/04-tochka.mp4"
