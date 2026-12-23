// Aturan soal: dipakai server (menyimpan, memeriksa) dan halaman guru (membaca teks tempelan). Tanpa pustaka.
export class Galat extends Error { constructor(pesan, kode) { super(pesan); this.kode = kode || 'GALAT'; } }
export const HURUF = 'ABCDEF';
const rapi = (s, maks) => String(s ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, maks);
export const bulat = (x, d = 0) => Math.round(x * 10 ** d + 1e-9) / 10 ** d;

/** Merapikan satu soal dan menolak yang tidak bisa diperiksa otomatis. */
export function normSoal(s, no) {
  const di = 'Soal nomor ' + no + ': ', o = { id: /^[a-z0-9]{4,24}$/.test(s?.id) ? s.id : null, tipe: s?.tipe, teks: rapi(s?.teks, 2000) };
  if (!o.id) throw new Galat(di + 'kode soal tidak valid.');
  if (!o.teks) throw new Galat(di + 'pertanyaannya masih kosong.');
  if (s.tipe === 'pg' || s.tipe === 'pgk') {
    o.opsi = (Array.isArray(s.opsi) ? s.opsi : []).map((x) => rapi(x, 500));
    if (o.opsi.length < 2 || o.opsi.length > 6) throw new Galat(di + 'pilihannya harus 2 sampai 6.');
    if (o.opsi.some((x) => !x)) throw new Galat(di + 'ada pilihan yang masih kosong.');
    if (new Set(o.opsi.map((x) => x.toLowerCase())).size < o.opsi.length && new Set(o.opsi).size < o.opsi.length) throw new Galat(di + 'ada dua pilihan yang sama.');
    o.kunci = [...new Set((Array.isArray(s.kunci) ? s.kunci : []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < o.opsi.length).sort((a, b) => a - b);
    if (!o.kunci.length) throw new Galat(di + 'kunci jawabannya belum dipilih.');
    if (s.tipe === 'pg' && o.kunci.length > 1) throw new Galat(di + 'pilihan ganda biasa hanya punya satu kunci.');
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

const samakan = (x) => {
  let t = String(x ?? '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s*\+\s*/g, '+').replace(/\s+/g, ' ').trim().replace(/[.!]+$/, '').trim();
  if (/^-?\d+,\d+$/.test(t)) t = t.replace(',', '.');
  return t;
};
export function jawabanBenar(soal, j) {
  if (soal.tipe === 'isian') return j !== undefined && samakan(j) !== '' && soal.kunci.some((k) => samakan(k) === samakan(j));
  const pilih = (Array.isArray(j) ? j : j === undefined || j === null || j === '' ? [] : [j]).map(Number).sort((a, b) => a - b);
  return pilih.length === soal.kunci.length && pilih.every((x, i) => x === soal.kunci[i]);
}
export function periksa(daftar, jawaban) {
  let poin = 0, maks = 0, benar = 0; const rinci = {};
  for (const s of daftar) { const b = jawabanBenar(s, jawaban[s.id]); rinci[s.id] = b; maks += s.poin; if (b) { poin += s.poin; benar++; } }
  return { benar, jumlah: daftar.length, poin: bulat(poin, 2), maks: bulat(maks, 2), rinci, nilai: maks ? bulat((100 * poin) / maks, 2) : 0 };
}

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
/** Rubrik S2/S6: teknik (guru) + kecepatan + akurasi + kemajuan, total / 16 x 100. */
export function nilaiKetik(h, rubrik, penilaian) {
  const awal = penilaian.awal, s = { kecepatan: skor(h.kpm, rubrik.kpm), akurasi: skor(h.akurasi, rubrik.akurasi),
    kemajuan: awal === undefined || awal === null ? null : skor(h.kpm - awal, rubrik.naik), teknik: penilaian.teknik || null };
  const semua = Object.values(s);
  return { skor: s, nilai: semua.some((x) => x === null) ? null : bulat((semua.reduce((x, y) => x + y, 0) / 16) * 100, 2) };
}

// ---------- isi tes ----------
export function normTes(t) {
  const judul = rapi(t?.judul, 120); if (!judul) throw new Galat('Judul tes masih kosong.');
  const jenis = t.jenis === 'ketik' ? 'ketik' : 'soal', isi = { judul, jenis, petunjuk: rapi(t.isi?.petunjuk, 1000) };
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
  if (isi.ambil && new Set(isi.soal.map((s) => s.poin)).size > 1) throw new Galat('Kalau tiap siswa mendapat soal acak berbeda, poin semua soal harus sama.');
  return { judul, jenis, isi };
}

// ---------- membaca soal dari teks tempelan (hasil AI, Word, Google Docs) ----------
const RE_NOMOR = /^(?:soal\s*)?(\d{1,3})\s*[.)\t:|]\s*(.*)$/i, RE_OPSI = /^([*✓✔]?)\s*\(?([A-Fa-f])\s*[.)]\s+(.+)$/;
const RE_KUNCI = /^(?:kunci(?:\s*jawaban)?|jawaban(?:\s*(?:yang\s*)?benar)?|answer|key)\s*[:=]\s*(.+)$/i;
const RE_BAHAS = /^(?:pembahasan|penjelasan|alasan|explanation)\s*[:=]\s*(.*)$/i;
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
    .map((b) => b.replace(/\*\*|__(?=\S)|(?<=\S)__|`/g, '').replace(/^\s*(?:#+|>)\s*/, '').replace(/^\s*[-•]\s+(?=[*✓✔(]?\s*[A-Fa-f][.)]\s)/, '').replace(/^\|\s*/, '').replace(/\s*\|\s*$/, '').trim());
  const soal = [], kunciAkhir = {}; let kini = null, mode = 'soal', bagian = '';
  for (const b0 of baris) {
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

export function perintahAI({ mapel, kelas, topik, jumlah, tipe, tingkat, bahan }) {
  const ragam = { pg: 'pilihan ganda dengan 4 pilihan (A sampai D) dan tepat satu jawaban benar', bs: 'pernyataan Benar/Salah', isian: 'isian singkat yang jawabannya satu atau dua kata',
    campur: 'campuran: sebagian besar pilihan ganda (A sampai D, satu jawaban benar), sisanya Benar/Salah dan isian singkat' }[tipe] || '';
  return `Buatkan ${jumlah} soal ${mapel} untuk siswa ${kelas} di Indonesia tentang: ${topik}.
Jenis soal: ${ragam}.
Tingkat kesulitan: ${tingkat}.
Gunakan Bahasa Indonesia yang sederhana. Pengecoh harus masuk akal, letak jawaban benar disebar, dan jangan memakai pilihan "semua benar".
${bahan ? 'Gunakan HANYA bahan berikut sebagai sumber:\n"""\n' + bahan + '\n"""\n' : ''}
Tulis persis dengan format ini, tanpa pembuka dan penutup:

1. Pertanyaan pilihan ganda
A. pilihan
B. pilihan
C. pilihan
D. pilihan
Kunci: B
Pembahasan: alasan singkat

2. Pernyataan benar/salah
Kunci: Benar
Pembahasan: alasan singkat

3. Pertanyaan isian singkat
Kunci: jawaban / ejaan lain yang juga diterima
Pembahasan: alasan singkat`;
}
