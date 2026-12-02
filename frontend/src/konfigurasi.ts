/*
 * Definisi isian form per kelompok sasaran, mengikuti tabel spesifikasi field FSD Bagian 3.
 * Satu komponen FormIsian menampilkan semua form dari definisi ini.
 */
export type Kelompok = 'balita' | 'ibu' | 'lansia';
export type TipeIsian = 'text' | 'password' | 'number' | 'date' | 'time' | 'select' | 'yatidak' | 'textarea';

export interface Isian {
  nama: string;
  label: string;
  tipe: TipeIsian;
  wajib?: boolean;
  pilihan?: string[];
  /** Pilihan dengan nilai dan label berbeda (mis. faskes: id dan nama). */
  opsi?: { nilai: string; label: string }[];
  satuan?: string;
  langkah?: string;
  maks?: number;
  /** Catatan format penulisan (dokumentasi; tidak ditampilkan di bawah kolom, contoh ada di placeholder). */
  petunjuk?: string;
  /** Contoh pengisian: placeholder dan teks bantuan "Contoh: ..." (wajib untuk setiap isian). */
  contoh: string;
  /** Tanggal boleh hari ini atau sesudahnya (jadwal kegiatan). */
  bolehMendatang?: boolean;
}

export const LABEL_KELOMPOK: Record<Kelompok, string> = {
  balita: 'Balita',
  ibu: 'Ibu Hamil/Nifas/Menyusui',
  lansia: 'Lansia',
};

export const KELOMPOK: Kelompok[] = ['balita', 'ibu', 'lansia'];

/** Identitas di tabel warga (superclass EER). */
const identitasWarga: Isian[] = [
  {
    nama: 'no_kk',
    label: 'No. KK',
    tipe: 'text',
    wajib: true,
    maks: 16,
    petunjuk: '16 digit angka sesuai Kartu Keluarga',
    contoh: '3313010101010001',
  },
  {
    nama: 'nik',
    label: 'NIK',
    tipe: 'text',
    wajib: true,
    maks: 16,
    petunjuk: '16 digit angka sesuai KTP/KIA',
    contoh: '3313010000000101',
  },
  {
    nama: 'nama',
    label: 'Nama',
    tipe: 'text',
    wajib: true,
    maks: 100,
    petunjuk: 'Nama lengkap sesuai KK, huruf kapital di awal kata',
    contoh: 'Siti Aminah',
  },
];
const hubungan: Isian = {
  nama: 'hubungan_keluarga',
  label: 'Hubungan dalam keluarga',
  tipe: 'select',
  wajib: true,
  pilihan: ['Kepala Keluarga', 'Istri', 'Anak', 'Famili Lain'],
  petunjuk: 'Sesuai urutan di Kartu Keluarga',
  contoh: 'Anak',
};
const kontakPekerjaan: Isian[] = [
  { nama: 'pekerjaan', label: 'Pekerjaan', tipe: 'text', maks: 100, petunjuk: 'Boleh dikosongkan', contoh: 'Ibu Rumah Tangga' },
  {
    nama: 'kontak',
    label: 'Kontak',
    tipe: 'text',
    maks: 15,
    petunjuk: 'Nomor HP, hanya angka, maksimal 15 digit',
    contoh: '081234567890',
  },
];

/** Alamat disimpan di kartu_keluarga; hanya diisi bila No. KK belum terdaftar. */
export const ISIAN_ALAMAT_KK: Isian[] = [
  {
    nama: 'alamat',
    label: 'Alamat (jalan/rumah)',
    tipe: 'text',
    maks: 255,
    petunjuk: 'Nama jalan dan nomor rumah',
    contoh: 'Jl. Melati No. 12',
  },
  { nama: 'dusun', label: 'Dusun', tipe: 'text', maks: 50, petunjuk: 'Nama dusun tanpa kata "Dusun"', contoh: 'Krajan' },
  { nama: 'rt', label: 'RT', tipe: 'text', maks: 5, petunjuk: 'Angka, dua digit', contoh: '01' },
  { nama: 'rw', label: 'RW', tipe: 'text', maks: 5, petunjuk: 'Angka, dua digit', contoh: '02' },
  { nama: 'desa', label: 'Desa', tipe: 'text', maks: 50, contoh: 'Sukamaju' },
  { nama: 'kecamatan', label: 'Kecamatan', tipe: 'text', maks: 50, contoh: 'Laweyan' },
];

/** SCR-04, SCR-08, SCR-12 */
export const ISIAN_IDENTITAS: Record<Kelompok, Isian[]> = {
  balita: [
    ...identitasWarga,
    {
      nama: 'jenis_kelamin',
      label: 'Jenis kelamin',
      tipe: 'select',
      wajib: true,
      pilihan: ['Laki-laki', 'Perempuan'],
      petunjuk: 'Pilih salah satu',
      contoh: 'Perempuan',
    },
    {
      nama: 'tanggal_lahir',
      label: 'Tanggal lahir',
      tipe: 'date',
      wajib: true,
      petunjuk: 'Pilih dari kalender (hari/bulan/tahun)',
      contoh: '15/01/2025',
    },
    hubungan,
    {
      nama: 'berat_lahir',
      label: 'Berat badan lahir',
      tipe: 'number',
      wajib: true,
      satuan: 'kg',
      langkah: '0.01',
      petunjuk: 'Angka desimal pakai titik',
      contoh: '3.20',
    },
    {
      nama: 'panjang_lahir',
      label: 'Panjang badan lahir',
      tipe: 'number',
      wajib: true,
      satuan: 'cm',
      langkah: '0.1',
      petunjuk: 'Satu angka di belakang koma',
      contoh: '49.5',
    },
    {
      nama: 'nama_orang_tua',
      label: 'Nama orang tua',
      tipe: 'text',
      wajib: true,
      maks: 100,
      petunjuk: 'Nama ayah atau ibu kandung',
      contoh: 'Siti Aminah',
    },
    ...kontakPekerjaan,
  ],
  ibu: [
    ...identitasWarga,
    {
      nama: 'tanggal_lahir',
      label: 'Tanggal lahir',
      tipe: 'date',
      wajib: true,
      petunjuk: 'Pilih dari kalender (hari/bulan/tahun)',
      contoh: '15/01/2025',
    },
    hubungan,
    {
      nama: 'status_ibu',
      label: 'Status ibu',
      tipe: 'select',
      wajib: true,
      pilihan: ['Hamil', 'Nifas', 'Menyusui'],
      petunjuk: 'Pilih salah satu',
      contoh: 'Hamil',
    },
    {
      nama: 'nama_suami',
      label: 'Nama suami',
      tipe: 'text',
      wajib: true,
      maks: 100,
      petunjuk: 'Nama lengkap suami',
      contoh: 'Rudi Hartono',
    },
    {
      nama: 'kehamilan_ke',
      label: 'Kehamilan ke-',
      tipe: 'number',
      langkah: '1',
      petunjuk: 'Bilangan bulat, boleh dikosongkan',
      contoh: '2',
    },
    ...kontakPekerjaan,
  ],
  lansia: [
    ...identitasWarga,
    {
      nama: 'jenis_kelamin',
      label: 'Jenis kelamin',
      tipe: 'select',
      wajib: true,
      pilihan: ['Laki-laki', 'Perempuan'],
      petunjuk: 'Pilih salah satu',
      contoh: 'Perempuan',
    },
    {
      nama: 'tanggal_lahir',
      label: 'Tanggal lahir',
      tipe: 'date',
      wajib: true,
      petunjuk: 'Pilih dari kalender (hari/bulan/tahun)',
      contoh: '15/01/2025',
    },
    hubungan,
    {
      nama: 'status_perkawinan',
      label: 'Status perkawinan',
      tipe: 'select',
      pilihan: ['Belum Kawin', 'Kawin', 'Cerai Hidup', 'Cerai Mati'],
      petunjuk: 'Boleh dikosongkan',
      contoh: 'Kawin',
    },
    ...kontakPekerjaan,
  ],
};

/** Nilai awal hubungan keluarga saat registrasi (bisa diubah). */
export const HUBUNGAN_AWAL: Record<Kelompok, string> = { balita: 'Anak', ibu: '', lansia: '' };

/** SCR-05, SCR-09, SCR-13 (bagian umum; bagian khusus ditambah di halaman) */
export const ISIAN_PEMERIKSAAN: Record<Kelompok, Isian[]> = {
  balita: [
    {
      nama: 'tanggal_periksa',
      label: 'Tanggal pemeriksaan',
      tipe: 'date',
      wajib: true,
      petunjuk: 'Tanggal hari pemeriksaan, tidak boleh melebihi hari ini',
      contoh: '10/11/2026',
    },
    {
      nama: 'berat_badan',
      label: 'Berat badan (BB)',
      tipe: 'number',
      wajib: true,
      satuan: 'kg',
      langkah: '0.01',
      petunjuk: 'Hasil timbang, desimal pakai titik',
      contoh: '10.80',
    },
    {
      nama: 'tinggi_panjang_badan',
      label: 'Tinggi/panjang badan (TB/PB)',
      tipe: 'number',
      wajib: true,
      satuan: 'cm',
      langkah: '0.01',
      petunjuk: 'Di bawah 2 tahun diukur berbaring (PB), 2 tahun ke atas berdiri (TB)',
      contoh: '85.0',
    },
    {
      nama: 'lila',
      label: 'LILA',
      tipe: 'number',
      wajib: true,
      satuan: 'cm',
      langkah: '0.01',
      petunjuk: 'Lingkar lengan atas, desimal pakai titik',
      contoh: '14.2',
    },
    {
      nama: 'lika',
      label: 'LIKA',
      tipe: 'number',
      wajib: true,
      satuan: 'cm',
      langkah: '0.01',
      petunjuk: 'Lingkar kepala, desimal pakai titik',
      contoh: '46.9',
    },
  ],
  ibu: [
    {
      nama: 'tanggal_periksa',
      label: 'Tanggal pemeriksaan',
      tipe: 'date',
      wajib: true,
      petunjuk: 'Tanggal hari pemeriksaan, tidak boleh melebihi hari ini',
      contoh: '10/11/2026',
    },
    {
      nama: 'berat_badan',
      label: 'Berat badan',
      tipe: 'number',
      wajib: true,
      satuan: 'kg',
      langkah: '0.01',
      petunjuk: 'Hasil timbang, desimal pakai titik',
      contoh: '59.0',
    },
    {
      nama: 'lila',
      label: 'LILA',
      tipe: 'number',
      wajib: true,
      satuan: 'cm',
      langkah: '0.01',
      petunjuk: 'Lingkar lengan atas, desimal pakai titik',
      contoh: '24.8',
    },
    {
      nama: 'tekanan_darah_sistolik',
      label: 'Tekanan darah sistolik',
      tipe: 'number',
      wajib: true,
      satuan: 'mmHg',
      langkah: '1',
      petunjuk: 'Angka atas, bilangan bulat',
      contoh: '120',
    },
    {
      nama: 'tekanan_darah_diastolik',
      label: 'Tekanan darah diastolik',
      tipe: 'number',
      wajib: true,
      satuan: 'mmHg',
      langkah: '1',
      petunjuk: 'Angka bawah, bilangan bulat',
      contoh: '80',
    },
    {
      nama: 'hb',
      label: 'Hb (bila tersedia)',
      tipe: 'number',
      satuan: 'g/dL',
      langkah: '0.1',
      petunjuk: 'Boleh dikosongkan bila tidak diperiksa',
      contoh: '11.5',
    },
  ],
  lansia: [
    {
      nama: 'tanggal_periksa',
      label: 'Tanggal pemeriksaan',
      tipe: 'date',
      wajib: true,
      petunjuk: 'Tanggal hari pemeriksaan, tidak boleh melebihi hari ini',
      contoh: '10/11/2026',
    },
    {
      nama: 'berat_badan',
      label: 'Berat badan',
      tipe: 'number',
      wajib: true,
      satuan: 'kg',
      langkah: '0.01',
      petunjuk: 'Hasil timbang, desimal pakai titik',
      contoh: '63.5',
    },
    {
      nama: 'tinggi_badan',
      label: 'Tinggi badan',
      tipe: 'number',
      wajib: true,
      satuan: 'cm',
      langkah: '0.01',
      petunjuk: 'Diukur berdiri, desimal pakai titik',
      contoh: '165.0',
    },
    {
      nama: 'lingkar_perut',
      label: 'Lingkar perut',
      tipe: 'number',
      wajib: true,
      satuan: 'cm',
      langkah: '0.01',
      petunjuk: 'Diukur setinggi pusar, desimal pakai titik',
      contoh: '89.0',
    },
    {
      nama: 'tekanan_darah_sistolik',
      label: 'Tekanan darah sistolik',
      tipe: 'number',
      wajib: true,
      satuan: 'mmHg',
      langkah: '1',
      petunjuk: 'Angka atas, bilangan bulat',
      contoh: '120',
    },
    {
      nama: 'tekanan_darah_diastolik',
      label: 'Tekanan darah diastolik',
      tipe: 'number',
      wajib: true,
      satuan: 'mmHg',
      langkah: '1',
      petunjuk: 'Angka bawah, bilangan bulat',
      contoh: '80',
    },
    {
      nama: 'gula_darah',
      label: 'Gula darah',
      tipe: 'number',
      wajib: true,
      satuan: 'mg/dL',
      langkah: '0.1',
      petunjuk: 'Gula darah sewaktu',
      contoh: '150',
    },
    {
      nama: 'hitung_jari_kanan',
      label: 'Tes hitung jari mata kanan',
      tipe: 'select',
      pilihan: ['Normal', 'Gangguan'],
      petunjuk: 'Hasil tes hitung jari',
      contoh: 'Normal',
    },
    {
      nama: 'hitung_jari_kiri',
      label: 'Tes hitung jari mata kiri',
      tipe: 'select',
      pilihan: ['Normal', 'Gangguan'],
      petunjuk: 'Hasil tes hitung jari',
      contoh: 'Normal',
    },
    {
      nama: 'berbisik_kanan',
      label: 'Tes berbisik telinga kanan',
      tipe: 'select',
      pilihan: ['Normal', 'Gangguan'],
      petunjuk: 'Hasil tes berbisik',
      contoh: 'Normal',
    },
    {
      nama: 'berbisik_kiri',
      label: 'Tes berbisik telinga kiri',
      tipe: 'select',
      pilihan: ['Normal', 'Gangguan'],
      petunjuk: 'Hasil tes berbisik',
      contoh: 'Normal',
    },
    {
      nama: 'merokok',
      label: 'Apakah Anda merokok?',
      tipe: 'yatidak',
      petunjuk: 'Pilih Tidak bila merokok kurang dari 20 bungkus selama hidup atau kurang dari 1 rokok/hari dalam 1 tahun',
      contoh: 'Tidak',
    },
  ],
};

/** Hanya untuk ibu hamil (kolom boleh kosong untuk ibu nifas/menyusui). */
export const ISIAN_KURVA_KIA: Isian[] = [
  {
    nama: 'bb_sesuai_kurva_kia',
    label: 'BB sesuai kurva KIA',
    tipe: 'yatidak',
    wajib: true,
    petunjuk: 'Lihat kurva di Buku KIA',
    contoh: 'Ya',
  },
  {
    nama: 'td_sesuai_kurva_kia',
    label: 'Tekanan darah sesuai kurva KIA',
    tipe: 'yatidak',
    wajib: true,
    petunjuk: 'Lihat kurva di Buku KIA',
    contoh: 'Ya',
  },
];

export const ISIAN_USIA_KEHAMILAN: Isian = {
  nama: 'usia_kehamilan_minggu',
  label: 'Usia kehamilan',
  tipe: 'number',
  wajib: true,
  satuan: 'minggu',
  langkah: '1',
  petunjuk: 'Bilangan bulat dalam minggu',
  contoh: '28',
};

/**
 * Kuesioner PUMA, aktif bila usia >= 40 tahun dan merokok (BR-18).
 * Pack years dan skor dihitung sistem; skor >= 7 dirujuk ke FKTP untuk spirometri.
 */
export const ISIAN_PUMA: Isian[] = [
  {
    nama: 'rokok_per_hari',
    label: 'Rata-rata jumlah rokok per hari',
    tipe: 'number',
    wajib: true,
    satuan: 'batang',
    langkah: '1',
    petunjuk: 'Bilangan bulat 1–200',
    contoh: '12',
  },
  {
    nama: 'lama_merokok_tahun',
    label: 'Lama merokok',
    tipe: 'number',
    wajib: true,
    satuan: 'tahun',
    langkah: '0.5',
    petunjuk: 'Pack years = lama merokok × batang per hari / 20 (dihitung sistem)',
    contoh: '15',
  },
  {
    nama: 'puma_gejala_1',
    label:
      'Apakah Anda pernah merasa napas pendek ketika Anda berjalan lebih cepat pada jalan yang datar atau pada jalan yang sedikit menanjak?',
    tipe: 'yatidak',
    wajib: true,
    petunjuk: 'Ya = 1, Tidak = 0',
    contoh: 'Tidak',
  },
  {
    nama: 'puma_gejala_2',
    label:
      'Apakah Anda biasanya mempunyai dahak yang berasal dari paru atau kesulitan mengeluarkan dahak saat Anda sedang tidak menderita flu?',
    tipe: 'yatidak',
    wajib: true,
    petunjuk: 'Ya = 1, Tidak = 0',
    contoh: 'Tidak',
  },
  {
    nama: 'puma_gejala_3',
    label: 'Apakah Anda biasanya batuk saat Anda sedang tidak menderita flu?',
    tipe: 'yatidak',
    wajib: true,
    petunjuk: 'Ya = 1, Tidak = 0',
    contoh: 'Tidak',
  },
  {
    nama: 'puma_gejala_4',
    label:
      'Apakah Dokter atau tenaga kesehatan lainnya pernah meminta Anda untuk melakukan pemeriksaan fungsi paru dengan alat spirometri atau peakflow meter (meniup ke dalam suatu alat)?',
    tipe: 'yatidak',
    wajib: true,
    petunjuk: 'Ya = 1, Tidak = 0',
    contoh: 'Tidak',
  },
];

/** Perkiraan skor PUMA di layar; nilai yang disimpan tetap dihitung backend (BR-18). */
export function perkiraanPuma(jenisKelamin: string | undefined, umur: number, nilai: Record<string, string>) {
  const batang = Number(nilai.rokok_per_hari),
    tahun = Number(nilai.lama_merokok_tahun);
  const packYears =
    nilai.rokok_per_hari && nilai.lama_merokok_tahun && batang > 0 && tahun > 0
      ? Math.round(((tahun * batang) / 20) * 10) / 10
      : null;
  const skor =
    (jenisKelamin === 'Laki-laki' ? 1 : 0) +
    (umur > 60 ? 2 : umur >= 50 ? 1 : 0) +
    (packYears === null ? 0 : packYears > 30 ? 2 : packYears >= 20 ? 1 : 0) +
    [1, 2, 3, 4].filter((i) => nilai[`puma_gejala_${i}`] === 'ya').length;
  return { packYears, skor };
}

/** SCR-07, SCR-11, SCR-15 bagian isian pendukung */
export const ISIAN_PENDUKUNG: Isian[] = [
  { nama: 'tbc_batuk', label: 'Batuk terus-menerus', tipe: 'yatidak', petunjuk: 'Batuk lebih dari 2 minggu', contoh: 'Tidak' },
  { nama: 'tbc_demam', label: 'Demam lebih dari 2 minggu', tipe: 'yatidak', petunjuk: 'Jawab sesuai keluhan', contoh: 'Tidak' },
  {
    nama: 'tbc_bb_tidak_naik',
    label: 'BB tidak naik/turun 2 bulan berturut-turut',
    tipe: 'yatidak',
    petunjuk: 'Lihat riwayat penimbangan',
    contoh: 'Tidak',
  },
  {
    nama: 'tbc_kontak_erat',
    label: 'Kontak erat dengan pasien TBC',
    tipe: 'yatidak',
    petunjuk: 'Serumah atau sering bertemu pasien TBC',
    contoh: 'Tidak',
  },
  {
    nama: 'status_rujukan',
    label: 'Status rujukan',
    tipe: 'yatidak',
    petunjuk: 'Pilih Ya bila sasaran perlu dirujuk ke faskes',
    contoh: 'Ya',
  },
];

/** Mengubah nilai form (teks) menjadi body JSON untuk API. */
export function keBody(isian: Isian[], nilai: Record<string, string>): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const f of isian) {
    const mentah = nilai[f.nama] ?? '';
    const v = f.tipe === 'password' ? mentah : mentah.trim(); // password tidak di-trim
    if (f.tipe === 'number') body[f.nama] = v === '' ? (f.wajib ? '' : null) : Number(v);
    else if (f.tipe === 'yatidak') body[f.nama] = v === '' ? null : v === 'ya';
    else body[f.nama] = v === '' ? (f.wajib ? '' : null) : v;
  }
  return body;
}

/** Mengubah data dari API menjadi nilai form (teks). */
export function keNilai(isian: Isian[], data: Record<string, unknown>): Record<string, string> {
  const nilai: Record<string, string> = {};
  for (const f of isian) {
    const v = data[f.nama];
    if (v === null || v === undefined) nilai[f.nama] = '';
    else if (typeof v === 'boolean') nilai[f.nama] = v ? 'ya' : 'tidak';
    else nilai[f.nama] = String(v);
  }
  return nilai;
}

/* ---------- SCR-17 Ganti Password dan SCR-18 Kelola Akun (FSD-2.3, FSD-2.4) ---------- */

/** Pilihan peran: nilai = kolom pengguna.peran, label = nama peran di layar. */
export const OPSI_PERAN = [
  { nilai: 'User (Kader)', label: 'Kader' },
  { nilai: 'Super User', label: 'Koordinator' },
];

export const ISIAN_GANTI_PASSWORD: Isian[] = [
  {
    nama: 'password_baru',
    label: 'Password baru',
    tipe: 'password',
    wajib: true,
    petunjuk: 'Minimal 8 karakter; gabungkan huruf, angka, dan simbol agar sulit ditebak',
    contoh: 'Posyandu#2027',
  },
];

/** Isian bersama Tambah dan Ubah Akun. */
const isianUsername: Isian = {
  nama: 'username',
  label: 'Username/NIK',
  tipe: 'text',
  wajib: true,
  maks: 50,
  petunjuk: 'Dipakai saat login; tidak boleh sama dengan akun lain',
  contoh: 'kaderSiti06',
};
const isianPeran: Isian = {
  nama: 'peran',
  label: 'Peran',
  tipe: 'select',
  wajib: true,
  opsi: OPSI_PERAN,
  petunjuk: 'Akun baru otomatis Kader bila tidak dipilih',
  contoh: 'Kader',
};
const isianPasswordAwal: Isian = {
  nama: 'password_awal',
  label: 'Password awal',
  tipe: 'password',
  wajib: true,
  petunjuk: 'Minimal 8 karakter; sampaikan ke pemilik akun lalu minta diganti lewat menu Ganti Password',
  contoh: 'Kader#2026',
};

/** Tambah akun untuk kader yang sudah terdaftar (petugas_id dipilih dari daftar). */
export const ISIAN_AKUN_KADER_TERDAFTAR: Isian[] = [isianUsername, { ...isianPeran, wajib: false }, isianPasswordAwal];

/** Tambah akun sekaligus data petugas baru. */
export const ISIAN_AKUN_PETUGAS_BARU: Isian[] = [
  {
    nama: 'nama',
    label: 'Nama',
    tipe: 'text',
    wajib: true,
    maks: 100,
    petunjuk: 'Nama lengkap petugas',
    contoh: 'Ibu Siti Rahayu',
  },
  {
    nama: 'jenis_kelamin',
    label: 'Jenis kelamin',
    tipe: 'select',
    wajib: true,
    pilihan: ['Perempuan', 'Laki-laki'],
    contoh: 'Perempuan',
  },
  {
    nama: 'jabatan_kader',
    label: 'Jabatan kader',
    tipe: 'text',
    wajib: true,
    maks: 50,
    petunjuk: 'Jabatan di posyandu',
    contoh: 'Kader',
  },
  isianUsername,
  { ...isianPeran, wajib: false },
  isianPasswordAwal,
];

/** Ubah data akun (AF-1): nama, username/NIK, peran. */
export const ISIAN_UBAH_AKUN: Isian[] = [
  {
    nama: 'nama',
    label: 'Nama',
    tipe: 'text',
    wajib: true,
    maks: 100,
    petunjuk: 'Nama lengkap petugas',
    contoh: 'Ibu Siti Rahayu',
  },
  isianUsername,
  { ...isianPeran, petunjuk: 'Koordinator dapat mengelola akun dan melihat log aktivitas' },
];
