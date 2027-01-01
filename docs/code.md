# What every file does

Made by `npm run book` from the first line of each file.

## The game: how it plays

`parts/src/play/`

| File | What it does |
| --- | --- |
| [camera.js](../parts/src/play/camera.js) | The camera. Its up follows your feet, a moment later, so walking up a wall feels like walking. |
| [critters.js](../parts/src/play/critters.js) | Everybody who lives here, and the machines that wake up when you come near. Each has a brain that only ever says where it wants to go; |
| [game.js](../parts/src/play/game.js) | The game itself: the camera, you, your light, slipping from body to body, and what happens when you lose one. |
| [input.js](../parts/src/play/input.js) | One set of buttons for every body. Keyboard and mouse, gamepad, touch. |
| [main.js](../parts/src/play/main.js) | Menus, words on the screen, and the loop that runs it all. |
| [sound.js](../parts/src/play/sound.js) | Every sound is made here, live. One tune in five arrangements: the real world, fire, ice, water and earth. Changing worlds only changes the band. |
| [things.js](../parts/src/play/things.js) | The places and things you meet. Each one has its own clock: it asks the light how fast time runs where it stands. |
| [virus.js](../parts/src/play/virus.js) | The virus. During the war the AI wrote demons: small minds that get into a body the same way you do. |
| [walker.js](../parts/src/play/walker.js) | Bodies that move. A body never knows who is driving it: you, its own brain or a test all call step(dt, want). |
| [web.js](../parts/src/play/web.js) | One connected island. Every patch of ground carries a few numbers; everything alive reads them and changes them. |
| [zones.js](../parts/src/play/zones.js) | Dead zones. The androids put up virus towers. A tower sends day and night: it poisons the ground around it and puts demons into the animals nearby. |

## The engine: how it is drawn

`parts/src/engine/`

| File | What it does |
| --- | --- |
| [fx.js](../parts/src/engine/fx.js) | Moving air, water, grass and sparks. |
| [kit.js](../parts/src/engine/kit.js) | Small modelling kit: lofted bodies, soft blobs, fused parts, stepping legs. |
| [legs.js](../parts/src/engine/legs.js) | Legs that find their own footing on any surface, upside down included. Drawn by the shared Limbs pool. |
| [math.js](../parts/src/engine/math.js) | Maths everybody uses. Nothing in here knows about the game. |
| [mats.js](../parts/src/engine/mats.js) | Surfaces. Every solid thing is drawn by surf(); a kind is a few lines that set colour, roughness, metal, bumps and glow. |
| [moods.js](../parts/src/engine/moods.js) | One light, four worlds. Every surface runs the small block of shader below, and everything that moves asks at(p) and rate(p): |
| [sdf.js](../parts/src/engine/sdf.js) | Distance fields. One description of a shape gives its picture, where feet land, and what a laser hits. |
| [view.js](../parts/src/engine/view.js) | The camera's side of things: light, mirrored water, depth of field, sun rays, bloom and grading. |

## The first place: the giant and the delta

`parts/src/world/`

| File | What it does |
| --- | --- |
| [chest.js](../parts/src/world/chest.js) | Your chest, on its back, broken open. Local space: +y up and out of the breastbone, -z towards the neck. |
| [city.js](../parts/src/world/city.js) | Circuit boards and what's soldered to them. At this size it's a town. |
| [eye.js](../parts/src/world/eye.js) | An eye. White, a dark iris with a light in it, and something that looks back. |
| [face.js](../parts/src/world/face.js) | Her face. Brows, lids, lashes, lips and hair, laid onto the head. There is only one of her, so the giant in the moss and the woman on the tower share all of it. |
| [green.js](../parts/src/world/green.js) | What grew here afterwards. Tall things sway; glowing things breathe with the dark. |
| [ground.js](../parts/src/world/ground.js) | The soil everything lies in: a height map, so asking "where is the floor?" is almost free. |
| [hand.js](../parts/src/world/hand.js) | Your old left hand, palm up. Local space: +y out of the palm, +z towards the fingertips, +x the thumb side. |
| [head.js](../parts/src/world/head.js) | Your old head. Local space: +y crown, -y chin, +z the way it looks. Two units are about a centimetre. |
| [index.js](../parts/src/world/index.js) | Puts the place together. Add a new landmark by adding a file here and one line in build(). |
| [junk.js](../parts/src/world/junk.js) | What a city throws away: tumbling rubbish, trash bags of it, and the sea of cloud it falls through. |
| [sky.js](../parts/src/world/sky.js) | Everything above: haze, out-of-focus leaves, the sun, and the city that throws its rubbish down here. |
| [truehead.js](../parts/src/world/truehead.js) | The giant's head is her head. The same mesh as the woman on the tower, ten times as big, turned into a solid you can walk on. |
| [virustower.js](../parts/src/world/virustower.js) | The black towers that send the virus out. h is the height; the seed turns it into another one. |
| [wreck.js](../parts/src/world/wreck.js) | You, forty-seven years later: head, hand, arm and chest, placed in the world and able to move. |

## Creatures and machines

`parts/src/creatures/`

| File | What it does |
| --- | --- |
| [all.js](../parts/src/creatures/all.js) | Everybody by name. All models follow the same rules: +z is forward, y 0 is the ground. |
| [android.js](../parts/src/creatures/android.js) | Her, whole. The only body there is that was android through and through. About 35 units tall, feet on y 0, faces +z. |
| [ant.js](../parts/src/creatures/ant.js) | The ant. Workers wear it plain; you wear it with everything you've eaten bolted on. |
| [enforcer.js](../parts/src/creatures/enforcer.js) | The ones who count. White, polite, and never asked who they work for. |
| [kin.js](../parts/src/creatures/kin.js) | Moth, fish, hawk and squirrel: bodies the boards had first. |
| [mechs.js](../parts/src/creatures/mechs.js) | Fifteen machines that walk, crawl, swim or fly. Most of them changed sides long ago and grew into the land; three still belong to the androids. |
| [monitor.js](../parts/src/creatures/monitor.js) | The city's eyes. They slept under the moss for thousands of years, and they have been counting the whole time. |
| [more.js](../parts/src/creatures/more.js) | Twelve more bodies, from every country. Same rules as the others: +z is forward, y 0 is the ground, the chip has grown in and its gold runs to every limb. |
| [others.js](../parts/src/creatures/others.js) | Everybody else at the wreck. One function each; all face +z and stand on y 0. |
| [veins.js](../parts/src/creatures/veins.js) | Living chips. Nobody here wears one: the body grew around it, and its wires became veins. |
| [wild.js](../parts/src/creatures/wild.js) | Twenty-four more animals, so that every country is full: birds, beasts, things that crawl, and things from the reef. |

## People and the story scenes

`parts/src/story/`

| File | What it does |
| --- | --- |
| [cast.js](../parts/src/story/cast.js) | Everybody else in the old world: the people at the very top, the people below, and the animals in their harnesses. |
| [cloth.js](../parts/src/story/cloth.js) | Loose cloth: a sheet of points that hang from a line on somebody's body, fall, get blown about and slide off the legs. |
| [craft.js](../parts/src/story/craft.js) | What the film sets are built from: painted skies, seas of cloud, towers, loose bits that fly, crowds. |
| [firstshot.js](../parts/src/story/firstshot.js) | Somebody down there fired back. |
| [flight.js](../parts/src/story/flight.js) | She jumps, and the whole city is hers. |
| [folk.js](../parts/src/story/folk.js) | Who is who. Her: the one android. The people at the top, in everything money can buy. The people below, in what is left. |
| [hairdo.js](../parts/src/story/hairdo.js) | Long hair. Every lock starts at the parting, goes over the skull and past the ear, and from there on it is a rope that swings. |
| [hall.js](../parts/src/story/hall.js) | First it learned from us. A hall without an end, where people solve small tasks for a machine. |
| [human.js](../parts/src/story/human.js) | Real bodies. One open mesh (MakeHuman, CC0) mixed into different people, with a skeleton inside. bend() turns a joint; zero is standing with the arms hanging. |
| [laststand.js](../parts/src/story/laststand.js) | Thousands of years later. The last androids hold a hill, and everything alive is coming up it. |
| [sea.js](../parts/src/story/sea.js) | And the sea makes something new, out of everything the war left behind. |
| [story.js](../parts/src/story/story.js) | The beginning, as a film that runs inside the game. Same engine, same bodies, same light. Each shot builds its own little world and says where the camera is. |
| [terrace.js](../parts/src/story/terrace.js) | Up through the brown clouds to the people it was all for. And in the middle of them, the only one of her kind opens her eyes. |
| [wardrobe.js](../parts/src/story/wardrobe.js) | The wardrobe. Every piece of clothing is a layer cut from the body's own surface: a shape (where it is), a thickness (how far out) and a material. Layers go on from the inside out. |
| [wings.js](../parts/src/story/wings.js) | Her wings. Three long bones on each side, and a little over three hundred feathers that know which bone they sit on. |
| [works.js](../parts/src/story/works.js) | Then it needed power. Under the towers: elephants in shock harnesses, people with water, and somebody always watching. |

## The big land

`parts/src/map/`

| File | What it does |
| --- | --- |
| [data.js](../parts/src/map/data.js) | The island, in words and numbers. The map, the sheets, the docs and the levels all read this one file. |
| [fell.js](../parts/src/map/fell.js) | What fell in the war, one wreck for every crater, and what stands where the story stops. Each builder gets a group at the bottom of its crater, |
| [flora.js](../parts/src/map/flora.js) | Everything that stands on the big land by the thousand. Nothing is stored: a cloud of seeds travels with you and every seed asks the map |
| [island.js](../parts/src/map/island.js) | The whole island in one piece: seven regions, three rivers, the sea, what is under the ground, and four other worlds in the same place. |
| [land.js](../parts/src/map/land.js) | The big land, 3600 units across. At the start one pass works out slope, open sky and shadow for the whole map on the graphics card. |
| [light.js](../parts/src/map/light.js) | The light over the big land: one mood for each of the five versions, and the air of every country. The atlas and the game share it. |
| [path.js](../parts/src/map/path.js) | Made by world/way.py from way.js and the land: one point every eight units, and where on it each stop is. |
| [places.js](../parts/src/map/places.js) | Puts the wrecks where they fell, when you are close enough to see them. |
| [way.js](../parts/src/map/way.js) | The way up. Fifteen stops through all fourteen countries, and none of them can be left out: what you bring from one is what another one needs. |
| [world.js](../parts/src/map/world.js) | The big world, in words and numbers: fourteen biomes, thirty craters, the way up. 3600 units across, a hundred times the first island. |

## The game on the big land

`parts/src/land/`

| File | What it does |
| --- | --- |
| [bodies.js](../parts/src/land/bodies.js) | Everybody who lives on the big land. A body only knows where it wants to go; you, its own head, the thread or a demon tell it. |
| [ending.js](../parts/src/land/ending.js) | How it ends. The last tower sinks, and there she is: her own body, overgrown, at the other end of the last thread. Then the whole land, the choice, and what comes of it. |
| [ground.js](../parts/src/land/ground.js) | The big land as something you can stand on: one question, how far is it to the nearest surface, answers feet, camera and lasers alike. |
| [long.js](../parts/src/land/long.js) | The long way: the whole land as one game. You walk, you touch somebody and are tied, you put a ring around a tower, and a country is free. |
| [main.js](../parts/src/land/main.js) | Menus, words and the map for the big land, and the loop that runs it. |
| [rings.js](../parts/src/land/rings.js) | Dead zones. A tower in the middle, roots around it, and demons in the animals. Put a ring of living things around it, end where you began, and the ground is yours. |
| [thread.js](../parts/src/land/thread.js) | You are the thread. Whoever you touch is tied to you: some walk behind you, some stay where you put them and hold on. |

## The atlas

`parts/src/atlas/`

| File | What it does |
| --- | --- |
| [cast.js](../parts/src/atlas/cast.js) | Everybody and everything you can look at in the atlas. Words here, shapes in src/creatures, src/traits and src/story. |
| [main.js](../parts/src/atlas/main.js) | The atlas: one page to look everything up. This file holds the frame: sections, the clock, light for every world. The world itself is in worldview.js. |
| [studio.js](../parts/src/atlas/studio.js) | The studio: one stone to stand on, good light, and everybody can be turned around. Creatures, machines, people and materials share it. |
| [web.js](../parts/src/atlas/web.js) | The demons' web. From thirteen countries a red thread runs to the fortress, pulled tight over the hills, and around each end the ground is dead. |
| [worldview.js](../parts/src/atlas/worldview.js) | The world in the atlas: in 3D you fly over it, flat you read it. Both share the same names, the same places and the same five worlds. |

## Pages to look at one thing alone

`parts/tools/`

| File | What it does |
| --- | --- |
| [body.html](../parts/tools/body.html) | one person, any pose, any clothes |
| [creature.html](../parts/tools/creature.html) | one creature, calm, yours or with a demon in it, with or without machine parts |
| [dump.js](../parts/tools/dump.js) | Hands a moving scene to Blender: every shape once, and then, frame by frame, only what moved. |
| [face.html](../parts/tools/face.html) | her face up close |
| [island.html](../parts/tools/island.html) | the first island alone |
| [land.html](../parts/tools/land.html) | the big land alone |
| [light-test.html](../parts/tools/light-test.html) | the light in four colours |
| [story.html](../parts/tools/story.html) | one story scene, at any moment. Also hands it to Blender |

## Storyboards

`parts/storyboard/`

| File | What it does |
| --- | --- |
| [all.js](../parts/storyboard/all.js) | Every board: the first set, with newer versions laid over it. |
| [cast.js](../parts/storyboard/cast.js) | Extra cast for the boards: later hosts, clouds, flames, and the simple hawk, squirrel, fish and moth. |
| [cast2.js](../parts/storyboard/cast2.js) | The rest of the cast: the elite's wings, the people of the mountain, the Dockhand, the old turtle, a very small planet. |
| [cast3.js](../parts/storyboard/cast3.js) | The beach and the company you keep: a washed-up finger, a hermit crab in a can, shells, a tower; an aphid and a firefly. |
| [film.html](../parts/storyboard/film.html) | storyboard frames on their way to Blender |
| [film.js](../parts/storyboard/film.js) | Hands a dressed set to the film renderer: every shape, where it stands, and what it is made of. |
| [frames.js](../parts/storyboard/frames.js) | The boards, in order. set() dresses the scene and returns the camera: [from, look at, lens, tilt]. |
| [frames2.js](../parts/storyboard/frames2.js) | New boards: the opening, the three ways in, other times, other eyes, bent gravity, and the two true endings. Same id replaces an older board. |
| [frames3.js](../parts/storyboard/frames3.js) | The beach, the company you keep, the years in the moss, and second takes of boards that did not read well. |
| [frames4.js](../parts/storyboard/frames4.js) | The life you had: a new body out of the box, and a party where nobody looks down. |
| [frames5.js](../parts/storyboard/frames5.js) | Much later: the war that never ended, the sea that makes new life out of it, and the ant that comes ashore. |
| [index.html](../parts/storyboard/index.html) | all storyboard frames |
| [junk.js](../parts/storyboard/junk.js) | What a city throws away: tumbling rubbish, trash bags of it, and the sea of cloud it falls through. |
| [rigs.html](../parts/storyboard/rigs.html) | rigged characters on their way to Blender |
| [rigs.js](../parts/storyboard/rigs.js) | Turns every character into something a rig can be built from: named joints, which part hangs on which joint, and sampled moves. |
| [stage.js](../parts/storyboard/stage.js) | A film set made of the game's own parts: place things, aim the camera, take the picture. |

## World builder

`world/`

| File | What it does |
| --- | --- |
| [build.py](../world/build.py) | The big world, from a list of craters and countries to the files the browser loads. |
| [gen.c](../world/gen.c) | worldgen: makes the big world once. build.py compiles and runs it: ./gen world.txt out ; ./gen world.txt out0 past (the land before the war) |
| [gen.mjs](../world/gen.mjs) | Turns the lists in parts/src/map/world.js into the plain file the generator reads |
| [look.py](../world/look.py) | A quick picture of the land to look at while changing it. look.py [angle] [x z halfwidth] |
| [pack.py](../world/pack.py) | packs the world for the browser: lib/world/{h,w,p}.bin (16 bit, predicted, gzip), land.webp, past.webp, mask.webp, biome.png |
| [paint.c](../world/paint.c) | paint: one picture of the world from above, 4096 wide. ./paint out/ world(0 now,1 fire,2 ice,3 water,4 earth) file.rgb [x z halfwidth] |
| [way.py](../world/way.py) | The way, walked over the real land: round the mountains, along the water, never straight over a cliff. Writes src/map/path.js |

## People builder

`human/`

| File | What it does |
| --- | --- |
| [build.py](../human/build.py) | MakeHuman base body (CC0) -> one small file with several people on the same mesh, a trimmed skeleton and weights |
| [bvh.py](../human/bvh.py) | Reads recorded motion (BVH) and turns it into poses |
| [look.py](../human/look.py) | Prints how the MakeHuman body is organized: groups, bones, weights |
| [walk.py](../human/walk.py) | the recorded walk -> directions of every limb, 13 steps of one cycle, in our axes (x her left, y up, z forward) |

## Film

`film/py/`

| File | What it does |
| --- | --- |
| [amats.py](../film/py/amats.py) | The game's surfaces again, this time for a renderer that follows real light: skin lets light in, silk shines, hair streaks, metal mirrors. |
| [anim.py](../film/py/anim.py) | Renders a moving scene from the game with Cycles. anim.py &lt;shot> [first] [last] [step]; W, H, SPP from the environment. |
| [clouds.py](../film/py/clouds.py) | Paints a set of real-looking clouds once, by marching light through a noisy volume, and keeps them as pictures. |
| [develop.py](../film/py/develop.py) | Turns the raw pictures into the files a training script reads: cut-out photo, mask, depth, normals, part colours, skeleton view. |
| [finish.py](../film/py/finish.py) | The darkroom for moving scenes: fog by distance, smoke and glows, steadier noise from frame to frame, bloom, lens, colour. finish.py &lt;shot> [out.mp4/jpg] [first] [last] [step] |
| [grade.py](../film/py/grade.py) | The darkroom: bloom, lens, film curve, grain. Works on the linear render, so looks can change without rendering again. |
| [grow.py](../film/py/grow.py) | Small living and lying things, built once and scattered by the thousand. |
| [hairs.py](../film/py/hairs.py) | Fur, bristles and fuzz as real strands. Roots are chosen once on the resting body, so they stay put when it moves. |
| [label.py](../film/py/label.py) | Lay finished frames side by side with a short label on each. usage: label.py out.jpg cols w "id/label/note" ... |
| [lineup.py](../film/py/lineup.py) | All characters side by side, in the same light |
| [mats.py](../film/py/mats.py) | What everything is made of, the way a macro lens would see it. |
| [nodes.py](../film/py/nodes.py) | Short way to write shader graphs. |
| [noise.py](../film/py/noise.py) | Fast 2D/3D gradient noise on whole arrays. |
| [pack.py](../film/py/pack.py) | Checks a finished photo set against its own camera data, fixes clip timing in the GLB, shrinks the normals, and packs it. |
| [photos.py](../film/py/photos.py) | The photo shoot: one character, a turntable's worth of cameras, and everything a learning system needs to know about each picture. |
| [queue_all.py](../film/py/queue_all.py) | A better queue: renders JOBS scenes at a time on the GPU and finishes up to FIN others at the same time on the processor. |
| [realm.py](../film/py/realm.py) | Other ways of seeing the same place. A realm is one rule per material laid over what is already there, plus a little weather. |
| [render_all.py](../film/py/render_all.py) | Renders scenes and finishes them into clips. python3 render_all.py [shots, comma separated] ; from the environment: W H SPP JOBS FRAMES ("first last step") DEST BLENDER |
| [rig.py](../film/py/rig.py) | Builds a real rig from a dressed character: bones, skin weights, moves and baked textures. Saves GLB and .blend. |
| [scene.py](../film/py/scene.py) | Rebuilds a dressed set from the game and photographs it. |
| [unpack.py](../film/py/unpack.py) | Turns the small scene files back into what the renderer reads. unpack.py &lt;folder with scene-*.zip> |

## Tools

`tools/`

| File | What it does |
| --- | --- |
| [book.mjs](../tools/book.mjs) | Writes docs/world.md (the whole world in words) and docs/code.md (what every file does), straight from the files themselves. npm run book |
| [check.mjs](../tools/check.mjs) | Opens every page in a browser without a window, waits until it runs, looks for errors and takes a picture of each. node tools/check.mjs [name] |
| [files.py](../tools/files.py) | Every file a page needs: follows its imports. tools/files.py &lt;entry.js> [more files or folders] : prints them, and writes a list to OUT (or /tmp/files.json) |
| [pictures.mjs](../tools/pictures.mjs) | Takes the pictures for the sheets out of the atlas: everybody from several sides, what they can do, and every country in five versions. node tools/pictures.mjs [cast / places] [id …] |
| [serve.mjs](../tools/serve.mjs) | The web server for everything in here. npm start, or: node tools/serve.mjs [port] |
| [sheets.html](../tools/sheets.html) | The reference sheets. Each one is a page that reads the same data as the game and the atlas: open /tools/sheets.html for the list, ?s=map for one. tools/sheets.mjs turns them into pictures. |
| [sheets.mjs](../tools/sheets.mjs) | Turns the reference sheets into pictures: pictures/sheets/01-map.jpg and so on. node tools/sheets.mjs [name …] |

## Playing by script

`test/`

| File | What it does |
| --- | --- |
| [agent.js](../test/agent.js) | helper agent injected into the page for playtests |
| [atlas.mjs](../test/atlas.mjs) | plays the atlas by script: node test/atlas.mjs '["js to run", …]' 1440 860 : runs each line, waits, takes a picture of each to /tmp/at_N.png |
| [boards.mjs](../test/boards.mjs) | storyboard frames in the game engine: node test/boards.mjs &lt;ids or all> [w h] |
| [creatures.mjs](../test/creatures.mjs) | creatures.mjs "ant,mite" out.jpg [w h]: each animal from two sides, calm and awake |
| [cut.mjs](../test/cut.mjs) | cut.mjs w h out [ids]: films pieces of the scenes in the game's engine, one mp4 each |
| [dump.mjs](../test/dump.mjs) | dump.mjs [ids] [fps] [only every nth]: writes the trailer's shots for Blender |
| [eng.sh](../test/eng.sh) | eng.sh ids [cols]: quick engine previews on one sheet, /tmp/eng.jpg |
| [face.mjs](../test/face.mjs) | one person, face or creature from several sides: node test/face.mjs "?m=../src/story/folk.js&f=her" "[[0,0,100]]" /parts/tools/body.html |
| [film.mjs](../test/film.mjs) | hands storyboard frames to Blender (the older way, for single pictures). Needs save.mjs running |
| [frame.mjs](../test/frame.mjs) | the page inside someone else's page: another origin, sandboxed, no gamepad or pointer lock allowed, tight content rules |
| [gameshots.mjs](../test/gameshots.mjs) | gameshots.mjs [ids] [fps] [only n frames]: plays short pieces of the real game and hands them to Blender |
| [glb.html](../test/glb.html) | shows a rigged GLB |
| [glb.mjs](../test/glb.mjs) | opens a rigged GLB from film/glb and plays its moves |
| [hand.mjs](../test/hand.mjs) | Plays the big land like a person would: real clicks and keys, pause, map, leave and go on. node test/hand.mjs   needs  node test/srv.mjs &  first. Pictures: /tmp/l_r0.jpg and on |
| [isle.mjs](../test/isle.mjs) | pictures of the first island |
| [kinds.mjs](../test/kinds.mjs) | kinds.mjs "gull,hare" [out] [az] [el]: a sheet with each of them, plain and with its machine. Without names: everybody there is. Pictures go to /tmp/kinds_0.jpg and on |
| [land.mjs](../test/land.mjs) | plays the big land by script: node test/land.mjs "await E(() => go(2, ['up'])); await shot('walk')"   pictures go to /tmp/l_&lt;name>.jpg |
| [lib.mjs](../test/lib.mjs) | opens a page in a browser without a window. Every script here uses it |
| [light.mjs](../test/light.mjs) | the light in four colours on a test scene |
| [look.mjs](../test/look.mjs) | free camera looks at the storyboard set: node look.mjs '[["name","S-code returning [from,at,fov]"],...]' W H |
| [partsheet.mjs](../test/partsheet.mjs) | every part an ant can grow, on one sheet |
| [rigs.mjs](../test/rigs.mjs) | hands the rigged characters to Blender. Needs save.mjs running |
| [rings.mjs](../test/rings.mjs) | Plays the ring of every country by script and says whether it closes: node test/rings.mjs [coast marsh …]   needs  node test/srv.mjs &  first. Pictures go to /tmp/l_z_&lt;name>.jpg |
| [rt.mjs](../test/rt.mjs) | the real thing: real loop, real key presses, no stepping by hand |
| [run.mjs](../test/run.mjs) | drive the real game with a script: node run.mjs "&lt;js steps>"; helpers: go(sec, {held keys}, look), cam, shot(name) |
| [run.sh](../test/run.sh) | shot.mjs without the noise |
| [run3.mjs](../test/run3.mjs) | starts the real game past the opening, looks around, slips into an animal, catches a demon, takes in the three tower parts |
| [save.mjs](../test/save.mjs) | takes files from the page and writes them next to the film renderer |
| [save2.mjs](../test/save2.mjs) | takes the moving scenes from the page and writes them for Blender |
| [scene.html](../test/scene.html) | a small test scene with a free camera |
| [scene.mjs](../test/scene.mjs) | free camera on a small test scene |
| [shot.mjs](../test/shot.mjs) | usage: node shot.mjs '&lt;json steps>'  steps: ["go",name,data] ["tick",n,dt] ["eval",js] ["shot",name] ["press",k] ["hold",k] ["rel",k] |
| [snd.mjs](../test/snd.mjs) | measures the sounds of Chipped |
| [srv.mjs](../test/srv.mjs) | the web server the scripts use, port 8123 |
| [story.mjs](../test/story.mjs) | moments of a story scene: node test/story.mjs terrace '[2,9,12]' |
| [vend.mjs](../test/vend.mjs) | Packs three.js into one file for the games. npm install, then: node test/vend.mjs |

## Chipped, the first game

`chipped/js/`

| File | What it does |
| --- | --- |
| [bodies.js](../chipped/js/bodies.js) | Every body in the game, built from code: fox, sweeper, heron, colossus, flyer, rebel, keepers, the chip. |
| [canyon.js](../chipped/js/canyon.js) | The old world: the carrier, the canyon, the ledge. Used for your first flight and, much later, for the last day. |
| [core.js](../chipped/js/core.js) | Shared ground for every chapter: maths, noise, the look (fog, rim light, sky), |
| [drift.js](../chipped/js/drift.js) | Part two. Seven thousand years in the water, and the first thing that ever answered you. |
| [flight.js](../chipped/js/flight.js) | Part one. Your first flight in the new body. Everything you do here is recorded; you'll see it again. |
| [fx.js](../chipped/js/fx.js) | Moving air, water, grass and sparks. |
| [input.js](../chipped/js/input.js) | Two verbs carry the whole game: Space (listen, act) and E (send yourself, take). |
| [land.js](../chipped/js/land.js) | The valley itself: ground, river, trees, the wreck, the gate, islands, and everything you can stand on or bump into. |
| [main.js](../chipped/js/main.js) | Start-up, the loop, chapters, saving, pause and the end screen. |
| [mountain.js](../chipped/js/mountain.js) | Part four. The mountain, noon, the day you fell. The one flying past is your own recorded flight. |
| [pulse.js](../chipped/js/pulse.js) | Listening. A ring closes on every beat of someone else's pulse; answer it and they let you in. |
| [shape.js](../chipped/js/shape.js) | Small modelling kit: lofted bodies, soft blobs, fused parts, stepping legs. |
| [sound.js](../chipped/js/sound.js) | All sound is made here, live. The valley's music has one voice per body: |
| [ui.js](../chipped/js/ui.js) | Words, prompts and the thin drawing layer over the picture. |
| [valley.js](../chipped/js/valley.js) | Part three. A place at peace, and the only dangerous thing in it is you. |
