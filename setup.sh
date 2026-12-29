#!/bin/bash
# Установка: зависимости Node/Python, голоса Supertonic 3 и Piper (он нужен только для таймингов слов).
#   ./setup.sh --chatterbox  ещё и Chatterbox V3 (выпуски с "engine": "chatterbox"): 6 ГБ библиотек и 3,2 ГБ модель.
#   Сайты huggingface.co и us.aws.cdn.hf.co должны быть открыты, нужен Python 3.11 (uv поставит сам).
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
if [ "$1" = --chatterbox ]; then
  [ -x .venv-voice/bin/python ] || uv venv -q -p 3.11 .venv-voice
  uv pip install -q -p .venv-voice/bin/python chatterbox-tts "setuptools<81"
  uv pip install -q -p .venv-voice/bin/python --no-deps --reinstall-package chatterbox-tts "chatterbox-tts @ git+https://github.com/resemble-ai/chatterbox@cc812d31d4a9b05452a1b906b086f5417a4cbd4a" # V3 есть только в исходниках
  mkdir -p models/chatterbox models/voices; H=https://huggingface.co/ResembleAI/chatterbox/resolve/main
  for f in ve.pt conds.pt grapheme_mtl_merged_expanded_v1.json Cangjie5_TC.json s3gen.pt t3_mtl23ls_v3.safetensors; do [ -f models/chatterbox/$f ] || { curl -fL --retry 3 -o models/chatterbox/$f.part $H/$f && mv models/chatterbox/$f.part models/chatterbox/$f; }; done
  for f in ru_m de_f1; do [ -f models/voices/$f.flac ] || curl -fsSL -o models/voices/$f.flac https://storage.googleapis.com/chatterbox-demo-samples/mtl_prompts/$f.flac; done
  [ -f models/dpdfnet.onnx ] || curl -fsSL -o models/dpdfnet.onnx https://github.com/k2-fsa/sherpa-onnx/releases/download/speech-enhancement-models/dpdfnet2_48khz_hr.onnx
  .venv/bin/python tools/make_prompts.py
fi
echo "Готово. Дальше: ./make.sh episodes/01-ostanovka"
