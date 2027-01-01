# Small Parts

![First frames of the trailer](pictures/trailer-first-hd-frames.jpg)

A 3D action adventure for the browser, the film that goes with it, and everything that led to both: every prompt, every answer, every document, map and picture.

**The story.** An ant comes out of the sea into a war that is thousands of years old. It drives demons out of infected animals, turns dead ground back into living land and climbs from the beach to the last fortress of the androids. At the top it finds out that it was once the first of them.

**The idea.** You are not the ant. You are the thread. Every body you have been stays tied to you by a living gold thread, and the thread is what you play with: tie a ring around a dead zone and it has to let go, send fire or cold or time along it, pull back from *I* to *we*.

Everything here is made by code: no bought models, no image generators, no game engine to install.

## Start in one minute

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/taylor-s-amarel/singular
cd singular
npm start
```

Then open what it prints:

| | |
| --- | --- |
| <http://localhost:8123/parts/world.html> | **Small Parts**, the game: the whole big world on foot, fourteen countries, two endings |
| <http://localhost:8123/parts/> | **Small Parts, the first region**: one place, smaller and in more detail |
| <http://localhost:8123/parts/atlas.html> | **The atlas**: the big world, 14 countries, 30 craters, the way up, 49 creatures, 33 weapons and machines, people, design |
| <http://localhost:8123/chipped/> | **Chipped**, the first game, finished |
| <http://localhost:8123/island/> | the first, small island as a 3D map |

Opening the HTML files directly does not work, because browsers block modules there.

## What is where

| Folder | What is in it |
| --- | --- |
| [`chat/`](chat) | **[The whole conversation](chat/conversation.md)** with all links, and [every prompt](chat/prompts.md) |
| [`docs/`](docs) | the game constitution, the build plan, the ideas board, the world in words |
| [`parts/`](parts) | the game and the atlas: engine, world, creatures, machines, people, story scenes |
| [`world/`](world) | makes the big world: mountains, rivers, craters, countries, maps |
| [`human/`](human) | makes the realistic people from the free MakeHuman body |
| [`film/`](film) | Blender: renders the game's own scenes as film |
| [`colab/`](colab) | the same on a rented graphics card |
| [`pictures/`](pictures) | **[24 reference sheets](pictures/README.md)**: maps, countries, creatures, weapons, walking machines, people, tricks. Also every creature and place as single pictures |
| [`clips/`](clips) | finished film shots |
| [`test/`](test) | scripts that play the game by themselves and take pictures |
| [`chipped/`](chipped), [`island/`](island) | the first game, and the first map |
| [`bench/`](bench) | a speed test: the ants' brains compiled against JavaScript |

- **Build all of it again from nothing:** [REBUILD.md](REBUILD.md)
- **Go on with the project, alone or with an AI:** [CONTINUE.md](CONTINUE.md)
- **Where each Claude artifact is in here:** [docs/artifacts.md](docs/artifacts.md)
- **What comes from others:** [LICENSES.md](LICENSES.md)
