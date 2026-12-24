// Analisis jawaban siswa untuk guru: apa yang perlu diulang di kelas, siapa yang perlu dibantu, dan peta kelas.
// Bagian atas hanya hitungan (tanpa halaman, diuji sendiri). Datanya dari 'g.hasil.analisis' di server, dengan hak lihat yang sama seperti Hasil Kuis.
import { e, angka, dialog, namaKelas } from './alat.js?v=analisis4';
import { tinjau, capHasil, polos, setara, kunciPilihan, kayaPendek } from './tampil-soal.js?v=analisis4';
import { LABEL_BS } from './soal.js?v=analisis4';
import { buatLembar, muatPdf, layarCetak, hurufCetak } from './cetak.js?v=analisis4';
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
  const cocok = (j, i) => j?.[i] === q.kunci[i] || (q.tipe === 'jodoh' && j?.[i] >= 0 && setara(q.pasangan[j[i]] && { t: '', ...q.pasangan[j[i]] }, { t: '', ...q.pasangan[q.kunci[i]] }));
  return q.opsi.map((o, i) => ({ label: String(i + 1), teks: o.t, g: o.g, baris: true, kunci: false, siswa: isi.filter((s) => !cocok(s.jawab[q.id], i)) }));
}
/** Kesalahan yang paling banyak dibuat, dalam kata biasa. Hanya disebut kalau dilakukan paling sedikit 2 siswa dan tidak ada yang menyamainya. */
function terbanyak(q, daftar, salah) {
  const d = daftar.filter((x) => !x.kunci && x.siswa.length).sort((a, b) => b.siswa.length - a.siswa.length), x = d[0], n = x?.siswa.length || 0;
  if (n < 2 || d[1]?.siswa.length === n || q.tipe === 'urut') return ''; const kebanyakan = n * 2 > salah;
  if (x.baris) return `paling sering keliru di ${q.tipe === 'jodoh' ? 'baris' : 'pernyataan'} ${x.label}`;
  const apa = q.tipe === 'isian' ? `menulis "${x.teks.length > 30 ? x.teks.slice(0, 29) + '…' : x.teks}"` : (q.tipe === 'pgk' ? 'ikut memilih ' : 'memilih ') + x.label;
  return kebanyakan ? 'kebanyakan ' + apa : `paling banyak ${apa} (${n} siswa)`;
}
/** Jawaban yang sama ditulis sama, untuk membandingkan antarsiswa. */
const cap = (q, j) => (q.tipe === 'isian' ? kunciTeks(j) : q.tipe === 'pg' || q.tipe === 'pgk' ? [...new Set((j || []).map((k) => q.opsi.findIndex((o) => setara(o, q.opsi.find((x) => x.k === k)))))].sort().join() : JSON.stringify(j));
/** Mungkin kuncinya keliru: siswa yang hasilnya paling baik di soal LAIN justru kebanyakan salah di sini, dengan jawaban yang sama, dan tidak lebih baik daripada siswa lainnya. */
function cekKunci(q, siswa) {
  const d = siswa.filter((s) => s.hasil[q.id]).map((s) => { const x = Object.entries(s.hasil).filter(([k]) => k !== q.id); return { s, lain: x.length, r: x.length ? x.filter(([, v]) => v === 'b').length / x.length : 0, b: s.hasil[q.id] === 'b' }; }).filter((x) => x.lain >= 4).sort((a, b) => b.r - a.r);
  if (d.length < 6) return null; const batas = d[Math.max(3, Math.ceil(d.length / 3)) - 1].r, atas = d.filter((x) => x.r >= batas), bawah = d.filter((x) => x.r < batas); if (batas < 0.6 || atas.length * 2 > d.length) return null;
  const bagian = (a) => a.filter((x) => x.b).length / a.length; if (bagian(atas) * 2 >= 1 || bagian(atas) > bagian(bawah)) return null;
  const n = {}; for (const x of atas) if (x.s.hasil[q.id] !== 'b' && x.s.hasil[q.id] !== 'k') { const c = cap(q, x.s.jawab[q.id]); (n[c] ||= []).push(x.s); }
  const sama = Object.values(n).sort((a, b) => b.length - a.length)[0]; if (!sama || sama.length * 2 <= atas.length) return null;
  const j = sama[0].jawab[q.id], teks = q.tipe === 'pg' || q.tipe === 'pgk' ? `menjawab ${j.map((k) => huruf(q, k)).sort().join(', ')}, sedangkan kuncinya ${kunciPilihan(q).map((k) => huruf(q, k)).join(', ')}` : q.tipe === 'isian' ? `menulis "${String(j).trim()}", sedangkan kuncinya "${q.kunci.join('" atau "')}"` : 'memberi jawaban yang sama, tetapi berbeda dari kunci';
  return `${sama.length} dari ${atas.length} siswa yang hasilnya paling baik ${teks}.`;
}
/** Semua hitungan untuk halaman Analisis. a = jawaban server. */
export function hitungAnalisis(a) {
  const siswa = a.siswa.filter((s) => s.hasil), judul = kunciTeks(a.judul);
  const soal = a.soal.map((q, i) => {
    const kena = siswa.filter((s) => s.hasil[q.id]), n = (k) => kena.filter((s) => s.hasil[q.id] === k).length, dapat = kena.length, benar = n('b'), belum = dapat - benar, kosong = n('k'), daftar = sebaran(q, siswa), no = i + 1;
    const umum = terbanyak(q, daftar, belum - kosong), t = !dapat ? `Soal ${no} tidak didapat siapa pun` : !belum ? `Semua siswa benar di soal ${no}` : `${benar ? `${belum} dari ${dapat}` : dapat > 1 ? `Semua (${dapat})` : '1 dari 1'} siswa belum benar di soal ${no}${umum ? ', ' + umum : ''}`;
    return { q, no, dapat, benar, belum, kosong, sebagian: n('p'), daftar, teks: t + (belum && kosong ? `. ${kosong} siswa tidak menjawab.` : '.'), cek: cekKunci(q, siswa), topik: kunciTeks(q.topik) && kunciTeks(q.topik) !== judul ? String(q.topik).trim() : '' };
  });
  const m = new Map(); for (const s of soal) { const k = kunciTeks(s.topik); if (!m.has(k)) m.set(k, { nama: s.topik, soal: [], benar: 0, dapat: 0 }); const x = m.get(k); x.soal.push(s); x.benar += s.benar; x.dapat += s.dapat; }
  const urutSulit = (x, y) => (x.dapat ? x.benar / x.dapat : 2) - (y.dapat ? y.benar / y.dapat : 2) || y.dapat - x.dapat, terbagi = m.size > 1;   // satu materi untuk semua soal sama saja dengan tidak dibagi
  const materi = terbagi ? [...m.values()].map((x) => ({ ...x, nama: x.nama || 'Belum diberi materi', tanpa: !x.nama, ulang: lemah(x.benar, x.dapat), soal: x.soal.slice().sort((p, q) => urutSulit(p, q) || p.no - q.no) })).sort((x, y) => x.tanpa - y.tanpa || urutSulit(x, y)) : null;
  const orang = siswa.map((s) => {
    const belum = soal.filter((x) => s.hasil[x.q.id] && s.hasil[x.q.id] !== 'b').map((x) => x.no);
    const lm = (materi || []).filter((x) => !x.tanpa).map((x) => { const d = x.soal.filter((y) => s.hasil[y.q.id]); return { x, d: d.length, b: d.filter((y) => s.hasil[y.q.id] === 'b').length }; }).filter((y) => lemah(y.b, y.d)).sort((p, q) => q.d - q.b - (p.d - p.b) || q.x.benar / q.x.dapat - p.x.benar / p.x.dapat).map((y) => y.x.nama);
    return { ...s, belum, lemah: lm, bantu: !(s.nilai >= BATAS_NILAI) };
  }).sort((x, y) => x.nilai - y.nilai || x.nama.localeCompare(y.nama, 'id'));
  return { soal, materi, orang, bantu: orang.filter((s) => s.bantu), cukup: orang.filter((s) => !s.bantu), mengerjakan: a.siswa.filter((s) => !s.hasil && s.mengerjakan), belumMasuk: a.siswa.filter((s) => !s.hasil && !s.mengerjakan) };
}
const beberapa = (d, n) => (d.length > n + 1 ? d.slice(0, n).join(', ') + `, dan ${d.length - n} lainnya` : d.join(', '));
export const kalimatSiswa = (s, n = 4) => (s.lemah.length ? 'Belum dikuasai: ' + beberapa(s.lemah, n) + '.' : s.belum.length ? 'Belum benar di soal ' + beberapa(s.belum, 12) + '.' : 'Semua soal benar.');

/** Ringkasan untuk dicetak: yang perlu diulang dan siswa yang perlu dibantu. */
export function lembarAnalisis(jsPDF, { judul, kelas, mapel, tanggal, h }) {
  const L = buatLembar(jsPDF), x0 = 45, lebar = 505, bawah = 800; let y = 52; const c = (t) => hurufCetak(polos(t));
  const tulis = (t, uk, o = {}) => { const kata = c(t).split(' '), w = lebar - (o.masuk || 0); let b = ''; const keluar = () => { if (!b) return; if (y > bawah) { L.tambah(); y = 52; } L.teks(b, x0 + (o.masuk || 0), y, uk, { ...o, muat: w }); y += uk * 1.35; b = ''; }; for (const k of kata) { const coba = b ? b + ' ' + k : k; if (b && L.lebar(coba, uk, o.tebal) > w) { keluar(); b = k; } else b = coba; } keluar(); };
  const bab = (t) => { y += 8; if (y > bawah - 40) { L.tambah(); y = 52; } tulis(t, 12.5, { tebal: true }); L.garis(x0, y - 11, x0 + lebar, y - 11, { warna: '#999999' }); y += 5; };
  tulis('Analisis jawaban: ' + judul, 15, { tebal: true }); tulis([mapel, kelas, tanggal, h.orang.length + ' siswa'].filter(Boolean).join(', '), 10, { warna: '#555555' });
  const cek = h.soal.filter((s) => s.cek); if (cek.length) { bab('Coba cek kuncinya dulu'); for (const s of cek) tulis(`Soal ${s.no}: ${s.cek}`, 10); }
  bab('Perlu diulang di kelas'); const ulang = h.materi ? h.materi.filter((m) => m.ulang) : null, sulit = h.soal.filter((s) => lemah(s.benar, s.dapat)).sort((a, b) => a.benar / a.dapat - b.benar / b.dapat);
  if (ulang) { for (const m of ulang) { const n = c(m.nama); tulis(`${n || 'Soal ' + m.soal.map((s) => s.no).join(', ')}: ${m.dapat - m.benar} dari ${m.dapat} jawaban belum benar`, 10, { tebal: true }); for (const s of m.soal.filter((s) => s.belum).slice(0, 4)) tulis(s.teks, 9.5, { masuk: 12 }); y += 2; } const x = sulit.filter((s) => !ulang.some((m) => m.soal.includes(s))); if (x.length) { tulis('Soal lain yang perlu dibahas', 10, { tebal: true }); for (const s of x) tulis(s.teks, 9.5, { masuk: 12 }); } if (!ulang.length && !x.length) tulis('Tidak ada materi yang lebih dari separuh jawabannya belum benar.', 10); }
  else { for (const s of sulit) tulis(s.teks, 10); if (!sulit.length) tulis('Tidak ada soal yang lebih dari separuh siswanya belum benar.', 10); }
  bab(`Siswa yang perlu dibantu (nilai di bawah ${BATAS_NILAI})`); for (const s of h.bantu) { tulis(`${s.nama}, nilai ${angka(s.nilai)}`, 10, { tebal: true }); tulis(kalimatSiswa(s, 6), 9.5, { masuk: 12 }); y += 2; } if (!h.bantu.length) tulis(`Semua siswa mendapat ${BATAS_NILAI} atau lebih.`, 10);
  if (h.belumMasuk.length) { bab('Belum mengerjakan'); tulis(h.belumMasuk.map((s) => s.nama).join(', ') + '.', 10); }
  return L.hal;
}

// ================= halaman =================
const CAP = { b: ['✓', 'benar'], p: ['½', 'benar sebagian'], s: ['✗', 'belum benar'], k: ['–', 'tidak dijawab'] };
export function pasangAnalisis({ akar, $, $$, isi, minta, GB, bersih, kini, mapelNama, kabarDekat, kembali }) {
  const batang = (b, d) => `<div class="batang isi2" aria-hidden="true"><i class="baik" style="width:${d ? (100 * b) / d : 0}%"></i><i class="buruk" style="width:${d ? (100 * (d - b)) / d : 0}%"></i></div>`;
  return async function layarAnalisis(id, tab = 'ulang') {
    const saya = bersih(); isi().innerHTML = '<p class="redup">Memuat…</p>'; window.scrollTo?.(0, 0);
    const a = await minta('g.hasil.analisis', { id }); if (saya !== kini()) return; if (!a) return kembali(id); Object.assign(GB, a.gambar || {});
    const h = hitungAnalisis(a), urut = { siswa: 'rendah', soal: 'nomor' }, n = h.orang.length, soalNo = (no) => h.soal[no - 1];
    const barisSoal = (s) => `<button type="button" class="abaris" data-soal="${s.no}"><span class="grow">${e(s.teks)}${s.cek ? ' <span class="cap wrn">Coba cek kuncinya</span>' : ''}<span class="kecil redup duabaris">${e(polos(s.q.teks.split('\n').filter((l) => !/^\s*\|?.*\|.*$/.test(l)).join(' ') || s.q.teks))}</span></span><span class="panah2" aria-hidden="true">›</span></button>`;
    const kartuMateri = (m) => `<div class="amateri"><div class="baris antara"><h3>${e(m.nama)}</h3>${m.ulang ? '<span class="cap err">Perlu diulang</span>' : ''}</div><p class="kecil redup">${m.dapat - m.benar} dari ${m.dapat} jawaban belum benar</p>${batang(m.benar, m.dapat)}${m.soal.map(barisSoal).join('')}</div>`;
    const lipat = (judul, html) => (html ? `<details class="alipat"><summary>${judul}</summary><div class="tumpukan">${html}</div></details>` : '');
    const bagUlang = () => {
      const cek = h.soal.filter((s) => s.cek), atas = cek.length ? `<div class="pesan">${cek.map((s) => `<p><b>Soal ${s.no}, coba cek kuncinya.</b> ${e(s.cek)} Bisa jadi kuncinya sudah benar dan soalnya memang menjebak. <button type="button" class="taut" data-soal="${s.no}">Lihat soalnya</button></p>`).join('')}</div>` : '';
      if (h.materi) { const u = h.materi.filter((m) => m.ulang), c = h.materi.filter((m) => !m.ulang), x = c.flatMap((m) => m.soal).filter((s) => lemah(s.benar, s.dapat)).sort((p, q) => p.benar / p.dapat - q.benar / q.dapat), tambahan = x.length ? `<div class="amateri"><div class="baris antara"><h3>${u.length ? 'Soal lain yang perlu dibahas' : 'Soal yang perlu dibahas'}</h3></div><p class="kecil redup">Materinya secara umum sudah cukup, tetapi soal ini belum benar di lebih dari separuh siswa.</p>${x.map(barisSoal).join('')}</div>` : ''; return atas + (u.length ? `<p>${u.length} materi dengan lebih dari separuh jawaban belum benar. Ketuk soalnya untuk melihat jawaban siswa.</p>${u.map(kartuMateri).join('')}${tambahan}${lipat(`Materi lain (${c.length})`, c.map(kartuMateri).join(''))}` : `<p class="pesan baik">Tidak ada materi yang lebih dari separuh jawabannya belum benar.</p>${tambahan}${c.map(kartuMateri).join('')}`); }
      const d = h.soal.filter((s) => s.belum).sort((x, y) => x.benar / x.dapat - y.benar / y.dapat || x.no - y.no), u = d.filter((s) => lemah(s.benar, s.dapat)), c = d.filter((s) => !u.includes(s)), daftar = (l) => (l.length ? `<div class="amateri">${l.map(barisSoal).join('')}</div>` : '');
      return `${atas}${a.soal.length > 1 ? '<p class="kecil redup">Soal di kuis ini belum dibagi per materi, jadi urutannya per soal. Untuk kuis berikutnya, isi materinya di Buat Soal lewat tombol <b>Materi tiap soal</b>.</p>' : ''}${u.length ? `<p>${u.length} soal belum benar di lebih dari separuh siswa. Ketuk soalnya untuk melihat jawaban siswa.</p>${daftar(u)}${lipat(`Soal lain yang masih ada salahnya (${c.length})`, daftar(c))}` : `<p class="pesan baik">${d.length ? 'Tidak ada soal yang lebih dari separuh siswanya belum benar.' : 'Semua siswa benar di semua soal.'}</p>${daftar(c)}`}`;
    };
    const barisOrang = (s) => `<button type="button" class="abaris" data-orang="${e(s.id)}"><span class="grow"><b>${e(s.nama)}</b><span class="kecil redup blok">${e(kalimatSiswa(s))}</span></span><b class="anilai">${angka(s.nilai)}</b><span class="panah2" aria-hidden="true">›</span></button>`;
    const bagBantu = () => `${h.bantu.length ? `<p>${h.bantu.length} siswa nilainya di bawah ${BATAS_NILAI}. Ketuk namanya untuk melihat jawabannya satu per satu.</p><div class="amateri">${h.bantu.map(barisOrang).join('')}</div>` : `<p class="pesan baik">Semua siswa mendapat ${BATAS_NILAI} atau lebih.</p>`}${h.cukup.length ? (h.bantu.length ? lipat(`Siswa lain, nilai ${BATAS_NILAI} atau lebih (${h.cukup.length})`, `<div class="amateri">${h.cukup.map(barisOrang).join('')}</div>`) : `<div class="amateri">${h.cukup.map(barisOrang).join('')}</div>`) : ''}${h.belumMasuk.length ? `<p class="kecil redup"><b>Belum mengerjakan (${h.belumMasuk.length}):</b> ${e(h.belumMasuk.map((s) => s.nama).join(', '))}.</p>` : ''}`;
    const bagPeta = () => {
      const o = h.orang.slice(), s = h.soal.slice(); if (urut.siswa === 'tinggi') o.reverse(); if (urut.siswa === 'nama') o.sort((x, y) => x.nama.localeCompare(y.nama, 'id')); if (urut.soal === 'sulit') s.sort((x, y) => (x.dapat ? x.benar / x.dapat : 2) - (y.dapat ? y.benar / y.dapat : 2) || x.no - y.no);
      const pil = (nama, label, d) => `<label class="f" for="u${nama}">${label}<select id="u${nama}" data-urut="${nama}">${d.map(([v, t]) => `<option value="${v}" ${urut[nama] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
      return `<div class="dua">${pil('siswa', 'Urutan siswa', [['rendah', 'Nilai terendah dulu'], ['tinggi', 'Nilai tertinggi dulu'], ['nama', 'Nama']])}${pil('soal', 'Urutan soal', [['nomor', 'Nomor soal'], ['sulit', 'Paling banyak belum benar dulu']])}</div>
        <p class="kecil apeta-ket">${Object.entries(CAP).map(([k, [t, l]]) => `<span><i class="sel ${k}">${t}</i> ${l}</span>`).join('')}</p>
        <div class="gulir"><table class="apeta"><thead><tr><th scope="col">Siswa</th><th scope="col" class="angka">Nilai</th>${s.map((x) => `<th scope="col"><button type="button" data-soal="${x.no}" aria-label="Soal ${x.no}">${x.no}</button></th>`).join('')}</tr></thead><tbody>${o.map((x) => `<tr><th scope="row"><button type="button" data-orang="${e(x.id)}">${e(x.nama)}</button></th><td class="angka">${angka(x.nilai)}</td>${s.map((y) => { const k = x.hasil[y.q.id]; return k ? `<td data-sel="${e(x.id)}|${y.no}"><i class="sel ${k}" title="${e(x.nama)}, soal ${y.no}: ${CAP[k][1]}">${CAP[k][0]}<span class="sr"> ${CAP[k][1]}</span></i></td>` : '<td><span class="sr">tidak mendapat soal ini</span></td>'; }).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Jumlah benar</th><td></td>${s.map((x) => `<td>${x.benar}</td>`).join('')}</tr></tfoot></table></div><p class="kecil redup">Ketuk nama, nomor soal, atau tandanya untuk melihat rinciannya. Geser ke samping untuk soal berikutnya.</p>`;
    };
    const BAG = [['ulang', 'Perlu diulang di kelas', bagUlang], ['bantu', 'Siswa yang perlu dibantu', bagBantu], ['peta', 'Peta kelas', bagPeta]];
    const pilih = (t) => { tab = t; $$('[data-tabanalisis]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tabanalisis === t)); $('#abagian').innerHTML = BAG.find((x) => x[0] === t)[2](); };
    isi().innerHTML = `<div class="baris antara"><h1>Analisis jawaban</h1>${n ? '<button class="tb" data-cetakanalisis>Cetak ringkasan</button>' : ''}</div><p><b>${e(a.judul)}</b><br><span class="redup">${e(mapelNama(a.mapel_id))} · ${e(namaKelas(a.kelas))} · dihitung dari ${n} siswa yang sudah mengumpulkan${h.mengerjakan.length ? `, ${h.mengerjakan.length} masih mengerjakan` : ''}</span></p>
      ${n ? `<div class="cip" role="group" aria-label="Bagian analisis">${BAG.map(([k, t]) => `<button data-tabanalisis="${k}">${t}${k === 'bantu' && h.bantu.length ? ` (${h.bantu.length})` : ''}</button>`).join('')}</div><div id="abagian" class="tumpukan"></div>${a.acak ? '<p class="kecil redup">Nomor soal mengikuti urutan di Buat Soal. Urutan di layar siswa diacak, jadi nomornya bisa berbeda.</p>' : ''}` : '<div class="kartu"><p>Belum ada siswa yang mengumpulkan, jadi belum ada yang bisa dianalisis.</p></div>'}
      <button class="tb halus" data-kembali style="justify-self:start">Kembali ke hasil kuis</button>`; if (n) pilih(tab);
    const nama = (d) => (d.length ? `<div class="anama">${d.map((s) => `<button type="button" data-orang="${e(s.id)}">${e(s.nama)}</button>`).join('')}</div>` : '');
    function lihatSoal(no) {
      const s = soalNo(no), q = s.q, sr = s.daftar, belum = h.orang.filter((x) => x.hasil[q.id] && x.hasil[q.id] !== 'b'), L = LABEL_BS[q.label] || LABEL_BS.bs, isiTeks = (x) => (x.teks ? kayaPendek(x.teks) : x.g ? 'gambar' : '');
      const d = dialog(akar, `<div class="baris antara"><h2>Soal ${no}${s.topik ? ` <span class="redup kecil">${e(s.topik)}</span>` : ''}</h2><button class="tb" data-batal>Tutup</button></div><p><b>${e(s.teks)}</b></p>${s.cek ? `<p class="pesan"><b>Coba cek kuncinya.</b> ${e(s.cek)} Bisa jadi kuncinya sudah benar dan soalnya memang menjebak.</p>` : ''}<div class="bahas">${tinjau(q, GB, { jawaban: false })}</div>
        <h3>${sr[0]?.baris ? `Yang keliru di tiap ${q.tipe === 'jodoh' ? 'baris' : 'pernyataan'}` : 'Jawaban siswa'}</h3><div class="asebar">${sr.map((x) => `<div class="${x.kunci ? 'ok' : ''}"><div class="baris antara"><span>${x.label ? `<b>${x.label}</b> ` : ''}${isiTeks(x)}${x.baris && q.tipe === 'bsp' ? ` <span class="kecil redup">(kunci: ${L[q.kunci[x.label - 1] ? 0 : 1]})</span>` : ''}${x.kunci ? ' <span class="cap ok">Kunci</span>' : ''}</span><b class="utuh">${x.siswa.length} siswa</b></div><div class="batang" aria-hidden="true"><i class="${x.kunci ? 'baik' : 'buruk'}" style="width:${s.dapat ? Math.round((100 * x.siswa.length) / s.dapat) : 0}%"></i></div>${x.kunci ? '' : nama(x.siswa)}</div>`).join('')}${s.kosong ? `<div><div class="baris antara"><span>Tidak menjawab</span><b class="utuh">${s.kosong} siswa</b></div>${nama(h.orang.filter((x) => x.hasil[q.id] === 'k'))}</div>` : ''}</div>
        ${sr[0]?.baris || q.tipe === 'pgk' ? `<h3>Belum benar (${belum.length} siswa)</h3>${nama(belum) || '<p class="redup">Tidak ada.</p>'}` : ''}${belum.length ? '<p class="kecil redup">Ketuk namanya untuk melihat semua jawabannya.</p>' : ''}`);
      d.classList.add('lebar'); d.addEventListener('click', (ev) => { const b = ev.target.closest('[data-orang]'); if (b) lihatOrang(b.dataset.orang); });
    }
    function lihatOrang(idS, hanya) {
      const s = h.orang.find((x) => x.id === idS); if (!s) return; let semua = !s.belum.length;
      const daftar = () => h.soal.filter((x) => s.hasil[x.q.id] && (hanya ? x.no === hanya : semua || s.hasil[x.q.id] !== 'b')).map((x) => { const q = { ...x.q, jawab: s.jawab[x.q.id] ?? null, benar: s.hasil[x.q.id] === 'b', bagian: s.bagian?.[x.q.id] }, di = a.acak ? s.urutan.indexOf(x.q.id) + 1 : 0; return `<div class="bahas"><div class="baris antara"><h3>Soal ${x.no} <span class="redup kecil">${e([x.topik, di && di !== x.no ? 'di layar siswa nomor ' + di : ''].filter(Boolean).join(', '))}</span></h3>${capHasil(q)}</div>${tinjau(q, GB)}</div>`; }).join('');
      const d = dialog(akar, `<div class="baris antara"><h2>${e(s.nama)}</h2><button class="tb" data-batal>Tutup</button></div><p>Nilai <b>${angka(s.nilai)}</b>. ${e(kalimatSiswa(s, 99))}</p>${s.belum.length ? `<div class="cip" role="group" aria-label="Soal yang ditampilkan"><button data-mana="belum">Belum benar (${s.belum.length})</button><button data-mana="semua">Semua soal</button></div>` : ''}<div class="tumpukan" data-daftar></div>`); d.classList.add('lebar');
      const gambar = () => { d.querySelector('[data-daftar]').innerHTML = daftar(); d.querySelectorAll('[data-mana]').forEach((b) => b.setAttribute('aria-pressed', !hanya && (b.dataset.mana === 'semua') === semua)); }; gambar();
      d.addEventListener('click', (ev) => { const b = ev.target.closest('[data-mana]'); if (b) { hanya = 0; semua = b.dataset.mana === 'semua'; gambar(); } });
    }
    isi().onclick = async (ev) => {
      const b = ev.target.closest('button'), t = !b && ev.target.closest('[data-sel]'); if (t) { const [o, no] = [t.dataset.sel.slice(0, t.dataset.sel.lastIndexOf('|')), Number(t.dataset.sel.split('|').at(-1))]; return lihatOrang(o, no); }
      if (!b) return; const x = b.dataset; if (x.tabanalisis) return pilih(x.tabanalisis); if (x.soal) return lihatSoal(Number(x.soal)); if (x.orang) return lihatOrang(x.orang); if ('kembali' in x) return kembali(id);
      if ('cetakanalisis' in x) { b.disabled = true; try { const J = await muatPdf(); if (saya === kini()) layarCetak(akar, J, { judul: 'Ringkasan analisis', hal: lembarAnalisis(J, { judul: a.judul, kelas: namaKelas(a.kelas), mapel: mapelNama(a.mapel_id), tanggal: a.tanggal ? new Date(a.tanggal).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '', h }), nama: 'Analisis ' + a.judul + ' ' + namaKelas(a.kelas), ket: 'Untuk catatan guru. Isinya nama dan nilai siswa, jadi jangan ditempel di kelas.' }); } catch (x2) { kabarDekat(b, x2.message); } b.disabled = false; }
    };
    isi().onchange = (ev) => { const u = ev.target.dataset.urut; if (!u) return; urut[u] = ev.target.value; pilih('peta'); $('#u' + u)?.focus?.(); };
  };
}
