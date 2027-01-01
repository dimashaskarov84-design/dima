#!/bin/bash
# Сборка эдита: ./make.sh [--draft]   ->  out/sleduyushchee-slovo.mp4 в корне репозитория
#   TAIL='текст'  последняя реплика скептика в финале;  EDIT_LANG=en  английская версия
set -e; cd "$(dirname "$0")"; root=$(cd ../.. && pwd); name=sleduyushchee-slovo; frames=build/frames; mix=build/mix.wav; args="--spp 6"
[ "$EDIT_LANG" = en ] && { name=next-word-en; frames=build/frames-en; mix=build/mix-en.wav; }
[ "$1" = --draft ] && { name=$name-draft; frames=$frames-draft; args="--spp 3 --scale 0.3"; }
if [ -z "$ISPC" ]; then # компилятор ISPC, 1 раз
  ISPC=$PWD/build/ispc/bin/ispc
  [ -x "$ISPC" ] || { mkdir -p build/ispc; curl -fsSL https://github.com/ispc/ispc/releases/download/v1.28.2/ispc-v1.28.2-linux.tar.gz | tar xz -C build/ispc --strip-components=1; }
fi
export ISPC; PY=${PY:-$PWD/build/venv/bin/python}
[ -x "$PY" ] || { python3 -m venv build/venv; build/venv/bin/pip install -q numpy scipy pillow; }
"$PY" -c "import engine"
n=$(nproc); pids=; for k in $(seq 0 $((n-1))); do "$PY" edit.py $args --part $k/$n --out $frames & pids="$pids $!"; done; for p in $pids; do wait $p; done
"$PY" music.py; mkdir -p "$root/out"
ffmpeg -v error -y -framerate 60 -i $frames/%05d.png -i $mix -c:v libx264 -preset medium -crf 16 -maxrate 45M -bufsize 90M -pix_fmt yuv420p -vf "scale=out_color_matrix=bt709:out_range=tv" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -shortest -movflags +faststart "$root/out/$name.mp4"
echo "Видео: out/$name.mp4"
