# Small Parts: rendering the trailer on a GPU

Everything here comes out of the game itself: real 3D scenes, frame by frame. Blender (Cycles) renders each frame, a small Python script finishes it (fog, smoke, glow, steadier noise, motion blur, colour, captions) and makes the clip.

## Files

| File | What it is |
| --- | --- |
| `small-parts-film.zip` | the scripts, the font, `edl.json` (shot list, captions) and `look.json` (light and exposure per shot) |
| `scenes.tar.part-00` to `scenes.tar.part-18` | the scene data of all ten shots, one archive cut into 19 pieces (the Drive connector takes 7 MB a file). Inside: `scene-01-hall.zip` to `scene-11-sea.zip`. They share shapes, so unpack **all** of them |
| `README.md` | this text |

There is no shot 07 on purpose: it is a title card ("Thousands of years later"). More shots (12 and up: gameplay, title) will be added to this folder later with the same names and need the same commands.

## Versions

- **bpy 5.3.1**, which needs **Python 3.13** (Colab has 3.13 now, so `pip install bpy==5.3.1` works). If a runtime has another Python, use the official Blender 5.3.1 for Linux and set `BLENDER=/path/to/blender`.
- For the finishing step: `numpy scipy pillow OpenEXR`, and `ffmpeg`.
- GPU: OptiX first, then CUDA (`GPU=1`, already the default in `render_all.py`).

## Set up

```bash
pip install -q bpy==5.3.1 OpenEXR scipy pillow
apt-get -qq install -y ffmpeg libxi6 libxkbcommon0 libsm6 libxfixes3 libxxf86vm1 libgl1
mkdir -p /content/sp && cd /content/sp
unzip -qo "/content/drive/MyDrive/Small Parts Colab/small-parts-film.zip"
mkdir -p scenes && cat "/content/drive/MyDrive/Small Parts Colab/"scenes.tar.part-* | tar -x -C scenes
python3 film/py/unpack.py scenes
```

Unpacked scene data: about 1 GB in `/content/sp/film/anim`. Keep it and the EXR frames on the local disk, not in Drive.

## Test first (three frames of her face)

```bash
cd /content/sp && JOBS=1 FRAMES="0 117 50" DEST=/content/sp/test python3 film/py/render_all.py 04-eyes
```

This writes `test/04-eyes.jpg`. Expect: a woman with black hair, a gold line on her forehead, white wings, a party behind her out of focus, evening light. The first line of `film/04-eyes.log` should say `GPU OPTIX [...]`. Delete `film/tr/04-eyes` afterwards, or leave it: finished frames are skipped.

## Render everything

```bash
cd /content/sp && W=1920 H=1080 SPP=96 JOBS=3 DEST="/content/drive/MyDrive/Small Parts Colab/clips" python3 film/py/render_all.py
```

- **Size:** 1920 x 1080, 24 frames a second.
- **Samples:** 96, adaptive (threshold 0.02), OpenImageDenoise with accurate prefilter. 64 is fine for a first pass; go to 128 if the out-of-focus parts look spotty.
- `JOBS` is how many shots run at once. Use 3 with 12 processor cores, 1 or 2 with fewer.
- It can be stopped and started again: frames that exist are skipped. A frame from a different size or sample count has to be deleted first (`rm -r film/tr/<shot>`).

### One shot by hand

```bash
cd /content/sp/film
GPU=1 W=1920 H=1080 SPP=96 python3 -W ignore py/anim.py 05-flight            # all frames, EXR files in tr/05-flight
GPU=1 W=1920 H=1080 SPP=96 python3 -W ignore py/anim.py 05-flight 40 80 1    # first, last, step
python3 py/finish.py 05-flight /content/sp/05-flight.mp4                      # the clip, with its caption
```

Every process starts at frame 0 and moves the scene up to the first frame it renders, because each frame is stored as what changed since the one before. That takes about 0.2 to 1 second a frame.

## Frame ranges

| Shot | Frames | Seconds | What happens |
| --- | --- | --- | --- |
| 01-hall | 0-133 | 5.6 | people solve small tasks for the machine; the camera rises over the hall |
| 02-works | 0-133 | 5.6 | elephants in shock harnesses turn a generator |
| 03-rise | 0-57 | 2.4 | up through the clouds to the towers |
| 04-eyes | 0-117 | 4.9 | she opens her eyes |
| 05-flight | 0-109 | 4.6 | she flies between the towers |
| 06-shot | 0-107 | 4.5 | the first shot from the mountains; she falls |
| 08-hill | 0-90 | 3.8 | the last stand on the hill |
| 09-face | 0-66 | 2.8 | the last android, red eyes |
| 10-army | 0-61 | 2.6 | the animals of the earth |
| 11-sea | 0-136 | 5.7 | the ant in its glass egg |

10 shots, 1,019 frames, 42.5 seconds.

## Please send back

The finished `clips/*.mp4` (and, if there is room, the EXR folders of 04-eyes and 05-flight). Sound, title and the final cut are made in the other chat.
