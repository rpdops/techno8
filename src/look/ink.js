// THE LOOK, shared by everything in the world. Night, cel-shaded, hand-inked: flat light in three steps, a hard coloured
// rim, grain that sits in the shadow edge, and an ink line around characters.
// One set of lights (LIGHT) drives every material, so the dragon, the rider and the city always sit in the same scene.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);

export const LIGHT = {
  uKeyDir: { value: new THREE.Vector3(-0.35, 0.85, 0.4).normalize() }, // direction TOWARDS the key light (street lamps, from above)
  uKeyCol: { value: C('#ffd9a8') },
  uShade: { value: C('#1b2340') },                                     // colour of the shadow side: night blue, never black
  uRimDir: { value: new THREE.Vector3(0.5, 0.25, -0.85).normalize() }, // towards the back light (the city)
  uRimCol: { value: C('#ff3b2f').multiplyScalar(1.6) },
  uLampPos: { value: new THREE.Vector3(0, -99, 0) },                   // one real lamp that passes by (world space)
  uLampCol: { value: C('#ffb060').multiplyScalar(0) },
  uFogCol: { value: C('#0b0d1c') },
  uFog: { value: 0.011 },                                              // exponential density
  uTime: { value: 0 },
};

const VERT = /* glsl */`
#include <common>
#include <skinning_pars_vertex>
attribute vec3 tint; attribute float glow;
uniform float uHull;
varying vec3 vN, vW, vTint, vO; varying vec2 vUv; varying float vGlow, vDist;
void main(){
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vO = position; vUv = uv;
  #ifdef USE_TINT
    vTint = tint;
  #else
    vTint = vec3(1.);
  #endif
  #ifdef USE_GLOW
    vGlow = glow;
  #else
    vGlow = 0.;
  #endif
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
    m = m * instanceMatrix;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint *= instanceColor;
  #endif
  vec4 w = m * vec4(transformed, 1.);
  vN = normalize(mat3(m) * objectNormal);
  vDist = length(cameraPosition - w.xyz);
  // the ink line: the same mesh pushed out along its normals, drawn inside out. It thins with distance but never vanishes.
  w.xyz += vN * uHull * clamp(vDist * .12, .35, 2.2);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */`
uniform vec3 uKeyDir, uKeyCol, uShade, uRimDir, uRimCol, uLampPos, uLampCol, uFogCol, uColor, uEmissive, uSpecCol;
uniform float uFog, uTime, uHull, uGrain, uRim, uSpec, uOpacity, uGlowGain;
#ifdef USE_MAP
uniform sampler2D map;
#endif
#ifdef USE_EMAP
uniform sampler2D emissiveMap;
#endif
varying vec3 vN, vW, vTint, vO; varying vec2 vUv; varying float vGlow, vDist;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  float fog = 1. - exp(-pow(vDist * uFog, 1.6));
  if (uHull > 0.) { gl_FragColor = vec4(mix(uColor, uFogCol, fog), 1.); }
  else {
    vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
    vec3 v = normalize(cameraPosition - vW);
    vec4 tex = vec4(1.);
    #ifdef USE_MAP
      tex = texture2D(map, vUv);
      #ifdef USE_CUTOUT
        if (tex.a < .5) discard;
      #endif
    #endif
    vec3 base = uColor * vTint * tex.rgb;
    float gr = (h21(floor(gl_FragCoord.xy)) - .5) * uGrain;           // grain breaks up the light steps, like a screen print
    float d = dot(n, uKeyDir) + gr;
    float lit = smoothstep(-.02, .05, d) * .62 + smoothstep(.52, .58, d) * .38;
    vec3 c = base * mix(uShade, uKeyCol, lit);
    vec3 L = uLampPos - vW; float ld = length(L); L /= ld;             // the passing lamp
    c += base * uLampCol * smoothstep(.0, .08, dot(n, L) + gr) / (1. + ld * ld * .06);
    float f = 1. - max(dot(n, v), 0.);
    c += uRimCol * uRim * smoothstep(.55, .62, f + gr * .5) * smoothstep(-.1, .25, dot(n, uRimDir)) * (.35 + base);
    vec3 h = normalize(uKeyDir + v);
    c += uSpecCol * uSpec * smoothstep(.93, .955, dot(n, h) + gr * .05);   // one hard lacquer highlight
    c += uEmissive + base * vGlow * uGlowGain;
    #ifdef USE_EMAP
      c += texture2D(emissiveMap, vUv).rgb * uGlowGain;
    #endif
    gl_FragColor = vec4(mix(c, uFogCol, fog), uOpacity * tex.a);
  }
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * @param o color, map, emissiveMap, emissive, glowGain, rim (0..2), spec (0..2), specCol, grain, cutout,
 *          tint: geometry has a `tint` vec3 attribute, glow: geometry has a `glow` float attribute, plus any ShaderMaterial option
 */
export function inkMaterial(o = {}) {
  const { color = '#ffffff', map, emissiveMap, emissive = '#000000', glowGain = 2, rim = 1, spec = 0, specCol = '#ffffff', grain = .16,
    cutout = false, tint = false, glow = false, opacity = 1, hull = 0, ...rest } = o;
  const defines = {};
  if (map) defines.USE_MAP = ''; if (emissiveMap) defines.USE_EMAP = ''; if (cutout) defines.USE_CUTOUT = '';
  if (tint) defines.USE_TINT = ''; if (glow) defines.USE_GLOW = '';
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, defines,
    uniforms: {
      ...LIGHT,                                                         // shared by reference on purpose
      uColor: { value: C(color) }, uEmissive: { value: C(emissive) }, uSpecCol: { value: C(specCol) },
      uGrain: { value: grain }, uRim: { value: rim }, uSpec: { value: spec }, uOpacity: { value: opacity },
      uGlowGain: { value: glowGain }, uHull: { value: hull }, map: { value: map || null }, emissiveMap: { value: emissiveMap || null },
    },
    ...rest,
  });
}

/** The ink line around a mesh. `w` is its thickness in metres at about 8 m from the camera. */
export function inkLine(mesh, w = .018, color = '#07060c') {
  const m = inkMaterial({ color, hull: w, side: THREE.BackSide });
  const o = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, m) : new THREE.Mesh(mesh.geometry, m);
  if (mesh.isSkinnedMesh) o.bind(mesh.skeleton, mesh.bindMatrix);
  o.frustumCulled = mesh.frustumCulled; o.name = 'ink';
  mesh.add(o);
  return o;
}
