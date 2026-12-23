// Kode QR dibuat di halaman ini sendiri (tanpa layanan luar). Mode byte, koreksi tingkat M, versi 1-6: cukup untuk alamat sampai 106 huruf.
const TOTAL = [0, 26, 44, 70, 100, 134, 172], ECC = [0, 10, 16, 26, 18, 24, 16], BLOK = [0, 1, 1, 1, 2, 2, 4];
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const kali = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
function koreksi(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= kali(c, EXP[i]); }); g = h; }
  const sisa = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = sisa[i]; if (f) g.forEach((c, j) => { sisa[i + j] ^= kali(c, f); }); }
  return sisa.slice(data.length);
}
const MASKER = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];

/** Mengembalikan matriks true/false (true = hitam), tanpa tepi putih. */
export function buatQR(teks) {
  const isi = [...new TextEncoder().encode(teks)]; let v = 1; while (v <= 6 && isi.length > TOTAL[v] - ECC[v] * BLOK[v] - 2) v++;
  if (v > 6) throw new Error('Alamat terlalu panjang untuk kode QR.');
  const muat = TOTAL[v] - ECC[v] * BLOK[v], bit = []; const tulis = (n, p) => { for (let i = p - 1; i >= 0; i--) bit.push((n >> i) & 1); };
  tulis(4, 4); tulis(isi.length, 8); isi.forEach((b) => tulis(b, 8)); tulis(0, Math.min(4, muat * 8 - bit.length)); while (bit.length % 8) bit.push(0);
  const kata = []; for (let i = 0; i < bit.length; i += 8) kata.push(parseInt(bit.slice(i, i + 8).join(''), 2)); for (let i = 0; kata.length < muat; i++) kata.push(i % 2 ? 0x11 : 0xec);
  // semua blok sama panjang pada versi 1-6 tingkat M
  const pj = muat / BLOK[v], blok = Array.from({ length: BLOK[v] }, (_, i) => kata.slice(i * pj, (i + 1) * pj)), kor = blok.map((b) => koreksi(b, ECC[v])), urut = [];
  for (let i = 0; i < pj; i++) blok.forEach((b) => urut.push(b[i])); for (let i = 0; i < ECC[v]; i++) kor.forEach((b) => urut.push(b[i]));

  const n = 17 + 4 * v, m = Array.from({ length: n }, () => Array(n).fill(false)), tetap = Array.from({ length: n }, () => Array(n).fill(false));
  const pasang = (r, c, h) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = !!h; tetap[r][c] = true; } };
  for (let i = 0; i < n; i++) { pasang(6, i, i % 2 === 0); pasang(i, 6, i % 2 === 0); }
  for (const [r0, c0] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); pasang(r0 + r, c0 + c, d !== 2 && d !== 4); }
  if (v > 1) for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) pasang(n - 7 + r, n - 7 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
  const format = (k) => {
    let s = k; for (let i = 0; i < 10; i++) s = (s << 1) ^ ((s >> 9) * 0x537); const f = ((k << 10) | s) ^ 0x5412, b = (i) => (f >> i) & 1;     // tingkat M = 00
    for (let i = 0; i <= 5; i++) pasang(i, 8, b(i)); pasang(7, 8, b(6)); pasang(8, 8, b(7)); pasang(8, 7, b(8)); for (let i = 9; i < 15; i++) pasang(8, 14 - i, b(i));
    for (let i = 0; i < 8; i++) pasang(8, n - 1 - i, b(i)); for (let i = 8; i < 15; i++) pasang(n - 15 + i, 8, b(i)); pasang(n - 8, 8, 1);
  };
  format(0); let p = 0;
  for (let k = n - 1; k >= 1; k -= 2) { if (k === 6) k = 5; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const c = k - j, r = ((k + 1) & 2) === 0 ? n - 1 - i : i; if (!tetap[r][c] && p < urut.length * 8) { m[r][c] = !!((urut[p >> 3] >> (7 - (p & 7))) & 1); p++; } } }
  const tukar = (k) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (!tetap[r][c] && MASKER[k](r, c) === 0) m[r][c] = !m[r][c]; };
  let baik = 0, kecil = Infinity; for (let k = 0; k < 8; k++) { tukar(k); format(k); const h = hukuman(m); if (h < kecil) { kecil = h; baik = k; } tukar(k); }
  tukar(baik); format(baik); return m;
}
function hukuman(m) {
  const n = m.length; let h = 0, hitam = 0; const CARI = ['10111010000', '00001011101'];
  for (let a = 0; a < 2; a++) for (let r = 0; r < n; r++) {
    let s = ''; for (let c = 0; c < n; c++) s += (a ? m[c][r] : m[r][c]) ? '1' : '0';
    for (const x of s.match(/0{5,}|1{5,}/g) || []) h += x.length - 2;
    for (let c = 0; c + 11 <= n; c++) if (CARI.includes(s.substr(c, 11))) h += 40;
    if (!a) hitam += s.split('1').length - 1;
  }
  for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) if (m[r][c] === m[r][c + 1] && m[r][c] === m[r + 1][c] && m[r][c] === m[r + 1][c + 1]) h += 3;
  return h + 10 * Math.floor(Math.abs((hitam * 20) / (n * n) - 10));
}
/** Gambar SVG hitam di atas putih dengan tepi 4 kotak (syarat supaya mudah dipindai). */
export function qrSvg(m, label) {
  const n = m.length + 8; let d = ''; m.forEach((b, r) => { for (let c = 0; c < b.length; c++) if (b[c]) { let k = c; while (b[k + 1]) k++; d += `M${c + 4} ${r + 4}h${k - c + 1}v1h-${k - c + 1}z`; c = k; } });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" role="img" aria-label="${label}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
/** Gambar PNG siap tempel ke slide: judul, QR, kode. */
export function qrKanvas(m, { judul, kode, alamat }) {
  const L = 1200, k = document.createElement('canvas'); k.width = L; k.height = 1480; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, L, k.height); g.fillStyle = '#000'; g.textAlign = 'center';
  const tulis = (t, y, px, tebal) => { do { g.font = `${tebal} ${px}px system-ui, Arial, sans-serif`; px -= 2; } while (g.measureText(t).width > L - 100 && px > 18); g.fillText(t, L / 2, y); };
  tulis(judul, 100, 56, 700); const s = Math.floor(1040 / m.length), x = Math.round((L - s * m.length) / 2); m.forEach((b, r) => b.forEach((h, c) => { if (h) g.fillRect(x + c * s, 160 + r * s, s, s); }));
  tulis('Kode: ' + kode, 1330, 84, 800); tulis(alamat, 1410, 36, 400); return k;
}
