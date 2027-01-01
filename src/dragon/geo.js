// A small mesh builder. Everything in the dragon goes into ONE skinned mesh: flat facets for the colour pass, and the same
// triangles with smoothed normals for the ink line (a flat-shaded hull would split at every edge).
import * as THREE from 'three';
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _e = new THREE.Vector3();
export const col = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const WHITE_UV = [.5, .985];                       // a plain patch at the end of the painted sheet, for parts coloured by tint

export class Build {
  constructor() { this.p = []; this.n = []; this.uv = []; this.t = []; this.g = []; this.si = []; this.sw = []; this.h = []; }
  /** one triangle. pts: 3 Vector3, o: { tint, glow, skin: [[bone, weight] x1-2] or (p, i) => that, uv: 3 pairs, smooth: 3 normals, hull } */
  tri(a, b, c, o) {
    if (o.flip) { [b, c] = [c, b]; }
    _n.subVectors(b, a).cross(_e.subVectors(c, a)); if (_n.lengthSq() < 1e-14) return; _n.normalize();
    if (o.face && (_n.x * o.face.x + _n.y * o.face.y + _n.z * o.face.z) < 0) return this.tri(a, c, b, { ...o, face: null, flip: false, uv: o.uv && [o.uv[0], o.uv[2], o.uv[1]] });   // o.face: this side must be the outside
    const P = [a, b, c], U = o.uv ? (o.flip ? [o.uv[0], o.uv[2], o.uv[1]] : o.uv) : null, S = o.smooth ? (o.flip ? [o.smooth[0], o.smooth[2], o.smooth[1]] : o.smooth) : null;
    for (let i = 0; i < 3; i++) {
      const p = P[i], n = S ? S[i] : _n, sk = typeof o.skin === 'function' ? o.skin(p) : o.skin, u = U ? U[i] : WHITE_UV;
      const tint = typeof o.tint === 'function' ? o.tint(p) : o.tint || [1, 1, 1], g = typeof o.glow === 'function' ? o.glow(p) : o.glow || 0;
      this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(u[0], u[1]); this.t.push(...tint); this.g.push(g);
      this.si.push(sk[0][0], sk[1] ? sk[1][0] : 0, 0, 0); this.sw.push(sk[0][1], sk[1] ? sk[1][1] : 0, 0, 0); this.h.push(o.hull === false ? 0 : 1);
    }
  }
  /** run fn, then turn everything it drew the right way out (by the sign of its volume), so no part has to worry about winding */
  part(fn) { const s = this.p.length / 3; fn(); const e = this.p.length / 3; if (e === s) return; let cx = 0, cy = 0, cz = 0, v = 0; const p = this.p; for (let i = s; i < e; i++) { cx += p[i * 3]; cy += p[i * 3 + 1]; cz += p[i * 3 + 2]; } const n = e - s; cx /= n; cy /= n; cz /= n;
    for (let i = s; i < e; i += 3) { const a = i * 3; const ax = p[a] - cx, ay = p[a + 1] - cy, az = p[a + 2] - cz, bx = p[a + 3] - cx, by = p[a + 4] - cy, bz = p[a + 5] - cz, dx = p[a + 6] - cx, dy = p[a + 7] - cy, dz = p[a + 8] - cz; v += ax * (by * dz - bz * dy) + ay * (bz * dx - bx * dz) + az * (bx * dy - by * dx); }
    if (v < 0) { const sw = (arr, k) => { for (let i = s; i < e; i += 3) for (let j = 0; j < k; j++) { const a = (i + 1) * k + j, b = (i + 2) * k + j, q = arr[a]; arr[a] = arr[b]; arr[b] = q; } }; sw(this.p, 3); sw(this.n, 3); sw(this.uv, 2); sw(this.t, 3); sw(this.g, 1); sw(this.si, 4); sw(this.sw, 4); sw(this.h, 1); for (let i = s * 3; i < e * 3; i++) this.n[i] = -this.n[i]; } }
  quad(a, b, c, d, o) { const u = o.uv; this.tri(a, b, c, u ? { ...o, uv: [u[0], u[1], u[2]] } : o); this.tri(a, c, d, u ? { ...o, uv: [u[0], u[2], u[3]] } : o); }
  /** any BufferGeometry. o.map: (v) => v moves each point, o.m: matrix */
  add(geo, o) {
    const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, v = [];
    for (let i = 0; i < P.count; i++) { const p = new THREE.Vector3().fromBufferAttribute(P, i); if (o.m) p.applyMatrix4(o.m); if (o.map) o.map(p); v.push(p); }
    this.part(() => { for (let i = 0; i < v.length; i += 3) this.tri(v[i], v[i + 1], v[i + 2], o); });
  }
  /** rings: arrays of equal length, closed around. caps: points to close the ends */
  loft(rings, o, capA, capB) {
    const n = rings[0].length; this.part(() => {
    for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, A = rings[r], B = rings[r + 1]; this.quad(A[i], B[i], B[j], A[j], o); }
    if (capA) for (let i = 0; i < n; i++) this.tri(capA, rings[0][i], rings[0][(i + 1) % n], o);
    if (capB) { const R = rings[rings.length - 1]; for (let i = 0; i < n; i++) this.tri(capB, R[(i + 1) % n], R[i], o); } });
  }
  /** angular tube along points [[x,y,z,r],...], ends in a point when r = 0 */
  tube(pts, sides, o, flat = 1) {
    const P = pts.map(p => new THREE.Vector3(p[0], p[1], p[2])), rings = []; let up = new THREE.Vector3(.13, 1, .07);
    for (let i = 0; i < P.length; i++) {
      const T = new THREE.Vector3().subVectors(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]).normalize();
      if (Math.abs(T.dot(up)) > .95 && i === 0) up = new THREE.Vector3(1, .1, .1);
      const X = new THREE.Vector3().crossVectors(up, T).normalize(), Y = new THREE.Vector3().crossVectors(T, X); up = Y.clone();
      const ring = []; for (let k = 0; k < sides; k++) { const a = -k / sides * Math.PI * 2 + .4, r = Math.max(pts[i][3], .0004); ring.push(P[i].clone().addScaledVector(X, Math.cos(a) * r * flat).addScaledVector(Y, Math.sin(a) * r)); }
      rings.push(ring);
    }
    this.loft(rings, { ...o, flip: !o.flip }, P[0].clone(), P[P.length - 1].clone());
  }
  /** flat spike: root a, tip b, width w across `side`, thickness th */
  spike(a, b, side, w, th, o) {
    const T = new THREE.Vector3().subVectors(b, a), N = new THREE.Vector3().crossVectors(T, side).normalize().multiplyScalar(th / 2), s = side.clone().normalize().multiplyScalar(w / 2);
    const r = [a.clone().add(s), a.clone().add(N), a.clone().sub(s), a.clone().sub(N)];
    this.part(() => { for (let i = 0; i < 4; i++) this.tri(r[i], r[(i + 1) % 4], b, o); });
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.uv, 2)); g.setAttribute('tint', f(this.t, 3)); g.setAttribute('glow', f(this.g, 1));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', f(this.sw, 4)); return g;
  }
  hullGeometry() {
    const acc = new Map(), keys = [], p = [], si = [], sw = [], n = [];
    for (let i = 0; i < this.h.length; i++) { if (!this.h[i]) { keys.push(null); continue; }
      const k = `${Math.round(this.p[i * 3] * 2e3)},${Math.round(this.p[i * 3 + 1] * 2e3)},${Math.round(this.p[i * 3 + 2] * 2e3)},${this.si[i * 4]}`; keys.push(k);
      const q = acc.get(k) || [0, 0, 0], m = `${this.n[i * 3].toFixed(2)},${this.n[i * 3 + 1].toFixed(2)},${this.n[i * 3 + 2].toFixed(2)}`; q.s = q.s || new Set();
      if (!q.s.has(m)) { q.s.add(m); q[0] += this.n[i * 3]; q[1] += this.n[i * 3 + 1]; q[2] += this.n[i * 3 + 2]; } acc.set(k, q); }
    for (let i = 0; i < keys.length; i++) { if (!keys[i]) continue; const q = acc.get(keys[i]), l = Math.hypot(q[0], q[1], q[2]);
      p.push(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); if (l > .05) n.push(q[0] / l, q[1] / l, q[2] / l); else n.push(this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]);
      for (let k = 0; k < 4; k++) { si.push(this.si[i * 4 + k]); sw.push(this.sw[i * 4 + k]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2));
    g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return g;
  }
}
