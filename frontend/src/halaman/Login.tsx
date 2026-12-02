import { FormEvent, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { api, GagalApi } from '../api';
import { Ikon, LatarBentuk, Merek } from '../komponen/Ikon';
import { Pesan } from '../komponen/Pesan';
import { ambilSesi, DataSesi, simpanSesi } from '../sesi';

/** SCR-01 Login (FSD-2.1). Tidak ada registrasi: akun dibuat Koordinator. */
export function Login() {
  const navigasi = useNavigate();
  const [param] = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [lihat, setLihat] = useState(false);
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [proses, setProses] = useState(false);

  // AF-2: sudah punya sesi -> langsung ke beranda
  if (ambilSesi()) return <Navigate to="/beranda" replace />;

  async function masuk(e: FormEvent) {
    e.preventDefault();
    setProses(true);
    setGalat(null);
    try {
      const { data } = await api<DataSesi>('POST', '/auth/login', { username, password });
      simpanSesi(data);
      navigasi('/beranda');
    } catch (err) {
      setGalat(err as GagalApi);
      setPassword(''); // ERR-AUTH-02: isian password dikosongkan
    } finally {
      setProses(false);
    }
  }

  const salah = galat?.perIsian ?? {};
  return (
    <div className="login">
      <LatarBentuk />
      <form className="kartu-login kaca" onSubmit={masuk} noValidate>
        <div className="merek">
          <Merek />
        </div>
        <div className="judul">
          <h1>Masuk</h1>
          <p className="sub">Khusus Koordinator dan Kader.</p>
        </div>

        {param.get('berakhir') && !galat && <Pesan galat="Sesi Anda sudah berakhir. Silakan masuk kembali." />}
        <Pesan galat={galat} />

        <div className="form-bagian">
          <label className={`isian ${salah.username ? 'salah' : ''}`}>
            <span className="label">Username</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Masukkan username"
              aria-invalid={!!salah.username || undefined}
            />
            {salah.username && <span className="pesan-salah">{salah.username}</span>}
          </label>
          <div className={`isian ${salah.password ? 'salah' : ''}`}>
            <label className="label" htmlFor="password">
              Password
            </label>
            <span className="isian-sandi">
              <input
                id="password"
                type={lihat ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                placeholder="Masukkan password"
                aria-invalid={!!salah.password || undefined}
              />
              <button
                type="button"
                onClick={() => setLihat(!lihat)}
                aria-label={lihat ? 'Sembunyikan password' : 'Tampilkan password'}
                aria-pressed={lihat}
              >
                <Ikon nama={lihat ? 'mata-tutup' : 'mata'} ukuran={20} />
              </button>
            </span>
            {salah.password && <span className="pesan-salah">{salah.password}</span>}
          </div>
        </div>

        <button type="submit" className={`tombol ${proses ? 'memuat' : ''}`} disabled={proses}>
          {proses && <span className="putar" aria-hidden="true" />}
          {proses ? 'Memeriksa akun…' : 'Masuk'}
        </button>
        <p className="catatan-akun">Belum punya akun? Minta Koordinator membuatkan akun.</p>
      </form>
    </div>
  );
}
