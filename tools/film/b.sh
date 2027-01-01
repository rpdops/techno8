#!/bin/sh
# b.sh script.py [args]   runs Blender without a window and prints only what matters
f=$1; shift; /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P "$f" -- "$@" 2>&1 | grep -E "DONE|PLATE|BAKED|KB|tris|Error|error|line [0-9]|^\["
