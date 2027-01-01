// The lens. Scene -> bloom -> one last pass: fringe, speed blur at the edges only, contrast, dark corners, film grain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export function createPost(renderer, scene, camera, { low }) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: low ? 0 : 4 });
  const comp = new EffectComposer(renderer, rt); comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .55, .62, .92); comp.addPass(bloom);
  const last = new ShaderPass(new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uSpeed: { value: 0 }, uFlash: { value: 0 }, uFade: { value: 1 }, uGrain: { value: .034 }, uAspect: { value: 1 }, uC: { value: new THREE.Vector2(.5, .5) } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uT, uSpeed, uFlash, uFade, uGrain, uAspect; uniform vec2 uC; varying vec2 v;
      float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      void main(){
        vec2 d = v - uC; float r2 = dot(d * vec2(uAspect, 1.) , d * vec2(uAspect, 1.)); vec3 c = vec3(0.);
        float k = uSpeed * .075 * smoothstep(.05, .55, r2), ca = (.0022 + uSpeed * .004) * smoothstep(.02, .7, r2) , j = h(gl_FragCoord.xy + fract(uT)) ;
        if (k > .0005) { for (int i = 0; i < 7; i++) { vec2 u = v - d * k * (float(i) + j) / 7.; c += vec3(texture2D(tDiffuse, u + d * ca).r, texture2D(tDiffuse, u).g, texture2D(tDiffuse, u - d * ca).b); } c /= 7.; }
        else c = vec3(texture2D(tDiffuse, v + d * ca).r, texture2D(tDiffuse, v).g, texture2D(tDiffuse, v - d * ca).b);
        c += uFlash * vec3(1., .86, .7);
        c = c / (1. + max(max(c.r, c.g), c.b) * .22) * 1.14;                       // soft shoulder that keeps the reds red
        c *= mix(1., .58, smoothstep(.18, .95, r2));
        c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, smoothstep(vec3(.015), vec3(.97), c), .22);
        float g = h(gl_FragCoord.xy + floor(uT * 24.) * vec2(13.1, 7.7)) + h(gl_FragCoord.xy * 1.7 + floor(uT * 24.) * vec2(3.3, 19.1)) - 1.;
        float lu = dot(c, vec3(.3, .59, .11)); c += g * uGrain * mix(.45, 1., smoothstep(.02, .25, lu)) * mix(1., .4, smoothstep(.25, .9, lu));
        gl_FragColor = vec4(c * uFade, 1.);
      }`,
  })); comp.addPass(last);
  const size = (w, h, dpr) => { comp.setPixelRatio(dpr); comp.setSize(w, h); bloom.setSize(w * dpr * (low ? .35 : .5), h * dpr * (low ? .35 : .5)); last.uniforms.uAspect.value = Math.min(1.8, w / h); };
  return { comp, bloom, u: last.uniforms, size, render: () => comp.render() };
}
