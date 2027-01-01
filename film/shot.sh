#!/bin/bash
# shot.sh ids w h spp [look json]
cd "$(dirname "$0")" && v/bin/python -I py/scene.py "$@" 2>&1 | grep -v -E "^Fra|Deprecation|use_nodes|CUEW|Saved|^$|mat = bpy|w = bpy"
