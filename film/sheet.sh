#!/bin/bash
# sheet.sh ids: develop what is already rendered onto one contact sheet
cd "$(dirname "$0")"; v/bin/python -I - "$1" "${2:-3}" <<'PY'
import sys, subprocess; from PIL import Image
n=sys.argv[1].split(','); c=min(int(sys.argv[2]),len(n)); w,h=640,360; W=Image.new('RGB',(w*c,h*((len(n)+c-1)//c)))
for i,k in enumerate(n):
    try: subprocess.run(['v/bin/python','-I','py/grade.py',f'exr/{k}.exr',f'/tmp/f_{k}.jpg'],check=True,capture_output=True); W.paste(Image.open(f'/tmp/f_{k}.jpg').resize((w,h),3),((i%c)*w,(i//c)*h))
    except Exception as e: print(k,getattr(e,'stderr',b'')[-300:],e)
W.save('/tmp/sheet.jpg',quality=92)
PY
