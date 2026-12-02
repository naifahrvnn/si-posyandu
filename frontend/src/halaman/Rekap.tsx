import { FormEvent, useEffect, useState } from 'react';
import { api, GagalApi, NAMA_BULAN } from '../api';
import { Layout } from '../komponen/Layout';
import { Badge, Pesan } from '../komponen/Pesan';
import { Kosong, Memuat } from '../komponen/Status';
import { Kelompok, KELOMPOK, LABEL_KELOMPOK } from '../konfigurasi';

interface Baris {
  kelompok: Kelompok;
  metrik: string;
  label: string;
  jumlah: number;
}

/** Urutan dan judul tabel per kelompok. Ambang kategori balita: Permenkes No. 2 Tahun 2020 (grafik KMS/Buku KIA). */
const JUDUL_METRIK: Record<string, string> = {
  rujukan: 'Rujukan balita',
  stunting: 'Status TB/U',
  bbu: 'Status gizi BB/U',
  bb_tb: 'Status gizi BB/PB-TB',
  lk_u: 'Lingkar kepala (LK/U)',
  kek: 'Status KEK',
  imt: 'Kategori IMT',
  puma: 'Skrining PUMA',
  layanan: 'Layanan',
};
/** Metrik yang isinya kategori status (ditampilkan sebagai chip berwarna). */
const METRIK_KATEGORI = ['stunting', 'bbu', 'bb_tb', 'lk_u', 'kek', 'imt'];

/** Label dari backend dipersingkat: keterangan cara ukur tidak ditampilkan. */
const LABEL_RINGKAS: Record<string, string> = {
  'Wajib dirujuk (BB/U di luar garis merah-oranye)': 'Wajib dirujuk',
  'Tidak diskrining (bukan perokok >= 40 th)': 'Tidak diskrining',
  'Skor > 6, perlu dirujuk': 'Skor di atas 6 (perlu dirujuk)',
  'Skor <= 6': 'Skor 6 atau kurang',
};

/** Pilihan tahun: tahun ini dan 5 tahun sebelumnya. */
const JUMLAH_PILIHAN_TAHUN = 6;

/** SCR-16 Rekapitulasi Bulanan (FSD-2.26). Hanya tampilan bahan laporan (BR-34); tanpa Nomor KK. */
export function Rekap() {
  const sekarang = new Date();
  const [bulan, setBulan] = useState(String(sekarang.getMonth() + 1));
  const [tahun, setTahun] = useState(String(sekarang.getFullYear()));
  const [hasil, setHasil] = useState<{ ada_data: boolean; baris: Baris[]; judul: string } | null>(null);
  const [pesan, setPesan] = useState('');
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [memuat, setMemuat] = useState(false);

  async function muat(b: string, t: string) {
    setGalat(null);
    setMemuat(true);
    try {
      const { data, message } = await api<{ ada_data: boolean; baris: Baris[] }>('GET', `/rekap?bulan=${b}&tahun=${t}`);
      setHasil({ ...data, judul: `${NAMA_BULAN[Number(b) - 1]} ${t}` });
      setPesan(message);
    } catch (err) {
      setGalat(err as GagalApi);
      setHasil(null);
    } finally {
      setMemuat(false);
    }
  }

  // Rekap bulan berjalan langsung tampil saat halaman dibuka.
  useEffect(() => {
    void muat(bulan, tahun);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function tampilkan(e: FormEvent) {
    e.preventDefault();
    void muat(bulan, tahun);
  }

  const tahunPilihan = Array.from({ length: JUMLAH_PILIHAN_TAHUN }, (_, i) => String(sekarang.getFullYear() - i));
  const salah = galat?.perIsian ?? {};
  return (
    <Layout judul="Rekapitulasi Bulanan" sub="Bahan laporan bulanan per kelompok sasaran.">
      <form className="kartu" onSubmit={tampilkan} aria-label="Pilih periode">
        <div className="filter-rekap">
          <label className={`isian ${salah.bulan ? 'salah' : ''}`}>
            <span className="label">Bulan</span>
            <select value={bulan} onChange={(e) => setBulan(e.target.value)}>
              {NAMA_BULAN.map((b, i) => (
                <option key={b} value={i + 1}>
                  {b}
                </option>
              ))}
            </select>
            {salah.bulan && <span className="pesan-salah">{salah.bulan}</span>}
          </label>
          <label className={`isian ${salah.tahun ? 'salah' : ''}`}>
            <span className="label">Tahun</span>
            <select value={tahun} onChange={(e) => setTahun(e.target.value)}>
              {tahunPilihan.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            {salah.tahun && <span className="pesan-salah">{salah.tahun}</span>}
          </label>
          <button className={`tombol ${memuat ? 'memuat' : ''}`} disabled={memuat}>
            {memuat && <span className="putar" aria-hidden="true" />}
            Tampilkan
          </button>
        </div>
      </form>

      <Pesan galat={galat} />
      {memuat && !hasil && <Memuat teks="Menyusun rekapitulasi…" />}
      {hasil && !hasil.ada_data && <Kosong judul={`Belum ada data ${hasil.judul}`}>{pesan}</Kosong>}

      {hasil?.ada_data && (
        <section className="bagian" aria-label={`Rekap ${hasil.judul}`}>
          <div className="bagian-kepala">
            <div className="teks">
              <h2>{hasil.judul}</h2>
            </div>
          </div>
          <div className="tiga-kolom">
            {KELOMPOK.map((k) => {
              const milik = hasil.baris.filter((b) => b.kelompok === k);
              const angka = (m: string) => milik.find((b) => b.metrik === m)?.jumlah ?? 0;
              const hadir = angka('jumlah_sasaran');
              const periksa = angka('jumlah_pemeriksaan');
              return (
                <section key={k} className="kartu kartu-rekap" aria-labelledby={`rekap-${k}`}>
                  <h2 id={`rekap-${k}`}>{LABEL_KELOMPOK[k]}</h2>
                  <div className="angka-utama">
                    <strong>{hadir}</strong>
                    <span>
                      sasaran hadir
                      {periksa !== hadir && ` · ${periksa} pemeriksaan`}
                    </span>
                  </div>
                  {Object.keys(JUDUL_METRIK).map((m) => {
                    const daftar = milik.filter((b) => b.metrik === m);
                    if (daftar.length === 0) return null;
                    const kategori = METRIK_KATEGORI.includes(m);
                    return (
                      <div key={m} className="kategori">
                        <h3>{JUDUL_METRIK[m]}</h3>
                        {kategori ? (
                          <div className="chip-baris chip-kategori">
                            {daftar.map((b) => (
                              <Badge key={b.label} teks={LABEL_RINGKAS[b.label] ?? b.label}>
                                <span className="jumlah">{b.jumlah}</span>
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <div className="tabel-ringkas">
                            {daftar.map((b) => (
                              <div key={b.label}>
                                <span>{LABEL_RINGKAS[b.label] ?? b.label}</span>
                                <span>{b.jumlah}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </div>
        </section>
      )}
    </Layout>
  );
}
