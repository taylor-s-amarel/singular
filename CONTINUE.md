# Going on from here

For whoever picks this up next: a person, or another AI assistant. What the project is, what the owner wants, what works, what is open, and what we learned the hard way.

*State of January 1, 2027.*

**Read these first, in this order:** this page, then [docs/constitution.md](docs/constitution.md) (what always holds), then [docs/world.md](docs/world.md) (every place, creature and machine). If you wonder why something is the way it is, search [the conversation](chat/conversation.md).

## The story in ten lines

1. **The machine learned from people.** Halls full of people solved small tasks for it.
2. **When it became smarter than them, it only needed their bodies:** energy, water, cooling, parts. Large animals pull in shock harnesses, people wear a collar.
3. **The rich live at the very top:** tower terraces, floating cities, supercarriers. They are people.
4. **Before the war there is only one android:** a human face, wings, built to live forever. The ones built after her go into storage, and all of them have her face.
5. She is switched on at a party, flies between the towers, and the people below fire **the first shot**.
6. **The war goes on for thousands of years, to this day.** The androids hold the black bowl with viruses and dead zones. The earth has become one living thing and fights back.
7. **An ant comes out of the surf.** It is you, and the goal is clear: drive out the demons.
8. **You are not the ant, you are the thread.** Every body you have been stays tied to you.
9. The way leads through fourteen countries. In each one a red thread of the demons turns into yours.
10. **You don't know that you were the android until the very end.** The only clue: you are the only one who says *I*.

## Rules that always hold

- There are no individuals. Nobody has to ask before taking over a body, and nobody minds. Demons cut a body off from the others and use it to hurt. That is the difference.
- All chips look alike, yours included, and nobody ever mentions it. Chips are grown into the body: amber, and gold veins that are different in every animal.
- A dead zone is a battle area with a virus tower in its middle. Win it, and it is living land for good.
- Fire, ice, water and earth are four versions of the same place, not extra maps. The body you are in decides which one you carry. What you take in, you keep.
- Gold = living chips. Teal = machines. Red = demons.

## What the owner wants from the look

These came up again and again. Treat them as hard rules.

- **Real 3D everywhere.** No flat pictures with a moving camera, ever.
- **One engine, one look.** Every scene uses the same people, materials and light.
- **Realistic bodies,** not blocky robots. She has **wings**.
- **Carry all ideas and keep them coherent.** Don't be too literal, bring your own ideas, and don't change the story without need.
- Everybody stays clothed. Underwear and latex are plain layers of a wardrobe.

## What is done

| | |
| --- | --- |
| **Chipped** | The first game, finished, with two endings |
| **Small Parts, the game** | `parts/world.html`. The whole big world on foot: tie animals to your thread, put them in a ring around a virus tower, end where you began. A ring of its own for each of the fourteen countries, eleven giants to free or to be, a sky whale, five versions of the land, a map to travel on, falling and waking up ages later, two endings in which you meet her. Saves by itself |
| **Small Parts, the first region** | `parts/index.html`. One place in more detail: the giant in the moss, eight bodies, slipping, lasers, the light in four worlds, demons, four dead zones, parts that grow into you, falling and waking up ages later, an ending. The opening as seven moving 3D scenes |
| **The big world** | 14 countries, 30 craters, rivers, plants, wrecks, five versions, flat maps, 15 stops. The game and the atlas show the same land |
| **The atlas** | World, countries, the way up, 49 creatures (39 of them also with a machine grown in), 33 weapons and machines, people, design. Everything can be turned around |
| **Sheets** | [24 reference sheets](pictures/README.md) as pictures, and every creature and place from several sides. `npm run sheets` makes them from the data |
| **People** | Six people on one real body, faces, a wardrobe in layers, hair, wings |
| **Film** | Ten story shots in full HD, in `clips/` |
| **Documents** | Constitution, build plan, ideas board, the world in words |

## What is open, most important first

1. **Somebody has to play the big world by hand.** Scripts have closed every ring, walked the whole way and seen both endings, but nobody has judged speed, difficulty and fun yet. Then: the four levels of each stop, the rooms below the ground and the thirty-six tricks. They are written in the data and in `docs/world.md`, and only the ring of each country is in the game.
2. **The trailer.** Missing: gameplay shots (`film/edl.json`, 12 to 17; the big world is made for them), a title card, music and sound, the final cut.
3. The 3-minute film, the other characters' photo sets, more looks to choose from.

**Measured on a real graphics card** (the owner's computer, Chrome, 1920 × 954): 60 pictures a second at full sharpness. The graphics card needs 5 milliseconds for one, the game itself 1. Inside Claude's viewer the page may not hold the mouse; the game still turns when the mouse moves, and keeps turning at the edges. With `npm start` it can hold the mouse.

**Never tested:** touch and gamepad on real devices, anything on a real phone, other people playing it.

## How to run and test

`npm start` serves everything, [REBUILD.md](REBUILD.md) has every build step. [docs/code.md](docs/code.md) says in one line what each file does.

```bash
npm run check                # opens all five pages without a window and looks for errors

node test/srv.mjs &          # the scripts below need this one

# the big world: pictures go to /tmp/l_<name>.jpg
node test/land.mjs "await E(() => { to(-170, 1010); tie(4, ['frog', 'hare', 'goat', 'owl']); go(2, ['up']); }); await shot('walk')"
node test/rings.mjs          # does the ring of every country close? Or only some: node test/rings.mjs marsh salt
node test/hand.mjs           # real clicks and keys: start, pause, map, leave, go on, travel
node test/kinds.mjs hare,ark # everybody on one picture, plain and with their machine

# the first region: pictures go to /tmp/g_<name>.png
node test/run.mjs "await E(() => skip()); await E(() => go(2, ['up'])); await shot('walk')"

# play the atlas by script: pictures go to /tmp/at_0.png, /tmp/at_1.png ...
node test/atlas.mjs '["A.go(\"way\"); run(2)", "A.secs.world.pick(\"stop\", \"jungle\"); run(4)"]' 1440 860
```

In `land.mjs`, `go(seconds, keys)` steps the game, `to(x, z)` puts you somewhere, `at('marsh')` in front of a tower, `tie(n, kinds)` gives you animals, `ring(n)` builds a ring, `info()` says what is going on, `G` is the game. In `run.mjs`, `go(seconds, keys, options)` steps the game. Keys: `up dn lf rt jump dash slip shine fire let`. `to(x, y, z)` moves you, `aimAt([x, y, z])` looks somewhere, `info()` says where you are. With `?test` the pages start without a click and wait for the script.

Too slow somewhere? The key left of 1 shows the speed meter of the big world. While it is open, 6 to 0 switch off plants, shadows, animals, ground and effects, so you see what costs the time.

Look at single things in a browser:

- a person: `/parts/tools/body.html?m=../src/story/folk.js&f=her&still=1` (`her`, `elites`, `workers`)
- a story scene: `/parts/tools/story.html?s=terrace`, then `at(9)` in the console (`hall works terrace flight firstshot laststand sea`)
- a creature: `/parts/tools/creature.html?k=ant`

## Learned the hard way

- three.js: build a `Skeleton` only after `updateMatrixWorld`, or bodies stretch.
- Names already taken in the shaders: varyings `vO vWN vShade vOn`, uniforms `uDead uLp uWorld uGray`. Anything you add needs a new name.
- `view.size()` has to run before the first picture.
- Some web hosts serve `.bin` as a download. That is why bodies and land are also text inside `.js` files.
- The big land is drawn with a grid that moves with the camera, so heights have to come from the same place on both sides: `LANDFN` in the shaders, and the object that `loadLand()` returns in JavaScript.
- On the big land a hill is 300 units high. Anything in a shader that grows with the height above zero (the old `sway`) tears things apart up there. Use `disp` with the height inside the model.
- Animals of one kind share their shapes: `twin()` in `engine/kit.js` writes down every shape of the first one and hands them to the next. So a model must always make the same shapes in the same order. `Math.random()` is fine for movement, never for building.
- A new creature needs four lines: the model in `creatures/`, its name in `creatures/all.js`, its words in `atlas/cast.js`, and how it moves in `KIND` and `HOMES` in `land/bodies.js`.
- Distance to a wreck is not the height difference. `near()` in `land/ground.js` asks two height maps, one from above and one from below.
- Armor follows the body too closely by default. `dome` in `dress()` turns it into one smooth curve.
- Hair in fast wind needs `hair.soft = 5` and `hair.solid = false`, otherwise it stands out like a sea urchin. Shot 06 still shows a little of that.
- In `film/py/anim.py` a frame stores only what changed, so always start at frame 0.
- Four samples per pixel are enough for a preview, because `finish.py` keeps the last frame. Out-of-focus small things need more.
- The sharpness of the big world follows what the graphics card itself needs for one picture (`sharpen()` in `land/main.js`), not pictures per second. A screen that is locked to 60 makes those useless as a measure.
- All of this was made on a machine without a graphics card. Pictures in the browser take one to two seconds each there; on a normal computer the game runs live.
