// Sambungan ke Supabase: Edge Function `kuis`, dan masuk guru dengan akun website (password + Kode HP).
export function buatSambungan(K) {
  const KS = 'kuis_sesi_guru'; let sesi = null, segar = null; try { sesi = JSON.parse(sessionStorage.getItem(KS)); } catch (_) { /* kosong */ }
  // Halaman guru yang ditinggal 30 menit meminta login lagi. Layar kuis yang sedang berjalan (g.hasil) dihitung dipakai. Draf soal tetap di perangkat.
  const BATAS = 30 * 60000; let sentuh = Number(sesi?.t) || Date.now();
  const lewat = () => Date.now() - sentuh >= BATAS, dipakai = () => { if (!sesi || lewat()) return; if (Date.now() - (sesi.t || 0) > 10000) catat(sesi); sentuh = Date.now(); };
  if (typeof addEventListener === 'function') for (const n of ['pointerdown', 'keydown', 'input', 'wheel']) addEventListener(n, dipakai, { capture: true, passive: true });
  const catat = (s) => { if (s) s = { ...s, t: Date.now() }; sesi = s; try { if (s) sessionStorage.setItem(KS, JSON.stringify(s)); else sessionStorage.removeItem(KS); } catch (_) { /* tab ini saja */ } };
  async function kirim(url, isi, bearer, x) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(K.url + url, { method: 'POST', credentials: 'omit', keepalive: !!x?.bertahan, signal: ctl.signal, body: JSON.stringify(isi), headers: { 'Content-Type': 'application/json', apikey: K.anon, ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}) } });
      const t = await r.text(); let d = null; try { d = JSON.parse(t); } catch (_) { /* bukan JSON */ } if (r.status >= 500 || (r.ok && !d)) throw new Error('server'); return { ok: r.ok, status: r.status, data: d };
    } finally { clearTimeout(tm); }
  }
  const dariToken = (d) => ({ a: d.access_token, r: d.refresh_token, exp: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });
  const SEGAR = '/auth/v1/token?grant_type=refresh_token';
  /** Sesi dihapus dari halaman dulu, baru ditutup di server. Token yang sudah habis disegarkan supaya permintaannya diterima. */
  const habis = async () => { const s = sesi; catat(null); try { let a = s.a; if (s.exp * 1000 - Date.now() < 60000) { const r = await kirim(SEGAR, { refresh_token: s.r }, undefined, { bertahan: true }); if (!r.ok) return; a = r.data.access_token; } await kirim('/auth/v1/logout?scope=local', {}, a, { bertahan: true }); } catch (_) { /* halaman sudah kosong */ } };
  async function token() {
    if (sesi && lewat()) habis();
    if (!sesi) return null; if (sesi.exp * 1000 - Date.now() > 60000) return sesi.a;
    const tanda = sesi.r;
    segar ||= kirim(SEGAR, { refresh_token: tanda }).then((r) => {
      if (sesi?.r !== tanda) return sesi?.a || null;   // sudah keluar selagi menunggu
      if (r.status === 429) throw new Error('server');   // server sibuk bukan berarti sesinya berakhir
      catat(r.ok ? dariToken(r.data) : null); return sesi?.a || null; }).finally(() => { segar = null; }); return segar;
  }
  const SALAH = 'Username atau password salah.';
  /** Hanya situs uji: memasang Kode HP pertama kali di halaman ini. */
  async function pasangKode(a) {
    const r = await kirim('/auth/v1/factors', { factor_type: 'totp', friendly_name: 'HP ' + new Date().toISOString().slice(0, 19), issuer: 'Kuis Guang Ming (uji)' }, a), t = r.data?.totp;
    if (!r.ok || !t) return { ok: false, error: 'Kode HP belum bisa dipasang. Coba sekali lagi.' };
    return { ok: true, langkah: { a, f: r.data.id, pasang: { qr: /^data:/.test(t.qr_code) ? t.qr_code : 'data:image/svg+xml;utf-8,' + encodeURIComponent(t.qr_code), rahasia: t.secret, uri: t.uri } } };
  }
  return {
    adaSesi: () => !!sesi,
    /** Layar dikosongkan begitu 30 menit lewat, tidak menunggu tombol ditekan. */
    jaga: (selesai) => setInterval(() => { if (sesi && lewat()) { habis(); selesai('Anda keluar otomatis karena 30 menit tidak dipakai. Silakan masuk lagi.'); } }, 20000),
    siswa: async (aksi, data, x) => (await kirim('/functions/v1/kuis', { aksi, data }, null, x)).data,
    guru: async (aksi, data) => { if (aksi === 'g.hasil') dipakai(); const t = await token(); if (!t) return { ok: false, code: 'AUTH', error: 'Sesi berakhir. Silakan masuk kembali.' }; return (await kirim('/functions/v1/kuis', { aksi, data }, t)).data; },
    async password(username, password) {
      const m = await kirim('/functions/v1/api', { aksi: 'masuk', username, password, sesi: true }); if (!m.data?.ok) return { ok: false, error: m.data?.error || SALAH };
      // password diperiksa server supaya salah 5 kali dihitung per akun; tanpa `sesi` (batas server penuh) diperiksa dari sini
      const s = m.data.data.sesi, r = s ? { ok: true, data: s } : await kirim('/auth/v1/token?grant_type=password', { email: m.data.data.email, password }); if (!r.ok) return { ok: false, error: SALAH };
      const semua = (r.data.user?.factors || []).filter((x) => x.factor_type === 'totp' && x.status === 'verified'), f = semua[0];
      if (!f && K.aktivasi) return pasangKode(r.data.access_token);
      if (!f) return { ok: false, error: 'Akun ini belum memasang Kode HP. Masuk dulu di website utama untuk memasangnya.' };
      return { ok: true, langkah: { a: r.data.access_token, f: f.id, semua: semua.map((x) => x.id) } };
    },
    aktif: async (kunci, password) => (await kirim('/functions/v1/kuis-aktif', { kunci, password })).data,
    async kode(langkah, kode) {
      // HP utama dan HP cadangan sama-sama berlaku
      for (const f of langkah.semua || [langkah.f]) {
        const c = await kirim(`/auth/v1/factors/${f}/challenge`, {}, langkah.a); if (!c.ok) return { ok: false, error: 'Belum berhasil. Ulangi dari password.' };
        const v = await kirim(`/auth/v1/factors/${f}/verify`, { challenge_id: c.data.id, code: kode }, langkah.a); if (v.ok) { sentuh = Date.now(); catat(dariToken(v.data)); return { ok: true }; }
      }
      return { ok: false, error: 'Kode HP salah atau sudah berganti. Coba kode yang baru.' };
    },
    keluar: async () => { if (sesi) await habis(); },
  };
}
