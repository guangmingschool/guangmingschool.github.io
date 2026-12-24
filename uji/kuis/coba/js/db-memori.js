// Tiruan public.kuis_op di memori, untuk versi coba (tanpa server) dan uji. Perilakunya diuji sama dengan versi SQL (uji/semua.mjs).
export function buatDbMemori(d) {
  // d = { setelan, periode, profil[], siswa[], status{}, tugas[], komponen[], rubrik[], nilaiKomponen[], kunciRapor[] }
  d.kuis ||= { tes: [], bank: [], sesi: [], pin: {}, coba: [], kirim: [], laju: {}, log: [] }; d.kuis.kejadian ||= [];
  const K = d.kuis, salin = (x) => (x === undefined || x === null ? null : JSON.parse(JSON.stringify(x))), T = (s) => Date.parse(s);
  const kunciSiswa = (s) => (String(s.nis || '').trim() ? 'nis:' + String(s.nis).trim() : 'id:' + s.id);
  const tanpa = (x, ...k) => { const y = { ...x }; for (const i of k) delete y[i]; return y; };
  const coba = (id) => K.coba.find((c) => c.id === id);
  const isiKolom = (per, siswa, mapel, kat, kol) => { const a = d.nilaiKomponen.find((x) => x.periode_id === per && x.siswa_id === siswa && x.mapel_id === mapel)?.data[kat]; return Array.isArray(a) ? a[kol] ?? '' : ''; };
  const tolakNilai = (p) => {
    const g = d.profil.find((x) => x.id === p.oleh && x.status === 'aktif'); if (!g) return 'Akun guru tidak aktif.'; if (g.peran === 'Admin') return null;
    if (!d.periode.some((x) => x.id === p.periode && x.aktif) || !d.tugas.some((t) => t.periode_id === p.periode && t.profil_id === g.id && t.peran === 'mapel' && t.kelas === p.kelas && t.mapel_id === p.mapel)) return 'Bukan guru mapel ini di kelas ini.';
    return (d.kunciRapor || []).some((k) => k.periode_id === p.periode && k.kelas === p.kelas && k.terkunci) ? 'Nilai kelas ini sudah dikunci Admin.' : null;
  };
  const op = {
    setelan: () => d.setelan,
    periode: () => d.periode.find((p) => p.aktif) && (({ id, tahun_ajaran, semester }) => ({ id, tahun_ajaran, semester }))(d.periode.find((p) => p.aktif)),
    tugas: (p) => d.tugas.filter((t) => t.periode_id === p.periode && t.profil_id === p.oleh && t.peran === 'mapel').map((t) => ({ mapel_id: t.mapel_id, kelas: t.kelas })),
    'siswa.semua': (p) => { const ikut = new Set(K.coba.filter((c) => c.sesi_id === p.sesi && !K.kejadian.some((e) => e.coba === c.id && e.jenis === 'batal')).map((c) => c.siswa_id));
      return d.siswa.filter((s) => s.periode_id === p.periode && (s.kelas === p.kelas || ikut.has(s.id))).sort((a, b) => (a.nama < b.nama ? -1 : a.nama > b.nama ? 1 : a.id < b.id ? -1 : 1))
        .map((s) => ({ id: s.id, nama: s.nama, kunci: kunciSiswa(s), kelas: s.kelas, ikut: ikut.has(s.id), aktif: ['Aktif', 'Menunggu konfirmasi'].includes(d.status?.[kunciSiswa(s)] || 'Aktif') })); },
    siswa: (p) => d.siswa.filter((s) => s.periode_id === p.periode && s.kelas === p.kelas && (['Aktif', 'Menunggu konfirmasi'].includes(d.status?.[kunciSiswa(s)] || 'Aktif')))
      .sort((a, b) => (a.nama < b.nama ? -1 : a.nama > b.nama ? 1 : a.id < b.id ? -1 : 1)).map((s) => ({ id: s.id, nama: s.nama, kunci: kunciSiswa(s) })),
    mapel: (p) => { const ada = new Set(d.siswa.filter((s) => s.periode_id === p.periode).map((s) => s.kelas)); return d.setelan.mapel.map((m) => ({ ...m, kelas: m.kelas.filter((k) => ada.has(k)) })).filter((m) => m.kelas.length); },
    pemilik: () => K.tes.find((t) => t.id.startsWith('tesawal'))?.oleh || d.profil.find((x) => x.peran === 'Admin')?.id,
    'kejadian.tambah': (p) => { K.kejadian.push({ id: K.kejadian.length + 1, sesi: p.sesi, coba: p.coba ?? null, jenis: p.jenis, isi: p.isi || {}, waktu: p.now }); return true; },
    'kejadian.daftar': (p) => K.kejadian.filter((e) => ('sesi' in p && e.sesi === p.sesi) || ('coba' in p && e.coba === p.coba)).map((e) => tanpa(e, 'sesi')),
    'tes.daftar': () => K.tes.filter((t) => !t.arsip).sort((a, b) => T(b.diubah) - T(a.diubah) || (a.judul < b.judul ? -1 : 1)).map((t) => ({ ...tanpa(t, 'isi'), jumlah: (t.isi.soal || []).length, durasi: t.isi.durasi, kelas: t.isi.kelas || [], sumber: t.isi.sumber || '', sekolah: !!t.isi.sekolah || /^(tesawal|tessmp|tkapaket)[0-9]|^tkadrillomtk$/.test(t.id), salinan: t.isi.salinan ?? null })),
    nama: (p) => Object.fromEntries(d.profil.filter((x) => p.ids.includes(x.id)).map((x) => [x.id, x.nama_cetak || x.nama])),
    'tes.ambil': (p) => K.tes.find((t) => t.id === p.id && !t.arsip),
    'tes.simpan': (p) => {
      const isi = { judul: p.judul, mapel_id: p.mapel_id, jenis: p.jenis, isi: p.isi, diubah: p.now };
      if (p.versi === null || p.versi === undefined) { K.tes.push({ id: p.id, ...isi, versi: 1, arsip: false, oleh: p.oleh, dibuat: p.now }); return { versi: 1 }; }
      const t = K.tes.find((x) => x.id === p.id && x.versi === p.versi && !x.arsip); if (!t) return null;
      Object.assign(t, isi, { versi: t.versi + 1 }); return { versi: t.versi };
    },
    'tes.arsip': (p) => { const t = K.tes.find((x) => x.id === p.id); if (t) t.arsip = true; return true; },
    'bank.daftar': (p) => K.bank.filter((b) => (!p.mapel || b.mapel_id === p.mapel) && (!p.oleh || b.oleh === p.oleh)),
    'bank.ambil': (p) => K.bank.filter((b) => p.ids.includes(b.id)),
    'bank.simpan': (p) => { for (const r of p.rows) { const b = K.bank.find((x) => x.id === r.id); if (b) Object.assign(b, r); else K.bank.push({ ...r, oleh: p.oleh, dibuat: p.now }); } return true; },
    'bank.hapus': (p) => { K.bank = K.bank.filter((b) => !(p.ids.includes(b.id) && (!p.oleh || b.oleh === p.oleh))); return true; },
    'sesi.buat': (p) => {
      if (K.sesi.some((s) => s.kode === p.kode)) return false;
      K.sesi.push({ ...tanpa(p, 'now'), status: 'siap', dibuat: p.now, dibuka: null, ditutup: null, dibatalkan: null, dibatalkan_oleh: null }); return true;
    },
    'sesi.daftar': (p) => K.sesi.filter((s) => (!p.oleh || s.oleh === p.oleh) && !!s.dibatalkan === !!p.batal).slice().sort((a, b) => T(b.dibuat) - T(a.dibuat)).map((s) => {
      const c = K.coba.filter((x) => x.sesi_id === s.id);
      return { ...tanpa(s, 'isi'), judul: s.isi.judul, jenis: s.isi.jenis, mulai: new Set(c.map((x) => x.siswa_id)).size, kumpul: new Set(c.filter((x) => x.kumpul).map((x) => x.siswa_id)).size };
    }),
    'sesi.ambil': (p) => K.sesi.find((s) => s.id === p.id || s.kode === p.kode),
    'sesi.ubah': (p) => {
      const s = K.sesi.find((x) => x.id === p.id); if (!s || s.dibatalkan) return null;
      if (p.status) { s.status = p.status; if (p.status === 'buka') { s.dibuka ||= p.now; s.ditutup = null; } if (p.status === 'tutup') s.ditutup = p.now; }
      for (const k of ['pakai_pin', 'otomatis']) if (p[k] !== undefined && p[k] !== null) s[k] = p[k];
      for (const k of ['tujuan', 'pembanding']) if (k in p) s[k] = p[k];
      return s;
    },
    'sesi.batal': (p) => {
      const s = K.sesi.find((x) => x.id === p.id); if (!s) return null; if (s.dibatalkan) return { hasil: 'sudah' }; if (K.coba.some((c) => c.sesi_id === s.id)) return { hasil: 'mulai' };
      const tujuan = s.tujuan; Object.assign(s, { dibatalkan: p.now, dibatalkan_oleh: p.oleh, tujuan: null, otomatis: false }); return { hasil: 'batal', tujuan };
    },
    'sesi.kembali': (p) => { const s = K.sesi.find((x) => x.id === p.id); if (!s?.dibatalkan) return false; Object.assign(s, { dibatalkan: null, dibatalkan_oleh: null, status: 'siap', dibuka: null, ditutup: null }); return true; },
    'pin.daftar': (p) => p.kunci.filter((k) => K.pin[k]).map((k) => ({ kunci: k, kunci_sampai: K.pin[k].kunci_sampai, diubah: K.pin[k].diubah, awal: K.pin[k].awal !== false })),
    'pin.ambil': (p) => K.pin[p.kunci],
    'pin.simpan': (p) => { const h = []; for (const r of p.rows) if (!p.hanya_awal || K.pin[r.kunci]?.awal !== false) { K.pin[r.kunci] = { ...r, gagal: 0, kunci_sampai: null, diubah: p.now, awal: true }; h.push(r.kunci); } return h; },
    'pin.ganti': (p) => { const x = K.pin[p.kunci]; if (!x || x.garam !== p.lama || x.awal === false) return false; Object.assign(x, { garam: p.garam, sandi: p.sandi, gagal: 0, kunci_sampai: null, diubah: p.now, awal: false }); return true; },
    'pin.hasil': (p) => {
      const x = K.pin[p.kunci]; if (!x) return null;
      if (p.benar) { x.gagal = 0; x.kunci_sampai = null; } else if (++x.gagal >= 5) { x.gagal = 0; x.kunci_sampai = new Date(T(p.now) + 300000).toISOString(); }
      return tanpa(x, 'sandi', 'garam');
    },
    'coba.daftar': (p) => K.coba.filter((c) => c.sesi_id === p.sesi && (!p.siswa || c.siswa_id === p.siswa)).sort((a, b) => (a.siswa_id < b.siswa_id ? -1 : a.siswa_id > b.siswa_id ? 1 : a.ke - b.ke)).map((c) => tanpa(c, 'token')),
    'coba.token': (p) => { const c = K.coba.find((x) => x.token === p.token); return c && tanpa(c, 'token'); },
    'coba.ambil': (p) => { const c = coba(p.id); return c && tanpa(c, 'token'); },
    'coba.buat': (p) => {
      if (!K.sesi.some((s) => s.id === p.sesi_id && !s.dibatalkan && s.status === 'buka')) return null;
      if (K.coba.some((c) => c.sesi_id === p.sesi_id && c.siswa_id === p.siswa_id && c.ke === p.ke)) return false;
      K.coba.push({ id: p.id, sesi_id: p.sesi_id, siswa_id: p.siswa_id, ke: p.ke, token: p.token, susunan: p.susunan, jawaban: {}, versi: 0, mulai: p.now, batas: p.batas, kumpul: null, cara: null, hasil: null, nilai: null, penilaian: {}, boleh_ulang: false });
      for (const c of K.coba) if (c.sesi_id === p.sesi_id && c.siswa_id === p.siswa_id) c.boleh_ulang = false; return true;
    },
    'coba.tokenbaru': (p) => { coba(p.id).token = p.token; return true; },
    'coba.simpan': (p) => { const c = coba(p.id); if (!c) return null; if (!c.kumpul && c.versi < p.versi && T(p.now) <= T(c.batas) + p.tenggang * 1000) { c.jawaban = p.jawaban; c.versi = p.versi; } return { versi: c.versi, kumpul: c.kumpul }; },
    'coba.kumpul': (p) => {
      const c = coba(p.id); if (!c) return null; const baru = !c.kumpul;
      if (baru) Object.assign(c, { kumpul: p.now, cara: p.cara, jawaban: p.jawaban, hasil: p.hasil, nilai: p.nilai, penilaian: p.penilaian ?? c.penilaian });
      return { ...tanpa(c, 'token'), baru };
    },
    'coba.nilai': (p) => { const c = coba(p.id); if (!c?.kumpul) return null; Object.assign(c, { penilaian: p.penilaian, hasil: p.hasil, nilai: p.nilai }); return tanpa(c, 'token'); },
    'coba.waktu': (p) => {
      const c = coba(p.id); if (!c || (c.kumpul && !['waktu', 'guru'].includes(c.cara))) return null;
      Object.assign(c, { batas: new Date(Math.max(T(c.batas), T(p.now)) + p.menit * 60000).toISOString(), kumpul: null, cara: null, hasil: null, nilai: null }); return tanpa(c, 'token');
    },
    'coba.ulang': (p) => { const c = coba(p.id); if (!c?.kumpul) return null; c.boleh_ulang = true; return tanpa(c, 'token'); },
    laju: (p) => { const l = K.laju; for (const k in l) if (l[k].sampai <= T(p.now)) delete l[k]; l[p.k] ||= { n: 0, sampai: T(p.now) + p.detik * 1000 }; return ++l[p.k].n <= p.maks; },
    'nilai.kolom': (p) => {
      const c = d.komponen.find((x) => x.periode_id === p.periode && x.kelas === p.kelas && x.mapel_id === p.mapel); if (!c || !Array.isArray(c.data.kategori)) return null;
      return { kategori: c.data.kategori, rubrik: (d.rubrik || []).filter((r) => r.periode_id === p.periode && r.kelas === p.kelas && r.mapel_id === p.mapel && r.tujuan).map((r) => JSON.parse(r.tujuan)) };
    },
    'nilai.kirim': (p) => {
      const tolak = (alasan) => ({ hasil: 'tolak', alasan }), g = d.profil.find((x) => x.id === p.oleh && x.status === 'aktif');
      if (!g) return tolak('Akun guru tidak aktif.');
      if (!/^\d{1,3}(\.\d{1,2})?$/.test(p.nilai) || Number(p.nilai) > 100) return tolak('Nilai tidak valid.');
      if (!d.siswa.some((s) => s.id === p.siswa && s.periode_id === p.periode && s.kelas === p.kelas)) return tolak('Siswa tidak ada di kelas ini.');
      if (g.peran !== 'Admin') {
        if (!d.periode.some((x) => x.id === p.periode && x.aktif) || !d.tugas.some((t) => t.periode_id === p.periode && t.profil_id === g.id && t.peran === 'mapel' && t.kelas === p.kelas && t.mapel_id === p.mapel)) return tolak('Bukan guru mapel ini di kelas ini.');
        if ((d.kunciRapor || []).some((k) => k.periode_id === p.periode && k.kelas === p.kelas && k.terkunci)) return tolak('Nilai kelas ini sudah dikunci Admin.');
      }
      const k = op['nilai.kolom'](p), kat = k?.kategori.find((x) => x.id === p.kat);
      if (!kat || p.kol < 0 || p.kol >= kat.kolom) return tolak('Kolom nilai tujuan belum ada di website.');
      if (k.rubrik.some((r) => r.kat === p.kat && Number(r.kol) === p.kol)) return tolak('Kolom ini diisi otomatis dari rubrik.');
      let n = d.nilaiKomponen.find((x) => x.periode_id === p.periode && x.siswa_id === p.siswa && x.mapel_id === p.mapel);
      if (!n) d.nilaiKomponen.push((n = { periode_id: p.periode, siswa_id: p.siswa, mapel_id: p.mapel, data: {} }));
      const lalu = K.kirim.find((x) => x.sesi_id === p.sesi && x.siswa_id === p.siswa), a = Array.isArray(n.data[p.kat]) ? n.data[p.kat] : [], ada = a[p.kol] ?? '';
      if (ada !== '' && ada !== p.nilai && !p.timpa && (p.jaga || !(lalu && lalu.kat === p.kat && lalu.kol === p.kol && lalu.nilai === ada))) return { hasil: 'beda', ada };
      if (ada !== p.nilai) { while (a.length <= p.kol) a.push(''); a[p.kol] = p.nilai; n.data[p.kat] = a; n.diubah = p.now; n.diubah_oleh = g.username; }
      const baru = { sesi_id: p.sesi, siswa_id: p.siswa, kat: p.kat, kol: p.kol, nilai: p.nilai, waktu: p.now, oleh: g.username };
      if (lalu) Object.assign(lalu, baru); else K.kirim.push(baru);
      return { hasil: ada === p.nilai ? 'sama' : 'terkirim' };
    },
    'kirim.daftar': (p) => K.kirim.filter((k) => k.sesi_id === p.sesi),
    'nilai.sel': (p) => Object.fromEntries(d.siswa.filter((s) => s.periode_id === p.periode && s.kelas === p.kelas).map((s) => [s.id, isiKolom(p.periode, s.id, p.mapel, p.kat, p.kol)])),
    'nilai.isi': (p) => {
      const isi = new Set(); for (const s of d.siswa) if (s.periode_id === p.periode && s.kelas === p.kelas) for (const n of d.nilaiKomponen) if (n.siswa_id === s.id && n.periode_id === p.periode && n.mapel_id === p.mapel) for (const [k, a] of Object.entries(n.data)) if (Array.isArray(a)) a.forEach((v, i) => { if (String(v ?? '') !== '') isi.add(k + '.' + i); });
      return { tolak: tolakNilai(p), isi: [...isi].sort(), pakai: K.sesi.filter((s) => !s.dibatalkan && s.periode_id === p.periode && s.kelas === p.kelas && s.mapel_id === p.mapel && s.tujuan && s.id !== p.sesi).map((s) => ({ kat: s.tujuan.kat, kol: s.tujuan.kol, judul: s.isi.judul })) };
    },
    'nilai.siap': (p) => {
      const t = tolakNilai(p), judul = (p.judul || '').slice(0, 40); if (t) return { tolak: t };
      const c = d.komponen.find((x) => x.periode_id === p.periode && x.kelas === p.kelas && x.mapel_id === p.mapel), k = c?.data.kategori?.find((x) => x.id === p.kat); if (!k) return { tolak: 'Kolom nilai tujuan belum ada di website.' };
      const n = k.kolom, lbl = (k.judul || []).slice(); while (lbl.length < n) lbl.push('');
      if (p.kol === null || p.kol === undefined) {
        if (n >= (['pts', 'pas'].includes(p.kat) ? 3 : /^c[1-4]$/.test(p.kat) ? 10 : 15)) return { tolak: 'Semua kolom ' + k.nama + ' sudah terpakai.' };
        const slot = { lit: 6, lat: 6, tes: 6, pts: 3, prk: 3, tgs: 4, prs: 3, wrl: 4, buk: 2 }[p.kat] || 0;
        if (slot) k.sisipan = [...Array.from({ length: n }, (_, i) => (Array.isArray(k.sisipan) ? !!k.sisipan[i] : i < slot)), false];
        k.kolom = n + 1; k.judul = [...lbl, judul]; k.tag = [...k.tag, k.tag[n - 1] || 'PNG']; return { kat: p.kat, kol: n, label: judul, ditulis: true };
      }
      if (p.kol < 0 || p.kol >= n) return { tolak: 'Kolom nilai tujuan belum ada di website.' };
      if (op['nilai.kolom'](p).rubrik.some((r) => r.kat === p.kat && Number(r.kol) === p.kol)) return { tolak: 'Kolom ini diisi otomatis dari rubrik.' };
      if (lbl[p.kol] || !judul || d.siswa.some((s) => { const v = s.periode_id === p.periode && s.kelas === p.kelas ? isiKolom(p.periode, s.id, p.mapel, p.kat, p.kol) : ''; return v !== '' && !K.kirim.some((x) => x.sesi_id === p.sesi && x.siswa_id === s.id && x.kat === p.kat && x.kol === p.kol && x.nilai === v); })) return { kat: p.kat, kol: p.kol, label: lbl[p.kol], ditulis: false };
      lbl[p.kol] = judul; k.judul = lbl; return { kat: p.kat, kol: p.kol, label: judul, ditulis: true };
    },
    'nilai.lepas': (p) => {
      const x = op['nilai.isi'](p); if (x.tolak || x.isi.includes(p.kat + '.' + p.kol) || x.pakai.some((t) => t.kat === p.kat && t.kol === p.kol)) return false;
      const k = d.komponen.find((y) => y.periode_id === p.periode && y.kelas === p.kelas && y.mapel_id === p.mapel)?.data.kategori?.find((y) => y.id === p.kat); if (!k || !p.judul || k.judul?.[p.kol] !== p.judul) return false; k.judul[p.kol] = ''; return true;
    },
    'nilai.status': (p) => Object.fromEntries(K.sesi.filter((s) => !s.dibatalkan && s.periode_id === p.periode && !(s.isi.jenis === 'ketik' && !s.isi.ketik?.dinilai)).map((s) => {
      const ada = Object.fromEntries(d.siswa.filter((x) => x.periode_id === s.periode_id).map((x) => [x.id, x])), akhir = {}, h = { nilai: 0, masuk: 0, biar: 0, belum: 0, beda: 0, tunggu: 0, luar: 0 };
      for (const c of K.coba.filter((x) => x.sesi_id === s.id && x.kumpul && !K.kejadian.some((e) => e.coba === x.id && e.jenis === 'batal')).sort((a, b) => a.ke - b.ke)) akhir[c.siswa_id] = c;
      for (const c of Object.values(akhir)) if (ada[c.siswa_id]) {
        if (c.nilai === null) { h.tunggu++; continue; }
        const k = K.kirim.find((x) => x.sesi_id === s.id && x.siswa_id === c.siswa_id), b = K.kejadian.findLast((e) => e.coba === c.id && e.jenis === 'atur' && 'biar' in e.isi);
        const t = s.tujuan, l = K.kejadian.findLast((e) => e.coba === c.id && e.jenis === 'atur' && 'luar' in e.isi); h.nilai++; let j = !t || isiKolom(s.periode_id, c.siswa_id, s.mapel_id, t.kat, t.kol) === '' ? 'belum' : k && k.kat === t.kat && k.kol === t.kol && Number(k.nilai) === Number(c.nilai) ? 'masuk' : b && b.isi.ke === t.kat + '.' + t.kol && Number(b.isi.biar) === Number(c.nilai) ? 'biar' : 'beda'; if (ada[c.siswa_id].kelas !== s.kelas && ['belum', 'beda'].includes(j)) j = l && Number(l.isi.luar) === Number(c.nilai) ? 'biar' : 'luar'; if (j === 'beda') h.belum++; h[j]++;
      }
      return [s.id, { takmasuk: !!K.kejadian.findLast((e) => e.sesi === s.id && !e.coba && e.jenis === 'atur' && 'takmasuk' in e.isi)?.isi.takmasuk, ...h, habis: K.coba.some((c) => c.sesi_id === s.id && !c.kumpul && T(c.batas) + (p.tenggang || 0) * 1000 < T(p.now)) }];
    })),
    log: (p) => { K.log.push(p); return true; },
  };
  return async (nama, p = {}) => { if (!op[nama]) throw new Error('op tidak dikenal: ' + nama); return salin(op[nama](salin(p))); };
}
