#!/bin/bash
# realm.sh id realms [w h spp]: one set seen through other eyes, into fin/ or exr/ as id_realm
cd "$(dirname "$0")"; for r in ${2//,/ }; do TAG=_$r OUT=${OUT:-$PWD/exr/} v/bin/python -I py/scene.py $1 ${3:-480} ${4:-270} ${5:-6} "{\"realm\":\"$r\"}" 2>&1 | grep --line-buffered -E "rendered|rror|line [0-9]|Trace"; done
