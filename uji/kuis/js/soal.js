// Aturan soal: dipakai server (menyimpan, memeriksa) dan halaman guru (membaca teks tempelan). Tanpa pustaka.
export class Galat extends Error { constructor(pesan, kode) { super(pesan); this.kode = kode || 'GALAT'; } }
export const HURUF = 'ABCDEF';
/** PIN yang terlalu mudah ditebak: angka kembar atau berurutan. */
export const pinLemah = (pin) => /^(\d)\1{3}$|^(0123|1234|2345|3456|4567|5678|6789|7890|9876|8765|7654|6543|5432|4321|3210)$/.test(pin);
const rapi = (s, maks) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, maks);
export const bulat = (x, d = 0) => Math.round(x * 10 ** d + 1e-9) / 10 ** d;

/** Jenis soal:
 *  pg = satu jawaban; pgk = boleh lebih dari satu jawaban; isian = isian singkat;
 *  bsp = beberapa pernyataan, masing-masing Benar/Salah: opsi = pernyataan, kunci = [1|0, ...];
 *  jodoh = menjodohkan: opsi[i] berpasangan dengan pasangan[i], pasangan sisanya pengecoh;
 *  urut = mengurutkan: opsi ditulis dalam urutan yang benar.
 *  Semua jenis boleh punya bacaan dan gambar; opsi dan pasangan boleh berupa gambar. */
export const LABEL_BS = { bs: ['Benar', 'Salah'], ts: ['Sesuai', 'Tidak sesuai'], yt: ['Ya', 'Tidak'] };
export const RE_GAMBAR = /^g[a-z0-9]{8,30}\.(webp|png|jpg)$/;
const idGambar = (x) => (RE_GAMBAR.test(x || '') ? x : '');
/** Semua gambar yang dipakai satu soal. */
export const gambarSoal = (s) => [...(s.gambar || []), ...(s.opsiGambar || []), ...(s.pasanganGambar || [])].filter(Boolean);
/** Isi pilihan: teks, gambar, atau keduanya. */
function normPilihan(o, s, medan, di, sebut, min, maks) {
  const t = (Array.isArray(s[medan]) ? s[medan] : []).map((x) => rapi(x, 500)), g = t.map((_, i) => idGambar(s[medan + 'Gambar']?.[i]));
  if (t.length < min || t.length > maks) throw new Galat(di + sebut + ' harus ' + min + ' sampai ' + maks + '.');
  if (t.some((x, i) => !x && !g[i])) throw new Galat(di + 'ada ' + sebut + ' yang masih kosong.');
  o[medan] = t; if (g.some(Boolean)) o[medan + 'Gambar'] = g;
  return t.map((x, i) => x + '|' + g[i]);
}
/** Merapikan satu soal dan menolak yang tidak bisa diperiksa otomatis. */
export function normSoal(s, no) {
  const di = 'Soal nomor ' + no + ': ', o = { id: /^[a-z0-9]{4,24}$/.test(s?.id) ? s.id : null, tipe: s?.tipe, teks: rapi(s?.teks, 2000) };
  if (!o.id) throw new Galat(di + 'kode soal tidak valid.');
  const bacaan = rapi(s.bacaan, 8000), gambar = (Array.isArray(s.gambar) ? s.gambar : []).map(idGambar).filter(Boolean).slice(0, 6);
  if (!o.teks) throw new Galat(di + 'pertanyaannya masih kosong.');
  if (bacaan) o.bacaan = bacaan; if (gambar.length) { o.gambar = gambar; if (s.gambarAtas) o.gambarAtas = true; }
  if (s.tipe === 'pg' || s.tipe === 'pgk') {
    const isi = normPilihan(o, s, 'opsi', di, 'pilihan', 2, 6);
    // naskah asli kadang memuat dua pilihan yang persis sama: hanya boleh lewat impor sekolah, dan keduanya dinilai sama
    if (new Set(isi).size < isi.length) { if (s.kembar !== true) throw new Galat(di + 'ada dua pilihan yang sama.'); o.kembar = true; }
    o.kunci = [...new Set((Array.isArray(s.kunci) ? s.kunci : []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < o.opsi.length).sort((a, b) => a - b);
    if (!o.kunci.length) throw new Galat(di + 'kunci jawabannya belum dipilih.');
    // salahSatu: siswa tetap memilih satu, tetapi lebih dari satu pilihan memang benar (mis. pecahan senilai)
    if (s.tipe === 'pg' && o.kunci.length > 1) { if (s.salahSatu !== true) throw new Galat(di + 'pilihan ganda biasa hanya punya satu kunci.'); o.salahSatu = true; }
  } else if (s.tipe === 'bsp') {
    normPilihan(o, s, 'opsi', di, 'pernyataan', 1, 10); o.label = LABEL_BS[s.label] ? s.label : 'bs';
    o.kunci = o.opsi.map((_, i) => { const k = s.kunci?.[i]; return k === 1 || k === true ? 1 : k === 0 || k === false ? 0 : null; });
    if (o.kunci.includes(null)) throw new Galat(di + 'pernyataan nomor ' + (o.kunci.indexOf(null) + 1) + ' belum ditentukan ' + LABEL_BS[o.label].join(' atau ').toLowerCase() + '.');
  } else if (s.tipe === 'jodoh') {
    normPilihan(o, s, 'opsi', di, 'baris yang dijodohkan', 2, 10); normPilihan(o, s, 'pasangan', di, 'pasangan', o.opsi.length, 14); o.kunci = o.opsi.map((_, i) => i);
  } else if (s.tipe === 'urut') {
    const isi = normPilihan(o, s, 'opsi', di, 'langkah yang diurutkan', 2, 10); if (new Set(isi).size < isi.length) throw new Galat(di + 'ada dua langkah yang sama.'); o.kunci = o.opsi.map((_, i) => i);
  } else if (s.tipe === 'isian') {
    o.kunci = (Array.isArray(s.kunci) ? s.kunci : []).map((x) => rapi(x, 200)).filter(Boolean).slice(0, 10);
    if (!o.kunci.length) throw new Galat(di + 'jawaban yang diterima belum diisi.');
  } else throw new Galat(di + 'jenis soal tidak dikenal.');
  o.poin = Number(s.poin ?? 1);
  if (!(o.poin > 0 && o.poin <= 100)) throw new Galat(di + 'poin harus lebih dari 0 dan paling banyak 100.');
  o.bahas = rapi(s.bahas, 2000);
  o.topik = rapi(s.topik, 80);
  return o;
}

export const samakan = (x) => {
  let t = String(x ?? '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s*\+\s*/g, '+').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').trim();
  if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
  return t;
};
const samaIsi = (s, medan, a, b) => a === b || (samakan(s[medan][a]) === samakan(s[medan][b]) && (s[medan + 'Gambar']?.[a] || '') === (s[medan + 'Gambar']?.[b] || ''));
/** Bagian yang benar, 0 sampai 1. mode 'penuh' = harus benar semua; 'sebagian' = dihitung per bagian. */
export function bagianBenar(soal, j, mode = 'penuh') {
  let x = 0;
  if (soal.tipe === 'isian') x = j !== undefined && samakan(j) !== '' && soal.kunci.some((k) => samakan(k) === samakan(j)) ? 1 : 0;
  else if (soal.tipe === 'bsp') x = soal.kunci.filter((k, i) => j?.[i] === k).length / soal.kunci.length;
  else if (soal.tipe === 'jodoh') x = soal.kunci.filter((k, i) => Number.isInteger(j?.[i]) && samaIsi(soal, 'pasangan', j[i], k)).length / soal.kunci.length;
  else if (soal.tipe === 'urut') x = soal.kunci.filter((k, i) => j?.[i] === k).length / soal.kunci.length;
  else {
    const kembaran = (i) => (soal.kembar ? soal.kunci.find((k) => soal.opsi[k] === soal.opsi[i] && (soal.opsiGambar?.[k] || '') === (soal.opsiGambar?.[i] || '')) ?? i : i);
    const pilih = [...new Set((Array.isArray(j) ? j : j === undefined || j === null || j === '' ? [] : [j]).map((i) => kembaran(Number(i))))], kena = pilih.filter((i) => soal.kunci.includes(i)).length;
    // pilihan yang salah mengurangi, supaya mencentang semuanya tidak menguntungkan
    x = pilih.length === kena && kena === soal.kunci.length ? 1 : Math.max(0, (kena - (pilih.length - kena)) / soal.kunci.length);
    if (soal.tipe === 'pg') x = (soal.salahSatu ? pilih.length === 1 && kena === 1 : x === 1) ? 1 : 0;
  }
  return mode === 'sebagian' || x === 1 ? x : 0;
}
export const jawabanBenar = (soal, j) => bagianBenar(soal, j) === 1;
/** nilai = bilangan bulat (v1.61.0: 84,5 jadi 85, 84,4 jadi 84), dibulatkan sekali saja dari hasil hitungan penuh. */
export function periksa(daftar, jawaban, mode = 'penuh') {
  let poin = 0, maks = 0, benar = 0; const rinci = {}, bagian = {};
  for (const s of daftar) { const x = bagianBenar(s, jawaban[s.id], mode); rinci[s.id] = x === 1; maks += s.poin; poin += x * s.poin; if (x === 1) benar++; else if (x) bagian[s.id] = bulat(x, 2); }
  return { benar, jumlah: daftar.length, poin: bulat(poin, 2), maks: bulat(maks, 2), rinci, ...(Object.keys(bagian).length ? { bagian } : {}), nilai: maks ? bulat((100 * poin) / maks) : 0 };
}

// ---------- soal seperti yang dilihat siswa ----------
// su = urutan tampil (susunan.opsi[id]). Untuk jodoh dan urut, siswa hanya menerima nomor tampil: nomor asli akan membocorkan kunci.
const POSISI = { jodoh: 1, urut: 1 }, urutan = (s, su) => su || (s.tipe === 'jodoh' ? s.pasangan : s.opsi || []).map((_, i) => i);
const satu = (s, medan, i, k) => ({ k, t: s[medan][i], ...(s[medan + 'Gambar']?.[i] ? { g: s[medan + 'Gambar'][i] } : {}) });
export function tampilSoal(s, su) {
  const u = urutan(s, su), q = { id: s.id, tipe: s.tipe, teks: s.teks };
  for (const k of ['bacaan', 'gambar', 'gambarAtas', 'label']) if (s[k]) q[k] = s[k];
  if (s.tipe === 'jodoh') { q.opsi = s.opsi.map((_, i) => satu(s, 'opsi', i, i)); q.pasangan = u.map((i, n) => satu(s, 'pasangan', i, n)); }
  else if (s.opsi) q.opsi = u.map((i, n) => satu(s, 'opsi', i, s.tipe === 'urut' ? n : i));
  return q;
}
/** Jawaban tersimpan (nomor asli) menjadi nomor tampil, dan sebaliknya. */
export const keSiswa = (s, su, j) => (POSISI[s.tipe] && Array.isArray(j) ? j.map((x) => (x === null ? null : urutan(s, su).indexOf(x))) : j);
export function keAsli(s, su, x) {
  if (x === undefined || x === null) return undefined;
  if (s.tipe === 'isian') { const t = String(x).slice(0, 200); return t.trim() ? t : undefined; }
  const a = Array.isArray(x) ? x : [x];
  if (s.tipe === 'bsp') { const y = s.opsi.map((_, i) => (a[i] === 1 || a[i] === 0 ? a[i] : null)); return y.some((v) => v !== null) ? y : undefined; }
  if (POSISI[s.tipe]) {
    const u = urutan(s, su), pakai = new Set(), y = (s.tipe === 'jodoh' ? s.opsi.map((_, i) => a[i]) : a.slice(0, s.opsi.length)).map((v) => { const o = Number.isInteger(v) ? u[v] : undefined; if (o === undefined || pakai.has(o)) return null; pakai.add(o); return o; });
    if (s.tipe === 'urut') { const z = y.filter((v) => v !== null); return z.length ? z : undefined; } return pakai.size ? y : undefined;
  }
  const y = [...new Set(a.map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < s.opsi.length);
  return y.length ? (s.tipe === 'pg' ? y.slice(0, 1) : y) : undefined;
}
/** Soal lengkap dengan kunci, untuk pembahasan (setelah kuis ditutup) dan halaman guru. */
export const tinjauSoal = (s, su, j) => ({ ...tampilSoal(s, su), jawab: keSiswa(s, su, j) ?? null, kunci: keSiswa(s, su, s.kunci), bahas: s.bahas });

// ---------- tes mengetik ----------
/** Jumlah salah ketik: jarak sunting terkecil antara ketikan dan awal teks asli (bagian teks yang belum sempat diketik tidak dihitung salah). */
export function salahKetik(asli, ketikan) {
  const a = asli.slice(0, ketikan.length + 200), b = ketikan;
  let baris = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    const baru = [j];
    for (let i = 1; i <= a.length; i++) baru[i] = Math.min(baris[i] + 1, baru[i - 1] + 1, baris[i - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    baris = baru;
  }
  return Math.min(...baris);
}
const teksKetik = (s) => String(s ?? '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, ' ').trimStart();
/** kpm = (huruf benar / 5) per menit; akurasi = huruf benar dari semua huruf yang diketik. */
export function hasilKetik(asli, ketikan, ms) {
  const a = teksKetik(asli).trim(), b = teksKetik(ketikan).slice(0, a.length + 300).trimEnd();
  if (!b) return { huruf: 0, salah: 0, kpm: 0, akurasi: 0, detik: bulat(ms / 1000) };
  const salah = Math.min(b.length, salahKetik(a, b)), benar = b.length - salah;
  return { huruf: b.length, salah, kpm: bulat(benar / 5 / (ms / 60000)), akurasi: bulat((100 * benar) / b.length), detik: bulat(ms / 1000) };
}
const skor = (x, batas) => (x >= batas[0] ? 4 : x >= batas[1] ? 3 : x >= batas[2] ? 2 : 1);
/** Rubrik S2/S6: teknik (guru) + kecepatan + akurasi + kemajuan, total / 16 x 100, dibulatkan ke bilangan bulat. */
export function nilaiKetik(h, rubrik, penilaian) {
  const awal = penilaian.awal, s = { kecepatan: skor(h.kpm, rubrik.kpm), akurasi: skor(h.akurasi, rubrik.akurasi),
    kemajuan: awal === undefined || awal === null ? null : skor(h.kpm - awal, rubrik.naik), teknik: penilaian.teknik || null };
  const semua = Object.values(s);
  return { skor: s, nilai: semua.some((x) => x === null) ? null : bulat((semua.reduce((x, y) => x + y, 0) / 16) * 100) };
}

// ---------- isi tes ----------
export function normTes(t) {
  const judul = rapi(t?.judul, 120); if (!judul) throw new Galat('Judul tes masih kosong.');
  const jenis = t.jenis === 'ketik' ? 'ketik' : 'soal', isi = { judul, jenis, petunjuk: rapi(t.isi?.petunjuk, 1000) }, sumber = rapi(t.isi?.sumber, 300); if (sumber) isi.sumber = sumber;
  if (jenis === 'ketik') {
    const k = t.isi?.ketik || {}, teks = rapi(k.teks, 4000).replace(/\s+/g, ' '), detik = Math.round(Number(k.detik));
    if (teks.length < 40) throw new Galat('Teks yang diketik siswa terlalu pendek (minimal 40 huruf).');
    if (!(detik >= 30 && detik <= 900)) throw new Galat('Waktu mengetik harus 30 detik sampai 15 menit.');
    const b = (x, bawaan, nama) => { const y = (Array.isArray(x) ? x : bawaan).map(Number); if (y.length !== 3 || !(y[0] > y[1] && y[1] > y[2] && y[2] >= 0)) throw new Galat('Batas skor ' + nama + ' harus tiga angka dari besar ke kecil.'); return y; };
    isi.ketik = { teks, detik, dinilai: k.dinilai !== false, rubrik: { kpm: b(k.rubrik?.kpm, [15, 12, 9], 'kecepatan'), akurasi: b(k.rubrik?.akurasi, [90, 85, 80], 'akurasi'), naik: b(k.rubrik?.naik, [5, 3, 1], 'kemajuan') } };
    isi.durasi = bulat(detik / 60, 1); isi.tampil = t.isi?.tampil === 'tidak' ? 'tidak' : 'nilai';
    return { judul, jenis, isi };
  }
  isi.durasi = Number(t.isi?.durasi);
  if (!(isi.durasi >= 1 && isi.durasi <= 240)) throw new Galat('Waktu pengerjaan harus 1 sampai 240 menit.');
  const d = Array.isArray(t.isi?.soal) ? t.isi.soal : [];
  if (d.length > 100) throw new Galat('Paling banyak 100 soal dalam satu tes.');
  isi.soal = d.map((s, i) => normSoal(s, i + 1));
  if (new Set(isi.soal.map((s) => s.id)).size < isi.soal.length) throw new Galat('Ada soal yang tercatat dua kali.');
  isi.acakSoal = t.isi?.acakSoal !== false; isi.acakOpsi = t.isi?.acakOpsi !== false;
  isi.tampil = ['nilai', 'bahas', 'tidak'].includes(t.isi?.tampil) ? t.isi.tampil : 'bahas';
  const ambil = Math.round(Number(t.isi?.ambil || 0));
  isi.ambil = ambil > 0 && ambil < isi.soal.length ? ambil : 0;
  isi.skor = t.isi?.skor === 'sebagian' ? 'sebagian' : 'penuh';   // tes lama tanpa pilihan ini tetap 'harus benar semua'
  if (t.isi?.materi) isi.materi = 1;   // topik tiap soal ditulis sebagai materi; tanpa tanda ini topik yang sama dengan judul hanya isian lama
  if (isi.ambil && new Set(isi.soal.map((s) => s.poin)).size > 1) throw new Galat('Kalau tiap siswa mendapat soal acak berbeda, poin semua soal harus sama.');
  return { judul, jenis, isi };
}

// ---------- membaca soal dari teks tempelan (hasil AI, Word, Google Docs) ----------
const RE_NOMOR = /^(?:soal\s*)?(\d{1,3})\s*[.)\t:|]\s*(.*)$/i, RE_OPSI = /^([*✓✔]?)\s*\(?([A-Fa-f])\s*[.)]\s+(.+)$/;
const RE_KUNCI = /^(?:kunci(?:\s*jawaban)?|jawaban(?:\s*(?:yang\s*)?benar)?|answer|key)\s*[:=]\s*(.+)$/i;
const RE_BAHAS = /^(?:pembahasan|penjelasan|alasan|explanation)\s*[:=]\s*(.*)$/i;
const RE_BUTIR = /^[-•–*]\s+(.+)$/, RE_BACAAN = /^(?:bacaan|teks|stimulus)\s*(?:\(?(?:untuk\s+)?(?:soal|nomor|no\.?)[\s.]*(\d{1,3})\s*(?:-|–|sampai|s\/d|s\.d\.)\s*(\d{1,3})\)?)?\s*:\s*(.*)$/i, RE_AKHIR = /^(?:akhir|selesai)\s+(?:bacaan|teks)\b/i;
const RE_BS = /^(.+?)\s*(?:=|:|→|->|\||\()\s*(benar|salah|sesuai|tidak sesuai|ya|tidak|b|s)\)?\.?$/i, RE_JODOH = /^(.+?)\s+(?:=|→|->|⇒|\|)\s+(.+)$/;
const RE_JUDUL_KUNCI = /^(?:kunci|jawaban)\b(?!.*[:=]\s*\S).*$/i;
/** Memecah "teks A. satu B. dua C. tiga" yang ditulis dalam satu baris. */
function pecahOpsi(b) {
  const posisi = []; let dari = 0;
  for (const h of HURUF) {
    const m = new RegExp('(^|\\s)\\(?' + h + '[.)]\\s+(?=\\S)').exec(b.slice(dari));
    if (!m) break; posisi.push(dari + m.index + m[1].length); dari += m.index + m[0].length;
  }
  if (posisi.length < 2) return [b];
  const out = [b.slice(0, posisi[0]).trim()];
  posisi.forEach((p, i) => out.push(b.slice(p, posisi[i + 1]).trim()));
  return out.filter(Boolean);
}
export function uraiSoal(teks, idBaru) {
  const baris = String(teks ?? '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').replace(/\\([_*#$!.()\[\]-])/g, '$1').split('\n')
    .map((b) => b.replace(/\*\*|__(?=\S)|(?<=\S)__|`/g, '').replace(/^\s*(?:#+|>)\s*/, '').replace(/^\s*[-•]\s+(?=[*✓✔(]?\s*[A-Fa-f][.)]\s)/, '').trim());
  const soal = [], kunciAkhir = {}; let kini = null, mode = 'soal', bagian = '', baca = null, bacaan = [];
  for (const [nb, b1] of baris.entries()) {
    // bacaan: berlaku untuk soal berikutnya, atau untuk rentang nomor yang ditulis di judulnya
    if (baca) { const awal = RE_NOMOR.exec(b1); if (RE_AKHIR.test(b1)) { baca = null; continue; } if (baca.pasti || !(awal && baca.lepas && (Number(awal[1]) === soal.length + 1 || Number(awal[1]) === baca.dari))) { baca.isi += '\n' + b1; if (!b1) baca.lepas = true; continue; } baca = null; }
    const rb = RE_BACAAN.exec(b1); if (rb && mode === 'soal' && !(kini && bagian === 'teks' && !kini.opsi.length && !kini.teks)) { baca = { dari: Number(rb[1]) || soal.length + 1, sampai: Number(rb[2]) || Number(rb[1]) || soal.length + 1, isi: rb[3] }; for (let k = nb + 1; k < baris.length && !RE_BACAAN.test(baris[k]); k++) if (RE_AKHIR.test(baris[k])) { baca.pasti = true; break; } bacaan.push(baca); kini = null; continue; }
    const tabel = /^\|.*\|$/.test(b1) && kini && bagian === 'teks', b0 = tabel ? b1 : b1.replace(/^\|\s*/, '').replace(/\s*\|\s*$/, '').trim();
    if (tabel) { kini.teks += '\n' + b1; continue; }
    if (!b0) { if (bagian === 'bahas') bagian = ''; continue; }
    if (/^[-=_|: ]{3,}$/.test(b0)) continue;
    if (RE_JUDUL_KUNCI.test(b0) && b0.length < 60 && !/\?$/.test(b0) && soal.length) { mode = 'kunci'; kini = null; continue; }
    if (mode === 'kunci' || (/^(?:kunci|jawaban)[^:]*[:=]\s*1\s*[.)]\s*[A-F]\b/i.test(b0))) {
      const isi = b0.replace(/^(?:kunci|jawaban)[^:]*[:=]\s*/i, '');
      const satu = /^(\d{1,3})\s*[.)|\t: -]+\s*([A-F](?:\s*(?:,|dan|&)\s*[A-F])*)\s*(?:(?:[|\t):-]|\.(?=\s))\s*(.*))?$/i.exec(isi);
      if (satu && !/\d\s*[.)]\s*[A-F]\b/i.test(satu[3] || '')) { kunciAkhir[satu[1]] = { k: satu[2], b: satu[3] || '' }; continue; }
      let ada = false; for (const m of isi.matchAll(/(\d{1,3})\s*[.):-]?\s*([A-F])\b/gi)) { kunciAkhir[m[1]] = { k: m[2], b: '' }; ada = true; }
      if (ada || mode === 'kunci') continue;
    }
    if (kini && !kini.opsi.length) {   // pernyataan benar/salah, menjodohkan, mengurutkan
      if (/^urutan(?:\s+yang)?\s+benar(?:nya)?\s*:?$/i.test(b0) || /^(?:urutkan|langkah)\s*:$/i.test(b0)) { kini.urut = []; bagian = 'urut'; continue; }
      const pc = /^(?:pengecoh|pasangan (?:lain|pengecoh))\s*[:=]\s*(.+)$/i.exec(b0); if (pc && kini.butir?.length) { kini.pengecoh = pc[1].split(/\s+\/\s+|\s*;\s*/).filter(Boolean); continue; }
      const bt = RE_BUTIR.exec(b0); if (bt && bagian === 'urut') { kini.urut.push(bt[1].trim()); continue; }
      if (bt && (RE_BS.test(bt[1]) || RE_JODOH.test(bt[1]))) { (kini.butir ||= []).push(bt[1].trim()); bagian = 'butir'; continue; }
    }
    for (const b of pecahOpsi(b0)) {
      const o = RE_OPSI.exec(b), n = RE_NOMOR.exec(b), k = RE_KUNCI.exec(b), p = RE_BAHAS.exec(b);
      if (kini && k) { kini.kunciTeks = k[1].trim(); bagian = ''; continue; }
      if (kini && p) { kini.bahas = p[1].trim(); bagian = 'bahas'; continue; }
      if (kini && o && HURUF.indexOf(o[2].toUpperCase()) === kini.opsi.length) {
        let t = o[3].trim(), tanda = !!o[1]; if (/(?:\(benar\)|[✓✔*])$/i.test(t)) { t = t.replace(/\s*(?:\(benar\)|[✓✔*])$/i, '').trim(); tanda = true; }
        if (tanda) kini.tanda.push(kini.opsi.length);
        kini.opsi.push(t); bagian = 'opsi'; continue;
      }
      if (n && n[2]) { kini = { no: n[1], teks: n[2].trim(), opsi: [], tanda: [], bahas: '', kunciTeks: '' }; soal.push(kini); bagian = 'teks'; continue; }
      if (!kini) continue;
      if (bagian === 'bahas') kini.bahas += ' ' + b; else if (bagian === 'opsi') kini.opsi[kini.opsi.length - 1] += ' ' + b; else if (bagian === 'teks') kini.teks += '\n' + b;
    }
  }
  const masalah = [];
  const hasil = soal.map((s, i) => {
    const akhir = kunciAkhir[s.no]; if (!s.kunciTeks && akhir) s.kunciTeks = akhir.k; if (!s.bahas && akhir) s.bahas = akhir.b;
    const k = s.kunciTeks.replace(/^\(|\)$/g, '').trim(), o = { id: idBaru(), tipe: 'pg', teks: s.teks, opsi: s.opsi, kunci: s.tanda.slice(), poin: 1, bahas: s.bahas, topik: '' };
    const bc = bacaan.filter((x) => i + 1 >= x.dari && i + 1 <= x.sampai).map((x) => x.isi.trim()).filter(Boolean).join('\n\n'); if (bc) o.bacaan = bc;
    if (s.urut?.length >= 2) return { ...o, tipe: 'urut', opsi: s.urut, kunci: s.urut.map((_, n) => n) };
    if (s.butir?.length >= 1) {
      const m = s.butir.map((x) => RE_BS.exec(x));
      if (m.every(Boolean)) { const kata = m.map((x) => x[2].toLowerCase()), label = kata.some((x) => /sesuai/.test(x)) ? 'ts' : kata.some((x) => /^(ya|tidak)$/.test(x)) ? 'yt' : 'bs'; return { ...o, tipe: 'bsp', label, opsi: m.map((x) => x[1].trim()), kunci: kata.map((x) => (/^(benar|b|ya|sesuai)$/.test(x) ? 1 : 0)) }; }
      const p = s.butir.map((x) => RE_JODOH.exec(x)); if (p.every(Boolean) && p.length >= 2) return { ...o, tipe: 'jodoh', opsi: p.map((x) => x[1].trim()), pasangan: [...p.map((x) => x[2].trim()), ...(s.pengecoh || [])], kunci: p.map((_, n) => n) };
    }
    if (s.opsi.length >= 2) {
      const awal = /^([A-F](?:\s*(?:,|dan|&|;)\s*[A-F])*)(?:\s*[.):-].*)?$/i.exec(k);
      if (awal) o.kunci = awal[1].toUpperCase().match(/\b[A-F]\b/g).map((h) => HURUF.indexOf(h)).filter((x) => x < s.opsi.length);
      else if (k) { const x = s.opsi.findIndex((y) => samakan(y) === samakan(k)); if (x >= 0) o.kunci = [x]; }
      if (o.kunci.length > 1) o.tipe = 'pgk';
    } else if (/^(benar|salah|true|false)\.?$/i.test(k)) { o.opsi = ['Benar', 'Salah']; o.kunci = [/^(benar|true)/i.test(k) ? 0 : 1]; }
    else { o.tipe = 'isian'; delete o.opsi; o.kunci = k ? k.split(/\s+\/\s+|\s*[;|]\s*/).filter(Boolean) : []; }
    if (!o.kunci.length) masalah.push({ no: i + 1, pesan: 'kuncinya tidak terbaca, pilih sendiri' });
    return o;
  });
  return { soal: hasil, masalah };
}

const CONTOH_AI = {
  pg: 'Pertanyaan pilihan ganda\nA. pilihan\nB. pilihan\nC. pilihan\nD. pilihan\nKunci: B\nPembahasan: alasan singkat',
  pgk: 'Pertanyaan dengan lebih dari satu jawaban benar\nA. pilihan\nB. pilihan\nC. pilihan\nD. pilihan\nKunci: A, C\nPembahasan: alasan singkat',
  bsp: 'Tentukan benar atau salah setiap pernyataan.\n- pernyataan pertama = Benar\n- pernyataan kedua = Salah\n- pernyataan ketiga = Benar\nPembahasan: alasan singkat',
  jodoh: 'Jodohkan bagian kiri dengan kanan.\n- bagian kiri = pasangannya\n- bagian kiri = pasangannya\n- bagian kiri = pasangannya\nPengecoh: pasangan yang tidak dipakai\nPembahasan: alasan singkat',
  urut: 'Urutkan langkah berikut.\nUrutan benar:\n- langkah pertama\n- langkah kedua\n- langkah ketiga\nPembahasan: alasan singkat',
  isian: 'Pertanyaan isian singkat\nKunci: jawaban / ejaan lain yang juga diterima\nPembahasan: alasan singkat',
};
const RAGAM_AI = { pg: 'pilihan ganda dengan 4 pilihan (A sampai D) dan tepat satu jawaban benar', pgk: 'pilihan ganda dengan lebih dari satu jawaban benar', bsp: 'beberapa pernyataan yang masing-masing benar atau salah', jodoh: 'menjodohkan dua kolom', urut: 'mengurutkan langkah atau kejadian', isian: 'isian singkat yang jawabannya satu atau dua kata' };
/** tipe: satu kode atau daftar kode jenis soal. */
export function perintahAI({ mapel, kelas, topik, jumlah, tipe, tingkat, bahan, bacaan }) {
  const j = (Array.isArray(tipe) ? tipe : tipe === 'campur' ? ['pg', 'pgk', 'bsp', 'isian'] : [tipe]).filter((x) => CONTOH_AI[x]), dipakai = j.length ? j : ['pg'];
  return `Buatkan ${jumlah} soal ${mapel} untuk siswa ${kelas} di Indonesia tentang: ${topik}.
Jenis soal: ${dipakai.map((x) => RAGAM_AI[x]).join('; ')}.
Tingkat kesulitan: ${tingkat || 'sedang'}.
Gunakan Bahasa Indonesia yang sederhana. Pengecoh harus masuk akal, letak jawaban benar disebar, dan jangan memakai pilihan "semua benar". Jangan membuat soal yang membutuhkan gambar.
${bahan ? 'Gunakan HANYA bahan berikut sebagai sumber:\n"""\n' + bahan + '\n"""\n' : ''}
Tulis persis dengan format ini, tanpa pembuka dan penutup. Pecahan ditulis {3/4}.

${bacaan ? 'Bacaan untuk soal 1-3:\nisi bacaan\nAkhir bacaan\n\n' : ''}${dipakai.map((x, i) => i + 1 + '. ' + CONTOH_AI[x]).join('\n\n')}`;
}
