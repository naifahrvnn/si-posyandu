import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, formatTanggal, GagalApi, hariIni } from '../api';
import { FormIsian } from '../komponen/FormIsian';
import { Ikon } from '../komponen/Ikon';
import { Layout } from '../komponen/Layout';
import { ChipSasaran, RingkasSasaran } from '../komponen/ChipSasaran';
import { Badge, FokusIsianSalah, Kotak, Pesan } from '../komponen/Pesan';
import { Memuat } from '../komponen/Status';
import { Isian, ISIAN_PENDUKUNG, keBody, Kelompok, keNilai, LABEL_KELOMPOK } from '../konfigurasi';
import { adalahKoordinator } from '../sesi';

const JENIS: Record<'balita' | 'ibu', string[]> = {
  balita: ['Vitamin A', 'Obat Cacing', 'Imunisasi'], // BR-26
  ibu: ['TTD', 'MT', 'Imunisasi TT'], // BR-27
};

/** BR-26: acuan kapsul/dosis sesuai usia balita. Dipakai sebagai contoh pengisian "Detail layanan". */
function acuanBalita(umurBulan: number): string {
  const vitA = umurBulan <= 11 ? 'Kapsul biru 100.000 IU' : umurBulan <= 59 ? 'Kapsul merah 200.000 IU' : '';
  const cacing =
    umurBulan >= 12 && umurBulan <= 23
      ? 'obat cacing setengah tablet'
      : umurBulan >= 24 && umurBulan <= 59
        ? 'obat cacing satu tablet'
        : '';
  return [vitA, cacing].filter(Boolean).join(', ');
}

type Faskes = { faskes_id: string; nama_faskes: string; jenis_faskes: string };

/** Tujuan rujukan = faskes (Puskesmas, Pustu, Klinik, ...), diambil dari GET /faskes. */
const isianTujuan = (faskes: Faskes[]): Isian[] => [
  {
    nama: 'faskes_id',
    label: 'Tujuan rujukan (faskes)',
    tipe: 'select',
    wajib: true,
    opsi: faskes.map((f) => ({ nilai: f.faskes_id, label: `${f.nama_faskes} (${f.jenis_faskes})` })),
    contoh: 'Puskesmas Sukamaju',
  },
  {
    nama: 'alasan_rujukan',
    label: 'Alasan rujukan',
    tipe: 'textarea',
    wajib: true,
    maks: 1000,
    contoh: 'BB/U berat badan kurang (di bawah garis merah KMS)',
  },
];
const ISIAN_CATATAN: Isian = {
  nama: 'catatan_edukasi',
  label: 'Catatan edukasi',
  tipe: 'textarea',
  maks: 500,
  contoh: 'Ibu diedukasi pemberian makanan tambahan 2 kali sehari',
};

/** Garis KMS: merah = -2 SD, oranye = +1 SD (BB/U, Permenkes 2/2020). */
function letakGaris(kategoriBbu: string): string {
  return kategoriBbu === 'Risiko berat badan lebih' ? 'di atas garis oranye KMS' : 'di bawah garis merah KMS';
}

/** SCR-07 / SCR-11 / SCR-15: layanan (balita, ibu) dan isian pendukung (semua). */
export function FormLayananIsian() {
  const { kelompok, id, pid } = useParams() as { kelompok: Kelompok; id: string; pid: string };
  const navigasi = useNavigate();
  const [sasaran, setSasaran] = useState<(RingkasSasaran & { nama: string; umur: number }) | null>(null);
  const umur = sasaran?.umur ?? 0;
  /** Riwayat kunjungan dimuat dulu: isian lama dan status wajib rujuk menentukan isi form. */
  const [memuat, setMemuat] = useState(true);
  const [galatMuat, setGalatMuat] = useState<GagalApi | null>(null);
  const [tanggalPeriksa, setTanggalPeriksa] = useState('');
  const [adaLayanan, setAdaLayanan] = useState<'ya' | 'tidak'>('tidak');
  const [jenis, setJenis] = useState<string[]>([]);
  const [layanan, setLayanan] = useState<Record<string, string>>({ tanggal_layanan: hariIni() });
  const [isian, setIsian] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [proses, setProses] = useState(false);
  const [layananTersimpan, setLayananTersimpan] = useState(false);
  const [faskes, setFaskes] = useState<Faskes[]>([]);
  /** Balita dengan BB/U di luar garis merah-oranye wajib berstatus Dirujuk. */
  const [wajibRujuk, setWajibRujuk] = useState<string | null>(null);
  /** Kader tidak boleh membatalkan rujukan yang sudah tersimpan (membatalkan = menghapus data rujukan). */
  const [rujukanTerkunci, setRujukanTerkunci] = useState(false);

  const isianPendukung = [...ISIAN_PENDUKUNG, ...(isian.status_rujukan === 'ya' ? isianTujuan(faskes) : []), ISIAN_CATATAN];

  useEffect(() => {
    api<Faskes[]>('GET', '/faskes')
      .then(({ data }) => setFaskes(data))
      .catch((e) => setGalat(e));
  }, []);

  useEffect(() => {
    // Isi ulang isian pendukung bila kunjungan ini sudah punya isian (AF-2)
    type Periksa = {
      id: string;
      tanggal_periksa: string;
      isian: Record<string, unknown> | null;
      perlu_dirujuk?: boolean;
      kategori_bbu?: string;
    };
    api<{ sasaran: RingkasSasaran & { umur: number; nama: string }; pemeriksaan: Periksa[] }>('GET', `/${kelompok}/${id}/riwayat`)
      .then(({ data }) => {
        setSasaran(data.sasaran);
        const p = data.pemeriksaan.find((x) => x.id === pid);
        if (p) setTanggalPeriksa(p.tanggal_periksa);
        if (p?.isian?.status_rujukan === true && !adalahKoordinator()) setRujukanTerkunci(true);
        const tersimpan = p?.isian ? keNilai([...ISIAN_PENDUKUNG, ...isianTujuan([]), ISIAN_CATATAN], p.isian) : {};
        if (kelompok === 'balita' && p?.perlu_dirujuk && p.kategori_bbu) {
          const alasan = `BB/U: ${p.kategori_bbu} (${letakGaris(p.kategori_bbu)})`;
          setWajibRujuk(alasan);
          tersimpan.status_rujukan = 'ya';
          if (!tersimpan.alasan_rujukan) tersimpan.alasan_rujukan = alasan;
        }
        setIsian(tersimpan);
      })
      .catch((e) => setGalatMuat(e))
      .finally(() => setMemuat(false));
  }, [kelompok, id, pid]);

  function centang(j: string) {
    setJenis(jenis.includes(j) ? jenis.filter((x) => x !== j) : [...jenis, j]);
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setProses(true);
    setGalat(null);
    const daftar =
      kelompok !== 'lansia' && adaLayanan === 'ya' && !layananTersimpan
        ? (jenis.length === 0 ? [''] : jenis).map((j) => ({
            jenis_layanan: j,
            tanggal_layanan: layanan.tanggal_layanan ?? '',
            keterangan: layanan.keterangan || null,
            ...(j === 'TTD' && {
              jumlah_tablet: layanan.jumlah_tablet ? Number(layanan.jumlah_tablet) : null,
              konsumsi_harian: layanan.konsumsi_harian ? layanan.konsumsi_harian === 'ya' : null,
            }),
            ...(j === 'MT' && {
              komposisi_mt: layanan.komposisi_mt || null,
              porsi_mt: layanan.porsi_mt || null,
              konsumsi_mt: layanan.konsumsi_mt ? layanan.konsumsi_mt === 'ya' : null,
            }),
          }))
        : undefined;
    const dasar = `/${kelompok}/${id}/pemeriksaan/${pid}`;
    try {
      // Dua fungsi terpisah: Catat Layanan (FSD-2.9/2.16) lalu Catat Isian Pendukung (FSD-2.10/2.17/2.23)
      if (daftar) {
        await api('POST', `${dasar}/layanan`, { layanan: daftar });
        setLayananTersimpan(true); // bila isian gagal, layanan tidak dikirim ulang (tidak ganda)
      }
      await api('POST', `${dasar}/isian-pendukung`, keBody(isianPendukung, isian));
      const pesan =
        kelompok === 'lansia' || adaLayanan === 'tidak'
          ? 'Isian pendukung berhasil disimpan.'
          : 'Layanan dan isian pendukung berhasil disimpan.';
      navigasi(`/${kelompok}/${id}`, { state: { pesan } });
    } catch (err) {
      setGalat(err as GagalApi);
    } finally {
      setProses(false);
    }
  }

  const galatIsian = galat?.perIsian ?? {};
  const acuan = kelompok === 'balita' ? acuanBalita(umur) : '';
  const isianLayanan: Isian[] = [
    { nama: 'tanggal_layanan', label: 'Tanggal layanan', tipe: 'date', wajib: true, contoh: '10/11/2026' },
    ...(jenis.includes('TTD')
      ? ([
          { nama: 'jumlah_tablet', label: 'Jumlah tablet TTD', tipe: 'number', langkah: '1', contoh: '30' },
          { nama: 'konsumsi_harian', label: 'Konsumsi TTD setiap hari', tipe: 'yatidak', contoh: 'Ya' },
        ] as Isian[])
      : []),
    ...(jenis.includes('MT')
      ? ([
          { nama: 'komposisi_mt', label: 'Komposisi MT', tipe: 'text', maks: 500, contoh: 'Bubur kacang hijau dan telur rebus' },
          { nama: 'porsi_mt', label: 'Porsi MT', tipe: 'text', maks: 500, contoh: '1 mangkuk sedang' },
          { nama: 'konsumsi_mt', label: 'MT dihabiskan', tipe: 'yatidak', contoh: 'Ya' },
        ] as Isian[])
      : []),
    {
      nama: 'keterangan',
      label: 'Detail layanan',
      tipe: 'text',
      maks: 255,
      contoh: acuan || (kelompok === 'balita' ? 'Kapsul merah 200.000 IU' : 'Tablet tambah darah 30 butir'),
    },
  ];

  const judulForm = kelompok === 'lansia' ? 'Isian pendukung' : 'Layanan & isian pendukung';
  const kembali = { ke: `/${kelompok}/${id}`, label: 'Kembali ke data sasaran' };
  if (memuat || galatMuat || !sasaran)
    return (
      <Layout judul={judulForm} kembali={kembali}>
        {galatMuat ? <Pesan galat={galatMuat} /> : <Memuat teks="Memuat data kunjungan…" />}
      </Layout>
    );

  return (
    <Layout
      judul={sasaran.nama}
      overline={`${judulForm} · ${LABEL_KELOMPOK[kelompok].toLowerCase()}`}
      chip={
        <>
          <ChipSasaran kelompok={kelompok} s={sasaran} />
          {tanggalPeriksa && <Badge teks={`Pemeriksaan ${formatTanggal(tanggalPeriksa)}`} warna="biru" kecil />}
        </>
      }
      kembali={kembali}
    >
      <form className="kartu" onSubmit={simpan} noValidate>
        <Pesan galat={galat} />
        {kelompok !== 'lansia' && (
          <div className="form-bagian">
            <h2>Layanan</h2>
            <div className="isian" role="group" aria-labelledby="label-ada-layanan">
              <span className="label" id="label-ada-layanan">
                Ada layanan yang dicatat?
              </span>
              <span className="pilihan-radio">
                {(['ya', 'tidak'] as const).map((v) => (
                  <label key={v} className={adaLayanan === v ? 'dipilih' : ''}>
                    <input type="radio" name="ada_layanan" checked={adaLayanan === v} onChange={() => setAdaLayanan(v)} />
                    <span className="bulatan" aria-hidden="true" />
                    {v === 'ya' ? 'Ya' : 'Tidak'}
                  </label>
                ))}
              </span>
            </div>
            {layananTersimpan && (
              <Kotak jenis="sukses">Layanan sudah tersimpan. Perbaiki isian pendukung lalu simpan lagi.</Kotak>
            )}
            {adaLayanan === 'ya' && !layananTersimpan && (
              <>
                <div
                  className={`isian ${galatIsian.jenis_layanan ? 'salah' : ''}`}
                  role="group"
                  aria-labelledby="label-jenis-layanan"
                >
                  <span className="label" id="label-jenis-layanan">
                    Jenis layanan
                    <span className="wajib" aria-hidden="true">
                      {' '}
                      *
                    </span>
                  </span>
                  <span className="chip-centang">
                    {JENIS[kelompok].map((j) => (
                      <label key={j} className={jenis.includes(j) ? 'dipilih' : ''}>
                        <input type="checkbox" checked={jenis.includes(j)} onChange={() => centang(j)} />
                        <span className="kotak" aria-hidden="true">
                          <Ikon nama="centang" ukuran={14} tebal={3} />
                        </span>
                        {j}
                      </label>
                    ))}
                  </span>
                  {galatIsian.jenis_layanan && <span className="pesan-salah">{galatIsian.jenis_layanan}</span>}
                </div>
                <FormIsian
                  isian={isianLayanan}
                  nilai={layanan}
                  galat={galatIsian}
                  ubah={(n, v) => setLayanan({ ...layanan, [n]: v })}
                />
              </>
            )}
          </div>
        )}

        <div className="form-bagian">
          <div className="teks">
            <h2>Isian pendukung</h2>
            <p className="sub">Gejala TBC hanya dicatat; sistem tidak menetapkan hasil skrining.</p>
          </div>
          {wajibRujuk && (
            <Kotak jenis="gagal" judul="Balita wajib dirujuk">
              {wajibRujuk}. Status rujukan dikunci pada "Ya" sampai hasil pemeriksaan membaik. Pilih faskes tujuan.
            </Kotak>
          )}
          {rujukanTerkunci && !wajibRujuk && (
            <Kotak jenis="kunci">Rujukan sudah tersimpan. Pembatalan rujukan hanya dapat dilakukan Koordinator.</Kotak>
          )}
          <FormIsian
            isian={isianPendukung}
            nilai={isian}
            galat={galatIsian}
            kunci={{ status_rujukan: !!wajibRujuk || rujukanTerkunci }}
            ubah={(n, v) => {
              if (wajibRujuk && n === 'status_rujukan' && v !== 'ya') return; // aturan rujukan otomatis balita
              if (rujukanTerkunci && n === 'status_rujukan' && v !== 'ya') return; // RBAC: Kader tidak menghapus rujukan
              setIsian({ ...isian, [n]: v });
            }}
          />
        </div>

        <div className="aksi-form">
          <FokusIsianSalah galat={galat} />
          <button className={`tombol ${proses ? 'memuat' : ''}`} disabled={proses}>
            {proses && <span className="putar" aria-hidden="true" />}
            {proses ? 'Menyimpan…' : 'Simpan'}
          </button>
          <button type="button" className="tombol garis" onClick={() => navigasi(`/${kelompok}/${id}`)}>
            Batal
          </button>
        </div>
      </form>
    </Layout>
  );
}
