import { FormEvent, useCallback, useEffect, useState } from 'react';
import { api, formatTanggal, GagalApi, hariIni } from '../api';
import { Ikon } from '../komponen/Ikon';
import { Layout } from '../komponen/Layout';
import { Paginasi } from '../komponen/Paginasi';
import { Pesan } from '../komponen/Pesan';
import { Kosong, Memuat } from '../komponen/Status';
import { TeksRingkas } from '../komponen/TeksRingkas';

interface Ringkasan {
  tanggal: string;
  total_aktivitas_hari_ini: number;
  kader_sedang_login: number;
  pengguna_sedang_login: number;
  kader_aktif: number;
  data_baru_hari_ini: number;
  perubahan_data_hari_ini: number;
  hapus_data_hari_ini: number;
  login_hari_ini: number;
  akses_ditolak_hari_ini: number;
}

interface BarisLog {
  id: string;
  waktu: string;
  nama_pengguna: string;
  username: string;
  peran: string;
  jenis_aktivitas: string;
  modul: string;
  id_data: string;
  keterangan: string | null;
}

interface HasilLog {
  baris: BarisLog[];
  total: number;
  halaman: number;
  per_halaman: number;
  total_halaman: number;
}

interface Filter {
  cari: string;
  jenis: string;
  dari: string;
  sampai: string;
}

const FILTER_AWAL: Filter = { cari: '', jenis: '', dari: '', sampai: '' };

/** Nilai enum jenis_aktivitas -> label dan warna badge. */
const JENIS: Record<string, { label: string; warna: string }> = {
  Input: { label: 'Isi Data (Create)', warna: 'hijau' },
  Edit: { label: 'Update Data', warna: 'biru' },
  Login: { label: 'Login', warna: 'kuning' },
  Logout: { label: 'Logout', warna: 'abu' },
  Delete: { label: 'Hapus Data', warna: 'merah' },
  Ditolak: { label: 'Akses Ditolak', warna: 'oranye' },
};

/** Nama tabel (entitas_terkait) -> nama modul di layar. */
const MODUL: Record<string, string> = {
  pengguna: 'Akun Pengguna',
  balita: 'Data Balita',
  ibu: 'Data Ibu',
  lansia: 'Data Lansia',
  pemeriksaan_balita: 'Pemeriksaan Balita',
  pemeriksaan_ibu: 'Pemeriksaan Ibu',
  pemeriksaan_lansia: 'Pemeriksaan Lansia',
  isian_pendukung: 'Isian Pendukung',
  layanan: 'Layanan',
  rujukan: 'Rujukan',
  jadwal_kegiatan: 'Jadwal Kegiatan',
  kartu_keluarga: 'Kartu Keluarga',
  // modul dari percobaan akses ditolak (diambil dari alamat API)
  akun: 'Kelola Akun',
  monitoring: 'Log Aktivitas',
  jadwal: 'Jadwal Kegiatan',
  faskes: 'Faskes',
  sasaran: 'Cari Sasaran',
  rekap: 'Rekapitulasi',
  dashboard: 'Beranda',
};

const PER_HALAMAN = [10, 20, 50];

function waktu(t: string): { tanggal: string; jam: string } {
  return { tanggal: formatTanggal(t), jam: t.slice(11, 19) };
}

/** SCR-19 Log Aktivitas + Dashboard Monitoring (FSD-2.5). Khusus Koordinator (Super User). */
export function Monitoring() {
  const [kpi, setKpi] = useState<Ringkasan | null>(null);
  const [hasil, setHasil] = useState<HasilLog | null>(null);
  const [pesanKosong, setPesanKosong] = useState('');
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [isian, setIsian] = useState<Filter>(FILTER_AWAL);
  const [filter, setFilter] = useState<Filter>(FILTER_AWAL);
  const [halaman, setHalaman] = useState(1);
  const [perHalaman, setPerHalaman] = useState(20);
  const [memuat, setMemuat] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    setGalat(null);
    const q = new URLSearchParams({ halaman: String(halaman), per_halaman: String(perHalaman) });
    for (const [k, v] of Object.entries(filter)) if (v) q.set(k, v);
    try {
      // [ASINKRON] KPI dan tabel diambil bersamaan
      const [r, l] = await Promise.all([
        api<Ringkasan>('GET', '/monitoring/ringkasan'),
        api<HasilLog>('GET', `/monitoring/log?${q.toString()}`),
      ]);
      setKpi(r.data);
      setHasil(l.data);
      setPesanKosong(l.data.total === 0 ? l.message : '');
    } catch (err) {
      setGalat(err as GagalApi);
    } finally {
      setMemuat(false);
    }
  }, [filter, halaman, perHalaman]);

  useEffect(() => {
    void muat();
  }, [muat]);

  function terapkan(e: FormEvent) {
    e.preventDefault();
    setHalaman(1);
    setFilter({ ...isian, cari: isian.cari.trim() });
  }

  function reset() {
    setIsian(FILTER_AWAL);
    setFilter(FILTER_AWAL);
    setHalaman(1);
  }

  const salah = galat?.perIsian ?? {};
  const awal = hasil && hasil.total > 0 ? (hasil.halaman - 1) * hasil.per_halaman + 1 : 0;
  const akhir = hasil ? Math.min(hasil.halaman * hasil.per_halaman, hasil.total) : 0;

  return (
    <Layout
      judul="Log Aktivitas"
      sub={`Khusus Koordinator. Log hanya dapat dibaca, tidak dapat diubah atau dihapus. Data hari ini: ${kpi ? formatTanggal(kpi.tanggal) : '-'}.`}
    >
      <div className="kpi-grid" aria-label="Ringkasan statistik hari ini">
        <div className="stat">
          <span className="stat-label">Aktivitas hari ini</span>
          <span className="stat-angka">{kpi?.total_aktivitas_hari_ini ?? '–'}</span>
          <span className="stat-sub">{kpi ? `${kpi.login_hari_ini} kali login` : '\u00a0'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Kader sedang login</span>
          <span className="stat-angka">{kpi?.kader_sedang_login ?? '–'}</span>
          <span className="stat-sub">{kpi ? `dari ${kpi.kader_aktif} kader aktif` : '\u00a0'}</span>
        </div>
        <div className="stat">
          <span className="stat-label">Data baru diisi</span>
          <span className="stat-angka">{kpi?.data_baru_hari_ini ?? '–'}</span>
          <span className="stat-sub">hari ini</span>
        </div>
        <div className="stat">
          <span className="stat-label">Perubahan data</span>
          <span className="stat-angka">{kpi?.perubahan_data_hari_ini ?? '–'}</span>
          <span className="stat-sub">hari ini</span>
        </div>
        <div className={`stat ${kpi && kpi.akses_ditolak_hari_ini > 0 ? 'oranye' : ''}`}>
          <span className="stat-label kpi-label">Akses Ditolak</span>
          <span className="stat-angka">{kpi?.akses_ditolak_hari_ini ?? '–'}</span>
          <span className="stat-sub">percobaan tanpa hak hari ini</span>
        </div>
      </div>

      <section className="kartu" aria-labelledby="judul-riwayat-aktivitas">
        <div className="kartu-kepala">
          <h2 id="judul-riwayat-aktivitas">Riwayat aktivitas</h2>
          <button
            type="button"
            className={`tombol kecil garis ${memuat ? 'memuat' : ''}`}
            onClick={() => void muat()}
            disabled={memuat}
          >
            {memuat ? <span className="putar" aria-hidden="true" /> : <Ikon nama="muat-ulang" ukuran={16} />}
            Muat ulang
          </button>
        </div>

        <form className="filter-log" onSubmit={terapkan} noValidate>
          <label className={`isian ${salah.cari ? 'salah' : ''}`}>
            <span className="label">Cari nama kader</span>
            <input
              id="filter-cari"
              value={isian.cari}
              maxLength={100}
              placeholder="Masukkan nama atau username"
              onChange={(e) => setIsian({ ...isian, cari: e.target.value })}
            />
            {salah.cari && <span className="pesan-salah">{salah.cari}</span>}
          </label>
          <label className={`isian ${salah.jenis ? 'salah' : ''}`}>
            <span className="label">Jenis aktivitas</span>
            <select id="filter-jenis" value={isian.jenis} onChange={(e) => setIsian({ ...isian, jenis: e.target.value })}>
              <option value="">Semua jenis</option>
              {Object.entries(JENIS).map(([nilai, j]) => (
                <option key={nilai} value={nilai}>
                  {j.label}
                </option>
              ))}
            </select>
          </label>
          <label className={`isian ${salah.dari ? 'salah' : ''}`}>
            <span className="label">Dari tanggal</span>
            <input
              id="filter-dari"
              type="date"
              value={isian.dari}
              max={hariIni()}
              onChange={(e) => setIsian({ ...isian, dari: e.target.value })}
            />
            {salah.dari && <span className="pesan-salah">{salah.dari}</span>}
          </label>
          <label className={`isian ${salah.sampai ? 'salah' : ''}`}>
            <span className="label">Sampai tanggal</span>
            <input
              id="filter-sampai"
              type="date"
              value={isian.sampai}
              min={isian.dari || undefined}
              max={hariIni()}
              onChange={(e) => setIsian({ ...isian, sampai: e.target.value })}
            />
            {salah.sampai && <span className="pesan-salah">{salah.sampai}</span>}
          </label>
          <div className="baris-tombol">
            <button type="button" className="tombol garis" onClick={reset}>
              Reset
            </button>
            <button className="tombol">Terapkan filter</button>
          </div>
        </form>

        <Pesan galat={galat} />
        {memuat && !hasil && <Memuat teks="Memuat log aktivitas…" />}
        {pesanKosong && <Kosong judul="Tidak ada aktivitas">{pesanKosong}</Kosong>}

        {hasil && hasil.total > 0 && (
          <>
            <div className="gulir">
              <table className="tabel tabel-log">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Pengguna</th>
                    <th>Aktivitas</th>
                    <th>Modul / data</th>
                    <th>Detail perubahan</th>
                  </tr>
                </thead>
                <tbody>
                  {hasil.baris.map((b) => {
                    const w = waktu(b.waktu);
                    const j = JENIS[b.jenis_aktivitas] ?? { label: b.jenis_aktivitas, warna: 'abu' };
                    return (
                      <tr key={b.id}>
                        <td className="nowrap angka">
                          {w.tanggal}
                          <span className="sel-sub">{w.jam} WIB</span>
                        </td>
                        <td>
                          <strong style={{ fontWeight: 600 }}>{b.nama_pengguna}</strong>
                          <span className="sel-sub">
                            {b.peran === 'Super User' ? 'Koordinator' : 'Kader'} · {b.username}
                          </span>
                        </td>
                        <td>
                          <span className={`badge kecil ${j.warna}`}>{j.label}</span>
                        </td>
                        <td>
                          {MODUL[b.modul] ?? b.modul}
                          <span className="sel-sub" title={b.id_data}>
                            ID …{b.id_data.slice(-6)}
                          </span>
                        </td>
                        <td className="detail-log">{b.keterangan ? <TeksRingkas teks={b.keterangan} batas={70} /> : '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="kaki-tabel">
              <Paginasi
                label="Halaman riwayat aktivitas"
                halaman={hasil.halaman}
                totalHalaman={hasil.total_halaman}
                keterangan={`Menampilkan ${awal}–${akhir} dari ${hasil.total} aktivitas`}
                pindah={setHalaman}
              />
              <label className="per-halaman">
                <span>Baris per halaman</span>
                <select
                  id="per-halaman"
                  className="masukan"
                  value={perHalaman}
                  onChange={(e) => {
                    setPerHalaman(Number(e.target.value));
                    setHalaman(1);
                  }}
                >
                  {PER_HALAMAN.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </>
        )}
      </section>
    </Layout>
  );
}
