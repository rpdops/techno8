#!/bin/sh
# Renders and paints every district's street, one Blender at a time.  sh tools/film/districts.sh [width] [names...]
cd "$(dirname "$0")/../.."; W=${1:-1600}; [ $# -gt 0 ] && shift
for d in ${*:-code machines stage arts sports games schedule pronight}; do sh tools/film/b.sh tools/film/city.py $W $d && sh tools/film/b.sh tools/film/plate.py $d; done
