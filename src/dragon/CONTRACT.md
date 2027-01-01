# The dragon: what the site expects

`import { createDragon } from './dragon/dragon.js'`

`const d = createDragon({ quality: 'high' | 'low' })`, synchronous, no network.

Units are metres, +Y up, ground at y = 0, **forward is -Z**, origin on the ground midway between the wheels.

| | |
|---|---|
| `d.object` | `THREE.Group`. The site moves and turns it. Never set its own transform from inside |
| `d.pose` | plain numbers the site writes every frame, listed below |
| `d.update(dt, t, look)` | `look`: `Vector3` in world space the eyes follow, or null |
| `d.anchors` | `Object3D`s that follow the body: `seat`, `handL`, `handR`, `footL`, `footR`, `eyeL`, `eyeR`, `mouth`, `tailTip`, `wheelF`, `wheelR` (ground contact points) |
| `d.size` | `{ wheelbase, length, height, wheelRadius }` |
| `d.dispose()` | |

`d.pose`:

| Key | Range | Meaning |
|---|---|---|
| `coil` | 0..1 | 1 = wound around the standing Technovate mark (box 2.6 wide, 3.3 high, 0.5 deep, centred at (0, 1.95, 0), facing +Z), head near the top, looking at +Z. 0 = bike. In between it unwinds and lands on its wheels |
| `speed` | 0..1 | wheels spin, mane and whiskers stream back, body drops lower; above .5 the tail stretches into a red light trail |
| `slide` | 0..1 | the Akira skid: claws down, body side-on, tail whipping round, sparks allowed |
| `lean` | -1..1 | lean into a turn (positive = its own right) |
| `steer` | -1..1 | front wheel and neck turn |
| `jaw` | 0..1 | mouth opens |
| `judge` | 0..1 | stopped: stands on its claws, turns the head to `look` and gives the Side Eye |

## Notes from the build
- `slide`: the dragon turns itself inside `object`. At 1 it faces **left (-X)** while it still travels along -Z, leans back with the wheels leading, and drags its left claws. Turn `object` if you need it to face another way. `pose.sparks = 0` switches its sparks off.
- `coil` 1 -> 0 is a journey, not a blend: the head dives off the mark towards +Z, comes as far as z = 6.2 and x = 2, turns and ends at the origin facing -Z. Keep the camera beyond z = 8 or let it be passed. The finished bike stands where the mark stands, so move the mark (or `object`) before coil reaches about .3.
- `judge` needs `look`. The head can turn 130 degrees, so it can face a camera behind it.
- The light trail follows the last 12 m that `object` really travelled. A jump of more than 8 m in one frame resets it.
- `pose.roll` (radians per second) spins the front wheel when `speed` is 0. `d.stats` has the counts.
- Viewer: `/dragon.html?view=side|head|headF|headS|front34|poster|chase|coil|wide&t=3&judge=1&light=night&q=low`, or `&cam=x,y,z&at=x,y,z&fov=`.
- At `coil` 1 the eyes are about 4 m up and the antler tips about 4.7 m, above the 3.6 m mark. Frame for that.
