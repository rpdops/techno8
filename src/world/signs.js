// Everything written on the street, as textures. All of it is real: the events, and what each gate announces.
import * as THREE from 'three';
import { kinds, events } from '../content/fest.js';
const JP = '"Dela Gothic One"', EN = '"Archivo Variable"';
const texture = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/** One tall neon sign per event, side by side in one picture: 14 across, 2 down, in the order of `events`. */
export function signAtlas() {
  const CW = 128, CH = 512, cols = 14, cv = document.createElement('canvas'); cv.width = CW * cols; cv.height = CH * 2; const x = cv.getContext('2d');
  events.forEach((e, i) => {
    const ox = (i % cols) * CW, oy = Math.floor(i / cols) * CH, neon = kinds.find((k) => k.id === e.kind).neon, solid = i % 3 === 0;
    x.fillStyle = solid ? neon : '#0a0a14'; x.fillRect(ox + 6, oy + 6, CW - 12, CH - 12);
    x.lineWidth = 7; x.strokeStyle = neon; x.strokeRect(ox + 10, oy + 10, CW - 20, CH - 20);
    x.fillStyle = solid ? '#0a0a14' : neon; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `96px ${JP}`; x.fillText(e.kanji, ox + CW / 2, oy + 76);
    x.save(); x.translate(ox + CW / 2, oy + 318); x.rotate(Math.PI / 2); let fs = 62; do { x.font = `800 ${fs}px ${EN}`; fs -= 2; } while (x.measureText(e.name.toUpperCase()).width > 330); x.fillText(e.name.toUpperCase(), 0, 4); x.restore();
  });
  return { tex: texture(cv), cols };
}

const fit = (x, s, font, size, max) => { do { x.font = font(size); size -= 4; } while (x.measureText(s).width > max && size > 20); };
/** The expressway board on a gate: { tag, jp, title, line, color } */
export function boardTexture(b, w = 1024, h = 400) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  x.fillStyle = '#eef3ea'; x.beginPath(); x.roundRect(0, 0, w, h, 34); x.fill(); x.fillStyle = b.color || '#0c6b4a'; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, 26); x.fill(); x.textBaseline = 'alphabetic';
  x.fillStyle = '#ffd24a'; x.beginPath(); x.roundRect(38, 40, 170, 78, 14); x.fill(); x.fillStyle = '#0b0a12'; x.textAlign = 'center'; x.font = `900 52px ${EN}`; x.fillText(b.tag, 123, 98);
  x.fillStyle = '#eef3ea'; x.textAlign = 'left'; fit(x, b.jp, (z) => `${z}px ${/[ァ-ヶ]/.test(b.jp) ? JP : '"Yuji Boku"'}`, 96, w - 290); x.fillText(b.jp, 240, 110);
  fit(x, b.title, (z) => `900 ${z}px ${EN}`, 150, w - 90); x.fillText(b.title, 40, 262);
  fit(x, b.line, (z) => `700 ${z}px ${EN}`, 62, w - 90); x.fillText(b.line, 42, 350);
  return texture(c);
}
