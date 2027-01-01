#!/bin/bash
# fsheet.sh ids [cols] [w]: develop finals from fin/ into fin/jpg and lay them on one sheet
cd "$(dirname "$0")"; mkdir -p fin/jpg; v/bin/python -I - "$1" "${2:-3}" "${3:-640}" <<'PY'
import sys, subprocess, os; from PIL import Image
n=sys.argv[1].split(','); c=min(int(sys.argv[2]),len(n)); w=int(sys.argv[3]); h=w*9//16; W=Image.new('RGB',(w*c,h*((len(n)+c-1)//c)))
for i,k in enumerate(n):
    try:
        j=f'fin/jpg/{k}.jpg'; x=f'fin/{k}.exr'
        if not os.path.exists(j) or os.path.getmtime(j)<os.path.getmtime(x): subprocess.run(['v/bin/python','-I','py/grade.py',x,j],check=True,capture_output=True)
        W.paste(Image.open(j).resize((w,h),3),((i%c)*w,(i//c)*h))
    except Exception as e: print(k,getattr(e,'stderr',b'')[-300:],e)
W.save('/tmp/fsheet.jpg',quality=90)
PY
