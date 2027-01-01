# TECHNO8 · our own take on the Technovate 8.0 site

Repo `rpdops/techno8`. Separate from `Pushpraj-10/Technovate_8.0` (the samurai site, cloned at `~/Downloads/Technovate_8.0`): never push there.
Vite + three.js 0.188, plain JavaScript. `npm run dev` to work, `npm run build` makes `dist/`.

## The idea (agreed 1 January 2027)
Akira's bike slide, with a dragon as the bike, at night in **Neo-Raipur** (Naya Raipur = "New Raipur", as Neo-Tokyo).
1. **One body:** the dragon coils round the Technovate mark, becomes the bike, and throws sparks off both tyres. (The tail used to turn into a red light trail. The owner threw that out on 1 January 2027: don't bring it back.)
2. **The skid writes the title:** テクノベイト in burnt rubber over TECHNOVATE painted on the road.
3. **Then you ride:** scroll is the throttle, the cursor leans, holding skids. Dragon on the right seen from its tail, information on the left.
4. **Your poster:** your name in block letters with brushed katakana over it.

Later, not built: everyone who registers becomes a light in the pack behind the dragon.

## Rules (owner)
- **The owner runs git.** Never commit or push. End each finished change with the exact commands, no Claude co-author line.
- Scroll stays native. The page's position IS the place on the road. Nothing plays by itself, no snapping.
- Every element means something: signs carry real events, gates are real stops. No filler. Unknown facts are labelled, never invented.
- No walk cycles. The rider stands or rides.
- Draw our own: no Akira art, no downloaded models, no one else's jacket drawing. `/ref/` is other people's work and is git-ignored.
- Register must always be one tap away. Phones get the dragon too.

## Files
| File | What it is |
|---|---|
| `src/content/fest.js` | Every fact. Comes from the current site; **confirm before launch** |
| `src/main.js` | Boot and scroll: turns the page's position into a shot or a place on the road. One 3D engine draws the whole site |
| `src/simple.js` | The older ink-look site. Loads only if the painted one can't start, or with `/?nofilm`. Uses `src/look/`, `src/world/`, `src/rider/` |
| `src/look/ink.js` | The one material and the shared lights (`LIGHT`). `src/look/post.js` is the lens |
| `src/dragon/` | The dragon. `CONTRACT.md` says what the site may ask of it. `dragon.html` is its viewer |
| `src/rider/rider.js` | The rider and the painted jacket |
| `src/world/` | `signs.js` (neon signs and gate boards, both versions), `torii.js`, `title.js` are shared. Simple version only: `road.js` (curve, wet asphalt, lamps), `city.js`, `gates.js` |
| `src/ui/` | `page.js` (all HTML, `STOPS`), `poster.js`, `kana.js` (name to katakana), `strokes.js` (our brush strokes for every katakana) |
| `tools/shot.mjs` | Screenshots in one browser that always closes: `node tools/shot.mjs out.jpg "/?at=1.85" "/?at=5.25" --w=1280 --h=720`, `--touch=1` for phones, `--bench=1` for milliseconds per frame |
| `tools/check.mjs` | Uses the site like a visitor, desktop then phone, and lists what broke. Run before handing over |
| `tools/posters.mjs` | `node tools/posters.mjs Name Name` puts posters side by side in `tools/out/posters.jpg` |
| `src/film/` | **The whole site in the painted film look** (chosen 1 January 2027). `shots.js` the opening's nine shots, story 0 to 2. `ride.js` everything after: one held shot per stop (`RIG`), a close-up cut in between (`CUTS`, on between `CUT[0]` and `CUT[1]` of each section), colours per district (`HOT`), the poster picture. `street.js` the houses, signs, lamps, rails and gate that come past the dragon, which stays where it is. `film.js` the engine. `skin.js` the sculpted dragon on the old skeleton, plus eyelid and scales. `props.js` mark, glove, sparks, scrape, smoke, title. `stage.js` street, road, fire. `lens.js` focus, glow, brushwork, grain. |
| `film.html` | The opening alone, for working on it: `/film.html?at=2.5&hold` is halfway through shot 3, `&cam=x,y,z&look=x,y,z&fov=` looks from elsewhere |
| `tools/film/` | How the film assets are made, with Blender and no window: `export.mjs`, then through `b.sh`: `sculpt.py`, `paint.py color|normal|orm|ao 2048 8`, `pack.py`; `signs.mjs`, `city.py 1600`, `plate.py`, `asphalt.py`, `facade.py` (house fronts), `districts.sh` (all eight district cities, about 5 minutes). One Blender at a time (two ran out of graphics memory). `check.mjs` scrolls and times all nine shots, `ride.mjs` scrolls and times every stop and close-up, `join.mjs` tests opening into ride on the built site, `shots.mjs out.jpg 3 1.5 2.2 7.9` takes stills |

`?at=5.25` opens at a story position (0 hero, 1 slide, 2 away, 3 countdown, 4 to 9 districts, 10 schedule, 11 Pronight, 12 poster). `&noui` hides the words, `&low` forces the phone version, `&ev=turbo` opens an event.

## Open
- Registration has no form yet: set `fest.registration` and the button appears.
- Headless pictures can't judge scroll feel. Ask the owner to try it.
