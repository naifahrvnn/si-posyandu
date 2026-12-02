import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, GagalApi } from '../api';
import { FormIsian } from '../komponen/FormIsian';
import { Ikon } from '../komponen/Ikon';
import { Layout } from '../komponen/Layout';
import { FokusIsianSalah, Pesan } from '../komponen/Pesan';
import { ISIAN_GANTI_PASSWORD, keBody } from '../konfigurasi';
import { ambilSesi } from '../sesi';

/** Batas minimal panjang password baru (ERR-VAL-07, FSD-2.3). Penentu akhirnya tetap backend. */
const PANJANG_MINIMAL = 8;

/**
 * SCR-17 Ganti Password (FSD-2.3) untuk Kader dan Koordinator.
 * Hanya password akun sendiri (BR-04): akun diambil dari sesi di backend, bukan dari isian.
 * Simpan sukses -> kembali ke beranda dengan konfirmasi. Batal -> kembali tanpa perubahan (AF-2).
 */
export function GantiPassword() {
  const navigasi = useNavigate();
  const sesi = ambilSesi();
  const [nilai, setNilai] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [proses, setProses] = useState(false);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setProses(true);
    setGalat(null);
    try {
      const { message } = await api('PUT', '/akun/saya/password', keBody(ISIAN_GANTI_PASSWORD, nilai));
      navigasi('/beranda', { state: { pesan: message } });
    } catch (err) {
      setGalat(err as GagalApi); // AF-1: perbaiki isian lalu simpan ulang
    } finally {
      setProses(false);
    }
  }

  const panjang = (nilai.password_baru ?? '').length;
  const cukup = panjang >= PANJANG_MINIMAL;
  return (
    <Layout
      judul="Ganti Password"
      sub={`Untuk akun ${sesi?.pengguna.nama_pengguna ?? 'Anda'}. Password lama tetap berlaku sampai password baru berhasil disimpan.`}
      kembali={{ ke: '/beranda', label: 'Kembali ke beranda' }}
      sempit
    >
      <form className="kartu form-sempit" onSubmit={simpan} noValidate>
        <div className="kartu-kepala">
          <div className="teks">
            <h2>Password baru</h2>
            <span className="sub">Gabungkan huruf, angka, dan simbol agar sulit ditebak.</span>
          </div>
          <span className="ikon-bulat" aria-hidden="true">
            <Ikon nama="sandi" ukuran={22} />
          </span>
        </div>
        <Pesan galat={galat} />
        <FormIsian
          isian={ISIAN_GANTI_PASSWORD}
          nilai={nilai}
          galat={galat?.perIsian ?? {}}
          ubah={(n, v) => setNilai({ ...nilai, [n]: v })}
        />
        <p className={`syarat ${cukup ? 'terpenuhi' : ''}`} aria-live="polite">
          <span className="tanda" aria-hidden="true">
            {cukup && <Ikon nama="centang" ukuran={12} tebal={3} />}
          </span>
          Minimal {PANJANG_MINIMAL} karakter {panjang > 0 && !cukup && `(baru ${panjang})`}
        </p>
        <div className="aksi-form">
          <FokusIsianSalah galat={galat} />
          <button className={`tombol ${proses ? 'memuat' : ''}`} disabled={proses}>
            {proses && <span className="putar" aria-hidden="true" />}
            {proses ? 'Menyimpan…' : 'Simpan'}
          </button>
          <button type="button" className="tombol garis" onClick={() => navigasi('/beranda')}>
            Batal
          </button>
        </div>
      </form>
    </Layout>
  );
}
