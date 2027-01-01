#!/bin/bash
# eng.sh ids [cols]: quick engine previews on one sheet, /tmp/eng.jpg
cd /home/claude/test; node boards.mjs $1 640 360 2>&1 | grep -E "ms$|!!|PAGEERROR|Error|NOT READY" | head -20
/home/claude/film/v/bin/python -I - "$1" "${2:-3}" <<'PY'
import sys; from PIL import Image
n=sys.argv[1].split(','); c=min(int(sys.argv[2]),len(n)); W=Image.new('RGB',(640*c,360*((len(n)+c-1)//c)))
for i,k in enumerate(n):
    try: W.paste(Image.open(f'/tmp/b_{k}.png').convert('RGB').resize((640,360)),((i%c)*640,(i//c)*360))
    except Exception as e: print(k,e)
W.save('/tmp/eng.jpg',quality=88)
PY
