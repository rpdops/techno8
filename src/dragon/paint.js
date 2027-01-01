// The painted sheet wrapped around the body: u = from the spine (0) round to the belly (1), the same on both sides; v = along the body.
// Lacquer with brushed highlights, grain, and animal-print patches in deep red on the shoulders, the haunches and along the tail.
import * as THREE from 'three';
export function bodySheet(low) {
  const W = low ? 256 : 512, H = low ? 1024 : 2048, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const B = H * .97;
  x.fillStyle = '#211d30'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(92,84,128,.55)'); g.addColorStop(.3, 'rgba(40,34,60,.2)'); g.addColorStop(.62, 'rgba(8,6,14,.25)'); g.addColorStop(1, 'rgba(6,4,10,.75)'); x.fillStyle = g; x.fillRect(0, 0, W, B);
  // animal print: broken rings with a dark heart, like the gold-screen cats
  const patch = (v0, v1, u0, u1, n, size) => { for (let i = 0; i < n; i++) {
    const cx = (u0 + (u1 - u0) * r()) * W, cy = (v0 + (v1 - v0) * r()) * B, R = size * W * (.7 + r() * .6), k = 9, off = r() * 6;
    const blob = (q, j) => { x.beginPath(); for (let a = 0; a <= k; a++) { const an = a / k * Math.PI * 2 + off, rr = R * q * (1 + j * (Math.sin(an * 3 + off * 5) * .5 + Math.sin(an * 5 + off) * .3)); x[a ? 'lineTo' : 'moveTo'](cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * .62); } x.closePath(); x.fill(); };
    x.fillStyle = '#5e0f1b'; blob(1, .28); x.fillStyle = '#a11c20'; blob(.8, .2); x.fillStyle = '#15111e'; blob(.5, .5); } };
  patch(.075, .125, .12, .5, 11, .07); patch(.235, .285, .12, .5, 9, .075); patch(.34, .93, .12, .4, 34, .05);
  // brushed highlights, one tilt per stroke
  for (let i = 0; i < 420; i++) { const u = r() * .55, v = r() * B, l = (.01 + r() * .03) * H; x.strokeStyle = `rgba(${150 + r() * 50},${140 + r() * 40},${190 + r() * 40},${.05 + r() * .1})`; x.lineWidth = 1 + r() * W * .008; x.beginPath(); x.moveTo(u * W, v); x.lineTo((u + .05 * (r() - .3)) * W, v + l); x.stroke(); }
  // grain, as in the approved drawing
  for (let i = 0; i < (low ? 9000 : 30000); i++) { x.fillStyle = r() < .55 ? 'rgba(255,240,205,.16)' : 'rgba(4,2,10,.3)'; x.fillRect(r() * W, r() * B, 1 + r(), 1 + r()); }
  x.fillStyle = '#fff'; x.fillRect(0, B, W, H - B);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
}
export const SHEET_V = .965;
