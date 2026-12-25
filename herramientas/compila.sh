#!/bin/sh
# Compila motor/trazo.c a web/trazo.wasm (hace falta: pip install ziglang)
cd "$(dirname "$0")/.." && python3 -m ziglang cc -target wasm32-freestanding -O3 -ffast-math -nostdlib -fno-builtin-memset -Wl,--no-entry -Wl,-z,stack-size=1048576 -msimd128 -mbulk-memory -o web/trazo.wasm motor/trazo.c -Wall -Wno-unused-function && ls -l web/trazo.wasm
