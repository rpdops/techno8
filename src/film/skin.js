// The film dragon: the same skeleton as src/dragon/, wearing the sculpted and painted skin from tools/film/.
// The sheet `dragon-normal` holds the direction of the sculpt's surface itself (object space), so light never sees the triangles.
import * as THREE from 'three';
import { createDragon } from '../dragon/dragon.js';
import { EYE_C, EYE_T } from '../dragon/head.js';
import { NOISE, DABS } from './props.js';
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
  const T = (k) => tags.indexOf(k).toFixed(1), u = { uEye: { value: 1 }, uPearl: { value: 1 }, uHot: { value: 1 }, uMouth: { value: .6 }, uPupR: { value: new THREE.Vector3() }, uPupL: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSpin: { value: 0 }, uBlur: { value: 0 }, uLit: { value: 1 }, uLid: { value: 1 }, uMacro: { value: 0 }, uScale: { value: 0 }, uCity: { value: 0 }, tCity: { value: null }, uET: { value: EYE_T[0].clone() }, uEC: { value: EYE_C[0].clone() } };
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
      uniform sampler2D tObjN; uniform float uLit, uEye, uPearl, uHot, uMouth, uTime; uniform vec3 uPupR, uPupL; varying float vTag; varying vec3 vRest; varying mat3 vTurn; uniform float uLid, uMacro, uCity, uScale; vec4 sC = vec4(0.); uniform sampler2D tCity; uniform vec3 uET, uEC; float lidV = 0., lidE = 0., lidOn = 0.; vec4 mD = vec4(0.);
      ${NOISE}${DABS}
      #ifdef SPIN
 varying float vCopy; uniform float uBlur;
 #endif
 bool is(float k){ return abs(vTag - k) < .5; }`)
      .replace('#include <map_fragment>', `
#ifdef SPIN
 { float j = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715))) + uTime * 7.13); if (uBlur > .002 ? abs(floor(j * 8.) - vCopy) > .5 : vCopy > .5) discard; }      // motion blur: eight wheels share the pixels between them
#endif
#include <map_fragment>
 if (uMacro > .001 && vTag < 90.) { mD = dabs(vRest * vec3(70., 70., 46.)); vec4 e_ = dabs(vRest * 190. + 5.); mD.xyz = mD.xyz * .7 + e_.xyz * .45; float l_ = dot(diffuseColor.rgb, vec3(.4)); diffuseColor.rgb *= 1. + uMacro * mD.x * .55; diffuseColor.rgb += uMacro * vec3(.050, .006, .005) * smoothstep(.45, 1., e_.y) * step(l_, .2); }      // close to the lens the sheet runs out of detail: finer dabs take over
#ifndef SPIN
 if (uScale > .001 && is(${T('body')})) {                                      // overlapping scales. At rest the body is a straight tube along z, so they can be drawn on it like a roof
   float ang = atan(vRest.x, vRest.y), nU = 28.; vec2 g = vec2(ang / 6.28318 * nU, vRest.z * 11.5); float row = floor(g.y) - 1., cx = floor(g.x + mod(row, 2.) * .5), lx = g.x + mod(row, 2.) * .5 - cx - .5, ly = g.y - row, r1 = length(vec2(lx / .52, (ly - 1.) / .80)), under = 1., ed;
   if (r1 < 1.) ed = 1. - r1; else { under = smoothstep(.0, .42, r1 - 1.); row += 1.; cx = floor(g.x + mod(row, 2.) * .5); lx = g.x + mod(row, 2.) * .5 - cx - .5; ly = g.y - row; ed = 1.; }
   float id = h1(vec2(mod(cx, nU) + 3., row)), rim_ = smoothstep(.17, .07, ed) * smoothstep(.0, .03, ed), ridge = exp(-lx * lx * 130.) * smoothstep(1.7, .6, ly); sC = vec4(lx * 1.9, (ly - .9) * .42 + smoothstep(.35, .0, ed) * .9, rim_, 1.);
   diffuseColor.rgb = mix(diffuseColor.rgb, ((vec3(.016, .012, .024) + vec3(.060, .005, .005) * step(.74, id)) * (.5 + id) + vec3(.30, .14, .05) * rim_ + vec3(.030, .008, .012) * ridge) * (1. + .5 * mD.x) * mix(.12, 1., under), uScale * .92); }
#endif
#ifdef SPIN
 float whirl = smoothstep(.1, 1., uBlur); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.020, .016, .020) + .05 * vec3(1., .5, .2) * smoothstep(.10, .115, abs(vRest.x)), whirl * .85);
#endif`).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n#ifdef SPIN\n metalnessFactor *= 1. - whirl;\n#endif')
      .replace('#include <normal_fragment_maps>', `vec3 oN = texture2D(tObjN, vMapUv).xyz * 2. - 1.;
        if (is(${T('eye')})) { float sd = vRest.x > 0. ? 1. : -1., al = dot(vec2((vRest.x - uEC.x * sd) * sd, vRest.z - uEC.z), uET.xz); lidV = vRest.y - uEC.y - al * .19; float am = max(abs(al) - .01, 0.), hi = mix(-.016, mix(.105, .060, uMacro), uLid) - am * am * mix(.6, mix(1.5, 3.4, uMacro), uLid), lo = mix(-.020, mix(-.092, -.056, uMacro), uLid) + am * am * mix(.5, mix(1.4, 2.9, uMacro), uLid); lidE = min(hi - lidV, lidV - lo); lidOn = smoothstep(.0012, -.0012, lidE); float up_ = lidV > hi - .0 ? 1. : lidV < lo ? -1. : 0., q = -lidE; if (lidOn > 0.) oN = normalize(oN + vec3(0., 1., 0.) * up_ * (-1.5 * exp(-q * 240.) + .55 * cos(q * 420. + sin(al * 50.) * .6) * exp(-q * 26.)) + .22 * mD.xyz); }
        else { oN = normalize(oN + uMacro * .20 * mD.yzx * (1. - .7 * uScale)); if (sC.w > 0.) { vec3 ta = normalize(vec3(vRest.y, -vRest.x, 0.) + 1e-4); oN = mix(oN, normalize(vec3(vRest.xy, .08)), .6 * uScale); oN = normalize(oN + uScale * (ta * sC.x * .75 + vec3(0., 0., 1.) * sC.y)); roughnessFactor = mix(roughnessFactor, .24 + .3 * sC.z + .14 * mD.y, uScale); metalnessFactor = mix(metalnessFactor, sC.z * .9, uScale); } } normal = normalize(vTurn * oN);`)
      .replace('#include <clearcoat_normal_fragment_begin>', '#ifdef USE_CLEARCOAT\n vec3 clearcoatNormal = normal;\n#endif')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (is(${T('eye')})) {                                             // the eye paints its own iris: gold, then a black slit, then one glint
          vec3 c = vRest.x > 0. ? uPupR : uPupL; float sx_ = vRest.x > 0. ? 1. : -1.; vec2 q = vec2(dot(vec2((vRest.x - c.x) * sx_, vRest.z - c.z), uET.xz), vRest.y - c.y); float r = length(q / vec2(.052, .062)), slit = length(q / vec2(.014, .060)), a = atan(q.y, q.x);
          float fib = .5 + .5 * sin(a * 34. + sin(a * 9.) * 3. + uMacro * 5. * ns(q * 90.)); fib = mix(fib, .35 * fib + .65 * ns(vec2(a * 22., r * 2.2)) * 1.3, uMacro); vec3 iris = mix(vec3(1., .30, .03), vec3(1., .74, .22), smoothstep(.15, .8, r) * (.55 + .45 * fib)); vec3 e = mix(iris, diffuseColor.rgb * vec3(1., .80, .56), smoothstep(.86, 1.0, r)); e *= mix(.05, 1., smoothstep(.80, 1.08, slit)); e *= mix(.25, 1., smoothstep(1.02, .93, r) + smoothstep(1.0, 1.1, r)); float ir = smoothstep(1.0, .9, r); e = mix(e * vec3(.62, .40, .20), e * 1.5, ir);
          float sh_ = mix(.10, 1., smoothstep(.0, .045, lidE)); e *= mix(1., sh_, uMacro);
          vec3 vv = normalize(vViewPosition), rr = reflect(-vv, normal); vec2 cu = vec2(.5 + rr.x * .95 + .02 * sin(uTime * .2), .40 + rr.y * .85); vec3 city = pow(texture2D(tCity, clamp(cu, .01, .99)).rgb, vec3(2.6)) * 4. * smoothstep(-.1, .5, rr.z); city *= smoothstep(.25, 1.2, max(city.r, max(city.g, city.b))); float fr_ = .05 + .95 * pow(1. - max(dot(vv, normal), 0.), 3.);
          vec3 lidC = vec3(.030, .016, .026) * (1. + .7 * mD.x) + vec3(.16, .022, .012) * smoothstep(.25, .9, mD.y) * .5 + vec3(.40, .20, .09) * smoothstep(.0045, .0010, abs(-lidE - .0040)) * (.25 + .5 * mD.y);
          diffuseColor.rgb = mix(e, lidC, lidOn); roughnessFactor = mix(.10, .42 + .2 * mD.z, lidOn); metalnessFactor = 0.; totalEmissiveRadiance += (1. - lidOn) * (e * uEye + city * uCity * (.16 + fr_) * sh_ + uMacro * vec3(1., .62, .42) * .13 * smoothstep(.0022, .0004, abs(lidE - .0018)) * (.3 + .7 * ns(vec2(vRest.x * 90., vRest.z * 90.)))); }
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
  /** the eye, seen from its own front: p is (sideways, up, out) in metres from the right eye's centre */
  const I3 = EYE_T[0], OUT = new THREE.Vector3(I3.z, 0, -I3.x), eyePoint = (x, y, z, out) => out.copy(EYE_C[0]).addScaledVector(I3, x).addScaledVector(OUT, z).add({ x: 0, y, z: 0 }).applyMatrix4(bones[51].matrixWorld);
  return Object.assign(d, { film: { eyePoint, HEAD: 51, HAND: { R: 78, L: 87 }, FOOT: { R: 96, L: 105 }, PEARL: 112, body, tyre, light, mats: [mat, glowMat, tyreMat], u, old, ink, bones, tris: g.index.count / 3 } });
}
export { EYE_C };
