#!/bin/bash
# Gets a fresh Colab machine ready: node + a headless browser for the game's scenes, Blender for the pictures.
set -e; cd /home/claude
pip -q install OpenEXR fonttools brotli 2>&1 | tail -1
which node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null 2>&1; apt-get -qq install -y nodejs >/dev/null; }; node --version
mkdir -p /opt/npm-tools && cd /opt/npm-tools && [ -d node_modules/playwright ] || { npm init -y >/dev/null; npm i playwright 2>&1 | tail -1; npx playwright install --with-deps chromium 2>&1 | tail -2; }
V=5.3.1; cd /opt; [ -x /opt/blender/blender ] || { curl -fL --retry 3 -o b.tar.xz https://download.blender.org/release/Blender5.3/blender-$V-linux-x64.tar.xz; mkdir -p blender && tar xf b.tar.xz -C blender --strip-components=1 && rm b.tar.xz; }
apt-get -qq install -y libxi6 libxkbcommon0 libsm6 libxfixes3 libxxf86vm1 libgl1 ffmpeg >/dev/null 2>&1 || true
/opt/blender/blender --version | head -1; nvidia-smi --query-gpu=name,memory.total --format=csv,noheader; nproc; echo SETUP DONE
