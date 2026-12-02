import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { GagalApi, NAMA_BULAN } from '../../api';
import { KELOMPOK, LABEL_KELOMPOK } from '../../konfigurasi';
import { Ikon } from '../Ikon';
import { Badge, Pesan } from '../Pesan';
import { Memuat } from '../Status';
import { Jadwal } from './PanelJadwal';

export interface Jumlah {
  label: string;
  jumlah: number;
}

export interface Ringkasan {
  periode: { bulan: number; tahun: number };
  ada_data: boolean;
  sasaran_hadir: { balita: number; ibu: number; lansia: number; total: number };
  balita: { stunting: Jumlah[]; bbu: Jumlah[]; bb_tb: Jumlah[]; wajib_dirujuk: number; sudah_dirujuk: number };
  jadwal_mendatang: Jadwal[];
}

/** Daftar kategori sebagai chip berwarna; chip memanjang mengisi baris agar angkanya muat. */
function Kategori({ judul, data }: { judul: string; data: Jumlah[] }) {
  return (
    <div className="kategori">
      <h3>{judul}</h3>
      {data.length === 0 ? (
        <span className="catatan">Belum ada data.</span>
      ) : (
        <div className="chip-baris chip-kategori">
          {data.map((d) => (
            <Badge key={d.label} teks={d.label}>
              <span className="jumlah">{d.jumlah}</span>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Ringkasan bulan lalu di beranda: angka sasaran hadir, balita wajib dirujuk, dan status gizi balita.
 * `samping` = kartu yang ditaruh di sebelah kartu status gizi (Daftarkan sasaran baru).
 */
export function PanelRingkasan({ data, galat, samping }: { data: Ringkasan | null; galat: GagalApi | null; samping: ReactNode }) {
  if (galat)
    return (
      <>
        <Pesan galat={galat} />
        {samping}
      </>
    );
  if (!data)
    return (
      <>
        <Memuat teks="Memuat ringkasan bulan lalu…" />
        {samping}
      </>
    );

  const periode = `${NAMA_BULAN[data.periode.bulan - 1]} ${data.periode.tahun}`;
  return (
    <>
      <section className="bagian" aria-labelledby="judul-ringkasan">
        <div className="bagian-kepala">
          <div className="teks">
            <h2 id="judul-ringkasan">Ringkasan bulan lalu</h2>
            <span className="sub">
              {data.ada_data ? `${periode} · dari pemeriksaan yang tersimpan` : `${periode} · belum ada pemeriksaan`}
            </span>
          </div>
          <Link to="/rekap" className="tombol garis">
            Lihat rekapitulasi lengkap
            <Ikon nama="panah" ukuran={16} tebal={2.2} />
          </Link>
        </div>
        <div className="statistik">
          <div className="stat">
            <span className="stat-label">Total sasaran hadir</span>
            <span className="stat-angka">{data.sasaran_hadir.total}</span>
            <span className="stat-sub">semua kelompok</span>
          </div>
          {KELOMPOK.map((k) => (
            <div className="stat" key={k}>
              <span className="stat-label">{k === 'ibu' ? 'Ibu hadir' : `${LABEL_KELOMPOK[k]} hadir`}</span>
              <span className="stat-angka">{data.sasaran_hadir[k]}</span>
              <span className="stat-sub">{k === 'ibu' ? 'hamil, nifas, menyusui' : k === 'balita' ? 'anak' : 'orang'}</span>
            </div>
          ))}
          <div className={`stat ${data.balita.wajib_dirujuk > 0 ? 'merah' : ''}`}>
            <span className="stat-label">Balita wajib dirujuk</span>
            <span className="stat-angka">{data.balita.wajib_dirujuk}</span>
            <span className="stat-sub">{data.balita.sudah_dirujuk} sudah ditandai dirujuk · di luar garis merah–oranye KMS</span>
          </div>
        </div>
      </section>

      <div className="dua-kolom">
        <section className="kartu" aria-labelledby="judul-gizi">
          <h2 id="judul-gizi">Status gizi balita</h2>
          <div className="daftar-kategori">
            <Kategori judul="Status TB/U" data={data.balita.stunting} />
            <Kategori judul="Status gizi BB/U" data={data.balita.bbu} />
            <Kategori judul="Status gizi BB/PB-TB" data={data.balita.bb_tb} />
          </div>
        </section>
        {samping}
      </div>
    </>
  );
}
