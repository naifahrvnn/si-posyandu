import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, GagalApi, hariIni } from '../api';
import { ChipSasaran } from '../komponen/ChipSasaran';
import { FormIsian } from '../komponen/FormIsian';
import { Layout } from '../komponen/Layout';
import { FokusIsianSalah, Kotak, Pesan } from '../komponen/Pesan';
import { Memuat } from '../komponen/Status';
import {
  Isian,
  ISIAN_KURVA_KIA,
  ISIAN_PEMERIKSAAN,
  ISIAN_PUMA,
  ISIAN_USIA_KEHAMILAN,
  keBody,
  Kelompok,
  LABEL_KELOMPOK,
  perkiraanPuma,
} from '../konfigurasi';

interface Sasaran {
  nama: string;
  umur: number;
  satuan_umur?: string;
  status_ibu?: string;
  jenis_kelamin?: string;
}

/** SCR-05 / SCR-09 / SCR-13: form pemeriksaan. Hasil kategori dihitung backend (FSD-2.8, 2.15, 2.22). */
export function FormPemeriksaan() {
  const { kelompok, id } = useParams() as { kelompok: Kelompok; id: string };
  const navigasi = useNavigate();
  const [sasaran, setSasaran] = useState<Sasaran | null>(null);
  const [nilai, setNilai] = useState<Record<string, string>>({ tanggal_periksa: hariIni() });
  const [galat, setGalat] = useState<GagalApi | null>(null);
  const [galatMuat, setGalatMuat] = useState<GagalApi | null>(null);
  const [proses, setProses] = useState(false);

  useEffect(() => {
    api<Sasaran>('GET', `/${kelompok}/${id}`)
      .then(({ data }) => setSasaran(data))
      .catch((e) => setGalatMuat(e));
  }, [kelompok, id]);

  // Isian tambahan sesuai kondisi sasaran
  let isian: Isian[] = ISIAN_PEMERIKSAAN[kelompok];
  if (kelompok === 'ibu' && sasaran?.status_ibu === 'Hamil')
    isian = [...isian.slice(0, 5), ISIAN_USIA_KEHAMILAN, ...ISIAN_KURVA_KIA, ...isian.slice(5)];
  const pumaAktif = kelompok === 'lansia' && (sasaran?.umur ?? 0) >= 40 && nilai.merokok === 'ya'; // BR-18
  const semuaIsian = pumaAktif ? [...isian, ...ISIAN_PUMA] : isian;
  const puma = pumaAktif ? perkiraanPuma(sasaran?.jenis_kelamin, sasaran?.umur ?? 0, nilai) : null;

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setProses(true);
    setGalat(null);
    try {
      const { data, message } = await api<{ id: string; perlu_dirujuk?: boolean }>(
        'POST',
        `/${kelompok}/${id}/pemeriksaan`,
        keBody(semuaIsian, nilai),
      );
      // Balita di bawah garis merah / di atas garis oranye KMS: langsung ke form rujukan (status Dirujuk wajib)
      if (data.perlu_dirujuk) navigasi(`/${kelompok}/${id}/pemeriksaan/${data.id}/pendukung`);
      else navigasi(`/${kelompok}/${id}`, { state: { pesan: message } });
    } catch (err) {
      setGalat(err as GagalApi);
    } finally {
      setProses(false);
    }
  }

  const ubah = (n: string, v: string) => setNilai({ ...nilai, [n]: v });
  const kembali = { ke: `/${kelompok}/${id}`, label: 'Kembali ke data sasaran' };
  const overline = `Pemeriksaan ${LABEL_KELOMPOK[kelompok].toLowerCase()}`;

  // Data sasaran dibutuhkan untuk menentukan isian (status ibu, umur lansia untuk PUMA)
  if (galatMuat || !sasaran)
    return (
      <Layout judul={`Pemeriksaan ${LABEL_KELOMPOK[kelompok]}`} kembali={kembali}>
        {galatMuat ? <Pesan galat={galatMuat} /> : <Memuat teks="Memuat data sasaran…" />}
      </Layout>
    );

  return (
    <Layout judul={sasaran.nama} overline={overline} chip={<ChipSasaran kelompok={kelompok} s={sasaran} />} kembali={kembali}>
      <form className="kartu" onSubmit={simpan} noValidate>
        <Pesan galat={galat} />
        <div className="form-bagian">
          <h2>Hasil pengukuran</h2>
          <FormIsian isian={isian} nilai={nilai} galat={galat?.perIsian ?? {}} ubah={ubah} />
        </div>
        {pumaAktif && (
          <div className="form-bagian">
            <div className="teks">
              <h2>Kuesioner PUMA</h2>
              <p className="sub">
                Muncul karena lansia berusia 40 tahun atau lebih dan merokok. Jenis kelamin dan usia diambil dari data sasaran.
              </p>
            </div>
            <FormIsian isian={ISIAN_PUMA} nilai={nilai} galat={galat?.perIsian ?? {}} ubah={ubah} />
            {puma && (
              <Kotak jenis={puma.skor >= 7 ? 'gagal' : 'info'}>
                <p className="puma-pratinjau">
                  Pack years: <strong>{puma.packYears ?? '—'}</strong> · Perkiraan skor PUMA: <strong>{puma.skor}</strong>
                  {puma.skor >= 7 ? ' — skor ≥ 7, dirujuk ke FKTP untuk pemeriksaan spirometri' : ' — skor < 7'}
                </p>
              </Kotak>
            )}
          </div>
        )}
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
