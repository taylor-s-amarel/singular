#!/bin/bash
# fin.sh ids [w h spp]: final film renders into fin/, skipping what is already done
cd "$(dirname "$0")"; OUT=$PWD/fin/ SKIP=1 v/bin/python -I py/scene.py "$1" ${2:-1280} ${3:-720} ${4:-10} 2>&1 | grep --line-buffered -E "rendered|rror|line|Trace"
