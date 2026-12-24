import { e, angka, jamTeks, tgl, kodeTeks, buatSimpanan, dialog, tanya, salin, namaKelas } from './alat.js?v=1.47.0a';
import { buatPratinjau, idBaru, ATURAN } from './inti.js?v=1.47.0a';
import { buatQR, qrSvg, qrKanvas } from './qr.js?v=1.47.0a';
import { tinjau, capHasil, pasangZoom, polos } from './tampil-soal.js?v=1.47.0a';
import { pasangSiswa } from './siswa.js?v=1.47.0a';
import { pasangSusun } from './susun.js?v=1.47.0a';
import { muatPdf, layarCetak, kartuPin } from './cetak.js?v=1.47.0a';
import { muatHuruf, siapkanFoto, lembarSoal } from './cetak-soal.js?v=1.47.0a';
/** Halaman guru, tiga halaman: mulai, buat, hasil.
 *  opsi: { awalan, alamatSiswa, keluar(teks), cetak, halaman, arg, pindah(halaman, arg) = dipasang di website (menu di samping kiri), tanpa itu menunya di atas } */
export function pasangGuru(akar, panggil, opsi = {}) {
  const S = buatSimpanan(opsi.awalan || 'kuis_guru_'), GB = {}, PIN = {}; let D = null, hal = '', segar = 0, mati = false, lihat = 0;
  const $ = (q) => akar.querySelector(q), $$ = (q) => [...akar.querySelectorAll(q)], isi = () => $('.isi');
  const minta = async (aksi, data, diam, tombol) => {
    let r; try { r = await panggil(aksi, data || {}); } catch (_) { r = { ok: false, error: 'Internet terputus. Coba lagi.' }; }
    if (!r.ok && !diam) (tombol ? kabarDekat(tombol, r.error) : kabar(r.error, 'salah')); if (r.code === 'AUTH') opsi.keluar?.(r.error); return r.ok ? r.data : null;
  };
  let kabarId; function kabar(t, jenis = 'baik') { const p = $('#kabar'); if (!p) return; p.className = 'pesan ' + jenis; p.textContent = t; p.hidden = false; clearTimeout(kabarId); if (jenis === 'baik') kabarId = setTimeout(() => { p.hidden = true; }, 5000); p.scrollIntoView?.({ block: 'nearest' }); }
  /** Pesan gagal tepat di bawah tombol yang ditekan, supaya terlihat di HP walaupun daftarnya panjang. */
  function kabarDekat(tombol, t) {
    const b = tombol?.isConnected && tombol.closest('.daftar>div,.bawah,.kartu,.baris'); if (!b) return kabar(t, 'salah');
    let p = b.querySelector(':scope>.dekat'); if (!p) { p = document.createElement('p'); p.className = 'pesan salah dekat'; p.setAttribute('role', 'alert'); b.append(p); } p.textContent = t; p.scrollIntoView?.({ block: 'nearest' });
  }
  const mapelNama = (id) => D.mapel.find((m) => m.id === id)?.nama || id;
  const pilihan = (d, nilai, kosong) => (kosong !== undefined ? `<option value="">${e(kosong)}</option>` : '') + d.map(([v, t]) => `<option value="${e(v)}" ${String(v) === String(nilai ?? '') ? 'selected' : ''}>${e(t)}</option>`).join('');
  // Kolom yang judulnya sama dengan nama tes ("Kuis 1", "S2") langsung terpilih; guru tetap bisa menggantinya.
  const kolomCocok = (judul, kolom) => { const m = /\b(Kuis \d+|S\d+)\b/i.exec(judul || ''), k = m && (kolom || []).find((x) => !x.rubrik && [',', ')'].some((z) => x.nama.toLowerCase().includes('(' + m[1].toLowerCase() + z))); return k ? k.kat + '.' + k.kol : ''; };
  const namaKolom = (x) => x.nama + ({ PNG: ' · pengetahuan', KTR: ' · keterampilan' }[x.tag] || ''), jam = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const HAL = [['mulai', 'Mulai Kuis'], ['buat', 'Buat Soal'], ['hasil', 'Hasil Kuis']], STATUS = { siap: ['Belum dibuka', 'wrn'], buka: ['Sedang berjalan', 'ok'], tutup: ['Selesai', ''] };
  const ketTes = (t) => [mapelNama(t.mapel_id), t.kelas?.length ? t.kelas.map(namaKelas).join(', ') : '', t.jenis === 'ketik' ? 'mengetik ' + angka(t.durasi) + ' menit' : t.jumlah + ' soal, ' + angka(t.durasi) + ' menit'].filter(Boolean).join(' · ');
  const saring = {};
  /** Siapa yang membuat tes ini, supaya tidak tertukar. */
  const asalTes = (t) => (t.sekolah ? 'Soal sekolah' : `${t.salinan ? 'Salinan' + (t.salinan.sendiri ? '' : t.salinan.sekolah ? ' soal sekolah' : ' soal guru lain') + ', d' : 'D'}ibuat oleh ${t.pembuat || 'akun yang sudah dihapus'}`);
  /** Saringan mapel dan "Buatan saya", dipakai Mulai Kuis dan Buat Soal. */
  const cipTes = () => { const mp = D.mapel.filter((m) => D.tes.some((x) => x.mapel_id === m.id)), sy = D.tes.some((x) => x.saya) && D.tes.some((x) => !x.saya); if (saring.mapel && !mp.some((m) => m.id === saring.mapel)) saring.mapel = ''; if (!sy) saring.saya = false; return mp.length > 1 || sy ? `<div class="cip" role="group" aria-label="Saring">${[['', 'Semua mapel'], ...mp.map((m) => [m.id, m.nama])].map(([v, n]) => `<button data-mapel="${e(v)}" aria-pressed="${(saring.mapel || '') === v}">${e(n)}</button>`).join('')}${sy ? `<button data-saya aria-pressed="${!!saring.saya}">Buatan saya</button>` : ''}</div>` : ''; };
  const tesTersaring = () => D.tes.filter((x) => (!saring.mapel || x.mapel_id === saring.mapel) && (!saring.saya || x.saya) && (!saring.q || (x.judul + ' ' + mapelNama(x.mapel_id) + ' ' + asalTes(x)).toLowerCase().includes(saring.q.toLowerCase())));
  /** Menekan salah satu saringan; mengembalikan true bila memang saringan. */
  const tekanCip = (b) => { const x = b.dataset; if ('saya' in x) { saring.saya = !saring.saya; b.setAttribute('aria-pressed', saring.saya); return true; } if (!('mapel' in x)) return false; saring.mapel = x.mapel; $$('[data-mapel]').forEach((y) => y.setAttribute('aria-pressed', y === b)); return true; };
  const barisTes = (x, sumber) => `<div class="grow"><b>${e(x.judul)}</b><div class="kecil redup">${e(ketTes(x))}</div><div class="kecil asal ${x.sekolah ? '' : 'orang'}">${e(asalTes(x) + (sumber && x.sumber ? ' · ' + x.sumber : ''))}</div></div>`;
  const bersih = () => { clearInterval(segar); lihat++; const x = isi(); x.onclick = x.onchange = x.oninput = x.onpaste = null; return lihat; };

  async function muat(diam) { let r; try { r = await panggil('g.awal', {}); } catch (_) { r = { ok: false, error: 'Internet terputus. Coba lagi.' }; } if (r.ok) { D = r.data; return true; } if (r.code === 'AUTH') opsi.keluar?.(r.error); if (!diam) isi().innerHTML = `<div class="kartu"><h2>${r.code === 'TANPATUGAS' ? 'Belum ada mapel untukmu' : 'Halaman belum bisa dibuka'}</h2><p>${e(r.error)}</p><button class="tb" data-lagi style="justify-self:start">Coba lagi</button></div>`; const b = $('[data-lagi]'); if (b) b.onclick = () => ke(hal); return false; }
  /** Pindah halaman. Di website, menu samping ikut berpindah. */
  const pindah = (h, arg) => (opsi.pindah ? opsi.pindah(h, arg) : ke(h, arg));
  async function ke(h, arg = {}) {
    hal = h; const saya = bersih(); $$('nav.tab button').forEach((b) => (b.dataset.tab === h ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    $('#kabar').hidden = true; isi().innerHTML = '<p class="redup">Memuat…</p>'; if (!(await muat()) || saya !== lihat || mati) return;
    if (arg?.sesi) await layarSesi(arg.sesi); else if (h === 'buat') await susun.buka(arg); else if (h === 'hasil') layarHasil(arg?.bagian); else await layarMulai(arg);
    if (arg?.kabar) kabar(arg.kabar); else if (D.aturan !== ATURAN) { kabar('Kuis baru saja diperbarui, dan halaman ini masih versi lama. Muat ulang halaman supaya soal tampil dengan benar.', 'versi'); const m = document.createElement('button'); m.className = 'tb'; m.textContent = 'Muat ulang'; m.onclick = () => location.reload(); $('#kabar').append(' ', m); }
  }

  // ================= mulai kuis: pilih soal, pilih kelas, mulai =================
  const langkah = (n) => `<ol class="langkah" aria-label="Langkah">${['Pilih soal', 'Pilih kelas', 'Mulai'].map((t, i) => `<li class="${i + 1 === n ? 'kini' : i + 1 < n ? 'sudah' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><b>${i + 1}</b>${t}</li>`).join('')}</ol>`;
  async function layarMulai(arg = {}) {
    const t = arg.tes && D.tes.find((x) => x.id === arg.tes); if (t) return layarKelas(t); bersih(); window.scrollTo?.(0, 0);
    const jalan = D.sesi.filter((s) => s.status === 'buka'), siap = D.sesi.filter((s) => s.status === 'siap');
    isi().innerHTML = `<h1>Mulai kuis</h1>${D.periode ? '' : '<p class="pesan salah">Belum ada semester aktif di website.</p>'}
      ${[...jalan, ...siap].map((s) => `<div class="berjalan ${s.status}"><div class="grow"><b>${e(s.judul)}</b><div class="kecil">${e(namaKelas(s.kelas))} · ${s.status === 'buka' ? 'sedang berjalan, ' + s.kumpul + ' dari ' + s.mulai + ' sudah mengumpulkan' : 'sudah disiapkan, belum dimulai'}</div></div><button class="tb ${s.status === 'buka' ? 'utama' : ''}" data-sesi="${s.id}">${s.status === 'buka' ? 'Buka layar kuis' : 'Lanjutkan'}</button></div>`).join('')}
      ${langkah(1)}${D.tes.length ? `${cipTes()}${D.tes.length > 8 ? '<input id="cari" type="search" placeholder="Cari judul tes" aria-label="Cari judul tes" autocomplete="off">' : ''}<div class="daftar" id="dtes"></div>` : '<div class="kartu"><h2>Belum ada soal</h2><p>Buat soal dulu. Bisa dibuatkan AI, ditulis sendiri, atau ditempel dari Word.</p></div>'}
      <button class="tb" data-buat style="justify-self:start">Buat soal baru</button>`;
    const gambar = () => { const q = $('#dtes'); if (!q) return; const d = tesTersaring(); q.innerHTML = d.map((x) => `<div>${barisTes(x)}<button class="tb" data-lihat="${x.id}">Lihat soal</button><button class="tb utama" data-pakai="${x.id}" ${x.jenis === 'soal' && !x.jumlah ? 'disabled' : ''}>Pilih soal ini</button></div>`).join('') || '<p class="redup" style="padding:14px 16px">Tidak ada tes yang cocok.</p>'; };
    if ($('#cari')) $('#cari').value = saring.q || ''; else saring.q = ''; gambar();
    isi().oninput = (ev) => { if (ev.target.id === 'cari') { saring.q = ev.target.value.trim(); gambar(); } };
    isi().onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; const x = b.dataset; if (x.sesi) return layarSesi(x.sesi); if (tekanCip(b)) return gambar(); if (x.lihat) return lihatSiswa(x.lihat, b); if ('buat' in x) return pindah('buat'); if (x.pakai) layarKelas(D.tes.find((y) => y.id === x.pakai)); };
  }
  function layarKelas(t) {
    const saya = bersih(), ketik = t.jenis === 'ketik', m = D.mapel.find((x) => x.id === t.mapel_id), kelas = (m?.kelas || []).filter((k) => !t.kelas?.length || t.kelas.includes(k)); window.scrollTo?.(0, 0);
    const P = { kelas: kelas.length === 1 ? kelas[0] : '', durasi: t.durasi, kolom: '', otomatis: true, pin: false, awas: !ketik, banding: '' }, lalu = D.sesi.filter((s) => s.jenis === 'ketik' && s.dibuka && s.tes_id !== t.id); let kol = null;
    if (ketik) P.banding = lalu.find((s) => /pre-?test/i.test(s.judul))?.id || '';
    isi().innerHTML = `<h1>Mulai kuis</h1>${langkah(2)}<section class="kartu"><div class="baris antara"><div class="grow"><b style="font-size:18px">${e(t.judul)}</b><div class="kecil redup">${e(ketTes(t))}</div></div><span class="baris"><button class="tb" data-lihat>Lihat soal</button><button class="tb" data-ganti>Ganti soal</button></span></div></section>
      <section class="kartu"><h2>${kelas.length > 1 ? 'Untuk kelas mana?' : 'Kelas'}</h2>${kelas.length ? `<div class="kelas" role="group" aria-label="Kelas">${kelas.map((k) => `<button data-kelas="${e(k)}" aria-pressed="${P.kelas === k}">${e(namaKelas(k))}</button>`).join('')}</div>` : '<p class="pesan">Belum ada kelasmu yang cocok untuk tes ini.</p>'}
      ${ketik ? '' : `<label class="f" for="jdurasi" style="max-width:260px">Waktu mengerjakan (menit)<input type="number" id="jdurasi" inputmode="numeric" min="1" max="240" value="${Math.round(t.durasi)}"></label><p class="kecil redup" style="margin-top:-8px">Hanya untuk kuis ini. Waktu di soalnya tetap ${angka(t.durasi)} menit.</p>`}
      <ul class="aturan" id="ringkasan"></ul><details id="lain"><summary>Pengaturan lain</summary><div class="kartudalam"><label class="f" for="jkolom">Masukkan nilai ke kolom<select id="jkolom" disabled><option value="">Pilih kelas dulu</option></select></label><p id="infokolom" class="kecil redup" hidden></p>
        <label class="c" id="wotomatis" hidden><input type="checkbox" id="jotomatis" checked><span>Langsung masukkan nilai begitu siswa mengumpulkan</span></label>
        ${ketik ? `<label class="f" for="jbanding">Bandingkan kemajuan dengan<select id="jbanding">${pilihan(lalu.map((s) => [s.id, s.judul + ' (' + tgl(s.dibuat) + ')']), P.banding, 'Isi sendiri nanti')}</select></label>` : '<label class="c"><input type="checkbox" id="jawas" checked><span>Awasi siswa: 3 peringatan kalau keluar dari halaman kuis, lalu terkunci</span></label>'}
        <label class="c"><input type="checkbox" id="jpin"><span>Siswa memakai PIN (untuk ulangan yang dikerjakan di luar kelas)</span></label></div></details></section>
      <div class="baris"><button class="tb utama besar" data-mulai ${P.kelas ? '' : 'disabled'}>Mulai kuis</button><button class="tb halus" data-nanti ${P.kelas ? '' : 'disabled'}>Siapkan saja, mulai nanti</button></div>`;
    const ringkas = () => { const k = kol?.kolom.find((x) => x.kat + '.' + x.kol === P.kolom); $('#ringkasan').innerHTML = [P.pin ? 'Siswa memilih namanya lalu mengisi PIN. Saat pertama masuk, siswa mengganti PIN dari kamu dengan PIN buatannya sendiri. Kartu dan reset PIN ada di Hasil Kuis, PIN siswa.' : 'Siswa memindai kode QR lalu mengetuk namanya. Satu nama hanya bisa dipakai di satu perangkat.', ketik ? '' : P.awas ? 'Siswa yang keluar dari halaman kuis diperingatkan, dan terkunci pada peringatan ketiga.' : 'Siswa tidak diawasi.', !P.kelas ? '' : k ? `Nilai ${P.otomatis ? 'langsung' : 'tidak langsung'} masuk ke ${k.nama}.` : 'Nilai hanya tersimpan di Hasil Kuis. Memasukkannya ke Input Nilai bisa kapan saja.'].filter(Boolean).map((x) => `<li>${e(x)}</li>`).join(''); };
    const pilihKelas = async (k) => {
      P.kelas = k; P.kolom = ''; kol = null; $$('[data-kelas]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.kelas === k)); $('[data-mulai]').disabled = $('[data-nanti]').disabled = !k; ringkas(); if (!k) return;
      const r = await minta('g.kolom', { mapel: t.mapel_id, kelas: k }, true); if (saya !== lihat || P.kelas !== k) return; kol = r; P.kolom = kolomCocok(t.judul, r?.kolom); const q = $('#jkolom'); q.innerHTML = pilihan((r?.kolom || []).filter((x) => !x.rubrik).map((x) => [x.kat + '.' + x.kol, namaKolom(x)]), P.kolom, 'Jangan dimasukkan dulu'); q.disabled = !r?.ada; $('#infokolom').hidden = !!r?.ada; $('#infokolom').textContent = 'Kolom nilai mapel ini belum ada di website.'; $('#wotomatis').hidden = !P.kolom; ringkas();
    };
    isi().onchange = (ev) => { const x = ev.target; if (x.id === 'jkolom') { P.kolom = x.value; $('#wotomatis').hidden = !P.kolom; } if (x.id === 'jotomatis') P.otomatis = x.checked; if (x.id === 'jpin') P.pin = x.checked; if (x.id === 'jawas') P.awas = x.checked; if (x.id === 'jbanding') P.banding = x.value; ringkas(); };
    isi().onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const x = b.dataset; if (x.kelas) return pilihKelas(x.kelas); if ('ganti' in x) return layarMulai(); if ('lihat' in x) return lihatSiswa(t.id, b);
      if (!('mulai' in x || 'nanti' in x)) return; if (!ketik) { const w = $('#jdurasi'); P.durasi = Number(w.value); if (!(Number.isInteger(P.durasi) && P.durasi >= 1 && P.durasi <= 240)) { w.focus(); return kabarDekat(w.closest('.kartu').querySelector('label'), 'Isi waktu dengan angka bulat, 1 sampai 240 menit.'); } } $$('.dekat').forEach((y) => y.remove()); b.disabled = true; const [kat, k] = P.kolom.split('.');
      const r = await minta('g.sesi.buat', { tes: t.id, kelas: P.kelas, buka: 'mulai' in x, ...(ketik ? {} : { durasi: P.durasi }), pin: P.pin, awas: P.awas, tujuan: kat ? { kat, kol: Number(k) } : null, otomatis: P.otomatis, pembanding: P.banding || null }); b.disabled = false; if (r && saya === lihat) layarSesi(r.id);
    };
    ringkas(); if (P.kelas) return pilihKelas(P.kelas);
  }

  // ================= satu kuis: layar QR saat berjalan, hasil sesudahnya =================
  async function layarSesi(id) {
    const saya = bersih(); isi().innerHTML = '<p class="redup">Memuat…</p>'; window.scrollTo?.(0, 0);
    const h = await minta('g.hasil', { id }); if (saya !== lihat || mati) return; if (!h) return ke(hal);
    let H = h; const kol = await minta('g.kolom', { mapel: h.sesi.mapel_id, kelas: h.sesi.kelas }, true); if (saya !== lihat || mati) return;
    isi().innerHTML = `<section class="papan"></section><section id="perlu" class="kartu perlu" hidden></section><div class="gulir"><table class="tumpuk" id="siswa"></table></div><section id="butir" class="kartu"></section><section id="nilai" class="kartu"></section>${h.sesi.jenis === 'ketik' ? '' : `<section id="cetaksoal" class="kartu"><h2>PDF soal untuk belajar di rumah</h2>${isianCetak(h.siswa)}</section>`}<button class="tb halus" data-balik style="justify-self:start">Semua kuis</button>`;
    /** halus = penyegaran otomatis: hanya bagian yang berubah. Sesudah tindakan guru semuanya digambar ulang, supaya pilihan yang ditolak server kembali seperti semula. */
    const tampil = (baru, halus) => { if (baru) H = baru; if (!halus) $$('.papan,#perlu,#nilai,#butir,#siswa td').forEach((x) => { x.isiLama = null; }); jagaIsian = !!halus; papan(H); perlu(H); tabel(H); butir(H); tujuan(H, kol); siswaCetak(H); jagaIsian = false; };
    const sidik = (x) => JSON.stringify(x, (k, v) => (k === 'sisaMs' ? undefined : v)), sibuk = () => akar.querySelector('dialog');
    tampil(); segar = setInterval(async () => { if (saya !== lihat || mati) return clearInterval(segar); if (H.sesi.status !== 'buka' || document.hidden || sibuk()) return; const b = await minta('g.hasil', { id }, true); if (!b || saya !== lihat || sibuk()) return; if (sidik(b) !== sidik(H)) tampil(b, true); else if (b.siswa.some((x) => x.coba?.sisaMs)) tampil(b, true); }, 5000); // tanpa perubahan, tombol tidak digambar ulang
    const aksiSiswa = async (a, d, t) => { const r = await minta(a, d); if (r && saya === lihat) { tampil(r); kabar(t); } return !!r; };
    isi().onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const x = b.dataset;
      if ('balik' in x) return pindah('hasil');
      if (x.status) { const jalan = H.siswa.filter((s) => s.coba && !s.coba.kumpul).length; if (x.status === 'tutup' && !(await tanya(akar, 'Tutup kuis?', (jalan ? `<b>${jalan} siswa masih mengerjakan.</b> Jawaban mereka yang sudah tersimpan langsung dikumpulkan. Jawaban di HP yang internetnya sedang putus belum tentu ikut. ` : '') + 'Setelah ditutup, siswa bisa melihat pembahasan.', 'Tutup kuis'))) return; b.disabled = true; const r = await minta('g.sesi.ubah', { id, status: x.status }); b.disabled = false; if (r) tampil(r); }
      if ('tambahwaktu' in x) pilihWaktu('Tambah waktu untuk semua', 'Berlaku untuk siswa yang masih mengerjakan dan yang baru masuk nanti. Yang sudah terkumpul tidak dibuka lagi; tambahkan lewat namanya kalau perlu.', (menit, ref) => aksiSiswa('g.sesi.waktu', { id, menit, ref }, `Waktu semua siswa ditambah ${menit} menit.`), id);
      if ('qr' in x) layarQr(H.sesi); if ('salinlink' in x) salin(opsi.alamatSiswa + '#' + H.sesi.kode, b);
      if (x.kunci) aksiSiswa('g.coba.buka', { id: x.kunci }, x.nama + ' bisa melanjutkan.');
      if (x.bantu) bantu(H.siswa.find((s) => s.coba?.id === x.bantu), H.sesi, aksiSiswa);
      if (x.resetpin) resetPin(H.sesi.kelas, x.resetpin, x.nama);
      if (x.jawaban) lihatJawaban(H.siswa.find((s) => s.hasil?.id === x.jawaban), H.sesi); if (x.isicetak) pilihIsi(b); if ('tampilkan' in x) tampilkanCetak(b, { sesi: H.sesi, siswa: H.siswa });
      if ('kirim' in x) { b.disabled = true; kirim(await minta('g.kirim', { id })); }
      if ('salinnilai' in x) salin(['Nama\tNilai' + (H.sesi.jenis === 'ketik' ? '\tKecepatan\tAkurasi' : ''), ...H.siswa.map((s) => [s.nama, angka(s.hasil?.nilai), ...(H.sesi.jenis === 'ketik' ? [s.hasil?.kpm ?? '', s.hasil?.akurasi ?? ''] : [])].join('\t'))].join('\n'), b);
    };
    isi().onchange = async (ev) => {
      const t = ev.target, kotak = t.closest('#siswa td'); let r;
      if (t.dataset.teknik) r = await minta('g.ketik.nilai', { id: t.dataset.teknik, teknik: t.value }); else if (t.dataset.awal) r = await minta('g.ketik.nilai', { id: t.dataset.awal, awal: t.value });
      else if (t.id === 'kolom') { const [kat, k] = t.value.split('.'); r = await minta('g.sesi.ubah', { id, tujuan: kat ? { kat, kol: Number(k) } : null }); } else if (t.id === 'otomatis') r = await minta('g.sesi.ubah', { id, otomatis: t.checked }); else if (t.id === 'pakaipin') r = await minta('g.sesi.ubah', { id, pin: t.checked }); else if (t.id === 'pakaiawas') r = await minta('g.sesi.ubah', { id, awas: t.checked });
      // hanya bagian yang berubah yang digambar ulang: angka yang sedang diketik untuk siswa berikutnya tidak boleh hilang. Yang ditolak kembali seperti semula.
      if (saya !== lihat) return; if (!kotak) return tampil(r || undefined); if (!r) kotak.isiLama = null; tampil(r || undefined, true);
    };
    function kirim(r) {
      if (!r) return tampil(); tampil(r); const n = (x) => r.kirim.filter((k) => k.hasil === x), beda = n('beda'), tolak = n('tolak'), belum = n('belum');
      if (tolak.length) return kabar(`${tolak.length} nilai belum masuk: ${tolak[0].alasan}`, 'salah');
      if (!beda.length) return kabar(`${n('terkirim').length} nilai dimasukkan, ${n('sama').length} sudah sama${belum.length ? ', ' + belum.length + ' menunggu penilaian teknik' : ''}.`);
      const d = dialog(akar, `<h2>${beda.length} siswa sudah punya nilai lain</h2><p>Nilai di kolom itu tidak diubah. Centang yang ingin diganti dengan nilai kuis.</p><div class="gulir"><table><thead><tr><th>Ganti</th><th>Nama</th><th class="angka">Sekarang</th><th class="angka">Kuis</th></tr></thead><tbody>${beda.map((k) => `<tr><td><input type="checkbox" value="${k.siswa}" aria-label="Ganti nilai ${e(k.nama)}"></td><td>${e(k.nama)}</td><td class="angka">${e(angka(k.ada))}</td><td class="angka">${e(angka(k.nilai))}</td></tr>`).join('')}</tbody></table></div><div class="baris"><button class="tb utama" data-ya>Ganti yang dicentang</button><button class="tb" data-batal>Biarkan</button></div>`);
      d.querySelector('[data-ya]').onclick = async () => { const timpa = [...d.querySelectorAll(':checked')].map((c) => c.value); d.close(); if (timpa.length) { const b = await minta('g.kirim', { id, timpa }); if (b) { tampil(b); kabar(timpa.length + ' nilai diganti.'); } } };
    }
  }
  const pendek = () => (opsi.alamatSiswa || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
  /** Menulis isi hanya kalau berubah. Tombol yang sedang ditekan guru tidak boleh diganti di tengah ketukan oleh penyegaran 5 detik. */
  let jagaIsian = false;   // selama digambar ulang sendiri, kotak yang sedang diisi guru dibiarkan
  const diisi = (el) => { const f = akar.getRootNode().activeElement; return jagaIsian && f && el.contains(f) && (f.tagName === 'SELECT' || (f.tagName === 'INPUT' && f.type !== 'checkbox')); };
  const tulis = (el, html) => { if (el.isiLama !== html && !(el.isiLama && diisi(el))) { el.innerHTML = html; el.isiLama = html; } };
  function papan({ sesi: s, siswa }) {
    const kerja = siswa.filter((x) => x.coba && !x.coba.kumpul).length, kumpul = siswa.filter((x) => x.hasil).length, nilai = siswa.map((x) => x.hasil?.nilai).filter((x) => x !== null && x !== undefined), rata = nilai.length ? Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length) : null, buka = s.status === 'buka', p = $('.papan');
    p.className = 'papan ' + s.status; const hitung = `<dl><div><dt>Belum masuk</dt><dd>${siswa.filter((x) => !x.coba).length}</dd></div><div><dt>Mengerjakan</dt><dd>${kerja}</dd></div><div><dt>Terkumpul</dt><dd>${kumpul}</dd></div>${rata === null ? '' : `<div><dt>Rata-rata</dt><dd>${rata}</dd></div>`}</dl>`;
    const judul = `<div><h1>${e(s.judul)}</h1><p class="redup">${e(namaKelas(s.kelas))} · ${STATUS[s.status][0].toLowerCase()}${s.jenis === 'ketik' ? '' : ` · waktu ${angka(s.durasi)} menit${s.tambahan ? ` + ${s.tambahan} menit tambahan` : ''}`}</p></div>`;
    if (!buka) { tulis(p, `${judul}${s.status === 'tutup' ? hitung : '<p>Siswa belum bisa masuk. Tekan Mulai kuis kalau kelas sudah siap, lalu kode QR tampil di sini.</p>'}<div class="baris"><button class="tb ${s.status === 'siap' ? 'utama besar' : ''}" data-status="buka">${s.status === 'siap' ? 'Mulai kuis' : 'Buka lagi'}</button></div>`); return; }
    const sudah = p.querySelector('.qrkuis'), qr = sudah && sudah.dataset.kode === s.kode ? sudah.innerHTML : opsi.alamatSiswa ? qrSvg(buatQR(opsi.alamatSiswa + '#' + s.kode), 'Kode QR untuk membuka kuis') : '';   // QR tidak dihitung ulang tiap penyegaran
    tulis(p, `<div class="papandua">${qr ? `<div class="qrkuis" data-kode="${s.kode}">${qr}</div>` : ''}<div class="papanisi">${judul}<ol class="carasiswa"><li>Pindai kode QR dengan kamera HP</li><li>Ketuk namamu${s.pakai_pin ? ', isi PIN' : ''}</li><li>Tekan Mulai</li></ol><p class="kecil redup">Tanpa pindai: buka <b>${e(pendek())}</b> lalu ketik kode</p><div class="kodebesar" aria-label="Kode kuis ${s.kode}">${kodeTeks(s.kode)}</div>${hitung}<div class="baris">${opsi.alamatSiswa ? '<button class="tb utama" data-qr>Tampilkan sebesar layar</button><button class="tb" data-salinlink>Salin tautan</button>' : ''}${s.jenis === 'ketik' ? '' : '<button class="tb" data-tambahwaktu>Tambah waktu</button>'}<button class="tb" data-status="tutup">Tutup kuis</button></div></div></div>`);
  }
  /** Siswa yang perlu tindakan guru sekarang. */
  function perlu({ siswa }) {
    const k = siswa.filter((x) => x.coba?.terkunci), t = siswa.filter((x) => x.coba?.ditolak && !x.coba.kumpul && !x.coba.dilepas), p = $('#perlu'); p.hidden = !k.length && !t.length;
    tulis(p, k.map((x) => `<div class="baris antara"><span><b>${e(x.nama)} terkunci.</b> Keluar dari halaman kuis ${x.coba.peringatan.length} kali.</span><button class="tb utama" data-kunci="${x.coba.id}" data-nama="${e(x.nama)}">Buka kunci</button></div>`).join('') + t.map((x) => `<div class="baris antara"><span>Nama <b>${e(x.nama)}</b> dicoba lagi ${x.coba.ditolak} kali dari perangkat lain.</span><button class="tb" data-bantu="${x.coba.id}">Bantu</button></div>`).join(''));
  }
  /** Pilih 5, 10, 15, atau angka sendiri. ref menandai satu keputusan, supaya tekan dua kali, atau mengulang karena internet putus, tidak menambah dua kali. */
  const tunda = {};
  function pilihWaktu(judul, ket, jalan, siapa) {
    const d = dialog(akar, `<h2>${e(judul)}</h2><p>${e(ket)}</p><div class="cip besar">${[5, 10, 15].map((m) => `<button type="button" data-menit="${m}">${m} menit</button>`).join('')}</div><form class="baris" novalidate><label class="f" for="menitsendiri" style="flex:1 1 140px">Atau isi sendiri (menit)<input type="number" id="menitsendiri" inputmode="numeric" min="1" max="60"></label><button class="tb utama" style="align-self:end">Tambah</button></form><p class="pesan salah" role="alert" hidden></p><button type="button" class="tb halus" data-batal style="justify-self:start">Batal</button>`); let sudah = false;
    const kirim = (m) => { if (sudah) return; if (!(Number.isInteger(m) && m >= 1 && m <= 60)) { const p = d.querySelector('.pesan'); p.textContent = 'Isi 1 sampai 60 menit.'; p.hidden = false; return; } sudah = true; d.close(); const k = siapa + '|' + m, ref = (tunda[k] ||= idBaru('w')); Promise.resolve(jalan(m, ref)).then((ok) => { if (ok) delete tunda[k]; }); };
    d.querySelector('.cip').onclick = (ev) => { const m = ev.target.closest('button')?.dataset.menit; if (m) kirim(Number(m)); }; d.querySelector('form').onsubmit = (ev) => { ev.preventDefault(); kirim(Number(d.querySelector('input').value)); };
  }
  function bantu(x, s, jalan) {
    if (!x) return; const c = x.coba, id = c.id, b = (k, j, t) => `<button type="button" data-b="${k}"><b>${j}</b><span class="kecil redup">${t}</span></button>`, soal = s.jenis !== 'ketik';
    const d = dialog(akar, `<h2>${e(x.nama)}</h2>${c.peringatan.length ? `<p>Keluar dari halaman kuis: ${c.peringatan.map((y) => `${jam(y.waktu)} (${y.detik} detik)`).join(', ')}.</p>` : ''}<div class="pilihcara">${!c.kumpul ? (c.terkunci ? b('kunci', 'Buka kunci', 'Siswa lanjut dari soal terakhir dengan 3 kesempatan baru.') : '') + (soal ? b('waktu', 'Tambah waktu', 'Hanya untuk siswa ini.') : '') + b('lanjut', 'Ganti HP atau laptop', 'Nama dilepas. Jawabannya diteruskan di perangkat baru.') + b('salah', 'Salah pilih nama', 'Nama dikembalikan ke pemiliknya, yang mulai dari awal.') : (soal && c.cara !== 'siswa' && s.status === 'buka' ? b('waktu', 'Tambah waktu', 'Kuisnya dibuka lagi untuk siswa ini.') : '') + (c.bolehUlang ? '<p>Siswa ini sudah boleh mengerjakan ulang.</p>' : b('ulang', 'Izinkan mengerjakan ulang', 'Dari awal, dengan kode yang sama. Nilai terakhir yang dipakai.'))}${s.pakai_pin ? b('pin', 'Lupa PIN', 'Kamu mendapat PIN sementara untuk siswa ini. Jawabannya tetap ada.') : ''}</div><button class="tb" data-batal style="justify-self:start">Tutup</button>`);
    d.querySelector('.pilihcara').onclick = (ev) => { const k = ev.target.closest('button')?.dataset.b; if (!k) return; d.close(); const n = x.nama; if (k === 'pin') resetPin(s.kelas, x.id, n); if (k === 'kunci') jalan('g.coba.buka', { id }, n + ' bisa melanjutkan.'); if (k === 'waktu') pilihWaktu('Tambah waktu ' + n, 'Hanya untuk siswa ini.', (menit, ref) => jalan('g.coba.waktu', { id, menit, ref }, `Waktu ${n} ditambah ${menit} menit.`), id); if (k === 'lanjut') jalan('g.coba.lepas', { id, cara: 'lanjut' }, 'Nama ' + n + ' sudah dilepas. Minta siswa memindai lagi dan memilih namanya.'); if (k === 'salah') jalan('g.coba.lepas', { id, cara: 'ulang' }, 'Nama ' + n + ' bisa dipilih lagi.'); if (k === 'ulang') jalan('g.coba.ulang', { id }, n + ' boleh masuk lagi dengan kode yang sama.'); };
  }
  /** QR hanya berisi alamat halaman siswa dan kode kuis; nama tetap dipilih siswa. */
  function layarQr(s) {
    const alamat = opsi.alamatSiswa + '#' + s.kode, m = buatQR(alamat), judul = s.judul + ' · ' + namaKelas(s.kelas), kanvas = () => qrKanvas(m, { judul, kode: kodeTeks(s.kode), alamat: pendek() });
    const d = dialog(akar, `<div class="lembarqr"><h2>${e(judul)}</h2>${qrSvg(m, 'Kode QR untuk membuka kuis')}<p class="kodeqr">${kodeTeks(s.kode)}</p><p>Pindai dengan kamera HP, lalu ketuk namamu${s.pakai_pin ? ' dan isi PIN' : ''}.</p><p class="kecil">Tanpa pindai: buka <b>${e(pendek())}</b> lalu ketik kodenya.</p></div>
      ${s.jenis === 'ketik' ? '<p class="pesan">Tes mengetik mengukur 10 jari, jadi sebaiknya dikerjakan di laptop. Siswa yang membukanya di HP diberi peringatan.</p>' : ''}
      <div class="baris tengah"><button class="tb" data-batal>Tutup</button><button class="tb halus" data-unduh>Unduh gambar</button><button class="tb halus" data-cetak>Cetak</button></div>`); d.classList.add('layarqr');
    d.querySelector('[data-unduh]').onclick = () => kanvas().toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'QR ' + judul.replace(/[^\p{L}\p{N} -]+/gu, '').replace(/ +/g, ' ').trim() + ' ' + s.kode + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); });
    d.querySelector('[data-cetak]').onclick = () => {   // dicetak dari halaman utama, supaya sama hasilnya di dalam website
      const g = document.createElement('img'), st = document.createElement('style'); g.className = 'cetakqr'; g.src = kanvas().toDataURL('image/png'); st.textContent = '.cetakqr{display:none}@media print{body>*{display:none!important}body>img.cetakqr{display:block!important;width:170mm;margin:10mm auto}}'; document.body.append(st, g);
      const beres = () => { g.remove(); st.remove(); window.removeEventListener('afterprint', beres); }; window.addEventListener('afterprint', beres); (g.decode ? g.decode() : Promise.resolve()).catch(() => {}).then(() => window.print());
    };
  }
  function tujuan({ sesi: s, siswa }, kol) {
    const ada = kol?.ada, belum = siswa.filter((x) => x.hasil && x.hasil.nilai !== null && !x.kirim?.sama).length, masuk = siswa.filter((x) => x.kirim?.sama).length, terbuka = $('#aturkuis')?.open;
    tulis($('#nilai'), `<h2>Nilai</h2>${s.dinilai ? '' : '<p>Tes ini hanya mengukur kecepatan, jadi tidak ada nilai yang dimasukkan.</p>'}${s.dinilai && !ada ? '<p class="pesan">Kolom nilai mapel ini belum ada di website. Sementara ini pakai "Salin nilai".</p>' : ''}
      ${s.dinilai && ada ? `<label class="f" for="kolom" style="max-width:420px">Masukkan ke kolom Input Nilai<select id="kolom">${pilihan(kol.kolom.filter((x) => !x.rubrik).map((x) => [x.kat + '.' + x.kol, namaKolom(x)]), s.tujuan ? s.tujuan.kat + '.' + s.tujuan.kol : '', 'Jangan dimasukkan dulu')}</select></label>${s.tujuan ? `<label class="c"><input type="checkbox" id="otomatis" ${s.otomatis ? 'checked' : ''}><span>Langsung masukkan nilai begitu siswa mengumpulkan</span></label><p class="kecil redup">${masuk} nilai sudah masuk${belum ? ', ' + belum + ' belum' : ''}.</p>` : ''}` : ''}
      <div class="baris">${s.dinilai && ada && s.tujuan ? `<button class="tb ${belum ? 'utama' : ''}" data-kirim>Masukkan nilai sekarang</button>` : ''}<button class="tb" data-salinnilai>Salin nilai</button></div>
      ${s.status === 'tutup' ? '' : `<details id="aturkuis" ${terbuka ? 'open' : ''}><summary>Pengaturan kuis ini</summary><div class="kartudalam">${s.jenis === 'ketik' ? '' : `<label class="c"><input type="checkbox" id="pakaiawas" ${s.awas ? 'checked' : ''}><span>Awasi siswa: 3 peringatan kalau keluar dari halaman kuis, lalu terkunci</span></label>`}<label class="c"><input type="checkbox" id="pakaipin" ${s.pakai_pin ? 'checked' : ''}><span>Siswa memakai PIN</span></label></div></details>`}`);
  }
  function tabel({ sesi: s, siswa }) {
    const ketik = s.jenis === 'ketik', awas = !ketik && (s.awas || siswa.some((x) => x.coba?.peringatan.length)), kepala = ketik ? ['Nama', 'Status', 'Kecepatan', 'Akurasi', ...(s.dinilai ? ['Pre-test', 'Teknik', 'Nilai'] : []), ''] : ['Nama', 'Status', ...(awas ? ['Keluar halaman'] : []), 'Benar', 'Nilai', ''];
    const TEK = [[4, '4: semua tepat'], [3, '3: 1 butir belum'], [2, '2: 2 butir belum'], [1, '1: 3-4 butir belum']];
    const T = $('#siswa'), baris = siswa.map((x) => {
      const c = x.coba, h = x.hasil; let st = '<span class="cap">Belum masuk</span>';
      if (c && !c.kumpul) st = (c.terkunci ? '<span class="cap err">Terkunci</span>' : c.diluar ? `<span class="cap err">Di luar halaman sejak ${jam(c.diluar)}</span>` : c.dilepas ? '<span class="cap wrn">Nama dilepas, menunggu masuk lagi</span>' : '<span class="cap wrn">Mengerjakan</span>') + ` <span class="kecil redup">${ketik ? '' : c.terjawab + ' dari ' + s.jumlah + ' dijawab, '}sisa ${jamTeks(c.sisaMs)}</span>`; else if (c) st = `<span class="cap ok">Terkumpul</span>${c.cara === 'waktu' ? ` <span class="kecil redup">waktu habis${c.susulan ? ', jawaban terakhir menyusul ' + jam(c.susulan) + ' karena internetnya putus' : ''}</span>` : c.cara === 'guru' ? ' <span class="kecil redup">saat kuis ditutup</span>' : ''}${c.bolehUlang ? ' <span class="kecil redup">boleh ulang</span>' : ''}`;
      const sel = [e(x.nama), st];
      if (ketik) { sel.push(h ? h.kpm + ' kpm' : '', h ? h.akurasi + '%' : ''); if (s.dinilai) sel.push(h ? `<input type="number" min="0" max="200" data-awal="${h.id}" value="${h.penilaian?.awal ?? ''}" aria-label="Kecepatan pre-test ${e(x.nama)}" style="width:84px">` : '', h ? `<select data-teknik="${h.id}" aria-label="Skor teknik ${e(x.nama)}">${pilihan(TEK, h.penilaian?.teknik, 'Pilih')}</select>` : '', h ? `<b>${h.nilai === null ? 'menunggu' : angka(h.nilai)}</b>` : ''); }
      else { if (awas) sel.push(c?.peringatan.length ? `${c.peringatan.length} kali <span class="kecil redup">${c.peringatan.slice(-3).map((y) => jam(y.waktu)).join(', ')}</span>` : ''); sel.push(h ? `${h.benar} dari ${s.jumlah}` : '', h ? `<b>${angka(h.nilai)}</b>` : ''); }
      sel.push(c ? `<span class="baris" style="gap:6px">${c.terkunci ? `<button class="tb utama" data-kunci="${c.id}" data-nama="${e(x.nama)}">Buka kunci</button>` : ''}${h ? `<button class="tb" data-jawaban="${h.id}" data-nama="${e(x.nama)}">Jawaban</button>` : ''}${s.status === 'buka' ? `<button class="tb" data-bantu="${c.id}" aria-label="Bantu ${e(x.nama)}">Bantu</button>` : ''}</span>` : s.pakai_pin && s.status === 'buka' ? `<button class="tb" data-resetpin="${e(x.id)}" data-nama="${e(x.nama)}">Reset PIN</button>` : '');
      return sel;
    }), kunci = kepala.join() + siswa.map((x) => x.id).join();
    if (T.kunci !== kunci) { T.kunci = kunci; T.innerHTML = `<thead><tr>${kepala.map((k) => `<th>${k || '<span class="redup">Tindakan</span>'}</th>`).join('')}</tr></thead><tbody>${baris.map((sel) => `<tr>${sel.map((_, i) => `<td data-l="${kepala[i]}"></td>`).join('')}</tr>`).join('')}</tbody>`; }
    baris.forEach((sel, i) => sel.forEach((v, j) => tulis(T.tBodies[0].rows[i].cells[j], v)));
  }
  /** Cara nilai tes mengetik dihitung, dengan batas skor tes itu sendiri. */
  function caraNilai(s, siswa) {
    const r = s.rubrik, a = (x, sat) => `<td>${x[0]}${sat} ke atas</td><td>${x[1]} sampai ${x[0] - 1}${sat}</td><td>${x[2]} sampai ${x[1] - 1}${sat}</td><td>di bawah ${x[2]}${sat}</td>`, n = siswa.filter((x) => x.hasil && !x.hasil.penilaian?.teknik).length, pra = siswa.filter((x) => x.hasil?.penilaian?.teknik && x.hasil.nilai === null).length;
    if (!s.dinilai) return '<h2>Cara nilainya</h2><p>Tes ini hanya mengukur kecepatan dan akurasi, dihitung otomatis. Tidak ada nilai.</p>';
    return `<h2>Cara nilainya</h2><p>Ada 4 bagian, masing-masing skor 1 sampai 4. <b>Nilai = jumlah skor : 16 x 100.</b> Tiga bagian dihitung otomatis, satu bagian kamu yang menilai.</p>${n || pra ? `<p class="pesan">${n ? `${n} siswa menunggu skor teknik darimu.` : ''}${pra ? ` ${pra} siswa belum punya angka pre-test.` : ''} Nilainya keluar setelah itu diisi di tabel.</p>` : ''}
      <div class="gulir"><table><thead><tr><th>Bagian</th><th>Dinilai oleh</th><th>4</th><th>3</th><th>2</th><th>1</th></tr></thead><tbody><tr><td><b>Kecepatan</b></td><td>Otomatis</td>${a(r.kpm, ' kpm')}</tr><tr><td><b>Akurasi</b></td><td>Otomatis</td>${a(r.akurasi, '%')}</tr><tr><td><b>Kemajuan</b></td><td>Otomatis, dari pre-test</td>${['naik ' + r.naik[0] + ' kpm ke atas', 'naik ' + r.naik[1] + ' kpm ke atas', 'naik ' + r.naik[2] + ' kpm ke atas', 'kurang dari itu'].map((x) => `<td>${x}</td>`).join('')}</tr><tr><td><b>Teknik</b></td><td><b>Kamu</b></td><td>semua tepat</td><td>1 belum</td><td>2 belum</td><td>3 atau 4 belum</td></tr></tbody></table></div>
      <p class="kecil redup">kpm = kata per menit (5 huruf benar dihitung 1 kata). Teknik ada 4 butir: jari di home row, pembagian jari, tidak melihat keyboard, dan postur. Amati saat siswa mengetik. Menempel teks sudah ditolak.</p>`;
  }
  function butir({ sesi, siswa, butir: b }) {
    if (sesi.jenis === 'ketik') { const p = $('#butir'); p.hidden = false; tulis(p, caraNilai(sesi, siswa)); return; }
    const p = $('#butir'), d = b.filter((x) => x.dijawab).sort((x, y) => x.benar / x.dijawab - y.benar / y.dijawab); p.hidden = !d.length; if (!d.length) return;
    p.innerHTML = `<h2>Soal yang paling sulit</h2>${d.slice(0, 5).map((x) => { const n = Math.round((100 * x.benar) / x.dijawab), no = b.indexOf(x) + 1; return `<div style="display:grid;gap:5px;grid-template-columns:minmax(0,1fr)"><div class="baris antara" style="flex-wrap:nowrap"><span class="duabaris" style="min-width:0;flex:1 1 0">${no}. ${e(polos(x.teks.split('\n').filter((l) => !/^\s*\|?.*\|.*$/.test(l)).join('\n') || x.teks))}</span><b style="white-space:nowrap">${n}% benar</b></div><div class="batang"><i style="width:${n}%"></i></div></div>`; }).join('')}`;
  }
  // ---------- PDF soal ----------
  const ISI = [['soal', 'Soal saja', 'Untuk dikerjakan lagi. Tanpa kunci.'], ['kunci', 'Soal dan kunci', 'Dengan kunci dan pembahasan.'], ['hasil', 'Hasil satu siswa', 'Jawaban siswa, benar atau salah, kunci, dan nilai.']];
  /** Pilihan isi PDF. siswa = daftar siswa di Hasil Kuis; tanpa siswa hanya soal dan kunci. */
  const isianCetak = (siswa) => `<div class="pilihcara" role="group" aria-label="Isi PDF">${ISI.filter((x) => siswa || x[0] !== 'hasil').map(([k, n, t], i) => `<button type="button" data-isicetak="${k}" aria-pressed="${!i}"><b>${n}</b><span class="kecil redup">${t}</span></button>`).join('')}</div>${siswa ? '<label class="f" id="wsiswacetak" for="siswacetak" style="max-width:420px" hidden>Siswa<select id="siswacetak"></select></label>' : ''}<div class="baris"><button type="button" class="tb utama" data-tampilkan>Tampilkan</button><span class="kecil redup">Dilihat dulu, lalu bisa dicetak atau diunduh sebagai PDF.</span></div>`;
  function pilihIsi(b) { const k = b.closest('.kartu,dialog'); k.querySelectorAll('[data-isicetak]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const w = k.querySelector('#wsiswacetak'); if (w) w.hidden = b.dataset.isicetak !== 'hasil'; }
  /** Daftar siswa yang sudah mengumpulkan ikut bertambah selama kuis berjalan; pilihan guru tidak berubah. */
  function siswaCetak({ siswa }) { const p = $('#siswacetak'); if (!p) return; const a = siswa.filter((x) => x.hasil), sidik = a.map((x) => x.hasil.id + x.nama).join('|'); if (p.sidik === sidik) return; const v = p.value; p.innerHTML = a.length ? pilihan(a.map((x) => [x.id, x.nama]), v) : '<option value="">Belum ada yang mengumpulkan</option>'; p.sidik = sidik; }
  /** Hasil siswa disusun menurut nomor di lembar soal, bukan urutan acak di layarnya. */
  const urutNaskah = (hasil, naskah) => { const no = Object.fromEntries(naskah.map((s, i) => [s.id, i + 1])); return hasil.map((q) => ({ ...q, no: no[q.id] })).sort((a, b) => (a.no || 999) - (b.no || 999)); };
  const kelasJalan = (a) => [...new Set(a.map((y) => y.kelas))].sort((x, y) => x.localeCompare(y, 'id', { numeric: true })).map(namaKelas).join(' dan ');
  /** sumber: { tes: id } dari Buat Soal, atau { sesi, siswa } dari Hasil Kuis. */
  async function tampilkanCetak(b, sumber) {
    const kotak = b.closest('.kartu,dialog'), mode = sumber.mode || kotak.querySelector('[data-isicetak][aria-pressed=true]').dataset.isicetak, x = mode === 'hasil' ? sumber.orang || sumber.siswa.find((y) => y.id === kotak.querySelector('#siswacetak').value && y.hasil) : null;
    kotak.querySelectorAll(':scope .dekat').forEach((y) => y.remove()); const gagal = (t) => { const p = document.createElement('p'); p.className = 'pesan salah dekat'; p.setAttribute('role', 'alert'); p.textContent = t; b.closest('.baris').after(p); p.scrollIntoView?.({ block: 'nearest' }); };
    if (mode === 'hasil' && !x) return gagal('Belum ada siswa yang mengumpulkan kuis ini.');
    const teks = b.textContent, saya = lihat; b.disabled = true; b.textContent = 'Menyiapkan…';
    try {
      const tanyaServer = async (aksi, d) => { let r; try { r = await panggil(aksi, d); } catch (_) { r = { ok: false, error: 'Internet terputus. Coba lagi.' }; } if (!r.ok) { if (r.code === 'AUTH') opsi.keluar?.(r.error); throw new Error(r.error); } return r.data; };
      const d = await tanyaServer('g.soal.cetak', sumber.sesi ? { sesi: sumber.sesi.id } : { tes: sumber.tes }), h = x && (await tanyaServer('g.hasil.siswa', { id: x.hasil.id })); if (mati || saya !== lihat) return;
      if (mode !== 'soal' && d.jalan.length) { const k = (st) => kelasJalan(d.jalan.filter((y) => y.status === st)), buka = k('buka'), siap = k('siap'); if (!(await tanya(akar, 'Kuncinya masih dipakai', `${buka ? `Kuis dengan soal ini <b>sedang berjalan di ${e(buka)}</b>. ` : ''}${siap ? `Kuis dengan soal ini <b>sudah disiapkan untuk ${e(siap)}</b> dan belum selesai. ` : ''}Kalau lembar ini sampai ke siswa sekarang, mereka tahu kuncinya.`, 'Tetap tampilkan'))) return; }
      const [J, F, gambar] = await Promise.all([muatPdf(), muatHuruf(), siapkanFoto({ ...d.gambar, ...(h?.gambar || {}) })]); if (mati || saya !== lihat) return;
      const hal = lembarSoal(J, { mode, ...d, mapel: mapelNama(d.mapel_id), kelas: d.kelas, soal: h ? urutNaskah(h.soal, d.soal) : d.soal, gambar, siswa: x && { nama: x.nama, nilai: x.hasil.nilai, benar: x.hasil.benar, waktu: x.coba?.kumpul ? tgl(x.coba.kumpul) : '' } }), nama = { soal: 'Soal', kunci: 'Soal dan kunci', hasil: 'Hasil ' + (x?.nama || '') }[mode] + ' - ' + d.judul;
      layarCetak(akar, J, { judul: nama, hal, nama, pasangHuruf: F.pasang, ket: mode === 'soal' ? (d.jalan.length ? `Tidak ada kuncinya. Kuis dengan soal ini belum selesai di ${e(kelasJalan(d.jalan))}, jadi bagikan setelah itu.` : 'Tidak ada kuncinya, jadi bisa dibagikan ke siswa.') : mode === 'kunci' ? 'Ada kuncinya. Bagikan setelah semua kelas selesai mengerjakan.' : 'Ada jawaban siswa ini dan kuncinya. Berikan hanya ke siswa yang bersangkutan.' });
    } catch (y) { gagal(y.message); } finally { b.disabled = false; b.textContent = teks; }
  }
  /** Jendela yang sama untuk satu tes di Buat Soal. */
  function cetakTes(t) { const d = dialog(akar, `<h2>PDF soal: ${e(t.judul)}</h2>${isianCetak()}<button type="button" class="tb halus" data-batal style="justify-self:start">Tutup</button>`); d.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b?.dataset.isicetak) pilihIsi(b); if (b && 'tampilkan' in b.dataset) tampilkanCetak(b, { tes: t.id }); }); }
  async function lihatJawaban(orang, sesi) { const { nama } = orang, { id } = orang.hasil;
    const r = await minta('g.hasil.siswa', { id }); if (!r) return; Object.assign(GB, r.gambar || {});
    const d = dialog(akar, `<h2>Jawaban ${e(nama)}</h2>${r.soal ? r.soal.map((s, i) => `<div class="bahas"><div class="baris antara"><h3>Soal ${i + 1}</h3>${capHasil(s)}</div>${tinjau(s, GB)}</div>`).join('') : `<p>${r.hasil.salah} huruf salah dari ${r.hasil.huruf} huruf, selama ${r.hasil.detik} detik.</p><h3>Ketikan siswa</h3><p>${e(r.ketikan) || 'kosong'}</p><h3>Teks asli</h3><p class="redup">${e(r.teks)}</p>`}<div class="baris"><button class="tb" data-batal>Tutup</button>${r.soal ? '<button class="tb" data-pdfhasil>Tampilkan sebagai PDF</button>' : ''}</div>`); d.classList.add('lebar'); d.querySelector('[data-pdfhasil]')?.addEventListener('click', (ev) => tampilkanCetak(ev.target, { sesi, mode: 'hasil', orang }));
  }
  const gambarTes = (t) => [...new Set((t.isi.soal || []).flatMap((s) => [...(s.gambar || []), ...(s.opsiGambar || []), ...(s.pasanganGambar || [])]).filter(Boolean))];
  async function siapkanGambar(t) { const n = gambarTes(t).filter((x) => !GB[x]); if (n.length) Object.assign(GB, (await minta('g.gambar.tautan', { nama: n }, true)) || {}); return GB; }
  /** Pratinjau: halaman siswa yang sesungguhnya, dijalankan di browser guru saja. Tidak ada yang tersimpan atau terkirim. */
  async function lihatSiswa(tes, tombol) {
    $$('.dekat').forEach((x) => x.remove()); if (tombol) tombol.disabled = true; const t = typeof tes === 'string' ? await minta('g.tes.ambil', { id: tes }, false, tombol) : JSON.parse(JSON.stringify(tes)); if (t) await siapkanGambar(t); if (tombol) tombol.disabled = false; if (!t) return;
    let P; try { P = buatPratinjau(t.judul ? t : { ...t, judul: 'Tes tanpa judul' }, { kelas: t.isi.kelas?.[0] || D.mapel.find((m) => m.id === t.mapel_id)?.kelas[0] || '', tautan: GB }); } catch (x) { return kabarDekat(tombol, 'Soal belum bisa ditampilkan. ' + x.message); }
    const d = dialog(akar, `<div class="baris antara"><h2>Yang dilihat siswa</h2><span class="cip" role="group" aria-label="Ukuran layar"><button data-u="hp" aria-pressed="true">HP</button><button data-u="laptop" aria-pressed="false">Laptop</button></span><button class="tb" data-batal>Tutup</button></div><div class="bingkai hp"></div>`), k = d.querySelector('.bingkai'); d.classList.add('pratinjau');
    let H = null; if (opsi.alamatSiswa) { window.KUIS_PRATINJAU = P; const f = document.createElement('iframe'); f.title = 'Pratinjau halaman siswa'; f.src = opsi.alamatSiswa + '#pratinjau'; k.append(f); } else { const q = document.createElement('div'); q.className = 'dalam'; k.append(q); H = pasangSiswa(q, P.panggil, { pratinjau: true, kode: P.kode }); }
    d.querySelector('.cip').onclick = (ev) => { const u = ev.target.closest('button')?.dataset.u; if (!u) return; k.className = 'bingkai ' + u; d.querySelectorAll('[data-u]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.u === u)); }; d.addEventListener('close', () => { H?.hentikan(); delete window.KUIS_PRATINJAU; });
  }

  // ================= hasil kuis =================
  function layarHasil(bagian = 'kuis') {
    bersih(); window.scrollTo?.(0, 0); isi().innerHTML = `<h1>Hasil kuis</h1>${bagian === 'kuis' ? '<p>Daftar kuis yang sudah kamu siapkan atau jalankan, lengkap dengan nilai dan jawaban siswanya. Daftar soalnya ada di <button class="taut" data-kebuat>Buat Soal</button>.</p>' : ''}<div class="cip" role="group" aria-label="Bagian">${[['kuis', 'Semua kuis'], ['rekap', 'Rekap per kelas'], ['pin', 'PIN siswa']].map(([k, t]) => `<button data-bagian="${k}" aria-pressed="${k === bagian}">${t}</button>`).join('')}</div><div id="bagian" class="tumpukan"></div>`;
    $('.cip').onclick = (ev) => { const b = ev.target.closest('button'); if (b) layarHasil(b.dataset.bagian); }; $('[data-kebuat]')?.addEventListener('click', () => pindah('buat')); if (bagian === 'rekap') return layarRekap(); if (bagian === 'pin') return layarPin();
    $('#bagian').innerHTML = D.sesi.length ? `<div class="daftar">${D.sesi.map((s) => `<div><div class="grow"><b>${e(s.judul)}</b><div class="kecil redup">${e(mapelNama(s.mapel_id))} · ${e(namaKelas(s.kelas))} · ${tgl(s.dibuka || s.dibuat)}</div>${s.penjalan ? `<div class="kecil redup">Dijalankan oleh ${e(s.penjalan)}</div>` : ''}</div><span class="kecil">${s.kumpul} terkumpul${s.mulai > s.kumpul ? ', ' + (s.mulai - s.kumpul) + ' mengerjakan' : ''}</span><span class="cap ${STATUS[s.status][1]}">${STATUS[s.status][0]}</span><button class="tb" data-buka="${s.id}">${s.status === 'tutup' ? 'Lihat hasil' : 'Buka'}</button></div>`).join('')}</div>` : '<div class="kartu"><p>Belum ada kuis yang disiapkan atau dijalankan, jadi belum ada hasilnya.</p><button class="tb utama" data-mulai style="justify-self:start">Mulai kuis pertama</button></div>';
    isi().onclick = (ev) => { const b = ev.target.closest('button'); if (b?.dataset.buka) layarSesi(b.dataset.buka); else if (b && 'mulai' in b.dataset) pindah('mulai'); };
  }
  /** Siswa lupa PIN: PIN sementara tampil besar untuk diberikan ke siswanya, lalu siswa membuat PIN sendiri lagi saat masuk. */
  async function resetPin(kelas, id, nama) {
    if (!(await tanya(akar, `Reset PIN ${nama}?`, 'PIN lamanya langsung tidak berlaku. Kamu mendapat PIN sementara untuk diberikan ke siswa ini. Saat masuk, ia langsung membuat PIN baru sendiri.', 'Reset PIN'))) return null;
    const r = await minta('g.pin', { kelas, buat: [id] }), x = r?.find((s) => s.id === id), pin = x?.pin; if (!pin) return r; PIN[id] = { pin, diubah: x.diubah };
    dialog(akar, `<h2>PIN sementara ${e(nama)}</h2><p class="kodebesar" data-pinsementara>${[...pin].join(' ')}</p><p>Berikan ke ${e(nama)} saja. Begitu masuk, ia diminta membuat PIN sendiri, dan PIN ini tidak berlaku lagi.</p><button class="tb utama" data-batal style="justify-self:start">Selesai</button>`); return r;
  }
  async function layarPin(baru) {
    const kelas = [...new Set(D.mapel.flatMap((m) => m.kelas))]; layarPin.kelas = kelas.includes(layarPin.kelas) ? layarPin.kelas : kelas[0]; const saya = ++lihat;
    const d = (baru || (await minta('g.pin', { kelas: layarPin.kelas })))?.map((s) => ({ ...s, pin: s.pin || (s.awal && PIN[s.id]?.diubah === s.diubah ? PIN[s.id].pin : undefined) })); if (!d || saya !== lihat) return; for (const s of d) if (s.pin) PIN[s.id] = { pin: s.pin, diubah: s.diubah }; const kosong = d.filter((s) => !s.punya).length, ada = d.filter((s) => s.pin), awal = d.filter((s) => s.awal), nk = namaKelas(layarPin.kelas);
    $('#bagian').innerHTML = `<p><b>PIN boleh tidak dipakai.</b> Tanpa PIN, siswa cukup memindai kode QR lalu mengetuk namanya. PIN hanya perlu kalau kamu menyalakan "Siswa memakai PIN" di Mulai Kuis, supaya nama tidak bisa dipakai teman. </p><ol><li>Buat PIN, cetak kartunya, lalu bagikan.</li><li>Saat pertama masuk kuis, siswa memakai PIN di kartu lalu langsung membuat PIN sendiri yang diingatnya. PIN itu dipakai untuk semua kuis berikutnya.</li><li>Ada yang lupa? Tekan <b>Reset PIN</b> di namanya. Kamu mendapat PIN sementara untuk siswa itu, dan ia membuat PIN baru lagi.</li></ol>${kelas.length > 1 ? `<label class="f" for="pkelas" style="max-width:220px">Kelas<select id="pkelas">${pilihan(kelas.map((k) => [k, namaKelas(k)]), layarPin.kelas)}</select></label>` : ''}
      ${ada.length ? '<p class="pesan"><b>Cetak kartunya sekarang, sebelum pindah menu.</b> Demi keamanan, PIN hanya ditampilkan satu kali.</p>' : ''}
      <div class="baris">${kosong ? `<button class="tb utama" data-kosong>Buat PIN untuk ${kosong} siswa</button>` : ''}${ada.length ? `<button class="tb ${kosong ? '' : 'utama'}" data-kartupin>Cetak ${ada.length} kartu PIN</button><button class="tb" data-salinpin>Salin daftar PIN</button>` : ''}${!kosong && !ada.length && d.length ? `${awal.length ? `<button class="tb" data-awalpin>Buat ulang ${awal.length} PIN yang belum diganti siswa</button>` : ''}<button class="tb halus" data-semuapin>Reset PIN sekelas</button>` : ''}</div>${!ada.length && kosong ? '<p class="kecil redup">Setelah PIN dibuat, kartunya bisa langsung dicetak: satu lembar A4 berisi 16 kartu, tinggal dipotong.</p>' : !ada.length && d.length ? '<p class="kecil redup">PIN yang sudah dibuat tidak bisa ditampilkan lagi. Kartunya hilang? Tekan Reset PIN di nama siswanya.</p>' : ''}
      <div class="gulir"><table><thead><tr><th>Nama (${e(nk)})</th><th>PIN</th><th></th></tr></thead><tbody>${d.map((s) => `<tr><td>${e(s.nama)}</td><td>${s.pin ? `<b style="font-size:20px;letter-spacing:.15em">${s.pin}</b>` : s.ditahan ? '<span class="cap err">Ditahan, 5 kali salah</span>' : s.punya ? (s.awal ? '<span class="cap wrn">PIN dari guru, belum diganti</span>' : '<span class="cap ok">Sudah membuat PIN sendiri</span>') : '<span class="cap">Belum ada</span>'}</td><td class="angka">${s.punya ? `<button class="tb" data-ganti="${e(s.id)}" data-nama="${e(s.nama)}">Reset PIN</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    $('#bagian').onchange = (ev) => { if (ev.target.id === 'pkelas') { layarPin.kelas = ev.target.value; layarPin(); } };
    $('#bagian').onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const x = b.dataset, gabung = (r) => r && layarPin(r);
      if ('kosong' in x) { b.disabled = true; gabung(await minta('g.pin', { kelas: layarPin.kelas, buat: 'kosong' })); } if ('kartupin' in x) { b.disabled = true; try { const J = await muatPdf(); layarCetak(akar, J, { judul: 'Kartu PIN ' + nk, hal: kartuPin(J, { siswa: ada, kelas: nk, alamat: pendek() }), nama: 'Kartu PIN ' + nk, ket: 'Potong di garis putus-putus, lalu bagikan ke siswanya masing-masing. Cetak dengan ukuran asli / 100%.' + (ada.some((s) => /[\u2e80-\u9fff\uf900-\ufaff]/.test(s.nama)) ? ' Huruf Mandarin di nama tidak ikut tercetak.' : '') }); } catch (x2) { kabarDekat(b, x2.message); } b.disabled = false; }
      if ('semuapin' in x && (await tanya(akar, 'Reset PIN sekelas?', `PIN ${d.length} siswa ${e(nk)} langsung tidak berlaku, termasuk ${d.length - awal.length} PIN yang sudah dibuat siswa sendiri. Semua siswa perlu kartu baru.`, 'Reset sekelas'))) gabung(await minta('g.pin', { kelas: layarPin.kelas, buat: d.map((s) => s.id) }));
      if ('salinpin' in x) salin('Nama\tPIN pertama\n' + ada.map((s) => s.nama + '\t' + s.pin).join('\n'), b);
      if ('awalpin' in x && (await tanya(akar, `Buat ulang ${awal.length} PIN?`, 'Hanya untuk siswa yang belum mengganti PIN-nya. Kartu lama mereka tidak berlaku lagi. PIN buatan siswa lain tetap.', 'Buat ulang'))) gabung(await minta('g.pin', { kelas: layarPin.kelas, buat: 'awal' }));
      if (x.ganti) gabung(await resetPin(layarPin.kelas, x.ganti, x.nama));
    };
  }
  async function layarRekap() {
    const semua = D.mapel.flatMap((m) => m.kelas.map((k) => [m.id + '|' + k, m.nama + ' ' + namaKelas(k)])), saya = ++lihat; layarRekap.p = semua.some((x) => x[0] === layarRekap.p) ? layarRekap.p : (D.sesi[0] && D.sesi[0].mapel_id + '|' + D.sesi[0].kelas) || semua[0][0]; const [mapel, kelas] = layarRekap.p.split('|'), r = await minta('g.rekap', { mapel, kelas }); if (!r || saya !== lihat) return;
    $('#bagian').innerHTML = `<div class="baris antara" style="align-items:end">${semua.length > 1 ? `<label class="f" for="rkelas" style="max-width:360px">Mapel dan kelas<select id="rkelas">${pilihan(semua, layarRekap.p)}</select></label>` : `<h2>${e(semua[0][1])}</h2>`}${r.sesi.length ? '<button class="tb utama" data-salinrekap>Salin untuk Excel</button>' : ''}</div>
      ${r.sesi.length ? `<div class="gulir"><table><thead><tr><th>Nama</th>${r.sesi.map((s) => `<th class="angka">${e(s.judul)}</th>`).join('')}</tr></thead><tbody>${r.siswa.map((s) => `<tr><td>${e(s.nama)}</td>${s.nilai.map((n) => `<td class="angka">${n === null ? '<span class="redup">belum</span>' : e(angka(n))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<div class="kartu"><p>Belum ada kuis yang dibuka di kelas ini.</p></div>'}`;
    $('#bagian').onchange = (ev) => { if (ev.target.id === 'rkelas') { layarRekap.p = ev.target.value; layarRekap(); } };
    $('#bagian').onclick = (ev) => { const b = ev.target.closest('[data-salinrekap]'); if (b) salin([['Nama', ...r.sesi.map((s) => s.judul)], ...r.siswa.map((s) => [s.nama, ...s.nilai.map((n) => angka(n))])].map((x) => x.join('\t')).join('\n'), b); };
  }

  const susun = pasangSusun({ akar, $, $$, isi, minta, kabar, S, GB, bersih, pilihan, mapelNama, ketTes, barisTes, cipTes, tekanCip, tesTersaring, saring, pindah, lihatSiswa, cetakTes, siapkanGambar, data: () => D, ulang: () => ke('buat') });
  akar.dataset.akar = ''; akar.innerHTML = `${opsi.pindah ? '' : `<div class="kepala"><div><b>Kuis & Tes</b><nav class="tab" aria-label="Menu">${HAL.map(([k, t]) => `<button data-tab="${k}">${t}</button>`).join('')}${opsi.keluar ? '<button data-keluar>Keluar</button>' : ''}</nav></div></div>`}<div class="wkabar"><div id="kabar" role="status" class="pesan" hidden></div></div><main class="isi"></main>`;
  const nav = $('nav.tab'); if (nav) nav.onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; if ('keluar' in b.dataset) opsi.keluar(); else ke(b.dataset.tab); };
  const lepasZoom = pasangZoom(akar, () => GB, async () => { for (const k of Object.keys(GB)) if (!GB[k]) delete GB[k]; });
  const siap = ke(opsi.halaman || 'mulai', opsi.arg);
  return { siap, ke, buka: layarSesi, hentikan() { mati = true; clearInterval(segar); clearTimeout(kabarId); lepasZoom(); akar.querySelectorAll('dialog').forEach((d) => d.close()); } };
}
