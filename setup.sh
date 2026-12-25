#!/bin/bash
# Установка: зависимости Node/Python, голоса Supertonic 3 и Piper (он нужен только для таймингов слов).
set -e; cd "$(dirname "$0")"
npm install --no-fund --no-audit
node -e "require('playwright')" 2>/dev/null || { npm install --no-save playwright && npx playwright install chromium; }
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q piper-tts onnx sherpa-onnx soundfile numpy scipy
mkdir -p models
R=https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models
get() { d=$(mktemp -d); curl -fsSL "$R/$1.tar.bz2" | tar xj -C "$d"; } # распаковка в новую пустую папку $d
if [ ! -f models/supertonic/voice.bin ]; then get sherpa-onnx-supertonic-3-tts-int8-2026-05-11; mkdir -p models/supertonic; cp "$d"/*/{*.onnx,*.bin,tts.json,LICENSE,README.md} models/supertonic/; rm -r "$d"; fi
if [ ! -f models/ru_RU-dmitri-medium.onnx ]; then get vits-piper-ru_RU-dmitri-medium; cp "$d"/*/ru_RU-dmitri-medium.onnx* models/; rm -r "$d"; fi
echo "Готово. Дальше: ./make.sh episodes/01-ostanovka"
