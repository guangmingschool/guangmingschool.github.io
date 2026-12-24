// Analisis jawaban siswa untuk guru: apa yang perlu diulang di kelas, siapa yang perlu dibantu, dan peta kelas.
// Bagian atas hanya hitungan (tanpa halaman, diuji sendiri). Datanya dari 'g.hasil.analisis' di server, dengan hak lihat yang sama seperti Hasil Kuis.
import { e, angka, dialog, namaKelas, kodeTeks } from './alat.js?v=1.57.0b';
import { tinjau, capHasil, polos, setara, kunciPilihan, kayaPendek } from './tampil-soal.js?v=1.57.0b';
import { LABEL_BS, samakan } from './soal.js?v=1.57.0b';
import { bagiMateri } from './materi-tka.js?v=1.57.0b';
import { buatLembar, muatPdf, layarCetak, hurufCetak } from './cetak.js?v=1.57.0b';
const H = 'ABCDEFGHIJKLMN', kunciTeks = (t) => String(t ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
/** KKM semua mapel. Siswa di bawah nilai ini masuk daftar "perlu dibantu". */
export const BATAS_NILAI = 75;
/** Kurang dari separuh yang benar: ditandai perlu diulang (kelas) atau belum dikuasai (siswa). */
const lemah = (benar, dari) => dari > 0 && benar * 2 < dari;
const huruf = (q, k) => H[q.opsi.findIndex((o) => o.k === k)] || '?';

/** Sebaran jawaban satu soal: [{ label, teks, g, kunci, siswa }]. bsp dan jodoh: satu baris per pernyataan, isinya siswa yang keliru di baris itu. */
export function sebaran(q, siswa) {
  const isi = siswa.filter((s) => s.hasil[q.id] && s.hasil[q.id] !== 'k');
  if (q.tipe === 'pg' || q.tipe === 'pgk') {
    const kunci = kunciPilihan(q), out = [];
    for (const o of q.opsi) {   // dua pilihan yang isinya sama dihitung satu
      const siapa = isi.filter((s) => (s.jawab[q.id] || []).includes(o.k)), k = out.find((x) => setara(x.o, o)); if (k) { k.label += ' / ' + huruf(q, o.k); k.siswa = [...new Set([...k.siswa, ...siapa])]; } else out.push({ o, label: huruf(q, o.k), teks: o.t, g: o.g, kunci: kunci.includes(o.k), siswa: siapa });
    }
    return out;
  }
  if (q.tipe === 'isian') {
    const m = new Map(); for (const s of isi) { const t = String(s.jawab[q.id] ?? '').trim(), k = kunciTeks(t); if (!m.has(k)) m.set(k, { label: '', teks: t, kunci: s.hasil[q.id] === 'b', siswa: [] }); m.get(k).siswa.push(s); }
    return [...m.values()].sort((a, b) => b.kunci - a.kunci || b.siswa.length - a.siswa.length);
  }
  if (q.tipe === 'urut') return [{ label: '', teks: 'Urutannya benar semua', kunci: true, siswa: isi.filter((s) => s.hasil[q.id] === 'b') }, { label: '', teks: 'Urutannya belum benar', kunci: false, siswa: isi.filter((s) => s.hasil[q.id] !== 'b') }];
  const cocok = (j, i) => j?.[i] === q.kunci[i] || (q.tipe === 'jodoh' && Number.isInteger(j?.[i]) && samakan(q.pasangan[j[i]]?.t) === samakan(q.pasangan[q.kunci[i]].t) && (q.pasangan[j[i]]?.g || '') === (q.pasangan[q.kunci[i]].g || ''));   // aturan yang sama dengan penilaian di server
  return q.opsi.map((o, i) => ({ label: String(i + 1), teks: o.t, g: o.g, baris: true, kunci: false, siswa: isi.filter((s) => !cocok(s.jawab[q.id], i)) }));
}
const pendek = (t, n = 40) => { t = polos(t); return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t; };
/** Pilihan disebut dengan isinya juga, karena hurufnya bisa diacak di layar siswa. */
const sebut = (x) => x.label + (x.teks ? ` ("${pendek(x.teks)}")` : '');
/** Kesalahan yang paling banyak dibuat, dalam kata biasa. Hanya disebut kalau dilakukan paling sedikit 2 siswa dan tidak ada yang menyamainya. */
function terbanyak(q, daftar, salah, menjawab) {
  let d = daftar.filter((x) => !x.kunci).map((x) => ({ x, n: x.siswa.length, apa: q.tipe === 'isian' ? `menulis "${pendek(x.teks, 30)}"` : (q.tipe === 'pgk' ? 'ikut memilih ' : 'memilih ') + sebut(x) }));
  if (q.tipe === 'pgk') d = d.concat(daftar.filter((x) => x.kunci).map((x) => ({ x, n: menjawab - x.siswa.length, apa: 'tidak memilih ' + sebut(x) })));   // jawaban benar yang terlewat
  d.sort((a, b) => b.n - a.n); const { x, n, apa } = d[0] || {};
  if (!(n >= 2) || d[1]?.n === n || q.tipe === 'urut') return ''; if (x.baris) return `paling sering keliru di ${q.tipe === 'jodoh' ? 'baris' : 'pernyataan'} ${x.label}`;
  return n * 2 > salah ? 'kebanyakan ' + apa : `paling banyak ${apa} (${n} siswa)`;
}
/** Jawaban yang sama ditulis sama, untuk membandingkan antarsiswa. */
const cap = (q, j) => (q.tipe === 'isian' ? kunciTeks(j) : q.tipe === 'pg' || q.tipe === 'pgk' ? [...new Set((j || []).map((k) => q.opsi.findIndex((o) => setara(o, q.opsi.find((x) => x.k === k)))))].sort().join() : JSON.stringify(j));
/** Mungkin kuncinya keliru. Sengaja hati-hati, karena tuduhan yang salah membuat guru mengubah kunci yang benar:
 *  paling sedikit 10 siswa; satu jawaban salah dipilih lebih banyak siswa daripada kuncinya; dan siswa yang hasilnya paling baik di soal LAIN
 *  kebanyakan (lebih dari 60%, paling sedikit 4) memberi jawaban itu, serta tidak lebih sering benar daripada siswa lainnya. */
function cekKunci(q, siswa) {
  const d = siswa.filter((s) => s.hasil[q.id]).map((s) => { const x = Object.entries(s.hasil).filter(([k]) => k !== q.id); return { s, lain: x.length, r: x.length ? x.filter(([, v]) => v === 'b').length / x.length : 0, b: s.hasil[q.id] === 'b' }; }).filter((x) => x.lain >= 4).sort((a, b) => b.r - a.r);
  if (d.length < 10) return null; const kelompok = {}; for (const x of d) if (!x.b && x.s.hasil[q.id] !== 'k') (kelompok[cap(q, x.s.jawab[q.id])] ||= []).push(x);
  const sama = Object.values(kelompok).sort((a, b) => b.length - a.length)[0]; if (!sama || sama.length <= d.filter((x) => x.b).length) return null;
  const batas = d[Math.max(4, Math.ceil(d.length / 3)) - 1].r, atas = d.filter((x) => x.r >= batas), bawah = d.filter((x) => x.r < batas), pilih = sama.filter((x) => x.r >= batas); if (batas < 0.6) return null;
  const bagian = (a) => a.filter((x) => x.b).length / a.length; if (pilih.length < 4 || pilih.length <= atas.length * 0.6 || (bawah.length && bagian(atas) > bagian(bawah))) return null;
  const j = pilih[0].s.jawab[q.id], nama = (d2) => d2.map((k) => huruf(q, k)).sort().join(', '), teks = q.tipe === 'pg' || q.tipe === 'pgk' ? `menjawab ${nama(j)}, sedangkan kuncinya ${nama(kunciPilihan(q))}` : q.tipe === 'isian' ? `menulis "${String(j).trim()}", sedangkan kuncinya "${q.kunci.join('" atau "')}"` : 'memberi jawaban yang sama, tetapi berbeda dari kunci';
  return `${pilih.length} dari ${atas.length} siswa yang hasilnya paling baik ${teks}.`;
}
/** Semua hitungan untuk halaman Analisis. a = jawaban server. Benar sebagian dihitung sesuai bagiannya, sama seperti nilainya. */
export function hitungAnalisis(a) {
  const siswa = a.siswa.filter((s) => s.hasil), bobot = (s, id) => (s.hasil[id] === 'b' ? 1 : s.hasil[id] === 'p' ? s.bagian?.[id] || 0 : 0), bagi = bagiMateri(a.soal, a.mapel_id);
  const soal = a.soal.map((q, i) => {
    const kena = siswa.filter((s) => s.hasil[q.id]), n = (k) => kena.filter((s) => s.hasil[q.id] === k).length, dapat = kena.length, benar = n('b'), belum = dapat - benar, kosong = n('k'), sebagian = n('p'), daftar = sebaran(q, siswa), no = i + 1, x = { no, dapat };
    const umum = terbanyak(q, daftar, belum - kosong, dapat - kosong), siapa = benar ? `${belum} dari ${dapat} siswa` : dapat > 1 ? `Semua (${dapat}) siswa` : 'Satu-satunya siswa yang mendapat soal ini', semua = dapat < siswa.length ? `Semua siswa yang mendapat soal ${no} (${dapat}) benar` : `Semua siswa benar di soal ${no}`;
    const t = !dapat ? `Soal ${no} tidak didapat siapa pun` : !belum ? semua : `${siapa} ${sebagian === belum ? 'baru benar sebagian' : 'belum benar'} di soal ${no}${umum ? ', ' + umum : ''}`, ket = belum ? [sebagian && sebagian < belum ? `${sebagian} di antaranya benar sebagian` : '', kosong ? `${kosong} tidak menjawab` : ''].filter(Boolean) : [];
    return { ...x, q, benar, belum, kosong, sebagian, bobot: kena.reduce((m, s) => m + bobot(s, q.id), 0), daftar, teks: t + '.' + (ket.length ? ' ' + ket.join(', ')[0].toUpperCase() + ket.join(', ').slice(1) + '.' : ''), cek: cekKunci(q, siswa), ...bagi[i] };
  });
  const m = new Map(); for (const s of soal) { const k = kunciTeks(s.kelompok); if (!m.has(k)) m.set(k, { nama: s.kelompok, soal: [], benar: 0, sebagian: 0, dapat: 0, bobot: 0 }); const x = m.get(k); x.soal.push(s); for (const n of ['benar', 'sebagian', 'dapat', 'bobot']) x[n] += s[n]; }
  const terbagi = m.size > 1, satu = !terbagi && soal[0]?.kelompok ? soal[0].kelompok : '';
  const materi = terbagi ? [...m.values()].map((x) => ({ ...x, nama: x.nama || 'Belum diberi materi', tanpa: !x.nama, ulang: !!x.nama && lemah(x.bobot, x.dapat), soal: x.soal.slice().sort(sulitDulu) })).sort((x, y) => x.tanpa - y.tanpa || sulitDulu(x, y)) : null;
  const orang = siswa.map((s) => {
    const salah = soal.filter((x) => s.hasil[x.q.id] && s.hasil[x.q.id] !== 'b'), lm = [];
    // satu soal terlalu sedikit untuk menyimpulkan satu materi: materi disebut belum dikuasai kalau siswa mendapat paling sedikit 2 soalnya
    for (const x of materi || []) { const d = x.soal.filter((y) => s.hasil[y.q.id]), b = d.reduce((n, y) => n + bobot(s, y.q.id), 0); if (!x.tanpa && d.length > 1 && lemah(b, d.length)) lm.push({ x, kurang: d.length - b }); }
    lm.sort((p, q) => q.kurang - p.kurang || q.x.bobot / q.x.dapat - p.x.bobot / p.x.dapat); const sudah = new Set(lm.flatMap((y) => y.x.soal.map((z) => z.no)));
    return { ...s, belum: salah.map((x) => x.no), lemah: lm.map((y) => y.x.nama), sisa: salah.filter((x) => !sudah.has(x.no)).map((x) => ({ no: x.no, topik: terbagi ? x.topik : '' })), bantu: s.nilai !== null && s.nilai < BATAS_NILAI };
  }).sort((x, y) => x.nilai - y.nilai || x.nama.localeCompare(y.nama, 'id'));
  return { soal, materi, satu, orang, bantu: orang.filter((s) => s.bantu), cukup: orang.filter((s) => !s.bantu), mengerjakan: a.siswa.filter((s) => !s.hasil && s.mengerjakan), belumMasuk: a.siswa.filter((s) => !s.hasil && !s.mengerjakan) };
}
const sulitDulu = (x, y) => (x.dapat ? x.bobot / x.dapat : 2) - (y.dapat ? y.bobot / y.dapat : 2) || y.dapat - x.dapat || (x.no || 0) - (y.no || 0);
/** Materi kecil di dalam kelompok besar. Kosong kalau soalnya tidak dikelompokkan, supaya nama yang sama tidak ditulis dua kali. */
const materiKecil = (s) => (s.topik && kunciTeks(s.topik) !== kunciTeks(s.kelompok) ? s.topik : '');
const materiLengkap = (s) => (materiKecil(s) ? `${s.kelompok}: ${s.topik}` : s.topik);
const beberapa = (d, n, lain) => (d.length > n + 1 ? d.slice(0, n).join(', ') + `, dan ${d.length - n} ${lain} lain` : d.join(', '));
export const kalimatSiswa = (s, n = 4) => [s.lemah.length ? 'Belum dikuasai: ' + beberapa(s.lemah, n, 'materi') + '.' : '', s.sisa.length ? 'Belum benar: ' + beberapa(s.sisa.map((x) => (x.topik ? `${x.topik} (soal ${x.no})` : 'soal ' + x.no)), s.sisa.some((x) => x.topik) ? n : 12, 'soal') + '.' : ''].filter(Boolean).join(' ') || 'Semua soal benar.';
const kalimatMateri = (m) => `${m.dapat - m.benar} dari ${m.dapat} jawaban belum benar${m.sebagian ? `, ${m.sebagian} di antaranya benar sebagian` : ''}`;
const cuplikan = (q) => polos(q.teks.split('\n').filter((l) => !/^\s*\|?.*\|.*$/.test(l)).join(' ') || q.teks);
const ketNomor = (a) => (a.acak || a.acakOpsi ? `${a.acak && a.acakOpsi ? 'Nomor soal dan huruf pilihan' : a.acak ? 'Nomor soal' : 'Huruf pilihan'} mengikuti Buat Soal. Di layar siswa urutannya diacak, jadi bisa berbeda.` : '');

/** Ringkasan untuk dicetak: yang perlu diulang dan siswa yang perlu dibantu. */
export function lembarAnalisis(jsPDF, { judul, kelas, mapel, tanggal, h, ket = '' }) {
  const L = buatLembar(jsPDF), x0 = 45, lebar = 505, bawah = 800; let y = 52, mandarin = false; const c = (t) => hurufCetak(polos(t).replace(/[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]+/g, () => { mandarin = true; return ' (Mandarin) '; }));
  const tulis = (t, uk, o = {}) => { const kata = c(t).split(' '), w = lebar - (o.masuk || 0); let b = ''; const keluar = () => { if (!b) return; if (y > bawah) { L.tambah(); y = 52; } L.teks(b, x0 + (o.masuk || 0), y, uk, { ...o, muat: w }); y += uk * 1.35; b = ''; }; for (const k of kata) { const coba = b ? b + ' ' + k : k; if (b && L.lebar(coba, uk, o.tebal) > w) { keluar(); b = k; } else b = coba; } keluar(); };
  const bab = (t) => { y += 8; if (y > bawah - 40) { L.tambah(); y = 52; } tulis(t, 12.5, { tebal: true }); L.garis(x0, y - 11, x0 + lebar, y - 11, { warna: '#999999' }); y += 5; };
  const satuSoal = (s) => { tulis(s.teks, 9.5, { masuk: 12 }); const t = [materiKecil(s) && s.topik + ':', pendek(cuplikan(s.q), 95)].filter(Boolean).join(' '); if (t) tulis(t, 8.5, { masuk: 22, warna: '#666666' }); };
  tulis('Analisis jawaban: ' + judul, 15, { tebal: true }); tulis([mapel, kelas, tanggal, h.orang.length + ' siswa' + (h.mengerjakan.length ? ` (${h.mengerjakan.length} lagi masih mengerjakan)` : '')].filter(Boolean).join(', '), 10, { warna: '#555555' }); if (ket) tulis(ket, 8.5, { warna: '#666666' });
  const cek = h.soal.filter((s) => s.cek); if (cek.length) { bab('Coba cek kuncinya dulu'); for (const s of cek) tulis(`Soal ${s.no}: ${s.cek}`, 10); }
  bab('Perlu diulang di kelas'); const ulang = (h.materi || []).filter((m) => m.ulang), lain = h.soal.filter((s) => lemah(s.bobot, s.dapat) && !ulang.some((m) => m.soal.includes(s))).sort(sulitDulu);
  for (const m of ulang) { tulis(`${m.nama}: ${kalimatMateri(m)}`, 10, { tebal: true }); for (const s of m.soal.filter((s) => s.belum)) satuSoal(s); y += 3; }
  if (lain.length) { if (ulang.length) tulis('Soal lain yang perlu dibahas', 10, { tebal: true }); lain.forEach(satuSoal); } if (!ulang.length && !lain.length) tulis('Tidak ada materi atau soal yang lebih dari separuhnya belum benar.', 10);
  bab(`Siswa yang perlu dibantu (nilai di bawah ${BATAS_NILAI})`); for (const s of h.bantu) { if (y > bawah - 26) { L.tambah(); y = 52; } tulis(`${s.nama}, nilai ${angka(s.nilai)}`, 10, { tebal: true }); tulis(kalimatSiswa(s, 6), 9.5, { masuk: 12 }); y += 2; } if (!h.bantu.length) tulis(`Semua siswa mendapat ${BATAS_NILAI} atau lebih.`, 10);
  if (h.belumMasuk.length) { bab('Belum mengerjakan'); tulis(h.belumMasuk.map((s) => s.nama).join(', ') + '.', 10); }
  if (mandarin) { y += 6; tulis('(Mandarin) = aksara Mandarin tidak ikut tercetak. Lihat di layar.', 8.5, { warna: '#666666' }); }
  return L.hal;
}

// ================= halaman =================
const CAP = { b: ['✓', 'benar'], p: ['½', 'benar sebagian'], s: ['✗', 'belum benar'], k: ['–', 'tidak dijawab'] };
export function pasangAnalisis({ akar, $, $$, isi, minta, GB, bersih, kini, mapelNama, kabarDekat, kembali, kabar }) {
  const batang = (m) => `<div class="batang isi2" aria-hidden="true">${[['baik', m.benar], ['agak', m.sebagian], ['buruk', m.dapat - m.benar - m.sebagian]].map(([k, n]) => (n ? `<i class="${k}" style="width:${(100 * n) / m.dapat}%"></i>` : '')).join('')}</div>`;
  return async function layarAnalisis(id, tab = 'ulang') {
    const saya = bersih(); isi().innerHTML = '<p class="redup">Memuat…</p>'; window.scrollTo?.(0, 0);
    const a = await minta('g.hasil.analisis', { id }); if (saya !== kini()) return; if (!a) return kembali(id); Object.assign(GB, a.gambar || {});
    const h = hitungAnalisis(a), urut = { siswa: 'rendah', soal: 'nomor' }, n = h.orang.length, soalNo = (no) => h.soal[no - 1];
    const barisSoal = (s) => `<button type="button" class="abaris" data-soal="${s.no}"><span class="grow">${e(s.teks)}${s.cek ? ' <span class="cap wrn">Coba cek kuncinya</span>' : ''}${materiKecil(s) ? `<span class="kecil blok akecil">${e(s.topik)}</span>` : ''}<span class="kecil redup duabaris">${e(cuplikan(s.q))}</span></span><span class="panah2" aria-hidden="true">›</span></button>`;
    const kartuMateri = (m) => `<div class="amateri"><div class="baris antara"><h3>${e(m.nama)}</h3>${m.ulang ? '<span class="cap err">Perlu diulang</span>' : ''}</div><p class="kecil redup">${kalimatMateri(m)}</p>${batang(m)}${m.soal.map(barisSoal).join('')}</div>`;
    const lipat = (judul, html) => (html ? `<details class="alipat"><summary>${judul}</summary><div class="tumpukan">${html}</div></details>` : '');
    const bagUlang = () => {
      const cek = h.soal.filter((s) => s.cek), atas = cek.length ? `<div class="pesan">${cek.map((s) => `<p><b>Soal ${s.no}, coba cek kuncinya.</b> ${e(s.cek)} Bisa jadi kuncinya sudah benar dan soalnya memang menjebak. <button type="button" class="taut" data-soal="${s.no}">Lihat soalnya</button></p>`).join('')}</div>` : '';
      if (h.materi) { const u = h.materi.filter((m) => m.ulang), c = h.materi.filter((m) => !m.ulang), x = c.flatMap((m) => m.soal).filter((s) => lemah(s.bobot, s.dapat)).sort(sulitDulu), tambahan = x.length ? `<div class="amateri"><div class="baris antara"><h3>${u.length ? 'Soal lain yang perlu dibahas' : 'Soal yang perlu dibahas'}</h3></div><p class="kecil redup">Soal di materi lain yang belum benar di lebih dari separuh siswa.</p>${x.map(barisSoal).join('')}</div>` : ''; return atas + (u.length ? `<p>${u.length} materi dengan lebih dari separuh jawaban belum benar. Ketuk soalnya untuk melihat jawaban siswa.</p>${u.map(kartuMateri).join('')}${tambahan}${lipat(`Materi lain (${c.length})`, c.map(kartuMateri).join(''))}` : `<p class="pesan baik">Tidak ada materi yang lebih dari separuh jawabannya belum benar.</p>${tambahan}${c.map(kartuMateri).join('')}`); }
      const d = h.soal.filter((s) => s.belum).sort(sulitDulu), u = d.filter((s) => lemah(s.bobot, s.dapat)), c = d.filter((s) => !u.includes(s)), daftar = (l) => (l.length ? `<div class="amateri">${l.map(barisSoal).join('')}</div>` : '');
      return `${atas}${a.soal.length < 2 ? '' : h.satu ? `<p class="kecil redup">Semua soal di kuis ini materinya ${e(h.satu)}, jadi urutannya per soal.</p>` : '<p class="kecil redup">Soal di kuis ini belum dibagi per materi, jadi urutannya per soal. Untuk kuis berikutnya, isi materinya di Buat Soal lewat tombol <b>Materi tiap soal</b>.</p>'}${u.length ? `<p>${u.length} soal belum benar di lebih dari separuh siswa. Ketuk soalnya untuk melihat jawaban siswa.</p>${daftar(u)}${lipat(`Soal lain yang masih ada salahnya (${c.length})`, daftar(c))}` : `<p class="pesan baik">${d.length ? 'Tidak ada soal yang lebih dari separuh siswanya belum benar.' : 'Semua siswa benar di semua soal.'}</p>${daftar(c)}`}`;
    };
    const dipilih = new Set(), lalu = (s) => (s.lalu?.length ? ` <span class="kecil redup">sebelumnya ${s.lalu.map(angka).join(', ')}</span>` : '');
    const tandaUlang = (s) => (s.mengulang ? '<span class="cap wrn">Sedang mengulang</span>' : s.bolehUlang ? '<span class="cap ok">Sudah boleh mengulang</span>' : '');
    /** Baris siswa di bawah 75, dengan kotak untuk memilih yang boleh mengulang. Tidak ada yang tercentang sebelum guru memilih. */
    const barisBantu = (s) => `<div class="aulang">${tandaUlang(s) || s.takada ? '<span></span>' : `<label><input type="checkbox" data-pilih="${e(s.id)}" ${dipilih.has(s.id) ? 'checked' : ''} aria-label="Pilih ${e(s.nama)} untuk mengulang"></label>`}${barisOrang(s)}</div>`;
    const bisa = a.lampau ? [] : h.bantu.filter((s) => !tandaUlang(s) && !s.takada);
    const kakiUlang = () => (bisa.length ? `<div class="baris aulangkaki"><button type="button" class="tb utama" data-izinulang ${dipilih.size ? '' : 'disabled'}>Izinkan mengulang${dipilih.size ? ` (${dipilih.size})` : ''}</button><button type="button" class="tb" data-semuaulang>${dipilih.size === bisa.length ? 'Lepas semua' : 'Centang semua'}</button></div>` : '');
    const barisOrang = (s) => `<button type="button" class="abaris" data-orang="${e(s.id)}"><span class="grow"><b>${e(s.nama)}</b><span class="kecil redup blok">${e(kalimatSiswa(s))}</span>${tandaUlang(s)}${lalu(s)}</span><b class="anilai">${angka(s.nilai)}</b><span class="panah2" aria-hidden="true">›</span></button>`;
    const bagBantu = () => `${h.bantu.length ? `<p>${h.bantu.length} siswa nilainya di bawah ${BATAS_NILAI}. Ketuk namanya untuk melihat jawabannya satu per satu.${bisa.length ? ' Centang yang boleh mengulang, lalu tekan Izinkan mengulang. Yang tidak dicentang tetap seperti sekarang.' : ''}</p><div class="amateri">${h.bantu.map(barisBantu).join('')}</div><div id="kakiulang">${kakiUlang()}</div>` : `<p class="pesan baik">Semua siswa mendapat ${BATAS_NILAI} atau lebih.</p>`}${h.cukup.length ? (h.bantu.length ? lipat(`Siswa lain, nilai ${BATAS_NILAI} atau lebih (${h.cukup.length})`, `<div class="amateri">${h.cukup.map(barisOrang).join('')}</div>`) : `<div class="amateri">${h.cukup.map(barisOrang).join('')}</div>`) : ''}${h.belumMasuk.length ? `<p class="kecil redup"><b>Belum mengerjakan (${h.belumMasuk.length}):</b> ${e(h.belumMasuk.map((s) => s.nama).join(', '))}.</p>` : ''}`;
    const bagPeta = () => {
      const o = h.orang.slice(), s = h.soal.slice(); if (urut.siswa === 'tinggi') o.reverse(); if (urut.siswa === 'nama') o.sort((x, y) => x.nama.localeCompare(y.nama, 'id')); if (urut.soal === 'sulit') s.sort(sulitDulu);
      const pil = (nama, label, d) => `<label class="f" for="u${nama}">${label}<select id="u${nama}" data-urut="${nama}">${d.map(([v, t]) => `<option value="${v}" ${urut[nama] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
      return `<div class="dua">${pil('siswa', 'Urutan siswa', [['rendah', 'Nilai terendah dulu'], ['tinggi', 'Nilai tertinggi dulu'], ['nama', 'Nama']])}${pil('soal', 'Urutan soal', [['nomor', 'Nomor soal'], ['sulit', 'Paling banyak belum benar dulu']])}</div>
        <p class="kecil apeta-ket">${Object.entries(CAP).map(([k, [t, l]]) => `<span><i class="sel ${k}">${t}</i> ${l}</span>`).join('')}</p>
        <div class="gulir"><table class="apeta"><thead><tr><th scope="col">Siswa</th><th scope="col" class="angka">Nilai</th>${s.map((x) => `<th scope="col"><button type="button" data-soal="${x.no}" aria-label="Soal ${x.no}">${x.no}</button></th>`).join('')}</tr></thead><tbody>${o.map((x) => `<tr><th scope="row"><button type="button" data-orang="${e(x.id)}">${e(x.nama)}</button></th><td class="angka">${angka(x.nilai)}</td>${s.map((y) => { const k = x.hasil[y.q.id]; return k ? `<td data-sel="${e(x.id)}|${y.no}"><i class="sel ${k}" title="${e(x.nama)}, soal ${y.no}: ${CAP[k][1]}">${CAP[k][0]}<span class="sr"> ${CAP[k][1]}</span></i></td>` : '<td><span class="sr">tidak mendapat soal ini</span></td>'; }).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Jumlah benar</th><td></td>${s.map((x) => `<td>${x.benar}</td>`).join('')}</tr></tfoot></table></div><p class="kecil redup">Ketuk nama, nomor soal, atau tandanya untuk melihat rinciannya. Geser ke samping untuk soal berikutnya.</p>`;
    };
    const BAG = [['ulang', 'Perlu diulang di kelas', bagUlang], ['bantu', 'Siswa yang perlu dibantu', bagBantu], ['peta', 'Peta kelas', bagPeta]];
    const pilih = (t) => { tab = t; $$('[data-tabanalisis]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tabanalisis === t)); $('#abagian').innerHTML = BAG.find((x) => x[0] === t)[2](); };
    isi().innerHTML = `<div class="baris antara"><h1>Analisis jawaban</h1>${n ? '<button class="tb" data-cetakanalisis>Cetak ringkasan</button>' : ''}</div><p><b>${e(a.judul)}</b><br><span class="redup">${e(mapelNama(a.mapel_id))} · ${e(namaKelas(a.kelas))} · dihitung dari ${n} siswa yang sudah mengumpulkan${h.mengerjakan.length ? `, ${h.mengerjakan.length} masih mengerjakan` : ''}</span></p>
      ${n ? `<div class="cip" role="group" aria-label="Bagian analisis">${BAG.map(([k, t]) => `<button data-tabanalisis="${k}">${t}${k === 'bantu' && h.bantu.length ? ` (${h.bantu.length})` : ''}</button>`).join('')}</div><div id="abagian" class="tumpukan"></div>${ketNomor(a) ? `<p class="kecil redup">${ketNomor(a)}</p>` : ''}` : '<div class="kartu"><p>Belum ada siswa yang mengumpulkan, jadi belum ada yang bisa dianalisis.</p></div>'}
      <button class="tb halus" data-kembali style="justify-self:start">Kembali ke hasil kuis</button>`; if (n) pilih(tab);
    const nama = (d) => (d.length ? `<div class="anama">${d.map((s) => `<button type="button" data-orang="${e(s.id)}">${e(s.nama)}</button>`).join('')}</div>` : '');
    function lihatSoal(no) {
      const s = soalNo(no), q = s.q, sr = s.daftar, belum = h.orang.filter((x) => x.hasil[q.id] && x.hasil[q.id] !== 'b'), L = LABEL_BS[q.label] || LABEL_BS.bs, isiTeks = (x) => (x.teks ? kayaPendek(x.teks) : x.g ? 'gambar' : '');
      const d = dialog(akar, `<div class="baris antara"><h2>Soal ${no}${s.topik ? ` <span class="redup kecil">${e(materiLengkap(s))}</span>` : ''}</h2><button class="tb" data-batal>Tutup</button></div><p><b>${e(s.teks)}</b></p>${s.cek ? `<p class="pesan"><b>Coba cek kuncinya.</b> ${e(s.cek)} Bisa jadi kuncinya sudah benar dan soalnya memang menjebak.</p>` : ''}<div class="bahas">${tinjau(q, GB, { jawaban: false })}</div>
        <h3>${sr[0]?.baris ? `Yang keliru di tiap ${q.tipe === 'jodoh' ? 'baris' : 'pernyataan'}` : 'Jawaban siswa'}</h3><div class="asebar">${sr.map((x) => `<div class="${x.kunci ? 'ok' : ''}"><div class="baris antara"><span>${x.label ? `<b>${x.label}</b> ` : ''}${isiTeks(x)}${x.baris && q.tipe === 'bsp' ? ` <span class="kecil redup">(kunci: ${L[q.kunci[x.label - 1] ? 0 : 1]})</span>` : ''}${x.kunci ? ' <span class="cap ok">Kunci</span>' : ''}</span><b class="utuh">${x.siswa.length} siswa</b></div><div class="batang" aria-hidden="true"><i class="${x.kunci ? 'baik' : 'buruk'}" style="width:${s.dapat ? Math.round((100 * x.siswa.length) / s.dapat) : 0}%"></i></div>${x.kunci ? '' : nama(x.siswa)}</div>`).join('')}${s.kosong ? `<div><div class="baris antara"><span>Tidak menjawab</span><b class="utuh">${s.kosong} siswa</b></div>${nama(h.orang.filter((x) => x.hasil[q.id] === 'k'))}</div>` : ''}</div>
        ${sr[0]?.baris || q.tipe === 'pgk' ? `<h3>Belum benar (${belum.length} siswa)</h3>${nama(belum) || '<p class="redup">Tidak ada.</p>'}` : ''}${belum.length ? '<p class="kecil redup">Ketuk namanya untuk melihat semua jawabannya.</p>' : ''}`);
      d.classList.add('lebar'); d.addEventListener('click', (ev) => { const b = ev.target.closest('[data-orang]'); if (b) lihatOrang(b.dataset.orang); });
    }
    function lihatOrang(idS, hanya) {
      const s = h.orang.find((x) => x.id === idS); if (!s) return; let semua = !s.belum.length;
      const daftar = () => h.soal.filter((x) => s.hasil[x.q.id] && (hanya ? x.no === hanya : semua || s.hasil[x.q.id] !== 'b')).map((x) => { const q = { ...x.q, jawab: s.jawab[x.q.id] ?? null, benar: s.hasil[x.q.id] === 'b', bagian: s.bagian?.[x.q.id] }, di = a.acak ? s.urutan.indexOf(x.q.id) + 1 : 0; return `<div class="bahas"><div class="baris antara"><h3>Soal ${x.no} <span class="redup kecil">${e([materiLengkap(x), di && di !== x.no ? 'di layar siswa nomor ' + di : ''].filter(Boolean).join(', '))}</span></h3>${capHasil(q)}</div>${tinjau(q, GB)}</div>`; }).join('');
      const d = dialog(akar, `<div class="baris antara"><h2>${e(s.nama)}</h2><button class="tb" data-batal>Tutup</button></div><p>Nilai <b>${angka(s.nilai)}</b>${s.lalu?.length ? `, sebelumnya ${s.lalu.map(angka).join(', ')}` : ''}. ${e(kalimatSiswa(s, 99))}</p>${s.belum.length ? `<div class="cip" role="group" aria-label="Soal yang ditampilkan"><button data-mana="belum">Belum benar (${s.belum.length})</button><button data-mana="semua">Semua soal</button></div>` : ''}<div class="tumpukan" data-daftar></div>`); d.classList.add('lebar');
      const gambar = () => { d.querySelector('[data-daftar]').innerHTML = daftar(); d.querySelectorAll('[data-mana]').forEach((b) => b.setAttribute('aria-pressed', !hanya && (b.dataset.mana === 'semua') === semua)); }; gambar();
      d.addEventListener('click', (ev) => { const b = ev.target.closest('[data-mana]'); if (b) { hanya = 0; semua = b.dataset.mana === 'semua'; gambar(); } });
    }
    function izinkan(tombol) {
      const d0 = h.bantu.filter((s) => dipilih.has(s.id)), tutup = a.status === 'tutup'; if (!d0.length) return;
      const d = dialog(akar, `<h2>Izinkan ${d0.length} siswa mengulang?</h2><p><b>${e(d0.map((s) => s.nama).join(', '))}</b></p><ul class="aturan"><li>${d0.length > 1 ? 'Mereka' : 'Siswa ini'} mengerjakan dari awal dengan kode yang sama, ${e(kodeTeks(a.kode))}.</li><li><b>Di Hasil Kuis, nilai terakhir yang dipakai</b>, walaupun lebih rendah. Nilai sebelumnya tetap terlihat.</li>${a.tujuan ? '<li>Di Input Nilai, nilainya tidak berganti sendiri. Setelah mengulang, kamu memilih nilai mana yang dipakai.</li>' : ''}${tutup ? `<li>Kuis ini sudah ditutup, jadi perlu dibuka lagi supaya mereka bisa masuk. Siswa yang belum pernah mengerjakan juga bisa masuk.</li>${a.tampil === 'bahas' ? '<li>Sejak ditutup, siswa sudah bisa melihat kunci dan pembahasannya.</li>' : ''}` : ''}</ul><div class="baris"><button class="tb utama" data-ya>${tutup ? 'Izinkan dan buka kuis' : 'Izinkan mengulang'}</button>${tutup ? '<button class="tb" data-saja>Izinkan saja</button>' : ''}<button class="tb" data-batal>Batal</button></div>`);
      const jalan = async (buka) => { d.close(); tombol.disabled = true; const r = await minta('g.sesi.ulang', { id, siswa: d0.map((s) => s.id), buka }); if (saya !== kini()) return; tombol.disabled = false; if (!r) return; await layarAnalisis(id, 'bantu'); const sisa = d0.length - r.boleh.length; kabar(r.boleh.length ? `${r.boleh.length} siswa boleh mengulang${tutup && !buka ? ' setelah kuisnya kamu buka lagi' : `. Minta mereka membuka lagi kuisnya dengan kode ${kodeTeks(a.kode)}`}.${sisa ? ` ${sisa} lainnya sudah boleh atau sedang mengulang.` : ''}` : 'Siswa yang dipilih sudah boleh atau sedang mengulang.'); };
      d.querySelector('[data-ya]').onclick = () => jalan(tutup); d.querySelector('[data-saja]')?.addEventListener('click', () => jalan(false));
    }
    isi().onclick = async (ev) => {
      const b = ev.target.closest('button'), t = !b && ev.target.closest('[data-sel]'); if (t) { const [o, no] = [t.dataset.sel.slice(0, t.dataset.sel.lastIndexOf('|')), Number(t.dataset.sel.split('|').at(-1))]; return lihatOrang(o, no); }
      if (!b) return; const x = b.dataset; if (x.tabanalisis) return pilih(x.tabanalisis); if (x.soal) return lihatSoal(Number(x.soal)); if (x.orang) return lihatOrang(x.orang); if ('izinulang' in x) return izinkan(b); if ('semuaulang' in x) { const semua = dipilih.size === bisa.length; dipilih.clear(); if (!semua) bisa.forEach((s) => dipilih.add(s.id)); return pilih('bantu'); } if ('kembali' in x) return kembali(id);
      if ('cetakanalisis' in x) { b.disabled = true; try { const J = await muatPdf(); if (saya === kini()) layarCetak(akar, J, { judul: 'Ringkasan analisis', hal: lembarAnalisis(J, { judul: a.judul, kelas: namaKelas(a.kelas), mapel: mapelNama(a.mapel_id), tanggal: a.tanggal ? new Date(a.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '', h, ket: ketNomor(a) }), nama: 'Analisis ' + a.judul + ' ' + namaKelas(a.kelas), ket: 'Untuk catatan guru. Isinya nama dan nilai siswa, jadi jangan ditempel di kelas.' }); } catch (x2) { kabarDekat(b, x2.message); } b.disabled = false; }
    };
    isi().onchange = (ev) => { const p = ev.target.dataset.pilih; if (p) { if (ev.target.checked) dipilih.add(p); else dipilih.delete(p); $('#kakiulang').innerHTML = kakiUlang(); return; } const u = ev.target.dataset.urut; if (!u) return; urut[u] = ev.target.value; pilih('peta'); $('#u' + u)?.focus?.(); };
  };
}
