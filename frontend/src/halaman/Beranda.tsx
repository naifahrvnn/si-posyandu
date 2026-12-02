import { FormEvent, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, bagianTanggal, formatTanggalPanjang, GagalApi, hariIni, NAMA_BULAN, salam } from '../api';
import { PanelJadwal, titikJam } from '../komponen/beranda/PanelJadwal';
import { PanelRingkasan, Ringkasan } from '../komponen/beranda/PanelRingkasan';
import { Ikon } from '../komponen/Ikon';
import { Layout } from '../komponen/Layout';
import { Pesan } from '../komponen/Pesan';
import { KELOMPOK, Kelompok, LABEL_KELOMPOK } from '../konfigurasi';
import { adalahKoordinator, ambilSesi } from '../sesi';

const IKON_KELOMPOK: Record<Kelompok, 'balita' | 'ibu' | 'lansia'> = { balita: 'balita', ibu: 'ibu', lansia: 'lansia' };
/** Label pendek di kartu tambah sasaran; keterangan kelompok di bawahnya. */
const KARTU_TAMBAH: Record<Kelompok, { label: string; sub: string }> = {
  balita: { label: 'Balita', sub: 'anak' },
  ibu: { label: 'Ibu', sub: 'hamil, nifas, menyusui' },
  lansia: { label: 'Lansia', sub: 'warga lanjut usia' },
};

/**
 * SCR-02 Beranda (Koordinator dan Kader): sapaan + cari cepat, ringkasan bulan lalu, daftarkan sasaran,
 * dan jadwal kegiatan. Menu utama (termasuk Kelola Akun dan Log Aktivitas untuk Koordinator) ada di
 * menu pil atas; Ganti Password ada di menu avatar.
 */
export function Beranda() {
  const koordinator = adalahKoordinator();
  const navigasi = useNavigate();
  const lokasi = useLocation();
  const nama = ambilSesi()?.pengguna.nama_pengguna ?? '';
  // ERR-AUTH-03 dari route guard (Kader membuka /admin/...), atau konfirmasi dari halaman lain (Ganti Password)
  const status = lokasi.state as { galat?: string; pesan?: string } | null;
  const [ringkasan, setRingkasan] = useState<Ringkasan | null>(null);
  const [galatRingkasan, setGalatRingkasan] = useState<GagalApi | null>(null);
  const [cariNama, setCariNama] = useState('');
  const [cariKelompok, setCariKelompok] = useState('');

  useEffect(() => {
    api<Ringkasan>('GET', '/dashboard')
      .then(({ data }) => setRingkasan(data))
      .catch((e) => setGalatRingkasan(e as GagalApi));
  }, []);

  useEffect(() => {
    if (status?.pesan) {
      toast.success(status.pesan, { id: 'pesan-beranda' });
      navigasi(lokasi.pathname, { replace: true, state: status.galat ? { galat: status.galat } : null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function cari(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (cariNama.trim()) q.set('nama', cariNama.trim());
    if (cariKelompok) q.set('kelompok', cariKelompok);
    navigasi(`/cari${q.toString() ? `?${q}` : ''}`);
  }

  const terdekat = ringkasan?.jadwal_mendatang?.[0];
  const t = terdekat ? bagianTanggal(terdekat.tanggal_pelaksanaan) : null;

  const daftarkan = (
    <section className="kartu" aria-labelledby="judul-daftar">
      <div className="kartu-kepala">
        <div className="teks">
          <h2 id="judul-daftar">Daftarkan sasaran baru</h2>
          <span className="sub">Cari dulu namanya agar tidak terdaftar dua kali.</span>
        </div>
      </div>
      <div className="kartu-kelompok-grid">
        {KELOMPOK.map((k) => (
          <Link key={k} to={`/${k}/baru`} className="kartu-kelompok" aria-label={`Tambah ${LABEL_KELOMPOK[k]}`}>
            <span className="ikon-kelompok">
              <Ikon nama={IKON_KELOMPOK[k]} ukuran={28} tebal={1.8} />
            </span>
            <span className="label-tambah">
              <Ikon nama="tambah" ukuran={16} tebal={2.6} />
              {KARTU_TAMBAH[k].label}
            </span>
            <small className="sub-kelompok">{KARTU_TAMBAH[k].sub}</small>
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <Layout>
      <Pesan galat={status?.galat ?? null} />

      <section className="hero" aria-labelledby="sapaan">
        <span className="bentuk-1" aria-hidden="true" />
        <div className="hero-teks">
          <span className="overline">{formatTanggalPanjang(hariIni())}</span>
          <h1 id="sapaan">
            {salam()}, {nama}
          </h1>
          {terdekat && t ? (
            <p>
              Kegiatan terdekat: <strong>{terdekat.nama_kegiatan}</strong>, {t.hari} {Number(t.tgl)}{' '}
              {NAMA_BULAN[Number(terdekat.tanggal_pelaksanaan.slice(5, 7)) - 1]}
              {terdekat.jam_mulai ? `, ${titikJam(terdekat.jam_mulai)} WIB` : ''} di {terdekat.lokasi}.
            </p>
          ) : (
            <p>
              {koordinator
                ? 'Pantau data posyandu, akun kader, dan log aktivitas dari menu di atas.'
                : 'Cari sasaran atau daftarkan sasaran baru dari sini.'}
            </p>
          )}
        </div>

        <form className="cari-cepat kaca" onSubmit={cari} role="search">
          <label className="isian">
            <span className="label">Cari sasaran</span>
            <span className="isian-ikon">
              <Ikon nama="cari" ukuran={20} />
              <input value={cariNama} onChange={(e) => setCariNama(e.target.value)} placeholder="Masukkan nama sasaran" />
            </span>
          </label>
          <label className="isian">
            <span className="label">Kelompok</span>
            <select value={cariKelompok} onChange={(e) => setCariKelompok(e.target.value)}>
              <option value="">Semua kelompok</option>
              {KELOMPOK.map((k) => (
                <option key={k} value={k}>
                  {LABEL_KELOMPOK[k]}
                </option>
              ))}
            </select>
          </label>
          <button className="tombol">
            <Ikon nama="cari" ukuran={18} tebal={2.2} />
            Cari
          </button>
        </form>
      </section>

      <PanelRingkasan data={ringkasan} galat={galatRingkasan} samping={daftarkan} />
      <PanelJadwal koordinator={koordinator} />
    </Layout>
  );
}
