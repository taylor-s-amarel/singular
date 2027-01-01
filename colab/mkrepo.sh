#!/bin/bash
# Brings the repository up to date with the working folders. mkrepo.sh "commit message"
R=/home/claude/out/small-parts; H=/home/claude; cd $R; [ -d .git ] || git init -q -b main
sync() { a="$1"; b="$2"; shift 2; rm -rf "$b"; mkdir -p "$b"; tar -C "$a" "$@" -cf - . | tar -C "$b" -xf -; }
cat > .gitignore <<'G'
node_modules/
film/anim/
film/tr/
film/dump/
film/exr/
film/set/
film/clouds/
film/clips/
film/v/
human/mh/
__pycache__/
*.pyc
*.log
.DS_Store
G
sync $H/parts parts --exclude=./tasks --exclude='*.png'
sync $H/chipped chipped; sync $H/bench bench
sync $H/human human --exclude=./mh --exclude=__pycache__
mkdir -p film test colab; sync $H/film/py film/py --exclude=__pycache__; cp $H/film/*.sh $H/film/edl.json $H/film/look.json $H/film/font.ttf $H/film/README-photos.md film/ 2>/dev/null
printf 'bpy==5.3.1\nnumpy\nscipy\npillow\nOpenEXR\nfonttools\nbrotli\n' > film/requirements.txt
rm -rf test; mkdir -p test; cp $H/test/*.mjs $H/test/*.js $H/test/*.html test/ 2>/dev/null; printf '{\n  "name": "small-parts-tools",\n  "private": true,\n  "type": "module",\n  "description": "Plays the game by script, takes pictures, hands scenes to Blender",\n  "dependencies": { "playwright": "^1.58.0" }\n}\n' > test/package.json
cp $H/colab/packscene.py $H/colab/mkrepo.sh colab/; cp $H/colab/share/README.md colab/README.md; cp $H/colab/setup.sh colab/setup-machine.sh
git add -A; git diff --cached --quiet || git commit -q -m "$1"; git log --oneline | head -5; git count-objects -vH | grep size-pack; du -sh --exclude .git .
