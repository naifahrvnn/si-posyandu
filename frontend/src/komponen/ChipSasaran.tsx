import { formatUmur } from '../api';
import { Kelompok, LABEL_KELOMPOK } from '../konfigurasi';
import { Badge } from './Pesan';

/** Data sasaran minimal untuk keterangan di bawah nama. */
export interface RingkasSasaran {
  umur?: unknown;
  satuan_umur?: unknown;
  status_ibu?: unknown;
  jenis_kelamin?: unknown;
}

/**
 * Keterangan di bawah nama sasaran: kelompok, umur (balita "3 thn 6 bln"), dan status ibu.
 * Dipakai di halaman data sasaran dan semua form yang terkait sasaran itu, agar kader selalu
 * tahu sedang mengisi data siapa.
 */
export function ChipSasaran({ kelompok, s }: { kelompok: Kelompok; s: RingkasSasaran }) {
  const satuan = s.satuan_umur ?? (kelompok === 'balita' ? 'bulan' : 'tahun');
  return (
    <>
      <Badge teks={LABEL_KELOMPOK[kelompok]} warna="hijau" kecil />
      {typeof s.umur === 'number' && <Badge teks={formatUmur(s.umur, satuan)} warna="abu" kecil />}
      {kelompok !== 'ibu' && typeof s.jenis_kelamin === 'string' && <Badge teks={s.jenis_kelamin} warna="abu" kecil />}
      {kelompok === 'ibu' && typeof s.status_ibu === 'string' && <Badge teks={s.status_ibu} warna="abu" kecil />}
    </>
  );
}
