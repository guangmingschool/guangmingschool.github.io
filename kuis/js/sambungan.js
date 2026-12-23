// Sambungan ke Supabase: Edge Function `kuis`, dan masuk guru dengan akun website (password + Kode HP).
export function buatSambungan(K) {
  const KS = 'kuis_sesi_guru'; let sesi = null, segar = null; try { sesi = JSON.parse(sessionStorage.getItem(KS)); } catch (_) { /* kosong */ }
  const catat = (s) => { sesi = s; try { if (s) sessionStorage.setItem(KS, JSON.stringify(s)); else sessionStorage.removeItem(KS); } catch (_) { /* tab ini saja */ } };
  async function kirim(url, isi, bearer, x) {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(K.url + url, { method: 'POST', credentials: 'omit', keepalive: !!x?.bertahan, signal: ctl.signal, body: JSON.stringify(isi), headers: { 'Content-Type': 'application/json', apikey: K.anon, ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}) } });
      const t = await r.text(); let d = null; try { d = JSON.parse(t); } catch (_) { /* bukan JSON */ } if (r.status >= 500 || (r.ok && !d)) throw new Error('server'); return { ok: r.ok, data: d };
    } finally { clearTimeout(tm); }
  }
  const dariToken = (d) => ({ a: d.access_token, r: d.refresh_token, exp: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600) });
  async function token() {
    if (!sesi) return null; if (sesi.exp * 1000 - Date.now() > 60000) return sesi.a;
    segar ||= kirim('/auth/v1/token?grant_type=refresh_token', { refresh_token: sesi.r }).then((r) => { catat(r.ok ? dariToken(r.data) : null); return sesi?.a || null; }).finally(() => { segar = null; }); return segar;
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
    siswa: async (aksi, data, x) => (await kirim('/functions/v1/kuis', { aksi, data }, null, x)).data,
    guru: async (aksi, data) => { const t = await token(); if (!t) return { ok: false, code: 'AUTH', error: 'Sesi berakhir. Silakan masuk kembali.' }; return (await kirim('/functions/v1/kuis', { aksi, data }, t)).data; },
    async password(username, password) {
      const m = await kirim('/functions/v1/api', { aksi: 'masuk', username, password }); if (!m.data?.ok) return { ok: false, error: m.data?.error || SALAH };
      const r = await kirim('/auth/v1/token?grant_type=password', { email: m.data.data.email, password }); if (!r.ok) return { ok: false, error: SALAH };
      const f = (r.data.user?.factors || []).find((x) => x.factor_type === 'totp' && x.status === 'verified');
      if (!f && K.aktivasi) return pasangKode(r.data.access_token);
      if (!f) return { ok: false, error: 'Akun ini belum memasang Kode HP. Masuk dulu di website utama untuk memasangnya.' };
      return { ok: true, langkah: { a: r.data.access_token, f: f.id } };
    },
    aktif: async (kunci, password) => (await kirim('/functions/v1/kuis-aktif', { kunci, password })).data,
    async kode(langkah, kode) {
      const c = await kirim(`/auth/v1/factors/${langkah.f}/challenge`, {}, langkah.a); if (!c.ok) return { ok: false, error: 'Belum berhasil. Ulangi dari password.' };
      const v = await kirim(`/auth/v1/factors/${langkah.f}/verify`, { challenge_id: c.data.id, code: kode }, langkah.a); if (!v.ok) return { ok: false, error: 'Kode HP salah atau sudah berganti. Coba kode yang baru.' };
      catat(dariToken(v.data)); return { ok: true };
    },
    async keluar() { const t = sesi?.a; catat(null); if (t) await kirim('/auth/v1/logout?scope=local', {}, t).catch(() => null); },
  };
}
