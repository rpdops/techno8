// The film dragon: the same skeleton as src/dragon/, wearing the sculpted and painted skin from tools/film/.
// The sheet `dragon-normal` holds the direction of the sculpt's surface itself (object space), so light never sees the triangles.
import * as THREE from 'three';
import { createDragon } from '../dragon/dragon.js';
import { EYE_C } from '../dragon/head.js';
const PUB = import.meta.env.BASE_URL + 'film/';

async function mesh() {
  const b = await (await fetch(PUB + 'dragon.bin')).arrayBuffer(), hl = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); let o = 4 + hl; const n = h.v, g = new THREE.BufferGeometry();
  const take = (T, c) => { const a = new T(b.slice(o, o + n * c * T.BYTES_PER_ELEMENT)); o += n * c * T.BYTES_PER_ELEMENT; return a; };
  const q = take(Uint16Array, 3), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = h.lo[i % 3] + q[i] / 65535 * (h.hi[i % 3] - h.lo[i % 3]);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(take(Uint16Array, 2), 2, true)); const nn = take(Int8Array, 3), n4 = new Int8Array(n * 4); for (let i = 0; i < n; i++) { n4[i * 4] = nn[i * 3]; n4[i * 4 + 1] = nn[i * 3 + 1]; n4[i * 4 + 2] = nn[i * 3 + 2]; } g.setAttribute('normal', new THREE.BufferAttribute(n4, 4, true)); g.attributes.normal.itemSize = 4;
  const t8 = take(Uint8Array, 1), tf = new Float32Array(n); for (let i = 0; i < n; i++) tf[i] = t8[i]; g.setAttribute('tag', new THREE.BufferAttribute(tf, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, 4), 4, true)); o += -(o - 4 - hl) & 3;
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(b.slice(o)) : new Uint16Array(b.slice(o, o + h.t * 6)), 1)); return { g, tags: h.tags };
}
const tex = async (n, srgb, aniso) => { const t = await new THREE.TextureLoader().loadAsync(PUB + n + '.webp'); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; return t; };

export async function createFilmDragon({ low = false } = {}) {
  const d = createDragon({ quality: 'high' }), [{ g, tags }, color, normal, orm] = await Promise.all([mesh(), tex('dragon-color', true, 8), tex('dragon-normal', false, 4), tex('dragon-orm', false, 4)]);
  let old, ink; d.object.traverse((o) => { if (o.name === 'body') old = o; if (o.name === 'ink') ink = o; }); ink.visible = false; old.visible = false;
  const T = (k) => tags.indexOf(k).toFixed(1), u = { uEye: { value: 1 }, uPearl: { value: 1 }, uHot: { value: 1 }, uMouth: { value: .6 }, uPupR: { value: new THREE.Vector3() }, uPupL: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSpin: { value: 0 }, uBlur: { value: 0 }, uLit: { value: 1 } };
  const mat = new THREE[low ? 'MeshStandardMaterial' : 'MeshPhysicalMaterial']({ map: color, roughnessMap: orm, metalnessMap: orm, aoMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1, ...(low ? {} : { clearcoat: .55, clearcoatRoughness: .22 }) });
  const dress = (mat, spin) => { mat.customProgramCacheKey = () => 'film' + spin; mat.onBeforeCompile = (s) => {
    if (spin) s.defines = { ...s.defines, SPIN: '' };
    Object.assign(s.uniforms, u, { tObjN: { value: normal } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#ifdef SPIN\nattribute float copy; uniform float uBlur; varying float vCopy; mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }\n#endif\nattribute float tag; varying float vTag; varying vec3 vRest; varying mat3 vTurn;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef SPIN
 mat3 turn_ = rx(-uBlur * (copy - 3.5) / 8.); transformed = turn_ * transformed; vCopy = copy;
#endif`)
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>\nvTag = tag; vRest = position; vTurn = normalMatrix * mat3(skinMatrix);\n#ifdef SPIN\nvTurn = vTurn * turn_;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tObjN; uniform float uLit, uEye, uPearl, uHot, uMouth, uTime; uniform vec3 uPupR, uPupL; varying float vTag; varying vec3 vRest; varying mat3 vTurn;
      #ifdef SPIN
 varying float vCopy; uniform float uBlur;
 #endif
 bool is(float k){ return abs(vTag - k) < .5; }`)
      .replace('#include <map_fragment>', `
#ifdef SPIN
 { float j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))) + uTime * 7.13); if (uBlur > .002 ? abs(floor(j * 8.) - vCopy) > .5 : vCopy > .5) discard; }      // motion blur: eight wheels share the pixels between them
#endif
#include <map_fragment>
#ifdef SPIN
 float whirl = smoothstep(.1, 1., uBlur); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.020, .016, .020) + .05 * vec3(1., .5, .2) * smoothstep(.10, .115, abs(vRest.x)), whirl * .85);
#endif`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n#ifdef SPIN\n metalnessFactor *= 1. - whirl;\n#endif')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(vTurn * (texture2D(tObjN, vMapUv).xyz * 2. - 1.));')
      .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\n vec3 clearcoatNormal = normal;\n#endif')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (is(${T('eye')})) {                                             // the eye paints its own iris: gold, then a black slit, then one glint
          vec3 c = vRest.x > 0. ? uPupR : uPupL; vec2 q = vec2(length(vRest.xz - c.xz) * sign((vRest.z - c.z) * 1.), vRest.y - c.y); float r = length(q / vec2(.052, .062)), slit = length(q / vec2(.014, .060)), a = atan(q.y, q.x);
          float fib = .5 + .5 * sin(a * 34. + sin(a * 9.) * 3.); vec3 iris = mix(vec3(1., .30, .03), vec3(1., .74, .22), smoothstep(.15, .8, r) * (.55 + .45 * fib)); vec3 e = mix(iris, diffuseColor.rgb * vec3(1., .80, .56), smoothstep(.86, 1.0, r)); e *= mix(.05, 1., smoothstep(.80, 1.08, slit)); e *= mix(.25, 1., smoothstep(1.02, .93, r) + smoothstep(1.0, 1.1, r)); float ir = smoothstep(1.0, .9, r); e = mix(e * vec3(.62, .40, .20), e * 1.5, ir);
          diffuseColor.rgb = e; totalEmissiveRadiance += e * uEye; }
        else if (is(${T('pearl')})) { float f = .6 + .4 * sin(vRest.x * 60. + uTime * 3. + sin(vRest.y * 50. - uTime * 4.)); totalEmissiveRadiance += mix(vec3(1., .12, .01), vec3(1., .66, .28), f) * uPearl; }
        else if (is(${T('hot')})) totalEmissiveRadiance += mix(vec3(1., .10, .01), vec3(1.6, .62, .16), smoothstep(.245, .29, length(vRest.yz))) * uHot * smoothstep(0., .12, uLit * 1.15 - abs(atan(vRest.z, -vRest.y)) / 3.1416);
        else if (is(${T('mouth')})) { diffuseColor.rgb = vec3(.20, .018, .016); roughnessFactor = .25; metalnessFactor = 0.; totalEmissiveRadiance += vec3(.9, .07, .015) * uMouth * smoothstep(-.82, -.1, vRest.z); }`);
  }; return mat; }; dress(mat, 0);
  // three pieces of one mesh: the body, the spinning tyre, and the parts that are light themselves and so throw no shadow
  const tg = g.attributes.tag.array, ix = g.index.array, sp = { body: [], tyre: [], light: [] }, K = (k) => tags.indexOf(k); for (let i = 0; i < ix.length; i += 3) { const t = tg[ix[i]]; (t === K('tyre') ? sp.tyre : t === K('pearl') || t === K('hot') ? sp.light : sp.body).push(ix[i], ix[i + 1], ix[i + 2]); }
  const make = (list, spin, m) => { const q = spin ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(new ix.constructor(list), 1)); if (spin) { q.setAttribute('copy', new THREE.InstancedBufferAttribute(new Float32Array([0, 1, 2, 3, 4, 5, 6, 7]), 1)); q.instanceCount = 8; } const o = new THREE.SkinnedMesh(q, m); o.bind(old.skeleton, old.bindMatrix); o.frustumCulled = false; o.castShadow = m !== glowMat; o.receiveShadow = true; old.parent.add(o); return o; };
  const glowMat = dress(mat.clone(), 0), tyreMat = dress(mat.clone(), 1), body = make(sp.body, 0, mat), tyre = make(sp.tyre, 1, tyreMat), light = make(sp.light, 0, glowMat);
  // the blur needs eight wheels only where the camera sees it: shadows and a wheel at rest need one
  tyre.onBeforeShadow = () => { tyre.geometry.instanceCount = 1; }; tyre.onAfterShadow = () => { tyre.geometry.instanceCount = u.uBlur.value > .002 ? 8 : 1; };
  const bones = old.skeleton.bones, upd = d.update; d.update = (dt, t, look) => { upd(dt, t, look); u.uPupR.value.copy(bones[55].position); u.uPupL.value.copy(bones[56].position); u.uTime.value = t;
    if (d.pose.coil < .1 && d.pose.judge < .1 && d.pose.slide < .1) for (const hand of [78, 87]) for (let i = 0; i < 3; i++) { bones[hand + 1 + i * 2].rotation.x = -.56; bones[hand + 2 + i * 2].rotation.x = -.56; } };      // a fist that closes round the pearl, not through itself
  // the pupil bones move in head space, the same space the eye was modelled in
  return Object.assign(d, { film: { body, tyre, light, mats: [mat, glowMat, tyreMat], u, old, ink, bones, tris: g.index.count / 3 } });
}
export { EYE_C };
