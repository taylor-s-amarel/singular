#!/bin/bash
# the small preview version, rendered here on the processor while nothing else needs it
cd "$(dirname "$0")"; mkdir -p clips360; for s in ${1:-04-eyes 05-flight 06-shot 11-sea 09-face 01-hall 02-works 08-hill 10-army 03-rise}; do W=640 H=360 SPP=5 OUT=$PWD/tr360/ v/bin/python -W ignore py/anim.py $s > $s.low.log 2>&1; OUT=$PWD/tr360/ v/bin/python py/finish.py $s clips360/$s.mp4 >> $s.low.log 2>&1; echo $s $(date +%H:%M) >> low.log; done
