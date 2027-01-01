#!/bin/bash
# prev.sh ids [w h spp]: quick film previews on one contact sheet
cd "$(dirname "$0")"; ./shot.sh "$1" ${2:-384} ${3:-216} ${4:-6} | grep -E "rendered|rror|line|Trace"; v/bin/python -I - "$1" <<'PY'
import sys, subprocess, json; from PIL import Image
n=sys.argv[1].split(','); c=3 if len(n)>2 else len(n); w,h=640,360; W=Image.new('RGB',(w*c,h*((len(n)+c-1)//c)))
for i,k in enumerate(n):
    try: subprocess.run(['v/bin/python','-I','py/grade.py',f'exr/{k}.exr',f'/tmp/f_{k}.jpg'],check=True,capture_output=True); W.paste(Image.open(f'/tmp/f_{k}.jpg').resize((w,h),3),((i%c)*w,(i//c)*h))
    except Exception as e: print(k,e)
W.save('/tmp/sheet.jpg',quality=92)
PY
