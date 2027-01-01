// A name in English letters -> katakana, by sound. Good for most names; the visitor can correct it.
const T = {}; const add = (c, s) => 'aiueo'.split('').forEach((v, i) => { if (s[i]) T[c + v] = s[i]; });
add('', ['ア', 'イ', 'ウ', 'エ', 'オ']); add('k', ['カ', 'キ', 'ク', 'ケ', 'コ']); add('g', ['ガ', 'ギ', 'グ', 'ゲ', 'ゴ']); add('s', ['サ', 'シ', 'ス', 'セ', 'ソ']); add('z', ['ザ', 'ジ', 'ズ', 'ゼ', 'ゾ']);
add('t', ['タ', 'ティ', 'トゥ', 'テ', 'ト']); add('d', ['ダ', 'ディ', 'ドゥ', 'デ', 'ド']); add('n', ['ナ', 'ニ', 'ヌ', 'ネ', 'ノ']); add('h', ['ハ', 'ヒ', 'フ', 'ヘ', 'ホ']); add('b', ['バ', 'ビ', 'ブ', 'ベ', 'ボ']);
add('p', ['パ', 'ピ', 'プ', 'ペ', 'ポ']); add('m', ['マ', 'ミ', 'ム', 'メ', 'モ']); add('y', ['ヤ', 'イ', 'ユ', 'イェ', 'ヨ']); add('r', ['ラ', 'リ', 'ル', 'レ', 'ロ']); add('l', ['ラ', 'リ', 'ル', 'レ', 'ロ']);
add('v', ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ']); add('w', ['ワ', 'ウィ', 'ウ', 'ウェ', 'ウォ']); add('f', ['ファ', 'フィ', 'フ', 'フェ', 'フォ']); add('j', ['ジャ', 'ジ', 'ジュ', 'ジェ', 'ジョ']);
add('sh', ['シャ', 'シ', 'シュ', 'シェ', 'ショ']); add('ch', ['チャ', 'チ', 'チュ', 'チェ', 'チョ']); add('ky', ['キャ', 'キ', 'キュ', 'キェ', 'キョ']);
const END = { k: 'ク', g: 'グ', s: 'ス', z: 'ズ', t: 'ト', d: 'ド', n: 'ン', h: 'フ', b: 'ブ', p: 'プ', m: 'ム', y: 'イ', r: 'ル', l: 'ル', v: 'ヴ', w: 'ウ', f: 'フ', j: 'ジ', sh: 'シュ', ch: 'チ', ky: 'ク' };
export function kana(name) {
  if (/^technovate$/i.test(name.trim())) return 'テクノベイト';
  let s = name.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').replace(/bh/g, 'b').replace(/dh/g, 'd').replace(/gh/g, 'g').replace(/kh/g, 'k').replace(/ph/g, 'f').replace(/th/g, 't').replace(/jh/g, 'j').replace(/ksh/g, 'ksh')
    .replace(/x/g, 'ks').replace(/q/g, 'k').replace(/ck/g, 'k').replace(/c(?!h)/g, 'k').replace(/ee/g, 'I').replace(/oo/g, 'U').replace(/aa/g, 'A').replace(/ai/g, 'ai').replace(/([a-z])\1/g, '$1');
  let out = '', i = 0;
  while (i < s.length) {
    if (s[i] === ' ') { out += '・'; i++; continue; }
    const c = /^(sh|ch|ky)/.test(s.slice(i)) ? s.slice(i, i + 2) : /[aeiouAIU]/.test(s[i]) ? '' : s[i]; i += c.length;
    const v = s[i] || ''; if (/[aeiouAIU]/.test(v)) { const low = v.toLowerCase(); out += (T[c + low] || '') + (v !== low ? 'ー' : ''); i++; } else out += END[c] || '';
  }
  return out.replace(/^・|・$/g, '');
}
