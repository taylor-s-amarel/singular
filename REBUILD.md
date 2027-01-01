# Build everything again from nothing

Every part can be made again on your own computer, one by one. You only need the parts you want to change: everything the games load is already in the repository.

| What | Command | Time | What you need |
| --- | --- | --- | --- |
| 1. Play | `npm start` | at once | Node.js |
| 2. Check that every page runs | `npm run check` | 2 min | + a browser for scripts |
| 3. The big world | `python world/build.py` | 10 min | + Python, a C compiler |
| 4. The people | `python human/build.py` | 4 min | + git |
| 5. The film | `python film/make.py try` | 5 min for a test | + Blender as a module, ffmpeg |
| 6. The film on a rented graphics card | `colab/render.ipynb` | 1 to 2 h | a Google account |
| 7. Put it on a website | copy three folders | | any web host |

The times are from a small machine with two processor cores and no graphics card.

On Windows, write `py` where it says `python`. On a Mac, write `python3`.

## 1. Play

Install [Node.js](https://nodejs.org) 20 or newer, then:

```bash
git clone https://github.com/taylor-s-amarel/singular
cd singular
npm start
```

There is no build step. Change a file, reload the page.

## 2. Check that every page runs

```bash
npm install
npx playwright install chromium
npm run check
```

It opens the game, the atlas, Chipped and the island in a browser without a window, looks for errors and puts a picture of each into `out/check/`.

## 3. The big world

```bash
pip install -r requirements.txt
python world/build.py
```

It needs a C compiler. If you have none, `pip install ziglang` is enough.

The world starts as a list: craters, countries and regions in [`parts/src/map/world.js`](parts/src/map/world.js), the stops of the way in [`parts/src/map/way.js`](parts/src/map/way.js). The builder raises mountains, lets it rain on them, cuts rivers, drops the craters, paints five maps and walks the way up over the real land. Move a crater in the list, run it again, and everything follows.

Single steps: `python world/build.py list land pack maps way`, any of them alone.

## 4. The people

```bash
python human/build.py
```

It fetches the free MakeHuman body (110 MB, once), mixes six people on one mesh and packs them into `parts/lib/people.js`. Faces and figures are the numbers in `P={…}` inside the script.

## 5. The film

Blender comes as a Python module, which only works with the Python it was made for: **3.13**.

```bash
python3.13 -m venv film/v
film/v/bin/pip install -r film/requirements.txt        # Windows: film\v\Scripts\pip
npm install && npx playwright install chromium         # if you skipped step 2
film/v/bin/python film/make.py try
```

`try` takes three frames of one shot out of the game, renders them small and writes `film/clips/04-eyes.jpg`. When that works:

```bash
film/v/bin/python film/make.py all                     # all ten shots, small, several hours on a processor
film/v/bin/python film/make.py all --gpu               # full HD, on an NVIDIA card
film/v/bin/python film/make.py all 05-flight --size 1280x720 --spp 32
```

It can be stopped and started again; finished frames are kept. Which scene, from when to when, with which caption: [`film/edl.json`](film/edl.json). Light and exposure for each shot: [`film/look.json`](film/look.json).

## 6. The film on a rented graphics card

Open [`colab/render.ipynb`](colab/render.ipynb) in [Google Colab](https://colab.research.google.com/github/taylor-s-amarel/singular/blob/main/colab/render.ipynb), choose a GPU under Runtime > Change runtime type, and run the cells from top to bottom. It downloads this repository by itself.

## 7. Put it on a website

Copy `parts/`, `chipped/` and `island/` to any host that serves plain files. Nothing runs on the server. `tools/files.py` lists exactly the files one page needs, if you want to copy fewer.

## Smaller things

| What | How |
| --- | --- |
| The documents (`docs/world.md`, the index of everything) | `npm run book` |
| The 24 reference sheets in `pictures/sheets/` | `npm run sheets`. As pages in the browser: <http://localhost:8123/tools/sheets.html> |
| The pictures of everybody and every place, for the sheets | `node tools/pictures.mjs`, about 12 minutes without a graphics card |
| Everybody on one picture, plain and with their machine | `node test/srv.mjs &`, then `node test/kinds.mjs` |
| three.js as one file | `npm install && node test/vend.mjs` |
| The ants' brains in C against JavaScript | `node bench/run.mjs` |
| The whole chat with every step | [chat/README.md](chat/README.md) |
| A photo set of one character for machine learning | `test/save.mjs`, then `film/py/photos.py`. See [film/README-photos.md](film/README-photos.md) |
