#!/bin/bash
# Установка: зависимости Node/Python и русский голос.
set -e; cd "$(dirname "$0")"
npm install --no-fund --no-audit
node -e "require('playwright')" 2>/dev/null || { npm install --no-save playwright && npx playwright install chromium; }
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q piper-tts onnx soundfile numpy scipy
mkdir -p models
for v in dmitri denis; do
  [ -f models/ru_RU-$v-medium.onnx ] && continue
  d=$(mktemp -d); curl -fsSL "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-ru_RU-$v-medium.tar.bz2" | tar xj -C "$d"
  cp "$d"/*/ru_RU-$v-medium.onnx* models/; rm -r "$d"
done
echo "Готово. Дальше: ./make.sh episodes/01-ostanovka"
