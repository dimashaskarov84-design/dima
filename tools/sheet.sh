#!/bin/bash
# Контактный лист: tools/sheet.sh <выпуск> <времена через запятую> <файл.jpg> [колонки] [масштаб]
d=$(mktemp -d); node "$(dirname "$0")/render.mjs" "$1" --at "$2" --scale "${5:-0.4}" --workers 4 --out $d | tail -4
n=$(ls $d | wc -l); c=${4:-6}; ffmpeg -v error -y -framerate 1 -pattern_type glob -i "$d/*.jpg" -vf "tile=${c}x$(((n+c-1)/c))" -frames:v 1 -q:v 3 "$3"; rm -r $d
