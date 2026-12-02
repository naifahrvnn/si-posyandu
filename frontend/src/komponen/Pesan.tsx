import { ReactNode, useEffect } from 'react';
import { GagalApi } from '../api';
import { Ikon } from './Ikon';

/** Singkatan yang ditulis khusus saat menyebut nama isian. */
const NAMA_KHUSUS: Record<string, string> = { no_kk: 'No. KK', nik: 'NIK', lila: 'LILA', lika: 'Lingkar kepala', imt: 'IMT' };

/** "isian.tujuan_rujukan" -> "Tujuan rujukan"; "layanan.0.tanggal_layanan" -> "Tanggal layanan". */
export function namaIsian(field: string): string {
  const akhir = field.split('.').pop() ?? field;
  if (NAMA_KHUSUS[akhir]) return NAMA_KHUSUS[akhir];
  const teks = akhir.replace(/_/g, ' ');
  return teks.charAt(0).toUpperCase() + teks.slice(1);
}

/**
 * Judul singkat sesuai jenis galat, agar pengguna langsung tahu kenapa gagal tanpa keterangan teknis.
 * Kode galat tidak ditampilkan; tetap tersimpan di atribut data-kode untuk pengembang dan uji otomatis.
 */
function judulGalat(g: GagalApi): string {
  switch (g.kode) {
    case 'ERR-AUTH-01':
      return 'Sesi berakhir';
    case 'ERR-AUTH-02':
      return 'Gagal masuk';
    case 'ERR-AUTH-03':
      return 'Tidak punya izin';
    case 'ERR-SYS-05':
      return 'Server terlalu lama merespons';
  }
  switch (g.asal) {
    case 'Koneksi':
      return 'Koneksi terputus';
    case 'Data':
      return 'Data tidak bisa diproses';
    case 'Isian formulir':
      return 'Isian belum sesuai';
    case 'Sistem':
      return 'Server sedang bermasalah';
    default:
      return 'Gagal';
  }
}

/**
 * Kotak pesan di atas konten.
 * Galat yang berasal dari isian tertentu TIDAK ditampilkan di sini: pesannya sudah merah tepat di bawah
 * isian yang salah. Galat lain (sesi, izin, data, server, koneksi) tampil sebagai judul singkat sesuai
 * jenisnya + pesan dari server.
 */
export function Pesan({ galat, sukses }: { galat?: GagalApi | string | null; sukses?: string | null }) {
  if (sukses) return <Kotak jenis="sukses">{sukses}</Kotak>;
  if (!galat) return null;
  if (typeof galat === 'string') return <Kotak jenis="gagal">{galat}</Kotak>;
  if (galat.errors.some((e) => e.field)) return null;
  return (
    <Kotak jenis="gagal" judul={judulGalat(galat)} kode={galat.kode}>
      {galat.message}
    </Kotak>
  );
}

/**
 * Setelah simpan gagal karena isian, layar digeser dan kursor dipindah ke isian salah yang pertama.
 * Tidak menampilkan apa pun: pesannya sudah ada di bawah setiap isian.
 */
export function FokusIsianSalah({ galat }: { galat: GagalApi | null }) {
  useEffect(() => {
    const pertama = galat?.errors.find((e) => e.field)?.field;
    if (!pertama) return;
    const el = cariElemen(pertama);
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [galat]);
  return null;
}

/** Elemen isian berdasarkan nama field dari API (mis. "layanan.0.tanggal_layanan"). */
function cariElemen(field: string): HTMLElement | null {
  const akhir = field.split('.').pop() ?? field;
  return (
    document.querySelector<HTMLElement>(`[name="${field}"]`) ??
    document.querySelector<HTMLElement>(`[name="${akhir}"]`) ??
    document.querySelector<HTMLElement>(`[name="${akhir}_jam"]`)
  );
}

export function Kotak({
  jenis,
  judul,
  kode,
  children,
}: {
  jenis: 'gagal' | 'sukses' | 'info' | 'kunci';
  judul?: string;
  kode?: string;
  children?: ReactNode;
}) {
  const ikon = jenis === 'gagal' ? 'peringatan' : jenis === 'sukses' ? 'centang' : jenis === 'kunci' ? 'kunci' : 'info';
  return (
    <div className={`pesan ${jenis}`} role={jenis === 'gagal' ? 'alert' : 'status'} data-kode={kode}>
      <Ikon nama={ikon} ukuran={20} />
      <div>
        {judul && <strong>{judul}</strong>}
        {children}
      </div>
    </div>
  );
}

export type Warna = 'hijau' | 'merah' | 'kuning' | 'abu' | 'biru' | 'ungu';

/** Kategori yang dianggap normal (hijau). */
const BAIK = [
  'Normal',
  'BB normal',
  'Berat badan normal',
  'Gizi baik',
  'Tidak Berisiko',
  'Tidak Anemia',
  'Naik',
  'Tinggi',
  'Tidak wajib dirujuk',
  'Ya',
  'Skor <= 6',
];
/** Kategori yang perlu dipantau, belum tentu dirujuk (kuning). */
const PANTAU = ['Tidak Naik', 'Tidak naik', 'Berisiko gizi lebih'];

/** Warna badge dari teks kategori. Merah = perlu perhatian kader (BR-22). */
export function warnaKategori(teks: string | null | undefined): Warna {
  if (!teks || teks === 'Belum tersedia' || teks === 'Tidak dihitung' || teks.startsWith('Tidak diskrining')) return 'abu';
  if (teks === 'Pertama Kali Ditimbang') return 'ungu'; // data pertama, belum ada pembanding
  if (BAIK.includes(teks)) return 'hijau';
  if (PANTAU.includes(teks)) return 'kuning';
  return 'merah';
}

/** Label warna untuk status/kategori. */
export function Badge({ teks, warna, kecil, children }: { teks: unknown; warna?: Warna; kecil?: boolean; children?: ReactNode }) {
  const t = teks === null || teks === undefined || teks === '' ? 'Belum tersedia' : String(teks);
  return (
    <span className={`badge ${warna ?? warnaKategori(t)} ${kecil ? 'kecil' : ''}`}>
      {t}
      {children}
    </span>
  );
}
