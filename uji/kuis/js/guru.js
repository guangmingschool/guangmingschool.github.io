import { e, angka, jamTeks, tgl, kodeTeks, buatSimpanan, dialog, tanya, salin } from './alat.js';
import { uraiSoal, perintahAI, HURUF } from './soal.js';
import { idBaru, kocok } from './inti.js';
import { buatQR, qrSvg, qrKanvas } from './qr.js';
/** Halaman guru. opsi: { awalan, alamatSiswa, keluar(), cetak } */
export function pasangGuru(akar, panggil, opsi = {}) {
  const S = buatSimpanan(opsi.awalan || 'kuis_guru_'); let D = null, tab = 'kuis', segar = 0, mati = false, kotor = false, lihat = 0;
  const $ = (q) => akar.querySelector(q), $$ = (q) => [...akar.querySelectorAll(q)], isi = () => $('.isi');
  const minta = async (aksi, data, diam) => {
    let r; try { r = await panggil(aksi, data || {}); } catch (_) { r = { ok: false, error: 'Internet terputus. Coba lagi.' }; }
    if (!r.ok && !diam) kabar(r.error, 'salah'); if (r.code === 'AUTH') opsi.keluar?.(r.error); return r.ok ? r.data : null;
  };
  let kabarId; function kabar(t, jenis = 'baik') { const p = $('#kabar'); if (!p) return; p.className = 'pesan ' + jenis; p.textContent = t; p.hidden = false; clearTimeout(kabarId); if (jenis === 'baik') kabarId = setTimeout(() => { p.hidden = true; }, 4000); p.scrollIntoView?.({ block: 'nearest' }); }
  const mapelNama = (id) => D.mapel.find((m) => m.id === id)?.nama || id;
  const pilihan = (d, nilai, kosong) => (kosong !== undefined ? `<option value="">${e(kosong)}</option>` : '') + d.map(([v, t]) => `<option value="${e(v)}" ${String(v) === String(nilai ?? '') ? 'selected' : ''}>${e(t)}</option>`).join('');
  // Kolom yang judulnya sama dengan nama tes ("Kuis 1", "S2") langsung terpilih; guru tetap bisa menggantinya.
  const kolomCocok = (judul, kolom) => { const m = /\b(Kuis \d+|S\d+)\b/i.exec(judul || ''), k = m && (kolom || []).find((x) => !x.rubrik && [',', ')'].some((z) => x.nama.toLowerCase().includes('(' + m[1].toLowerCase() + z))); return k ? k.kat + '.' + k.kol : ''; };
  const namaKolom = (x) => x.nama + ({ PNG: ' · pengetahuan', KTR: ' · keterampilan' }[x.tag] || '');
  const TAB = [['kuis', 'Kuis berjalan'], ['tes', 'Tes dan soal'], ['pin', 'PIN siswa'], ['rekap', 'Rekap nilai']];
  const STATUS = { siap: ['Belum dibuka', 'wrn'], buka: ['Sedang dibuka', 'ok'], tutup: ['Ditutup', ''] };

  async function muat(diam) { const d = await minta('g.awal', {}, diam); if (d) D = d; return !!d; }
  async function ke(t) {
    if (kotor && !(await tanya(akar, 'Tinggalkan tanpa menyimpan?', 'Perubahan soal belum disimpan. Drafnya tetap ada di perangkat ini dan bisa dilanjutkan.', 'Tinggalkan'))) return;
    kotor = false; clearInterval(segar); tab = t; lihat++;
    $$('nav.tab button').forEach((b) => (b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    $('#kabar').hidden = true; isi().innerHTML = '<p class="redup">Memuat…</p>'; const saya = lihat;
    if (!(await muat()) || saya !== lihat) return; ({ kuis: layarKuis, tes: layarTes, pin: layarPin, rekap: layarRekap })[t]();
  }

  // ---------- kuis berjalan ----------
  function layarKuis() {
    isi().innerHTML = `<div class="baris antara"><h1>Kuis berjalan</h1><button class="tb utama" data-jalankan ${D.tes.length ? '' : 'disabled'}>Jalankan tes</button></div>
      ${D.periode ? '' : '<p class="pesan salah">Belum ada semester aktif di website.</p>'}
      ${D.sesi.length ? `<div class="daftar">${D.sesi.map((s) => `<div><div class="grow"><b>${e(s.judul)}</b><div class="kecil redup">${e(mapelNama(s.mapel_id))} ${e(s.kelas)} · ${tgl(s.dibuat)}</div></div><span class="kd">${kodeTeks(s.kode)}</span><span class="kecil">${s.kumpul} terkumpul${s.mulai > s.kumpul ? ', ' + (s.mulai - s.kumpul) + ' mengerjakan' : ''}</span><span class="cap ${STATUS[s.status][1]}">${STATUS[s.status][0]}</span><button class="tb" data-buka="${s.id}">Lihat</button></div>`).join('')}</div>` : '<div class="kartu"><p>Belum ada kuis yang dijalankan. Tekan "Jalankan tes", pilih tesnya, lalu tulis kodenya di papan tulis.</p></div>'}`;
    isi().onclick = (ev) => { const b = ev.target.closest('[data-buka]'); if (b) layarSesi(b.dataset.buka); else if (ev.target.closest('[data-jalankan]')) jalankan(); };
  }
  async function jalankan(tesId) {
    const d = dialog(akar, `<h2>Jalankan tes</h2><label class="f" for="jtes">Tes<select id="jtes">${pilihan(D.tes.map((t) => [t.id, t.judul]), tesId)}</select></label><label class="f" for="jkelas">Kelas<select id="jkelas"></select></label>
      <label class="f" id="wbanding" for="jbanding">Bandingkan kemajuan dengan<select id="jbanding"></select></label>
      <label class="f" for="jkolom">Masukkan nilai ke kolom<select id="jkolom"></select></label><p id="infokolom" class="pesan" hidden></p>
      <label class="c" id="wotomatis"><input type="checkbox" id="jotomatis" checked><span>Langsung masukkan nilai begitu siswa mengumpulkan</span></label>
      <label class="c"><input type="checkbox" id="jpin" checked><span>Siswa memakai PIN</span></label>
      <div class="baris"><button class="tb utama" data-ya>Buat kode</button><button class="tb" data-batal>Batal</button></div>`), q = (x) => d.querySelector(x);
    const kolom = async () => {
      const t = D.tes.find((x) => x.id === q('#jtes').value), k = q('#jkelas').value; const r = k ? await minta('g.kolom', { mapel: t.mapel_id, kelas: k }) : null; if (!d.open) return;
      q('#jkolom').innerHTML = pilihan((r?.kolom || []).filter((x) => !x.rubrik).map((x) => [x.kat + '.' + x.kol, namaKolom(x)]), kolomCocok(t.judul, r?.kolom), 'Jangan dimasukkan dulu'); q('#jkolom').disabled = !r?.ada;
      const p = q('#infokolom'); p.hidden = !!r?.ada; p.textContent = 'Kolom nilai ' + mapelNama(t.mapel_id) + ' ' + k + ' belum ada di website. Kuis tetap bisa jalan, dan nilainya bisa dimasukkan belakangan.'; atur();
    };
    const atur = () => { q('#wotomatis').hidden = !q('#jkolom').value; };
    const tes = () => {
      const t = D.tes.find((x) => x.id === q('#jtes').value), ketik = t.jenis === 'ketik';
      q('#jkelas').innerHTML = pilihan((D.mapel.find((m) => m.id === t.mapel_id)?.kelas || []).map((k) => [k, k]));
      const lalu = D.sesi.filter((s) => s.jenis === 'ketik' && s.dibuka && s.tes_id !== t.id); q('#wbanding').hidden = !ketik; q('#jbanding').innerHTML = pilihan(lalu.map((s) => [s.id, s.judul + ' (' + tgl(s.dibuat) + ')']), lalu.find((s) => /pre-?test/i.test(s.judul))?.id, 'Isi sendiri nanti'); kolom();
    };
    q('#jtes').onchange = tes; q('#jkelas').onchange = kolom; q('#jkolom').onchange = atur; tes();
    q('[data-ya]').onclick = async (ev) => {
      ev.target.disabled = true; const [kat, kol] = q('#jkolom').value.split('.');
      const r = await minta('g.sesi.buat', { tes: q('#jtes').value, kelas: q('#jkelas').value, pin: q('#jpin').checked, tujuan: kat ? { kat, kol: Number(kol) } : null, otomatis: q('#jotomatis').checked, pembanding: q('#wbanding').hidden ? null : q('#jbanding').value || null });
      d.close(); if (r) { if (tab !== 'kuis') await ke('kuis'); layarSesi(r.id); }
    };
  }

  // ---------- satu kuis ----------
  async function layarSesi(id) {
    clearInterval(segar); const saya = ++lihat; isi().onclick = null; isi().onchange = null; isi().innerHTML = '<p class="redup">Memuat…</p>';
    const h = await minta('g.hasil', { id }); if (saya !== lihat || mati) return; if (!h) return ke('kuis');
    let H = h; const kol = await minta('g.kolom', { mapel: h.sesi.mapel_id, kelas: h.sesi.kelas }, true); if (saya !== lihat || mati) return;
    isi().innerHTML = '<button class="tb halus" data-balik style="justify-self:start">Semua kuis</button><section class="papan"></section><section id="nilai" class="kartu"></section><div class="gulir"><table class="tumpuk" id="siswa"></table></div><section id="butir" class="kartu"></section>';
    const tampil = (baru) => { if (baru) H = baru; papan(H); tujuan(H, kol); tabel(H); butir(H); };
    const sidik = (x) => JSON.stringify(x, (k, v) => (k === 'sisaMs' ? undefined : v));
    tampil(); segar = setInterval(async () => { if (saya !== lihat || mati) return clearInterval(segar); if (H.sesi.status !== 'buka' || document.hidden || akar.querySelector('dialog') || $('#siswa')?.contains(document.activeElement) && /SELECT|INPUT/.test(document.activeElement.tagName)) return; const b = await minta('g.hasil', { id }, true); if (!b || saya !== lihat || akar.querySelector('dialog')) return; if (sidik(b) !== sidik(H)) tampil(b); else if (b.siswa.some((x) => x.coba?.sisaMs)) tabel((H = b)); }, 7000); // tanpa perubahan, tombol tidak digambar ulang
    isi().onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const x = b.dataset;
      if ('balik' in x) return ke('kuis');
      if (x.status) { const jalan = H.siswa.filter((s) => s.coba && !s.coba.kumpul).length; if (x.status === 'tutup' && !(await tanya(akar, 'Tutup kuis?', (jalan ? `<b>${jalan} siswa masih mengerjakan.</b> Jawaban mereka yang sudah tersimpan langsung dikumpulkan. ` : '') + 'Setelah ditutup, siswa bisa melihat pembahasan.', 'Tutup kuis'))) return; b.disabled = true; const r = await minta('g.sesi.ubah', { id, status: x.status }); b.disabled = false; if (r) tampil(r); }
      if ('qr' in x) layarQr(H.sesi);
      if ('salinlink' in x) salin(opsi.alamatSiswa + '#' + H.sesi.kode, b);
      if (x.waktu) aksiSiswa('g.coba.waktu', { id: x.waktu, menit: 5 }, 'Waktu ditambah 5 menit.');
      if (x.ulang && (await tanya(akar, 'Izinkan mengerjakan ulang?', 'Siswa ini boleh mengerjakan sekali lagi dari awal. Yang dipakai adalah nilai terakhir.', 'Izinkan'))) aksiSiswa('g.coba.ulang', { id: x.ulang }, 'Siswa bisa masuk lagi dengan kode yang sama.');
      if (x.jawaban) lihatJawaban(x.jawaban, x.nama);
      if ('kirim' in x) { b.disabled = true; kirim(await minta('g.kirim', { id })); }
      if ('salinnilai' in x) salin(['Nama\tNilai' + (H.sesi.jenis === 'ketik' ? '\tKecepatan\tAkurasi' : ''), ...H.siswa.map((s) => [s.nama, angka(s.hasil?.nilai), ...(H.sesi.jenis === 'ketik' ? [s.hasil?.kpm ?? '', s.hasil?.akurasi ?? ''] : [])].join('\t'))].join('\n'), b);
    };
    async function aksiSiswa(a, d, t) { const r = await minta(a, d); if (r) { tampil(r); kabar(t); } }
    isi().onchange = async (ev) => {
      const t = ev.target; let r;
      if (t.dataset.teknik) r = await minta('g.ketik.nilai', { id: t.dataset.teknik, teknik: t.value }); else if (t.dataset.awal) r = await minta('g.ketik.nilai', { id: t.dataset.awal, awal: t.value });
      else if (t.id === 'kolom') { const [kat, k] = t.value.split('.'); r = await minta('g.sesi.ubah', { id, tujuan: kat ? { kat, kol: Number(k) } : null }); } else if (t.id === 'otomatis') r = await minta('g.sesi.ubah', { id, otomatis: t.checked }); else if (t.id === 'pakaipin') r = await minta('g.sesi.ubah', { id, pin: t.checked });
      if (saya === lihat) tampil(r || undefined);
    };
    function kirim(r) {
      if (!r) return tampil(); tampil(r); const n = (x) => r.kirim.filter((k) => k.hasil === x), beda = n('beda'), tolak = n('tolak'), belum = n('belum');
      if (tolak.length) return kabar(`${tolak.length} nilai belum masuk: ${tolak[0].alasan}`, 'salah');
      if (!beda.length) return kabar(`${n('terkirim').length} nilai dimasukkan, ${n('sama').length} sudah sama${belum.length ? ', ' + belum.length + ' menunggu penilaian teknik' : ''}.`);
      const d = dialog(akar, `<h2>${beda.length} siswa sudah punya nilai lain</h2><p>Nilai di kolom itu tidak diubah. Centang yang ingin diganti dengan nilai kuis.</p><div class="gulir"><table><thead><tr><th>Ganti</th><th>Nama</th><th class="angka">Sekarang</th><th class="angka">Kuis</th></tr></thead><tbody>${beda.map((k) => `<tr><td><input type="checkbox" value="${k.siswa}" aria-label="Ganti nilai ${e(k.nama)}"></td><td>${e(k.nama)}</td><td class="angka">${e(angka(k.ada))}</td><td class="angka">${e(angka(k.nilai))}</td></tr>`).join('')}</tbody></table></div><div class="baris"><button class="tb utama" data-ya>Ganti yang dicentang</button><button class="tb" data-batal>Biarkan</button></div>`);
      d.querySelector('[data-ya]').onclick = async () => { const timpa = [...d.querySelectorAll(':checked')].map((c) => c.value); d.close(); if (timpa.length) { const b = await minta('g.kirim', { id, timpa }); if (b) { tampil(b); kabar(timpa.length + ' nilai diganti.'); } } };
    }
  }
  /** QR hanya berisi alamat halaman siswa dan kode kuis; nama dan PIN tetap diisi siswa. */
  function layarQr(s) {
    const alamat = opsi.alamatSiswa + '#' + s.kode, m = buatQR(alamat), pendek = opsi.alamatSiswa.replace(/^https?:\/\//, '').replace(/\/$/, ''), judul = s.judul + ' · ' + s.kelas;
    const d = dialog(akar, `<div class="lembarqr"><h2>${e(judul)}</h2>${qrSvg(m, 'Kode QR untuk membuka kuis')}<p class="kodeqr">${kodeTeks(s.kode)}</p><p>Pindai dengan kamera HP, lalu pilih namamu${s.pakai_pin ? ' dan isi PIN' : ''}.</p><p class="kecil">Tanpa pindai: buka <b>${e(pendek)}</b> lalu ketik kodenya.</p></div>
      ${s.status === 'siap' ? '<p class="pesan">Kuis ini belum dibuka. Siswa baru bisa masuk setelah kamu menekan "Buka kuis untuk siswa".</p>' : ''}${s.jenis === 'ketik' ? '<p class="pesan">Tes mengetik mengukur 10 jari, jadi sebaiknya dikerjakan di laptop. Siswa yang membukanya di HP diberi peringatan.</p>' : ''}
      <div class="baris tengah"><button class="tb utama" data-unduh>Unduh gambar</button><button class="tb" data-cetak>Cetak</button><button class="tb" data-batal>Tutup</button></div>`);
    d.classList.add('layarqr');
    d.querySelector('[data-unduh]').onclick = () => qrKanvas(m, { judul, kode: kodeTeks(s.kode), alamat: pendek }).toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'QR ' + judul.replace(/[^\p{L}\p{N} -]+/gu, '').replace(/ +/g, ' ').trim() + ' ' + s.kode + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); });
    d.querySelector('[data-cetak]').onclick = () => {
      const c = document.createElement('div'); c.className = 'cetakqr'; c.append(d.querySelector('.lembarqr').cloneNode(true)); document.body.append(c); document.body.classList.add('sedangcetakqr');
      const beres = () => { c.remove(); document.body.classList.remove('sedangcetakqr'); window.removeEventListener('afterprint', beres); }; window.addEventListener('afterprint', beres); window.print();
    };
  }
  function papan({ sesi: s, siswa }) {
    const kerja = siswa.filter((x) => x.coba && !x.coba.kumpul).length, kumpul = siswa.filter((x) => x.hasil).length, nilai = siswa.map((x) => x.hasil?.nilai).filter((x) => x !== null && x !== undefined), rata = nilai.length ? Math.round(nilai.reduce((a, b) => a + b, 0) / nilai.length) : null;
    const p = $('.papan'); p.classList.toggle('tutup', s.status === 'tutup');
    p.innerHTML = `<div class="baris antara"><h2>${e(s.judul)} · ${e(s.kelas)}</h2><span>${STATUS[s.status][0]}</span></div><div class="kodebesar" aria-label="Kode kuis ${s.kode}">${kodeTeks(s.kode)}</div>
      <dl><div><dt>Belum mulai</dt><dd>${siswa.length - siswa.filter((x) => x.coba).length}</dd></div><div><dt>Mengerjakan</dt><dd>${kerja}</dd></div><div><dt>Terkumpul</dt><dd>${kumpul}</dd></div>${rata === null ? '' : `<div><dt>Rata-rata</dt><dd>${rata}</dd></div>`}</dl>
      <div class="baris">${s.status === 'buka' ? '<button class="tb" data-status="tutup">Tutup kuis</button>' : `<button class="tb" data-status="buka">${s.status === 'siap' ? 'Buka kuis untuk siswa' : 'Buka lagi'}</button>`}${opsi.alamatSiswa ? '<button class="tb" data-qr>Tampilkan kode QR</button><button class="tb garis" data-salinlink>Salin tautan siswa</button>' : ''}</div>`;
  }
  function tujuan({ sesi: s, siswa }, kol) {
    const ada = kol?.ada, belum = siswa.filter((x) => x.hasil && x.hasil.nilai !== null && !x.kirim?.sama).length, masuk = siswa.filter((x) => x.kirim?.sama).length;
    $('#nilai').innerHTML = `<h2>Data nilai</h2>${s.dinilai ? '' : '<p>Tes ini hanya mengukur kecepatan, jadi tidak ada nilai yang dimasukkan.</p>'}${s.dinilai && !ada ? `<p class="pesan">Kolom nilai ${e(mapelNama(s.mapel_id))} ${e(s.kelas)} belum ada di website. Sementara ini pakai "Salin nilai" lalu tempel ke Rekap Nilai.</p>` : ''}
      ${s.dinilai && ada ? `<div class="dua"><label class="f" for="kolom">Kolom tujuan<select id="kolom">${pilihan(kol.kolom.filter((x) => !x.rubrik).map((x) => [x.kat + '.' + x.kol, namaKolom(x)]), s.tujuan ? s.tujuan.kat + '.' + s.tujuan.kol : '', 'Belum dipilih')}</select></label></div>${s.tujuan ? `<label class="c"><input type="checkbox" id="otomatis" ${s.otomatis ? 'checked' : ''}><span>Langsung masukkan nilai begitu siswa mengumpulkan</span></label><p class="kecil redup">${masuk} nilai sudah masuk${belum ? ', ' + belum + ' belum' : ''}.</p>` : ''}` : ''}
      <div class="baris">${s.dinilai && ada && s.tujuan ? `<button class="tb ${belum ? 'utama' : ''}" data-kirim>Masukkan nilai sekarang</button>` : ''}<button class="tb" data-salinnilai>Salin nilai</button><label class="c" style="align-items:center"><input type="checkbox" id="pakaipin" ${s.pakai_pin ? 'checked' : ''}><span>Siswa memakai PIN</span></label></div>`;
  }
  function tabel({ sesi: s, siswa }) {
    const ketik = s.jenis === 'ketik', kepala = ketik ? ['Nama', 'Status', 'Kecepatan', 'Akurasi', ...(s.dinilai ? ['Pre-test', 'Teknik', 'Nilai'] : []), ''] : ['Nama', 'Status', 'Benar', 'Nilai', ''];
    const TEK = [[4, '4: semua tepat'], [3, '3: 1 butir belum'], [2, '2: 2 butir belum'], [1, '1: 3-4 butir belum']];
    $('#siswa').innerHTML = `<thead><tr>${kepala.map((k) => `<th>${k || '<span class="redup">Tindakan</span>'}</th>`).join('')}</tr></thead><tbody>${siswa.map((x) => {
      const c = x.coba, h = x.hasil; let st = '<span class="cap">Belum mulai</span>';
      if (c && !c.kumpul) st = `<span class="cap wrn">Mengerjakan, sisa ${jamTeks(c.sisaMs)}</span>${ketik ? '' : ` <span class="kecil redup">${c.terjawab} dari ${s.jumlah} dijawab</span>`}`; else if (c) st = `<span class="cap ok">Terkumpul</span>${c.cara === 'waktu' ? ' <span class="kecil redup">waktu habis</span>' : c.cara === 'guru' ? ' <span class="kecil redup">saat kuis ditutup</span>' : ''}${c.bolehUlang ? ' <span class="kecil redup">boleh ulang</span>' : ''}`;
      const sel = [e(x.nama), st];
      if (ketik) { sel.push(h ? h.kpm + ' kpm' : '', h ? h.akurasi + '%' : ''); if (s.dinilai) sel.push(h ? `<input type="number" min="0" max="200" data-awal="${h.id}" value="${h.penilaian?.awal ?? ''}" aria-label="Kecepatan pre-test ${e(x.nama)}" style="width:84px">` : '', h ? `<select data-teknik="${h.id}" aria-label="Skor teknik ${e(x.nama)}">${pilihan(TEK, h.penilaian?.teknik, 'Pilih')}</select>` : '', h ? `<b>${h.nilai === null ? 'menunggu' : angka(h.nilai)}</b>` : ''); }
      else sel.push(h ? `${h.benar} dari ${s.jumlah}` : '', h ? `<b>${angka(h.nilai)}</b>` : '');
      sel.push(c ? `<span class="baris" style="gap:6px">${h ? `<button class="tb" data-jawaban="${h.id}" data-nama="${e(x.nama)}">Jawaban</button>` : ''}${!ketik && s.status === 'buka' && (!c.kumpul || c.cara !== 'siswa') ? `<button class="tb" data-waktu="${c.id}">Tambah 5 menit</button>` : ''}${c.kumpul && !c.bolehUlang && s.status === 'buka' ? `<button class="tb" data-ulang="${c.id}">Izinkan ulang</button>` : ''}</span>` : '');
      return `<tr>${sel.map((v, i) => `<td data-l="${kepala[i]}">${v}</td>`).join('')}</tr>`;
    }).join('')}</tbody>`;
  }
  function butir({ butir: b }) {
    const p = $('#butir'), d = b.filter((x) => x.dijawab).sort((x, y) => x.benar / x.dijawab - y.benar / y.dijawab); p.hidden = !d.length; if (!d.length) return;
    p.innerHTML = `<h2>Soal yang paling sulit</h2>${d.slice(0, 5).map((x) => { const n = Math.round((100 * x.benar) / x.dijawab); return `<div style="display:grid;gap:5px"><div class="baris antara" style="flex-wrap:nowrap"><span>${e(x.teks)}</span><b style="white-space:nowrap">${n}% benar</b></div><div class="batang"><i style="width:${n}%"></i></div></div>`; }).join('')}`;
  }
  async function lihatJawaban(id, nama) {
    const r = await minta('g.hasil.siswa', { id }); if (!r) return;
    dialog(akar, `<h2>Jawaban ${e(nama)}</h2>${r.soal ? r.soal.map((s, i) => `<div class="bahas"><div class="baris antara"><h3>Soal ${i + 1}</h3><span class="cap ${s.benar ? 'ok' : 'err'}">${s.benar ? 'Benar' : 'Salah'}</span></div><p>${e(s.teks)}</p><p>Dijawab: ${s.jawaban ? e(s.jawaban) : 'tidak dijawab'}</p>${s.benar ? '' : `<p>Kunci: <b>${e(s.kunci)}</b></p>`}</div>`).join('') : `<p>${r.hasil.salah} huruf salah dari ${r.hasil.huruf} huruf, selama ${r.hasil.detik} detik.</p><h3>Ketikan siswa</h3><p>${e(r.ketikan) || 'kosong'}</p><h3>Teks asli</h3><p class="redup">${e(r.teks)}</p>`}<div class="baris"><button class="tb" data-batal>Tutup</button></div>`);
  }

  // ---------- tes dan soal ----------
  function layarTes() {
    const draf = S.baca('draf');
    isi().innerHTML = `<h1>Tes dan soal</h1><h2>Buat tes baru</h2><div class="pilihcara"><button data-baru="manual"><b>Tulis soal sendiri</b><span class="kecil redup">Pilihan ganda, benar/salah, atau isian singkat.</span></button><button data-baru="ai"><b>Buat dengan AI atau tempel dari Word</b><span class="kecil redup">Salin perintahnya ke AI yang kamu pakai, lalu tempel hasilnya. Gratis.</span></button><button data-baru="bank"><b>Acak dari bank soal</b><span class="kecil redup">Ambil soal yang pernah kamu simpan, per topik.</span></button><button data-baru="ketik"><b>Tes mengetik</b><span class="kecil redup">Kecepatan dan akurasi dihitung sendiri.</span></button></div>
      ${draf ? `<div class="pesan baris antara"><span>Ada draf yang belum disimpan: <b>${e(draf.judul || 'tanpa judul')}</b></span><span class="baris"><button class="tb" data-draf>Lanjutkan</button><button class="tb halus" data-buang>Buang draf</button></span></div>` : ''}
      <h2>Tes tersimpan</h2>${D.tes.length ? `<div class="daftar">${D.tes.map((t) => `<div><div class="grow"><b>${e(t.judul)}</b><div class="kecil redup">${e(mapelNama(t.mapel_id))} · ${t.jenis === 'ketik' ? 'mengetik ' + angka(t.durasi) + ' menit' : t.jumlah + ' soal, ' + angka(t.durasi) + ' menit'}</div></div><button class="tb" data-jalan="${t.id}">Jalankan</button><button class="tb" data-sunting="${t.id}">Sunting</button><button class="tb halus" data-salin="${t.id}">Gandakan</button><button class="tb halus" data-hapus="${t.id}">Hapus</button></div>`).join('')}</div>` : '<p class="redup">Belum ada tes.</p>'}`;
    isi().onchange = null;
    isi().onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const x = b.dataset;
      if (x.baru) { const t = tesKosong(x.baru === 'ketik'); editor(t); if (x.baru === 'ai') dariTeks(); if (x.baru === 'bank') dariBank(); if (x.baru === 'manual') tambah('pg'); }
      if ('draf' in x) editor(draf); if ('buang' in x) { S.tulis('draf', null); layarTes(); }
      if (x.jalan) jalankan(x.jalan);
      if (x.sunting || x.salin) { const t = await minta('g.tes.ambil', { id: x.sunting || x.salin }); if (!t) return; if (x.salin) { delete t.id; delete t.versi; t.judul += ' (salinan)'; for (const s of t.isi.soal || []) s.id = idBaru('q'); kotor = true; } editor(t); }
      if (x.hapus && (await tanya(akar, 'Hapus tes ini?', 'Hasil kuis yang sudah berjalan tetap ada, dan soalnya tetap ada di bank soal.', 'Hapus')) && (await minta('g.tes.hapus', { id: x.hapus }))) ke('tes');
    };
  }
  const tesKosong = (ketik) => ({ judul: '', mapel_id: D.mapel[0].id, jenis: ketik ? 'ketik' : 'soal', isi: ketik ? { petunjuk: 'Pakai sepuluh jari dan jangan melihat papan ketik.', tampil: 'nilai', ketik: { teks: '', detik: 120, dinilai: true, rubrik: { kpm: [15, 12, 9], akurasi: [90, 85, 80], naik: [5, 3, 1] } } } : { petunjuk: '', durasi: 10, acakSoal: true, acakOpsi: true, ambil: 0, tampil: 'bahas', soal: [] } });
  let T = null, masalah = {};
  const ubah = () => { kotor = true; S.tulis('draf', T); };
  function editor(t) {
    T = t; masalah = {}; lihat++; clearInterval(segar); const i = T.isi, ketik = T.jenis === 'ketik', baris3 = (id, l, v) => `<fieldset style="border:0;padding:0;margin:0"><legend class="kecil" style="font-weight:600;padding:0 0 5px">${l}</legend><div class="baris" style="flex-wrap:nowrap">${v.map((x, n) => `<label class="f" for="${id}${n}">Skor ${4 - n}<input type="number" id="${id}${n}" data-r="${id}.${n}" value="${x}"></label>`).join('')}</div></fieldset>`;
    isi().innerHTML = `<button class="tb halus" data-balik style="justify-self:start">Semua tes</button><h1>${T.id ? 'Sunting tes' : ketik ? 'Tes mengetik baru' : 'Tes baru'}</h1><section class="kartu"><div class="dua"><label class="f" for="judul" style="grid-column:1/-1">Judul tes<input id="judul" data-f="judul" maxlength="120" value="${e(T.judul)}" placeholder="Contoh: Kuis Rumus Excel"></label>
      ${D.mapel.length > 1 ? `<label class="f" for="mapel">Mapel<select id="mapel" data-f="mapel_id">${pilihan(D.mapel.map((m) => [m.id, m.nama]), T.mapel_id)}</select></label>` : ''}
      ${ketik ? `<label class="f" for="detik">Waktu mengetik (detik)<input type="number" id="detik" data-k="detik" min="30" max="900" value="${i.ketik.detik}"></label>` : `<label class="f" for="durasi">Waktu (menit)<input type="number" id="durasi" data-i="durasi" min="1" max="240" value="${i.durasi}"></label><label class="f" for="tampil">Setelah mengumpulkan, siswa melihat<select id="tampil" data-i="tampil">${pilihan([['bahas', 'Nilai, lalu pembahasan setelah kuis ditutup'], ['nilai', 'Nilai saja'], ['tidak', 'Tidak melihat nilai']], i.tampil)}</select></label>
      <label class="f" for="ambil">Jumlah soal per siswa<input type="number" id="ambil" data-i="ambil" min="0" max="100" value="${i.ambil || ''}" placeholder="Semua soal"></label>`}
      <label class="f" for="petunjuk" style="grid-column:1/-1">Petunjuk untuk siswa<input id="petunjuk" data-i="petunjuk" maxlength="1000" value="${e(i.petunjuk)}"></label></div>
      ${ketik ? `<label class="f" for="teks">Teks yang diketik siswa<textarea id="teks" data-k="teks" rows="6">${e(i.ketik.teks)}</textarea></label><label class="c"><input type="checkbox" data-k="dinilai" ${i.ketik.dinilai ? 'checked' : ''}><span>Dinilai dengan rubrik (teknik, kecepatan, akurasi, kemajuan). Hilangkan centang untuk pre-test.</span></label><div class="dua" id="rubrik">${baris3('kpm', 'Kecepatan minimal (kpm)', i.ketik.rubrik.kpm)}${baris3('akurasi', 'Akurasi minimal (%)', i.ketik.rubrik.akurasi)}${baris3('naik', 'Naik dari pre-test (kpm)', i.ketik.rubrik.naik)}</div>`
    : `<div class="baris" style="gap:22px"><label class="c"><input type="checkbox" data-i="acakSoal" ${i.acakSoal ? 'checked' : ''}><span>Acak urutan soal</span></label><label class="c"><input type="checkbox" data-i="acakOpsi" ${i.acakOpsi ? 'checked' : ''}><span>Acak urutan pilihan</span></label></div>`}</section>
      ${ketik ? '' : '<div id="soal" style="display:grid;gap:14px"></div><div class="baris"><button class="tb" data-tambah="pg">Tambah pilihan ganda</button><button class="tb" data-tambah="bs">Tambah benar/salah</button><button class="tb" data-tambah="isian">Tambah isian singkat</button><button class="tb" data-teks>Dari AI atau Word</button><button class="tb" data-bank>Dari bank soal</button></div>'}
      <div class="bawah baris antara"><span id="ringkas" class="redup"></span><span class="baris"><button class="tb utama" data-simpan>Simpan tes</button></span></div>`;
    if (!ketik) gambarSoal();
    isi().onclick = (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const x = b.dataset, s = T.isi.soal, n = Number(x.n);
      if ('balik' in x) return ke('tes'); if ('simpan' in x) return simpan(b); if (x.tambah) return tambah(x.tambah); if ('teks' in x) return dariTeks(); if ('bank' in x) return dariBank();
      if (x.a === 'hapus') { const [h] = s.splice(n, 1); ubah(); gambarSoal(); const p = $('#kabar'); p.className = 'pesan baris antara'; p.innerHTML = '<span>Soal dihapus.</span><button class="tb">Batalkan</button>'; p.hidden = false; p.querySelector('button').onclick = () => { s.splice(n, 0, h); ubah(); gambarSoal(); p.hidden = true; }; return; }
      if (x.a === 'naik' && n) [s[n - 1], s[n]] = [s[n], s[n - 1]]; else if (x.a === 'turun' && n < s.length - 1) [s[n + 1], s[n]] = [s[n], s[n + 1]]; else if (x.a === 'opsi') s[n].opsi.push(''); else if (x.a === 'buangopsi') { const o = Number(x.o); s[n].opsi.splice(o, 1); s[n].kunci = s[n].kunci.filter((k) => k !== o).map((k) => (k > o ? k - 1 : k)); } else return;
      ubah(); gambarSoal();
    };
    isi().onchange = null;
    isi().oninput = (ev) => {
      const t0 = ev.target, x = t0.dataset, v = t0.type === 'checkbox' ? t0.checked : t0.type === 'number' ? (t0.value === '' ? 0 : Number(t0.value)) : t0.value;
      if (x.f) T[x.f] = v; else if (x.i) T.isi[x.i] = v; else if (x.k) T.isi.ketik[x.k] = v; else if (x.r) { const [a, b] = x.r.split('.'); T.isi.ketik.rubrik[a][b] = v; }
      else if (x.s) { const s = T.isi.soal[Number(x.n)]; if (x.s === 'kunci') { const o = Number(t0.value); if (s.tipe === 'pgk') s.kunci = t0.checked ? [...new Set([...s.kunci, o])] : s.kunci.filter((k) => k !== o); else s.kunci = [o]; delete masalah[s.id]; t0.closest('.soal').classList.remove('masalah'); } else if (x.s === 'opsi') s.opsi[Number(x.o)] = v; else if (x.s === 'jawab') s.kunci = v.split(/\s*[;|]\s*|\s+\/\s+/).filter(Boolean); else if (x.s === 'ganda') { s.tipe = v ? 'pgk' : 'pg'; if (!v) s.kunci = s.kunci.slice(0, 1); gambarSoal(); } else s[x.s] = v; } else return;
      ubah(); ringkas();
    };
    ringkas();
  }
  function ringkas() { const r = $('#ringkas'); if (r) r.textContent = T.jenis === 'ketik' ? T.isi.ketik.teks.trim().length + ' huruf' : T.isi.soal.length + ' soal, total ' + angka(T.isi.soal.reduce((a, s) => a + (Number(s.poin) || 0), 0)) + ' poin'; }
  function tambah(jenis) {
    const s = { id: idBaru('q'), tipe: jenis === 'isian' ? 'isian' : 'pg', teks: '', kunci: [], poin: 1, bahas: '', topik: '' }; if (jenis === 'pg') s.opsi = ['', '', '', '']; if (jenis === 'bs') s.opsi = ['Benar', 'Salah'];
    T.isi.soal.push(s); ubah(); gambarSoal(); $(`#t${T.isi.soal.length - 1}`)?.focus?.();
  }
  function gambarSoal() {
    $('#soal').innerHTML = T.isi.soal.map((s, n) => `<section class="soal ${masalah[s.id] ? 'masalah' : ''}"><div class="baris antara"><h3>Soal ${n + 1}</h3><span class="baris" style="gap:2px"><button class="ik" data-a="naik" data-n="${n}" aria-label="Naikkan soal ${n + 1}">↑</button><button class="ik" data-a="turun" data-n="${n}" aria-label="Turunkan soal ${n + 1}">↓</button><button class="tb halus" data-a="hapus" data-n="${n}">Hapus</button></span></div>
      ${masalah[s.id] ? `<p class="pesan">${e(masalah[s.id])}</p>` : ''}<label class="f" for="t${n}">Pertanyaan<textarea id="t${n}" rows="2" data-s="teks" data-n="${n}">${e(s.teks)}</textarea></label>
      ${s.tipe === 'isian' ? `<label class="f" for="j${n}">Jawaban yang diterima<input id="j${n}" data-s="jawab" data-n="${n}" value="${e(s.kunci.join(' / '))}" placeholder="Contoh: Ctrl+S / Control S"></label><p class="kecil redup">Pisahkan ejaan lain dengan garis miring yang diapit spasi. Huruf besar dan kecil dianggap sama.</p>`
    : `<div style="display:grid;gap:8px"><p class="kecil redup">Pilih bulatan di depan jawaban yang benar.</p>${s.opsi.map((o, i) => `<div class="o"><input type="${s.tipe === 'pgk' ? 'checkbox' : 'radio'}" name="k${n}" value="${i}" data-s="kunci" data-n="${n}" ${s.kunci.includes(i) ? 'checked' : ''} aria-label="Pilihan ${HURUF[i]} benar"><b>${HURUF[i]}</b><input data-s="opsi" data-n="${n}" data-o="${i}" value="${e(o)}" aria-label="Isi pilihan ${HURUF[i]}">${s.opsi.length > 2 ? `<button class="ik" data-a="buangopsi" data-n="${n}" data-o="${i}" aria-label="Hapus pilihan ${HURUF[i]}">✕</button>` : '<span></span>'}</div>`).join('')}</div><div class="baris">${s.opsi.length < 6 ? `<button class="tb halus" data-a="opsi" data-n="${n}">Tambah pilihan</button>` : ''}<label class="c kecil"><input type="checkbox" data-s="ganda" data-n="${n}" ${s.tipe === 'pgk' ? 'checked' : ''}><span>Boleh lebih dari satu jawaban benar</span></label></div>`}
      <div class="dua" style="grid-template-columns:minmax(0,1fr) 96px"><label class="f" for="b${n}">Pembahasan (boleh kosong)<input id="b${n}" data-s="bahas" data-n="${n}" value="${e(s.bahas)}"></label><label class="f" for="p${n}">Poin<input type="number" id="p${n}" min="1" max="100" data-s="poin" data-n="${n}" value="${s.poin}"></label></div></section>`).join('') || '<div class="kartu"><p class="redup">Belum ada soal. Tambahkan lewat tombol di bawah.</p></div>'; ringkas();
  }
  async function simpan(b) { b.disabled = true; const r = await minta('g.tes.simpan', T); b.disabled = false; if (!r) return; S.tulis('draf', null); kotor = false; await ke('tes'); kabar('Tes "' + T.judul + '" tersimpan.'); }

  function dariTeks() {
    const d = dialog(akar, `<h2>Buat soal dengan AI, atau tempel dari Word</h2><details open><summary><b>1. Minta AI membuat soal</b></summary><div style="display:grid;gap:12px;padding-top:12px"><label class="f" for="atopik">Topik<input id="atopik" placeholder="Contoh: rumus SUM dan AVERAGE di Excel"></label><div class="dua"><label class="f" for="ajumlah">Jumlah soal<input type="number" id="ajumlah" min="1" max="50" value="10"></label><label class="f" for="atipe">Jenis<select id="atipe">${pilihan([['pg', 'Pilihan ganda'], ['campur', 'Campuran'], ['bs', 'Benar/salah'], ['isian', 'Isian singkat']])}</select></label><label class="f" for="atingkat">Tingkat<select id="atingkat">${pilihan([['mudah', 'Mudah'], ['sedang', 'Sedang'], ['sulit', 'Sulit'], ['campuran mudah, sedang, dan sulit', 'Campuran']], 'sedang')}</select></label></div><label class="f" for="abahan">Bahan ajar (boleh kosong)<textarea id="abahan" rows="2" placeholder="Tempel isi slide atau lembar kerja supaya soalnya sesuai materi"></textarea></label><div class="baris"><button class="tb" data-perintah>Salin perintah</button><span class="kecil redup">Tempel ke Claude, ChatGPT, atau Gemini.</span></div></div></details>
      <label class="f" for="ahasil"><b>2. Tempel hasilnya di sini</b><textarea id="ahasil" rows="8" placeholder="1. Pertanyaan&#10;A. pilihan&#10;B. pilihan&#10;Kunci: B&#10;Pembahasan: ..."></textarea></label><p id="abaca" class="kecil redup">Soal dari Word atau Google Docs juga terbaca, asal ada nomor dan kuncinya.</p><div class="baris"><button class="tb utama" data-ya disabled>Tambahkan soal</button><button class="tb" data-batal>Batal</button></div>`), q = (x) => d.querySelector(x); let h = null;
    q('[data-perintah]').onclick = (ev) => { if (!q('#atopik').value.trim()) { q('#atopik').focus(); q('#abaca').textContent = 'Isi dulu topiknya.'; return; } salin(perintahAI({ mapel: mapelNama(T.mapel_id), kelas: D.mapel.find((m) => m.id === T.mapel_id)?.kelas.join(', ') || '', topik: q('#atopik').value.trim(), jumlah: Number(q('#ajumlah').value) || 10, tipe: q('#atipe').value, tingkat: q('#atingkat').value, bahan: q('#abahan').value.trim() }), ev.target); if (!T.judul) { T.judul = 'Kuis ' + q('#atopik').value.trim(); $('#judul').value = T.judul; ubah(); } };
    q('#ahasil').oninput = (ev) => { h = uraiSoal(ev.target.value, () => idBaru('q')); q('[data-ya]').disabled = !h.soal.length; q('#abaca').textContent = h.soal.length ? `Terbaca ${h.soal.length} soal${h.masalah.length ? ', tetapi kunci nomor ' + h.masalah.map((m) => m.no).join(', ') + ' belum terbaca. Pilih kuncinya nanti.' : ', semua dengan kunci.'}` : 'Belum ada soal yang terbaca. Pastikan tiap soal diawali nomor.'; };
    q('[data-ya]').onclick = () => { const topik = q('#atopik').value.trim(); h.soal.forEach((s) => { s.topik = topik; }); h.masalah.forEach((m) => { masalah[h.soal[m.no - 1].id] = 'Kunci jawabannya belum terbaca. Pilih sendiri.'; }); T.isi.soal.push(...h.soal); ubah(); d.close(); gambarSoal(); kabar(h.soal.length + ' soal ditambahkan. Periksa isi dan kuncinya sebelum disimpan, karena AI bisa salah.', ''); };
  }
  async function dariBank() {
    const semua = await minta('g.bank'); if (!semua) return; const punya = new Set(T.isi.soal.map((s) => s.id)), bank = semua.filter((b) => b.mapel_id === T.mapel_id && !punya.has(b.id)), topik = [...new Set(bank.map((b) => b.topik))];
    if (!bank.length) return kabar('Bank soal masih kosong. Setiap tes yang kamu simpan otomatis masuk ke bank soal.', '');
    const d = dialog(akar, `<h2>Ambil dari bank soal</h2><fieldset style="border:0;padding:0;margin:0;display:grid;gap:6px"><legend class="kecil" style="font-weight:600">Topik</legend>${topik.map((t, i) => `<label class="c"><input type="checkbox" name="topik" value="${i}" checked><span>${e(t || 'Tanpa topik')} <span class="redup">(${bank.filter((b) => b.topik === t).length} soal)</span></span></label>`).join('')}</fieldset><label class="f" for="bjumlah" style="max-width:160px">Jumlah soal<input type="number" id="bjumlah" min="1" value="${Math.min(10, bank.length)}"></label><div class="baris"><button class="tb utama" data-acak>Ambil acak</button><button class="tb" data-daftar>Pilih satu per satu</button><button class="tb" data-batal>Batal</button></div><div id="bdaftar" hidden style="display:grid;gap:10px"></div>`), q = (x) => d.querySelector(x);
    const dipilih = () => { const p = [...d.querySelectorAll('[name=topik]:checked')].map((x) => topik[x.value]); return bank.filter((b) => p.includes(b.topik)); };
    const masuk = (a) => { T.isi.soal.push(...a.map((b) => ({ ...b.soal, topik: b.topik }))); ubah(); d.close(); gambarSoal(); kabar(a.length + ' soal ditambahkan dari bank.'); };
    q('[data-acak]').onclick = () => { const a = kocok(dipilih()).slice(0, Math.max(1, Number(q('#bjumlah').value) || 1)); if (a.length) masuk(a); };
    q('[data-daftar]').onclick = () => { q('#bdaftar').hidden = false; q('#bdaftar').innerHTML = dipilih().map((b) => `<label class="c"><input type="checkbox" name="s" value="${e(b.id)}"><span>${e(b.soal.teks)}</span></label>`).join('') + '<button class="tb utama" data-ini style="justify-self:start">Tambahkan yang dicentang</button>'; q('[data-ini]').onclick = () => { const p = new Set([...d.querySelectorAll('[name=s]:checked')].map((x) => x.value)); if (p.size) masuk(bank.filter((b) => p.has(b.id))); }; };
  }

  // ---------- PIN ----------
  async function layarPin(baru) {
    const kelas = [...new Set(D.mapel.flatMap((m) => m.kelas))]; layarPin.kelas = kelas.includes(layarPin.kelas) ? layarPin.kelas : kelas[0]; const saya = ++lihat;
    const d = baru || (await minta('g.pin', { kelas: layarPin.kelas })); if (!d || saya !== lihat) return; const kosong = d.filter((s) => !s.punya).length, ada = d.filter((s) => s.pin);
    isi().innerHTML = `<h1>PIN siswa</h1><p>PIN tiap siswa tetap sama untuk semua kuis. Yang berganti hanya kode kuisnya.</p>${kelas.length > 1 ? `<label class="f" for="pkelas" style="max-width:220px">Kelas<select id="pkelas">${pilihan(kelas.map((k) => [k, k]), layarPin.kelas)}</select></label>` : ''}
      ${ada.length ? '<p class="pesan">Salin atau cetak PIN ini sekarang. Demi keamanan, PIN hanya ditampilkan satu kali. Kalau ada yang lupa, buatkan PIN baru untuk siswa itu.</p>' : ''}
      <div class="baris">${kosong ? `<button class="tb utama" data-kosong>Buat PIN untuk ${kosong} siswa</button>` : ''}${ada.length ? `<button class="tb ${kosong ? '' : 'utama'}" data-salinpin>Salin daftar PIN</button>${opsi.cetak === false ? '' : '<button class="tb" data-cetak>Cetak</button>'}` : ''}</div>
      <div class="gulir"><table><thead><tr><th>Nama (${e(layarPin.kelas)})</th><th>PIN</th><th></th></tr></thead><tbody>${d.map((s) => `<tr><td>${e(s.nama)}</td><td>${s.pin ? `<b style="font-size:20px;letter-spacing:.15em">${s.pin}</b>` : s.ditahan ? '<span class="cap err">Ditahan, 5 kali salah</span>' : s.punya ? '<span class="cap ok">Sudah punya</span>' : '<span class="cap">Belum ada</span>'}</td><td class="angka">${s.punya ? `<button class="tb" data-ganti="${e(s.id)}" data-nama="${e(s.nama)}">PIN baru</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    isi().onchange = (ev) => { if (ev.target.id === 'pkelas') { layarPin.kelas = ev.target.value; layarPin(); } };
    isi().onclick = async (ev) => {
      const b = ev.target.closest('button'); if (!b) return; const x = b.dataset, gabung = (r) => r && layarPin(r.map((s) => ({ ...s, pin: s.pin || d.find((y) => y.id === s.id)?.pin })));
      if ('kosong' in x) { b.disabled = true; gabung(await minta('g.pin', { kelas: layarPin.kelas, buat: 'kosong' })); } if ('salinpin' in x) salin('Nama\tPIN\n' + ada.map((s) => s.nama + '\t' + s.pin).join('\n'), b); if ('cetak' in x) window.print();
      if (x.ganti && (await tanya(akar, 'Buat PIN baru?', `PIN lama ${e(x.nama)} langsung tidak berlaku.`, 'Buat PIN baru'))) gabung(await minta('g.pin', { kelas: layarPin.kelas, buat: [x.ganti] }));
    };
  }

  // ---------- rekap ----------
  async function layarRekap() {
    const semua = D.mapel.flatMap((m) => m.kelas.map((k) => [m.id + '|' + k, m.nama + ' ' + k])), saya = ++lihat; layarRekap.p = semua.some((x) => x[0] === layarRekap.p) ? layarRekap.p : semua[0][0]; const [mapel, kelas] = layarRekap.p.split('|'), r = await minta('g.rekap', { mapel, kelas }); if (!r || saya !== lihat) return;
    isi().innerHTML = `<div class="baris antara"><h1>Rekap nilai kuis</h1>${r.sesi.length ? '<button class="tb utama" data-salinrekap>Salin untuk Excel</button>' : ''}</div>${semua.length > 1 ? `<label class="f" for="rkelas" style="max-width:260px">Kelas<select id="rkelas">${pilihan(semua, layarRekap.p)}</select></label>` : ''}
      ${r.sesi.length ? `<div class="gulir"><table><thead><tr><th>Nama</th>${r.sesi.map((s) => `<th class="angka">${e(s.judul)}</th>`).join('')}</tr></thead><tbody>${r.siswa.map((s) => `<tr><td>${e(s.nama)}</td>${s.nilai.map((n) => `<td class="angka">${n === null ? '<span class="redup">belum</span>' : e(angka(n))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="kecil redup">Tes mengetik menampilkan kecepatan (kpm) sampai teknik siswa dinilai.</p>` : '<div class="kartu"><p>Belum ada kuis yang dibuka di kelas ini.</p></div>'}`;
    isi().onchange = (ev) => { if (ev.target.id === 'rkelas') { layarRekap.p = ev.target.value; layarRekap(); } };
    isi().onclick = (ev) => { const b = ev.target.closest('[data-salinrekap]'); if (b) salin([['Nama', ...r.sesi.map((s) => s.judul)], ...r.siswa.map((s) => [s.nama, ...s.nilai.map((n) => angka(n))])].map((x) => x.join('\t')).join('\n'), b); };
  }

  akar.dataset.akar = ''; akar.innerHTML = `<div class="kepala"><div><b>Kuis Guang Ming</b><nav class="tab" aria-label="Menu">${TAB.map(([k, t]) => `<button data-tab="${k}">${t}</button>`).join('')}${opsi.keluar ? '<button data-keluar>Keluar</button>' : ''}</nav></div></div><div style="max-width:1120px;margin:0 auto;padding:0 max(16px,3vw)"><div id="kabar" role="status" class="pesan" hidden style="margin-top:14px"></div></div><main class="isi"></main>`;
  $('nav.tab').onclick = (ev) => { const b = ev.target.closest('button'); if (!b) return; if ('keluar' in b.dataset) opsi.keluar(); else ke(b.dataset.tab); };
  const siap = ke('kuis');
  return { siap, segarkan: () => ke(tab), buka: layarSesi, hentikan() { mati = true; clearInterval(segar); } };
}
