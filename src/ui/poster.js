// Your poster. The picture is the live scene from the poster's camera; the name goes on in our own two layers:
// heavy block letters, then katakana in the same dry red brush the dragon used.
import { kana } from './kana.js';
import { fest } from '../content/fest.js';
import { MARK } from '../rider/rider.js';
import { brush, kanaLayout } from '../world/title.js';
import { writeKana } from './strokes.js';

export function createPoster(takePicture) {
  const cv = document.getElementById('poster'), x = cv.getContext('2d'), who = document.getElementById('who'), kn = document.getElementById('kana'), W = cv.width, H = cv.height; let pic = null;
  function brushText(s, cx, cy, w, h) {                       // only for letters we have no strokes for: type, torn into dry bristles along its diagonal
    const c = document.createElement('canvas'); c.width = w; c.height = h; const y = c.getContext('2d'); const fs = 300; y.font = `${fs}px "Yuji Boku"`; const tw = y.measureText(s).width + 40, kx = Math.min(1.5, w * .97 / tw), ky = h / fs * .98; y.save(); y.translate(w / 2, h * .53); y.scale(kx, ky);
    y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#d8201a'; y.strokeStyle = '#d8201a'; y.lineWidth = fs * .085; y.lineJoin = 'bevel'; y.fillText(s, 0, 0); y.strokeText(s, 0, 0); y.restore();
    y.globalCompositeOperation = 'destination-out'; let sd = 77 + s.length * 31; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    for (let i = 0; i < 520; i++) { const a = r() * w, b = r() * h, l = fs * (.05 + r() * .35); y.lineWidth = .6 + r() * r() * 5; y.globalAlpha = .5 + r() * .5; y.beginPath(); y.moveTo(a, b); y.lineTo(a + l * .8, b + l * (.22 + r() * .1)); y.stroke(); }
    x.save(); x.translate(cx, cy); x.rotate(-.045); x.drawImage(c, -w / 2, -h / 2); x.restore();
  }
  function draw() {
    const name = (who.value.trim() || 'Technovate').toUpperCase(), k = kn.value.trim() || kana(name), strokes = writeKana(k, W * .92, 430);
    x.fillStyle = '#0b0d1c'; x.fillRect(0, 0, W, H); if (pic) x.drawImage(pic, 0, 0, W, H);
    const top = 1180, hh = 330; x.font = '900 400px "Archivo Variable"'; x.fontStretch = 'extra-condensed'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    const m = x.measureText(name), tw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, th = m.actualBoundingBoxAscent, sx = Math.min(W * .86 / tw, hh / th * 1.15); x.fillStyle = '#f6ecd6'; x.save(); x.translate((W - tw * sx) / 2 + m.actualBoundingBoxLeft * sx, top + hh); x.scale(sx, hh / th); x.fillText(name, 0, 0); x.restore();
    if (k === 'テクノベイト') { x.save(); x.translate(0, top - 30); kanaLayout(W, 420).flat().forEach((st, i) => brush(x, st, { width: 74, seed: i + 3, dry: .6, bristles: 40, color: '#d8201a' })); x.restore(); }
    else if (strokes) { x.save(); x.translate(W * .04, top - 50); strokes.forEach((s, i) => brush(x, s.pts, { width: s.nib, seed: i + 3, dry: s.ring ? .2 : .6, bristles: Math.max(12, Math.round(s.nib / 2)), color: '#d8201a' })); x.restore(); }
    else brushText(k, W / 2, top + hh * .54, Math.round(W * .97), 460);
    x.fillStyle = '#f6ecd6'; x.textAlign = 'center'; x.fontStretch = 'normal'; x.font = '800 46px "Archivo Variable"'; x.fillText('is riding to Technovate 8.0', W / 2, 1640); x.font = '600 36px "Archivo Variable"'; x.fillText(`${fest.dates} · ${fest.college}`, W / 2, 1700);
    x.save(); x.translate(W / 2 - 27, 1750); x.scale(.08, .08); x.fill(new Path2D(MARK)); x.restore();
  }
  who.addEventListener('input', () => { kn.value = kana(who.value); draw(); }); kn.addEventListener('input', draw);
  document.getElementById('save').addEventListener('click', () => cv.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `technovate-8-${(who.value.trim() || 'poster').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'));
  return { draw, shoot: () => { pic = takePicture(W * .75, H * .75); draw(); }, get done() { return !!pic; } };
}
