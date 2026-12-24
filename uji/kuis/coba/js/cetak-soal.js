// Lembar soal A4 untuk dicetak atau diunduh sebagai PDF: soal saja, soal dengan kunci, atau hasil satu siswa.
// Disusun di atas buatLembar (cetak.mjs), jadi yang ditampilkan di layar sama dengan isi PDF. Hanya tampilan: tidak ada yang disimpan atau dikirim.
import { angka, namaKelas } from './alat.js?v=analisis1';
import { LABEL_BS, tampilSoal, tinjauSoal } from './soal.js?v=analisis1';
import { tanpaWaktu } from './inti.js?v=analisis1';
import { urai, mulaiDijawab, setara, kunciPilihan } from './tampil-soal.js?v=analisis1';
import { HAL, buatLembar } from './cetak.js?v=analisis1';
const H = 'ABCDEFGHIJKLMN', KIRI = 48, ATAS = 46, BAWAH = HAL[1] - 52, W = HAL[0] - 2 * KIRI, MASUK = 24, UK = 10.5, SKALA = 0.36;   // 0,36 pt per titik gambar = kira-kira ukuran di naskah aslinya
const HIJAU = '#14683a', MERAH = '#b3261e', ABU = '#555555', GARIS = '#8a8a8a', bul = (x) => Math.round(x * 100) / 100;

// ---------- huruf ----------
let F = null;
/** Huruf cetak dimuat sekali, hanya saat dibutuhkan. Dipasang juga di halaman supaya tampilan di layar memakai huruf yang sama. */
export async function muatHuruf() {
  if (F) return F; const m = await import('./huruf.js?v=analisis1'), di = (r, c) => r.some(([a, z]) => c >= a && c <= z);
  try { for (const [n, b] of Object.entries(m.HURUF_PDF)) { const f = new FontFace(n, Uint8Array.from(atob(b), (c) => c.charCodeAt(0)).buffer, n === 'KuisTebal' ? { weight: '700' } : {}); await f.load(); document.fonts.add(f); } } catch (_) { /* browser lama: tampilan memakai Arial, PDF tetap memakai huruf ini */ }
  F = { pasang: (doc) => { for (const [n, b] of Object.entries(m.HURUF_PDF)) { doc.addFileToVFS(n + '.ttf', b); doc.addFont(n + '.ttf', n, 'normal'); } }, pilih: (c, tebal) => { const k = c.codePointAt(0); return di(m.ADA, k) ? (tebal ? 'KuisTebal' : 'KuisBiasa') : di(m.TANDA, k) ? 'KuisTanda' : ''; } }; return F;
}
const lebarHuruf = {}, gambarHuruf = {};
/** Huruf di luar huruf cetak, misalnya Mandarin: digambar oleh browser lalu ditempel sebagai gambar, supaya tidak hilang. */
function hurufLuar(c, tebal, warna) {
  const k = c + tebal + warna; if (gambarHuruf[k]) return gambarHuruf[k]; let g = null;
  try { const v = document.createElement('canvas'), x = v.getContext('2d'), f = `${tebal ? '700 ' : ''}96px "Noto Sans SC","Microsoft YaHei","PingFang SC","Droid Sans Fallback",Arial,sans-serif`; x.font = f; const w = Math.max(8, Math.ceil(x.measureText(c).width)); v.width = w; v.height = 128; x.font = f; x.fillStyle = warna; x.textBaseline = 'alphabetic'; x.fillText(c, 0, 98); g = { url: v.toDataURL('image/png'), w: w / 96 }; } catch (_) { /* tanpa kanvas */ }
  return (gambarHuruf[k] = g || { url: '', w: 1 });
}
const LEPAS = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/;   // aksara yang boleh dipisah baris di mana saja

/** Penyusun teks: pecahan, pangkat, huruf tebal, dan tanda matematika, dibungkus sesuai lebar. */
function penyusun(L) {
  const lebar = (c, f) => { const k = f + c; return (lebarHuruf[k] ??= L.lebar(c, 1000, false, f) / 1000); };
  /** Potongan sehuruf: [{ f, t, w }] */
  const keping = (t, uk, o) => { const d = []; for (const c of t) { const f = F.pilih(c, o.tebal), w = (f ? lebar(c, f) : hurufLuar(c, !!o.tebal, o.warna).w) * uk, a = d[d.length - 1]; if (a && f && a.f === f) { a.t += c; a.w += w; } else d.push({ f, t: c, w }); } return d; };
  const lukisKeping = (d, x, y, uk, o) => { for (const k of d) { if (k.f) L.catat({ j: 't', t: k.t, x, y, uk, w: k.w, huruf: k.f, tebal: k.f === 'KuisTebal', warna: o.warna }); else { const g = hurufLuar(k.t, !!o.tebal, o.warna); if (g.url) L.gambar(g.url, x, y - uk * (98 / 96), k.w, uk * (128 / 96)); else L.kotak(x + 1, y - uk * 0.7, k.w - 2, uk * 0.7, { warna: o.warna }); } x += k.w; } };
  const jml = (d) => d.reduce((a, k) => a + k.w, 0);
  function biji(t, uk, o) { const d = keping(t, uk, o); return { w: jml(d), naik: uk * 0.76, turun: uk * 0.22, lukis: (x, y) => lukisKeping(d, x, y, uk, o) }; }
  function pangkat(t, uk, o) { const d = keping(t, uk * 0.68, o); return { w: jml(d) + 0.4, naik: uk * 0.95, turun: 0, lukis: (x, y) => lukisKeping(d, x, y - uk * 0.36, uk * 0.68, o) }; }
  function pecahan(a, b, uk, o) { const u = uk * 0.82, p = keping(a, u, o), q = keping(b, u, o), wp = jml(p), wq = jml(q), w = Math.max(wp, wq) + 3; return { w: w + 2, naik: uk * 0.36 + u * 0.95, turun: u * 0.98 - uk * 0.2, lukis: (x, y) => { const g = y - uk * 0.27; lukisKeping(p, x + 1 + (w - wp) / 2, g - 2.4, u, o); lukisKeping(q, x + 1 + (w - wq) / 2, g + u * 0.8 + 0.6, u, o); L.garis(x + 1, g, x + 1 + w, g, { tebal: 0.6, warna: o.warna }); } }; }
  /** Satu baris naskah menjadi beberapa baris cetak: [{ w, naik, turun, lukis }]. o.lipat = lebar baris pertama lebih sempit. */
  function bungkus(naskah, muat, o = {}) {
    o = { warna: '#000000', uk: UK, ...o }; const uk = o.uk, spasi = lebar(' ', 'KuisBiasa') * uk, kata = []; let kini = null;
    const tambah = (b) => { if (!kini) kata.push((kini = [])); kini.push(b); };
    for (const m of String(naskah).normalize('NFC').matchAll(/\{\s*([^{}/|]{1,24}?)\s*\/\s*([^{}/|]{1,24}?)\s*\}|\^\{([^{}]{1,12})\}|(\s+)|([\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]+(?:\s+[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]+)*)|([\s\S])/gu)) {
      if (m[5] !== undefined) { const bagian = hurufLuar(m[5], !!o.tebal, o.warna).w * uk <= muat ? [m[5]] : m[5].split(/\s+/).reverse(); bagian.forEach((t, i) => { if (i) kini = null; const g = hurufLuar(t, !!o.tebal, o.warna); tambah({ w: g.w * uk, naik: uk * 0.98, turun: uk * 0.3, lukis: (x, y) => (g.url ? L.gambar(g.url, x, y - uk * (98 / 96), g.w * uk, uk * (128 / 96)) : L.kotak(x, y - uk * 0.7, g.w * uk, uk * 0.7, { warna: o.warna })) }); if (i < bagian.length - 1) kata[kata.length - 1].spasi = 1; }); continue; }
      m[5] = m[6];
      if (m[1] !== undefined) tambah(pecahan(m[1], m[2], uk, o)); else if (m[3] !== undefined) tambah(pangkat(m[3], uk, o)); else if (m[4]) { kini = null; const a = kata[kata.length - 1]; if (a) a.spasi = 1; }
      else if (LEPAS.test(m[5])) { kini = null; tambah(biji(m[5], uk, o)); kini = null; } else { const a = kini?.[kini.length - 1]; if (a && a.teks !== undefined) { const t = a.teks + m[5], b = biji(t, uk, o); b.teks = t; if (b.w > muat - 1) { kini = null; const c = biji(m[5], uk, o); c.teks = m[5]; tambah(c);   // kata lebih lebar dari barisnya: dilanjutkan di baris berikut
        } else kini[kini.length - 1] = b; } else { const b = biji(m[5], uk, o); b.teks = m[5]; tambah(b); } }
    }
    const baris = []; let b = null, jeda = 0;
    for (const k of kata) { const w = k.reduce((a, x) => a + x.w, 0); if (!b || b.w + jeda + w > muat + 0.01) { b = { w: 0, naik: uk * 0.76, turun: uk * 0.22, isi: [] }; baris.push(b); jeda = 0; } let x = b.w + jeda; for (const y of k) { const z = b.isi[b.isi.length - 1]; if (z && z[1].teks !== undefined && y.teks !== undefined) { const t = z[1].teks + (jeda && y === k[0] ? ' ' : '') + y.teks; z[1] = biji(t, uk, o); z[1].teks = t; } else b.isi.push([x, y]); x += y.w; b.naik = Math.max(b.naik, y.naik); b.turun = Math.max(b.turun, y.turun); } b.w = x; jeda = k.spasi ? spasi : 0; }
    if (!baris.length) baris.push({ w: 0, naik: uk * 0.76, turun: uk * 0.22, isi: [] });
    return baris.map((r) => ({ w: r.w, naik: r.naik, turun: r.turun, t: r.naik + r.turun + uk * 0.4, lukis: (x, y) => { for (const [dx, i] of r.isi) i.lukis(x + dx, y + uk * 0.2 + r.naik); } }));
  }
  // Atom = bagian terkecil yang tidak dipotong halaman: { t: tinggi, lukis(x, y atas) }
  const jarak = (t) => ({ t, kosong: true, lukis() {} });
  const petak = (sel, lebarKol, o = {}) => { const d = sel.map((s, i) => String(s).split('\n').flatMap((x) => bungkus(x, lebarKol[i] - 10, { ...o, ...(o.sel?.[i] || {}) }))), t = Math.max(...d.map((x) => x.reduce((a, y) => a + y.t, 0))) + 6; return { t, lukis: (x, y) => { let kx = x; d.forEach((brs, i) => { L.kotak(kx, y, lebarKol[i], t, { warna: GARIS, tebal: 0.6, isi: o.isi || '' }); let by = y + 3; for (const r of brs) { r.lukis(o.tengah?.includes(i) ? kx + (lebarKol[i] - r.w) / 2 : kx + 5, by); by += r.t; } kx += lebarKol[i]; }); } }; };
  function tabel(baris, muat) {
    const n = Math.max(...baris.map((r) => r.length)), jml2 = (a) => a.reduce((x, y) => x + y, 0); let mau, min, jm, uk = UK;
    for (; uk >= 6.5; uk -= 1) { const satu = (t, tebal) => Math.max(...bungkus(t, 1e4, { tebal, uk }).map((x) => x.w)) + 11, tiap = (f) => Array.from({ length: n }, (_, k) => Math.max(26, ...baris.map((r, i) => f(r[k] ?? '', !i)))); mau = tiap(satu); min = tiap((t, tebal) => Math.max(...t.split(/\s+/).map((x) => satu(x, tebal)))); jm = jml2(mau); if (jml2(min) <= muat) break; }
    const sisa = muat - jml2(min), lebih = jm - jml2(min), kol = jm <= muat ? mau : sisa < 0 ? min.map((x) => (x * muat) / jml2(min)) : min.map((x, k) => x + (sisa * (mau[k] - x)) / lebih);   // kata tidak terpenggal
    return [jarak(3), ...baris.map((r, i) => ({ ...petak(Array.from({ length: n }, (_, k) => r[k] ?? ''), kol, { uk: Math.max(6.5, uk), tebal: !i, isi: i ? '' : '#eeeeee' }), lengket: !i })), jarak(5)];
  }
  /** Teks soal (paragraf dan tabel) menjadi atom. */
  function teks(naskah, muat, o) { const a = []; for (const b of urai(naskah)) { if (b.tabel) a.push(...tabel(b.tabel, muat)); else { if (a.length && !a[a.length - 1].kosong) a.push(jarak(4)); for (const r of b.p) a.push(...bungkus(r, muat, o)); } } return a; }
  return { bungkus, teks, petak, jarak, tabel };
}

// ---------- satu soal ----------
/** Urutan acak yang tetap untuk soal yang sama: naskah aslinya memuat pasangan dan langkah dalam urutan yang benar, jadi tidak boleh dicetak apa adanya. Lembar soal dan lembar kunci memakai urutan yang sama. */
export function acakTetap(s) {
  const n = (s.tipe === 'jodoh' ? s.pasangan : s.opsi).length, nilai = (i) => { let h = 2166136261; for (const c of s.id + '|' + i + '|' + s.teks.length) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; };
  const u = Array.from({ length: n }, (_, i) => i).sort((a, b) => nilai(a) - nilai(b) || a - b); if (u.every((x, i) => x === i)) u.push(u.shift()); return u;
}
export const PETUNJUK_CETAK = { pgk: 'Jawaban benar lebih dari satu. Pilih semua yang benar.', bsp: 'Beri tanda centang (✓) pada kolom yang tepat.', jodoh: 'Tulis huruf pasangannya di titik-titik.', urut: 'Tulis urutan hurufnya, mulai dari yang pertama.' };
const daftar = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' dan ' + a[a.length - 1]);

/** hal = [[...], ...] siap untuk layarCetak.
 *  d: { mode: 'soal' | 'kunci' | 'hasil', judul, mapel, kelas, durasi, petunjuk, sumber, soal, gambar: { nama: { url, w, h } }, siswa: { nama, nilai, benar, jumlah, waktu } }
 *  soal: naskah tes (mode soal dan kunci), atau hasil tinjauSoal dari server (mode hasil). */
export function lembarSoal(jsPDF, d) {
  const tinggi = (a) => a.reduce((s, x) => s + x.t, 0), L = buatLembar(jsPDF, F.pasang), P = penyusun(L), { bungkus, teks, petak, jarak } = P, kunci = d.mode !== 'soal', hasil = d.mode === 'hasil';
  /** Hasil siswa datang dalam urutan naskah: diacak dengan cara yang sama, supaya hurufnya cocok dengan lembar soal dan lembar kunci. */
  const samakan = (q) => (q.tipe === 'jodoh' ? { ...q, pasangan: acakTetap(q).map((i) => q.pasangan[i]) } : q.tipe === 'urut' ? { ...q, opsi: acakTetap(q).map((i) => q.opsi[i]) } : q);
  const soal = hasil ? d.soal.map(samakan) : d.soal.map((s) => { const su = s.tipe === 'jodoh' || s.tipe === 'urut' ? acakTetap(s) : undefined; return kunci ? { ...tinjauSoal(s, su), salahSatu: s.salahSatu } : tampilSoal(s, su); });
  const geser = (a, dx) => ({ ...a, lukis: (x, y) => a.lukis(x + dx, y) });
  const foto = (g, muat, tinggi) => { const f = d.gambar[g]; if (!f) throw new Error('Ada gambar soal yang belum terbuka. Periksa internet lalu coba lagi.'); const s = Math.min(muat / f.w, tinggi / f.h, SKALA), w = f.w * s, t = f.h * s; return { t: t + 6, w, lukis: (x, y) => L.gambar(f.url, x, y + 3, w, t) }; };
  const isiPilihan = (o, muat, tinggi, gaya) => [...(o.t ? String(o.t).split('\n').flatMap((x) => bungkus(x, muat, gaya)) : []), ...(o.g ? [foto(o.g, muat, tinggi)] : [])];
  const tulisJawab = (label, isi, warna = '#000000') => [jarak(3), ...bungkus(label + ': ' + isi, W - MASUK, { warna, tebal: true })];
  /** Jawaban siswa dan kunci, berdampingan bila muat. */
  const banding = (kiri, kanan) => (kiri.length === 2 && kanan.length === 2 && kiri[1].w < 200 && kanan[1].w < W - MASUK - 220 ? [kiri[0], { t: kiri[1].t, lukis: (x, y) => { kiri[1].lukis(x, y); kanan[1].lukis(x + 220, y); } }] : [...kiri, ...kanan]);

  /** Pilihan berhuruf atau bernomor. tanda(i) = { benar, pilih } */
  function pilihan(opsi, nama, muat, tanda, bentuk) {
    const awal = bentuk ? 34 : 20, adaG = opsi.some((o) => o.g), lebarSatu = (o) => Math.max(0, ...String(o.t || '').split('\n').flatMap((x) => bungkus(x, 1e4, { tebal: true })).map((r) => r.w)), paling = Math.max(...opsi.map(lebarSatu)) + awal + 12, satuBaris = !opsi.some((o) => /\n/.test(o.t || ''));
    const kol = adaG ? (opsi.every((o) => !o.g || d.gambar[o.g]?.w * SKALA < muat / 2 - awal - 12 || d.gambar[o.g]?.w / d.gambar[o.g]?.h < 2.2) && opsi.length > 1 ? 2 : 1) : satuBaris && opsi.length < 6 && paling <= muat / opsi.length ? opsi.length : satuBaris && opsi.length > 2 && paling <= muat / 2 ? 2 : 1, wk = muat / kol, a = [];
    for (let i = 0; i < opsi.length; i += kol) {
      const sel = opsi.slice(i, i + kol).map((o, k) => { const n = i + k, z = tanda(n), g = { tebal: z.benar, warna: z.benar ? HIJAU : z.pilih ? MERAH : '#000000' }, h = bungkus(nama(n) + '.', 40, { ...g, tebal: true })[0], b = isiPilihan(o, wk - awal - 8, 120, g); return { naik: o.t ? b[0].naik : 0, t: Math.max(h.t, b.reduce((q, x) => q + x.t, 0)) + 1.5, lukis: (x, y) => { const r = b[0], by = o.t ? y + (r.naik - h.naik) : y; if (bentuk === 'kotak') L.kotak(x + 1, by + 2.6, 9, 9, { warna: g.warna, tebal: 0.8 }); if (bentuk === 'bulat') L.lingkaran(x + 5.5, by + 7.1, 4.6, { warna: g.warna, tebal: 0.8 }); if (z.benar || z.pilih) { const m = bungkus(z.benar ? '✓' : '✗', 20, { ...g, tebal: false })[0]; m.lukis(bentuk ? x + 1.4 : x - 12, by); } h.lukis(x + awal - 20, by); let yy = y; for (const r2 of b) { r2.lukis(x + awal, yy); yy += r2.t; } } }; });
      const nk = Math.max(...sel.map((s) => s.naik)); a.push({ t: Math.max(...sel.map((s) => s.t + (s.naik ? nk - s.naik : 0))), lukis: (x, y) => sel.forEach((s, k) => s.lukis(x + k * wk, y + (s.naik ? nk - s.naik : 0))) });
    }
    return a;
  }
  function jawaban(q) {
    const muat = W - MASUK, j = q.jawab, kosong = !mulaiDijawab(q, j), a = q.tipe === 'pg' || q.tipe === 'isian' ? [] : [jarak(1), ...bungkus(kunci && q.tipe !== 'pgk' ? '' : PETUNJUK_CETAK[q.tipe], muat, { uk: 9, warna: ABU }).filter((x) => x.w)];
    const siswa = (isi) => (hasil ? tulisJawab('Jawaban siswa', kosong ? 'tidak dijawab' : isi, q.benar ? HIJAU : MERAH) : []);
    if (q.tipe === 'isian') return [...a, ...(kunci ? banding(siswa(String(j ?? '')), tulisJawab('Kunci', q.kunci.join(' atau '), HIJAU)) : [jarak(4), ...bungkus('Jawaban: ........................................................................', muat)])];
    if (q.tipe === 'bsp') {
      const l = LABEL_BS[q.label] || LABEL_BS.bs, kol = hasil ? [muat - 170, 80, 90] : [muat - 140, 70, 70], n = (v) => (v === 1 ? l[0] : v === 0 ? l[1] : 'tidak dijawab'); a.push(jarak(2), { ...petak(['Pernyataan', ...(hasil ? ['Kunci', 'Jawaban siswa'] : l)], kol, { tebal: true, isi: '#eeeeee', tengah: [1, 2] }), lengket: true });
      q.opsi.forEach((o, i) => { const k = kunci ? q.kunci[i] : null, sel = hasil ? [n(k), n(j?.[i]) + (j?.[i] === k ? ' ✓' : ' ✗')] : [k === 1 ? '✓' : '', k === 0 ? '✓' : ''], gaya = { tengah: [1, 2], sel: [{}, { warna: HIJAU }, { warna: hasil && j?.[i] !== k ? MERAH : HIJAU }] }; if (!o.g) return void a.push(petak([o.t || '', ...sel], kol, gaya));
        const isi = isiPilihan(o, kol[0] - 14, 80), t = isi.reduce((r, x) => r + x.t, 0) + 6, tt = sel.map((x, n2) => bungkus(x, kol[n2 + 1] - 8, gaya.sel[n2 + 1])[0]); a.push({ t, lukis: (x, y) => { let kx = x, yy = y + 3; for (const r of isi) { r.lukis(x + 6, yy); yy += r.t; } kol.forEach((w, n2) => { L.kotak(kx, y, w, t, { warna: GARIS, tebal: 0.6 }); if (n2) tt[n2 - 1].lukis(kx + (w - tt[n2 - 1].w) / 2, y + (t - tt[n2 - 1].t) / 2); kx += w; }); } }); });
      return a;
    }
    if (q.tipe === 'jodoh') {
      const hrf = (k) => { const p = q.pasangan.find((x) => x.k === k); return H[q.pasangan.findIndex((x) => x.k === k || setara(x, p))] ?? '?'; }, wk = muat / 2 - 6, kiri = q.opsi.map((o, i) => { const b = isiPilihan(o, wk - 78, 80), no = bungkus(i + 1 + '.', 30)[0], v = bungkus(kunci ? '( ' + hrf(q.kunci[i]) + ' )' : '( ...... )', 60, kunci ? { tebal: true, warna: HIJAU } : {})[0]; return { t: Math.max(no.t, b.reduce((s, x) => s + x.t, 0)) + 3, lukis: (x, y) => { no.lukis(x, y); let yy = y; for (const r of b) { r.lukis(x + 18, yy); yy += r.t; } v.lukis(x + wk - 46, y); } }; }), kanan = pilihan(q.pasangan, (i) => H[i], wk, () => ({}));
      const nn = Math.max(kiri.length, kanan.length); a.push(jarak(2)); for (let i = 0; i < nn; i++) a.push({ t: Math.max(kiri[i]?.t || 0, kanan[i]?.t || 0), lengket: i < nn - 1, lukis: (x, y) => { kiri[i]?.lukis(x, y); kanan[i]?.lukis(x + wk + 12, y); } });
      return [...a, ...(kunci ? banding(siswa(q.opsi.map((_, i) => i + 1 + '-' + (j?.[i] === null || j?.[i] === undefined ? 'kosong' : hrf(j[i]))).join(', ')), tulisJawab('Kunci', q.opsi.map((_, i) => i + 1 + '-' + hrf(q.kunci[i])).join(', '), HIJAU)) : [])];
    }
    if (q.tipe === 'urut') { const hrf = (k) => H[q.opsi.findIndex((x) => x.k === k)] ?? '?', b = pilihan(q.opsi, (i) => H[i], muat, () => ({})); return [...a, jarak(2), ...b, ...(kunci ? banding(siswa((j || []).map(hrf).join(', ')), tulisJawab('Kunci', q.kunci.map(hrf).join(', '), HIJAU)) : [jarak(4), ...bungkus('Urutan: ........................................', muat)])]; }
    const hrf = (k) => H[q.opsi.findIndex((x) => x.k === k)], pilih = Array.isArray(j) ? j : [], kp = kunci ? kunciPilihan(q) : [], ks = kp.map(hrf).sort();
    return [...a, jarak(3), ...pilihan(q.opsi, (i) => H[i], muat, (i) => ({ benar: kp.includes(q.opsi[i].k), pilih: hasil && pilih.includes(q.opsi[i].k) }), q.tipe === 'pgk' ? 'kotak' : 'bulat'), ...(kunci ? banding(siswa(daftar(pilih.map(hrf).sort())), tulisJawab('Kunci', q.tipe === 'pg' && ks.length > 1 ? ks.slice(0, -1).join(', ') + ' atau ' + ks[ks.length - 1] + ' (salah satu)' : daftar(ks), HIJAU)) : [])];
  }
  /** Semua atom satu soal. nomorBacaan = nomor soal yang memakai bacaan ini, kosong bila bacaannya sudah dicetak di atas. */
  function satuSoal(q, no, nomorBacaan, kecil = 1) {
    const a = [], muat = W - MASUK, g = (q.gambar || []).map((x) => geser(foto(x, muat * kecil, 210 * kecil), MASUK));
    if (q.bacaan && nomorBacaan) { const n = nomorBacaan, b = [...bungkus('Bacaan untuk soal ' + (n.length > 2 && n[n.length - 1] - n[0] === n.length - 1 ? n[0] + ' sampai ' + n[n.length - 1] : daftar(n)), W - 14, { tebal: true, uk: 9.5, warna: ABU }).map((x) => ({ ...x, lengket: true })), ...teks(q.bacaan, W - 14)]; a.push(...b.map((x) => ({ ...x, kosong: false, lukis: (px, y) => { L.kotak(px, y, 2.4, x.t + 0.3, { isi: '#b9b9b9' }); x.lukis(px + 14, y); } })), jarak(7)); }
    if (q.gambarAtas) a.push(...g); const t = teks(q.teks, muat), kepala = bungkus(no + '.', 40, { tebal: true })[0];
    if (hasil) { const s = q.benar ? ['Benar', HIJAU] : q.bagian ? [`Benar sebagian (${angka(Math.round(q.bagian * 100))}%)`, '#8a5a00'] : [mulaiDijawab(q, q.jawab) ? 'Salah' : 'Tidak dijawab', MERAH]; t.unshift({ ...bungkus(s[0], muat, { tebal: true, warna: s[1] })[0], lengket: true }); }
    const t0 = t[0]; t[0] = { ...t0, lengket: true, lukis: (x, y) => { kepala.lukis(x - MASUK, y + (t0.naik || kepala.naik) - kepala.naik); t0.lukis(x, y); } };
    a.push(...t.map((x) => geser(x, MASUK))); if (!q.gambarAtas) a.push(...g);
    const j = jawaban(q); a[a.length - 1].lengket = true; a.push(...j.map((x) => geser(x, MASUK)));
    a.pokok = tinggi(a);   // pembahasan boleh menyambung ke halaman berikutnya
    if (kunci && q.bahas) a.push(...[jarak(3), ...bungkus('Pembahasan soal ' + no, muat, { tebal: true, uk: 9.5, warna: ABU }).map((x) => ({ ...x, lengket: true })), ...teks(q.bahas, muat, { uk: 10 })].map((x) => geser(x, MASUK)));
    return a;
  }

  // ---------- halaman ----------
  let y = ATAS; const lukis = (a) => { a.lukis(KIRI, y); y += a.t; }, halBaru = () => { L.tambah(); y = ATAS; };
  const NAMA = { soal: 'Soal', kunci: 'Soal dan kunci jawaban', hasil: 'Hasil pengerjaan' }, ket = [d.mapel, (d.kelas || []).map(namaKelas).join(', '), soal.length + ' soal', hasil ? '' : d.durasi ? 'waktu ' + angka(d.durasi) + ' menit' : ''].filter(Boolean).join(' · ');
  bungkus('Guang Ming School', W, { uk: 9.5, warna: ABU }).concat(bungkus(d.judul, W, { uk: 16, tebal: true }), bungkus(NAMA[d.mode] + ' · ' + ket, W, { uk: 10.5 })).forEach(lukis); y += 4;
  if (hasil) [...bungkus('Nama: ' + d.siswa.nama, W, { tebal: true, uk: 12 }), ...bungkus(['Nilai: ' + angka(d.siswa.nilai), 'Benar: ' + d.siswa.benar + ' dari ' + soal.length, d.siswa.waktu ? 'Dikumpulkan: ' + d.siswa.waktu : ''].filter(Boolean).join(' · '), W, { tebal: true, uk: 11 })].forEach(lukis);
  if (d.ambil && !hasil && d.ambil < soal.length) { y += 2; bungkus(`Saat kuis, tiap siswa mendapat ${d.ambil} dari ${soal.length} soal ini.`, W, { uk: 10, warna: ABU }).forEach(lukis); }
  if (hasil && soal.some((q, i) => q.no && q.no !== i + 1)) { y += 2; bungkus('Nomor soal sama dengan nomor di lembar soal dan lembar kunci.', W, { uk: 9.5, warna: ABU }).forEach(lukis); }
  if (!hasil && !kunci) { y += 6; const b = [bungkus('Nama:', W)[0], bungkus('Tanggal:', W)[0]]; [[0, KIRI, 300], [1, KIRI + 320, W - 320]].forEach(([i, x, w]) => { b[i].lukis(x, y); L.garis(x + b[i].w + 5, y + b[i].naik + 3, x + w, y + b[i].naik + 3, { tebal: 0.6, warna: GARIS }); }); y += b[0].t + 2; }
  const petunjuk = tanpaWaktu(d.petunjuk); if (petunjuk && !hasil) { y += 3; teks('Petunjuk: ' + petunjuk, W, { uk: 10 }).forEach(lukis); }
  const sumber = tanpaWaktu(d.sumber); if (sumber) { y += 3; bungkus('Sumber: ' + sumber, W, { uk: 8.5, warna: ABU }).forEach(lukis); }
  y += 6; L.garis(KIRI, y, KIRI + W, y, { tebal: 1 }); y += 10; const mulai = y;
  const no = (i) => soal[i].no || i + 1;   // hasil siswa memakai nomor di lembar soal, walaupun soalnya diacak atau hanya sebagian
  soal.forEach((q, i) => {
    const sama = (n) => !!q.bacaan && soal[n]?.bacaan === q.bacaan, nb = []; if (q.bacaan && !(i && sama(i - 1))) for (let n = i; sama(n); n++) nb.push(no(n));
    let a = satuSoal(q, no(i), nb.length ? nb : null), t = a.pokok; const awal = i ? ATAS : mulai;
    // gambar dikecilkan sampai tiga perempat bila itu membuat soalnya muat di sisa halaman
    if (q.gambar?.length && y + t > BAWAH) { const penuh = BAWAH - ATAS, coba = [0.87, 0.75].map((k) => satuSoal(q, no(i), nb.length ? nb : null, k)), b = coba.find((x) => y + x.pokok <= BAWAH) || (t > penuh && coba.find((x) => x.pokok <= penuh)); if (b) { a = b; t = b.pokok; } }
    // satu soal tidak dipotong halaman, kecuali memang lebih tinggi dari satu halaman penuh
    if (y + t > BAWAH && y > awal && (t <= BAWAH - ATAS || y > ATAS + (BAWAH - ATAS) * 0.45)) halBaru();
    for (let k = 0; k < a.length; k++) { let n = k, tt = a[k].t; while (a[n].lengket && a[n + 1]) tt += a[++n].t; if (y + tt > BAWAH && y > ATAS && tt < BAWAH - ATAS) halBaru(); else if (y + a[k].t > BAWAH && y > ATAS) halBaru(); if (a[k].kosong && y === ATAS) continue; lukis(a[k]); }
    y += 13;
  });
  const kaki = [d.judul, hasil ? d.siswa.nama : kunci ? 'Dengan kunci jawaban' : ''].filter(Boolean).join(' · '), n = L.hal.length;
  L.hal.forEach((h, i) => { const asli = L.catat; L.catat = (x) => h.push(x); L.garis(KIRI, HAL[1] - 40, KIRI + W, HAL[1] - 40, { tebal: 0.5, warna: '#b9b9b9' }); let b = bungkus(kaki, W - 110, { uk: 8.5, warna: ABU }); b[0].lukis(KIRI, HAL[1] - 36); b = bungkus(`Halaman ${i + 1} dari ${n}`, 110, { uk: 8.5, warna: ABU }); b[0].lukis(KIRI + W - b[0].w, HAL[1] - 36); L.catat = asli; });
  return L.hal;
}

/** Gambar soal disiapkan sekali: { nama: { url: data JPEG, w, h } }. Semua harus terbuka; lembar dengan gambar hilang tidak boleh jadi. */
export async function siapkanFoto(tautan) {
  const satu = async (url) => {
    const ulang = async (u, n = 2) => { try { const r = await fetch(u, n < 2 ? { cache: 'reload' } : {}); if (!r.ok) throw new Error('gagal'); return URL.createObjectURL(await r.blob()); } catch (x) { if (n > 1) return ulang(u, n - 1); throw x; } }, lokal = /^(data|blob):/.test(url), src = lokal ? url : await ulang(url);
    try { const im = await new Promise((ok, no) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => no(new Error('gagal')); x.src = src; }), k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), v = document.createElement('canvas'); v.width = Math.max(1, Math.round(im.naturalWidth * k)); v.height = Math.max(1, Math.round(im.naturalHeight * k)); const c = v.getContext('2d'); c.fillStyle = '#ffffff'; c.fillRect(0, 0, v.width, v.height); c.drawImage(im, 0, 0, v.width, v.height); return { url: v.toDataURL('image/jpeg', 0.92), w: im.naturalWidth, h: im.naturalHeight }; } finally { if (!lokal) URL.revokeObjectURL(src); }
  };
  const nama = Object.keys(tautan), hasil = {}; let gagal = 0;
  for (let i = 0; i < nama.length; i += 6) await Promise.all(nama.slice(i, i + 6).map(async (n) => { try { if (!tautan[n]) throw new Error('kosong'); hasil[n] = await satu(tautan[n]); } catch (_) { gagal++; } }));
  if (gagal) throw new Error(`${gagal} gambar soal belum terbuka. Periksa internet lalu tekan Tampilkan lagi.`); return hasil;
}
