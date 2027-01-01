# TECHNO8 · our own take on the Technovate 8.0 site

Repo `rpdops/techno8`. Separate from `Pushpraj-10/Technovate_8.0` (the samurai site, cloned at `~/Downloads/Technovate_8.0`): never push there.
Vite + three.js 0.188, plain JavaScript. `npm run dev` to work, `npm run build` makes `dist/`.

## The idea (agreed 1 January 2027)
Akira's bike slide, with a dragon as the bike, at night in **Neo-Raipur** (Naya Raipur = "New Raipur", as Neo-Tokyo).
1. **One body, three states:** the dragon coils round the Technovate mark, becomes the bike, and its tail becomes the red light trail.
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
| `src/main.js` | Boot, camera shots (`OPEN` = opening, `RIG` = one framing per stop), the ride, light, sparks, poster picture |
| `src/look/ink.js` | The one material and the shared lights (`LIGHT`). `src/look/post.js` is the lens |
| `src/dragon/` | The dragon. `CONTRACT.md` says what the site may ask of it. `dragon.html` is its viewer |
| `src/rider/rider.js` | The rider and the painted jacket |
| `src/world/` | `road.js` (curve, wet asphalt, lamps), `city.js`, `gates.js` (torii + boards), `title.js` (painted title + brush strokes) |
| `src/ui/` | `page.js` (all HTML, `STOPS`), `poster.js`, `kana.js` (name to katakana), `strokes.js` (our brush strokes for every katakana) |
| `tools/shot.mjs` | Screenshots in one browser that always closes: `node tools/shot.mjs out.jpg "/?at=1.85" "/?at=5.25" --w=1280 --h=720`, `--touch=1` for phones, `--bench=1` for milliseconds per frame |
| `tools/check.mjs` | Uses the site like a visitor, desktop then phone, and lists what broke. Run before handing over |
| `tools/posters.mjs` | `node tools/posters.mjs Name Name` puts posters side by side in `tools/out/posters.jpg` |
| `film.html`, `src/film/` | **Film test** (painted film look, chosen 1 January 2027): shots 5 and 6 only, waiting for approval. `skin.js` the sculpted dragon on the old skeleton, `stage.js` street, road, fire, `lens.js` focus, glow, brushwork, grain, `main.js` the two shots. `/film.html?at=0..2&hold` |
| `tools/film/` | How the film assets are made, with Blender and no window: `export.mjs`, then through `b.sh`: `sculpt.py`, `paint.py color|normal|orm|ao 2048 8`, `pack.py`; `signs.mjs`, `city.py 1600`, `plate.py`, `asphalt.py`. One Blender at a time (two ran out of graphics memory). `check.mjs` tests the page |

`?at=5.25` opens at a story position (0 hero, 1 slide, 2 away, 3 countdown, 4 to 9 districts, 10 schedule, 11 Pronight, 12 poster). `&noui` hides the words, `&low` forces the phone version, `&ev=turbo` opens an event.

## Open
- Registration has no form yet: set `fest.registration` and the button appears.
- Headless pictures can't judge scroll feel. Ask the owner to try it.
