#!/bin/bash
# Контактный лист: tools/sheet.sh <выпуск> <времена через запятую> <файл.jpg> [колонки] [масштаб]
# Вместо списка можно дать отрезок «от:до:шаг», например 3.2:4.2:0.1
at=$2; [[ $at == *:* ]] && at=$(python3 -c "import sys;a,b,s=map(float,sys.argv[1].split(':'));n=int(round((b-a)/s))+1;print(','.join(f'{a+i*s:.3f}' for i in range(n)))" "$at")
d=$(mktemp -d); node "$(dirname "$0")/render.mjs" "$1" --at "$at" --scale "${5:-0.4}" --msaa 2 --workers 4 --out $d | tail -2
n=$(ls $d | wc -l); c=${4:-6}; ffmpeg -v error -y -framerate 1 -pattern_type glob -i "$d/*.jpg" -vf "${CROP:+crop=iw:ih*0.6:0:0,}tile=${c}x$(((n+c-1)/c))" -frames:v 1 -q:v 3 "$3"; rm -r $d
